"""One recording, several qualities, one player — like YouTube.

A session covers any recording: an HLS VOD span (Frigate, up to an hour) or one media file (any HA media-source item). The card plays its master playlist with hls.js, which picks the
quality by the measured link and switches inside the same buffer (no second player, no grey frame, no spinner between pieces):

  master.m3u8           360 / 540 / 720 (re-encoded by HA) + hd (an HLS source's original, passed through; a file has none)
  <level>/index.m3u8    a complete VOD playlist: the span cut into 2 s segments (key frame at each)
  <level>/seg00042.m4s  encoded on demand, only the level being watched: a request starts ffmpeg at that segment (if it
                        isn't coming soon anyway); it is stopped once 30 s ahead of the player. On HD nothing is encoded
  hd/index.m3u8, hd/…   the source playlist / segments through this session (the player needs no other auth)

A span can cross a change of the camera's encoder or its settings: each clip then needs its own init segment (another one decodes
to grey or stripes). The source playlist names one per clip; an encoder run reads clips with the same decoder setup only, stops at
the last whole 2 s piece before a change, the piece with the change in it is joined from both sides, and the next run goes on.
"""

from __future__ import annotations

import asyncio
import contextlib
import hashlib
import logging
import math
import os
import re
import secrets
import shutil
import tempfile
import time
from dataclasses import dataclass, field
from urllib.parse import urljoin

import aiohttp
from aiohttp import web

from .const import FPS, LEVELS, SEG_TIME

_LOGGER = logging.getLogger(__name__)

AHEAD_STOP = 15          # segments (30 s) encoded ahead of the player's last request → stop ffmpeg
SOON = 6                 # a segment this close after what ffmpeg has made is waited for instead of restarting there
WAIT_SEG = 30.0
BLANKS = 8               # this many pieces (16 s) in a row that cannot be made: the source is gone, not a bad clip
SCAN = 18                # clips (3 min of Frigate's 10 s ones) whose init segments are compared before a run: ~50 ms on a LAN
# typical bitrate (with sound) announced to the player's ABR, bit/s; hd = Frigate's main stream
BANDWIDTH = {"360": 450_000, "540": 800_000, "720": 1_300_000, "hd": 3_800_000}
SEG_RE = re.compile(r"^seg(\d{5})\.m4s$")
INIT_RE = re.compile(r"^init(\d{5})\.mp4$")


@dataclass(frozen=True)
class Setup:
    """What a decoder is set up with by a clip's init segment."""
    sig: str                 # equal = the clips can be read with one init segment
    w: int = 0
    h: int = 0
    rate: int = 0            # sound, Hz (0 = no sound)


def parse_setup(b: bytes) -> Setup:
    """The codec descriptions (stsd) of an init segment, without the bitrates: those differ in every clip of the same encoder."""
    sig, w, h, rate = hashlib.sha1(), 0, 0, 0
    i = b.find(b"stsd")
    while i >= 4:
        d = bytearray(b[i:i - 4 + int.from_bytes(b[i - 4:i], "big")])
        codec = bytes(d[16:20])   # "stsd", version + flags, count, entry size, entry type
        if codec in (b"avc1", b"avc3", b"hvc1", b"hev1"):
            w, h = int.from_bytes(d[44:46], "big"), int.from_bytes(d[46:48], "big")
        elif codec == b"mp4a":
            rate = int.from_bytes(d[44:46], "big")
        if (j := d.find(b"btrt")) >= 0:
            d[j + 4:j + 16] = bytes(12)
        if (j := d.find(b"esds")) >= 0:   # ES descriptor → decoder config → max / average bitrate
            j += 8
            for skip in (3, 5):   # tag, length (1–4 bytes), then the fields before what is wanted
                j += 1
                while j < len(d) and d[j] & 0x80:
                    j += 1
                j += 1 + skip
            d[j:j + 8] = bytes(len(d[j:j + 8]))
        sig.update(d)
        i = b.find(b"stsd", i + 4)
    return Setup(sig.hexdigest(), w, h, rate)


@dataclass
class Part:
    """A piece of the recording read with one init segment, joined with others in one run."""
    src: str
    skip: float
    length: float            # always known: the silence for a part without sound would go on for ever
    setup: Setup


def join_graph(parts: list[Part], base: Setup) -> tuple[str, str, str]:
    """(filters, video label, sound label): the parts one after another, all in the shape of the session's first run (its init
    segment serves every piece of a level): same frame size (bars if the shape differs), same sound rate, silence if a part has none."""
    f, labels = [], ""
    for i, p in enumerate(parts):
        cut = f"trim=start={p.skip:.3f}:duration={p.length:.3f}"
        # always scaled, to a size fixed beforehand: a clip in which the camera changed its resolution has frames of two sizes, and
        # filters after the scaler do not take a new size (see -reinit_filter in ladder_args)
        w, h = p.setup.w or base.w, p.setup.h or base.h
        k = min(base.w / w, base.h / h) if w and h else 0
        size = f",scale={int(w * k / 2 + 0.01) * 2}:{int(h * k / 2 + 0.01) * 2},pad={base.w}:{base.h}:-1:-1" if k else ""
        f.append(f"[{i}:v:0]{cut},setpts=PTS-STARTPTS,fps={FPS}{size},setsar=1,format=yuv420p[jv{i}]")
        labels += f"[jv{i}]"
        if base.rate:
            f.append((f"[{i}:a:0]a{cut},asetpts=PTS-STARTPTS,aresample={base.rate}:async=1" if p.setup.rate else
                      f"anullsrc=r={base.rate}:cl=mono,atrim=duration={p.length:.3f}")
                     + f",aformat=sample_fmts=fltp:channel_layouts=mono[ja{i}]")
            labels += f"[ja{i}]"
    if len(parts) == 1:
        return ";".join(f), "[jv0]", "[ja0]" if base.rate else ""
    f.append(f"{labels}concat=n={len(parts)}:v=1:a={1 if base.rate else 0}[jv]" + ("[ja]" if base.rate else ""))
    return ";".join(f), "[jv]", "[ja]" if base.rate else ""


def start_at_zero(init: bytes) -> bytes:
    """An init segment made by a run from the middle of the span says "starts at n·2 s" (an empty edit in each track). The player puts
    pieces in place itself and would add that once more (the picture stopped after a step from the original down to a light level):
    only the difference between the tracks is kept, as in a run from the start."""
    d, found, i = bytearray(init), [], init.find(b"elst")
    while i >= 0:
        wide = d[i + 4] == 1   # version, flags, count, then entries: duration, media time (-1 = empty), rate
        size = 8 if wide else 4
        a = i + 12
        if int.from_bytes(d[i + 8:a], "big") and d[a + size:a + 2 * size] == b"\xff" * size:
            found.append((a, size, int.from_bytes(d[a:a + size], "big")))
        else:
            found.append((a, 0, 0))
        i = init.find(b"elst", i + 4)
    low = min((x for _, _, x in found), default=0)
    for a, size, x in found:
        if size:
            d[a:a + size] = (x - low).to_bytes(size, "big")
    return bytes(d)


def shift_time(b: bytes, init: bytes, by: float) -> bytes:
    """A piece with its time in the span: each run counts from 0, and `by` is where it started, s. Left to itself hls.js corrects the
    time only when it is more than 2 s off the playlist's: a run that starts one piece after another one landed 2 s early."""
    def boxes(data: bytes, name: bytes, end: int) -> list[int]:
        out, i = [], data.find(name, 0, end)
        while i >= 0:
            out.append(i)
            i = data.find(name, i + 4, end)
        return out

    # seconds → ticks of each track (tracks and their fragments are in the same order)
    scales = [int.from_bytes(init[i + (24 if init[i + 4] else 16):][:4], "big") for i in boxes(init, b"mdhd", len(init))]
    d = bytearray(b)
    for i, scale in zip(boxes(b, b"tfdt", max(0, b.find(b"mdat"))), scales, strict=False):
        size = 8 if d[i + 4] else 4
        d[i + 8:i + 8 + size] = (int.from_bytes(d[i + 8:i + 8 + size], "big") + round(by * scale)).to_bytes(size, "big")
    return bytes(d)


# superfast: ~25% less CPU than veryfast on HA's 2 cores (the cap keeps the bitrate)
VIDEO = ["-c:v", "libx264", "-preset", "superfast", "-profile:v", "main", "-pix_fmt", "yuv420p", "-bf", "0",
         "-force_key_frames", f"expr:gte(t,n_forced*{SEG_TIME})", "-sc_threshold", "0", "-fps_mode", "cfr", "-threads", "2"]


def out_args(out: str, n: int) -> list[str]:
    """A level's pieces from n on, numbered and time-stamped as in the whole span."""
    return ["-output_ts_offset", str(n * SEG_TIME),
            "-f", "hls", "-hls_time", str(SEG_TIME), "-hls_list_size", "0", "-hls_segment_type", "fmp4",
            "-hls_fmp4_init_filename", "init.mp4", "-start_number", str(n),
            "-hls_segment_filename", os.path.join(out, "seg%05d.m4s"),
            "-hls_flags", "temp_file+independent_segments",
            os.path.join(out, "run.m3u8")]


def blank_args(binary: str, levels: list[str], root: str, n: int, length: float, base: Setup | None) -> list[str]:
    """Piece n without a picture, for a place in the recording that ffmpeg cannot decode: the player goes on over it instead of stopping."""
    b = base or Setup("", 640, 360, 16000)
    args = [binary, "-hide_banner", "-nostdin", "-loglevel", "error", "-f", "lavfi", "-i", f"color=black:s={b.w or 640}x{b.h or 360}:r={FPS}",
            "-f", "lavfi", "-i", f"anullsrc=r={b.rate or 16000}:cl=mono"]
    for level in levels:
        height, crf, kbit = LEVELS[level]
        args += ["-t", f"{length:.3f}", "-map", "0:v", *(["-map", "1:a"] if b.rate else []), "-vf", f"scale=-2:'min({height},ih)'",
                 *VIDEO, "-crf", str(crf), "-maxrate", f"{kbit}k", "-bufsize", f"{kbit * 2}k", "-c:a", "aac", "-b:a", "48k", "-ac", "1",
                 *out_args(os.path.join(root, level), n)]
    return args


def ladder_args(binary: str, src: str, levels: list[str], root: str, n: int, skip: float = 0, burst: bool = False,
                seek_in: float = 0, length: float | None = None, parts: list[Part] | None = None, base: Setup | None = None) -> list[str]:
    """One ffmpeg for all light levels: the recording is fetched and decoded once, split and encoded at each height, so every
    level has the same segments ready at the same time (the player switches quality without waiting for an encoder to start).
    From segment n on; segments numbered and time-stamped as in the whole span. src = a playlist that starts with the
    recording's segment holding n·2 s; skip = seconds from its start to n·2 s (decoded and dropped: an input seek in fMP4 HLS
    breaks ffmpeg's demuxer). length = stop after that many seconds (the encoder of the recording changes there). parts = instead of
    src: pieces with different decoder setups, brought to the shape of base."""
    k, top = len(levels), max(LEVELS[l][0] for l in levels)
    # scaled to the top level and denoised once, then split (denoise per level cost more than all the encoders)
    joined, v_in, a_in = join_graph(parts, base) if parts and base else ("", "", "")
    if joined:
        skip = 0
    graph = (f"{joined};{v_in}" if joined else f"[0:v:0]fps={FPS},") + f"scale=-2:'min({top},ih)',hqdn3d=1.5:1.5:6:6,split={k}" + "".join(f"[s{i}]" for i in range(k)) + ";" + ";".join(
        f"[s{i}]" + ("null" if LEVELS[l][0] == top else f"scale=-2:'min({LEVELS[l][0]},ih)'") + f"[v{i}]" for i, l in enumerate(levels))
    if a_in:
        graph += f";{a_in}asplit={k}" + "".join(f"[a{i}]" for i in range(k))
    args = [
        binary, "-hide_banner", "-nostdin", "-loglevel", "error",
        "-dts_delta_threshold", "1000", "-fflags", "+genpts+igndts",
        # CPU of HA's 2 cores: the light level is a downscale, so the decoder skips its deblocking (≈25% of decoding, invisible at
        # 360–720p), and the input is read at 2× real time (2× playback still keeps up) after a burst (the skipped part + 6 s for a quick start) — before this
        # ffmpeg ran flat out and held both cores at 90% for 15–20 s; now it uses what keeps ahead of the player
        *[a for p, sk in ([(p.src, p.skip) for p in parts] if joined else [(src, skip)]) for a in (
            "-protocol_whitelist", "file,http,https,tcp,tls,crypto", "-rw_timeout", "15000000",
            "-skip_loop_filter", "all", "-flags2", "+fast",
            *(["-readrate", "2", "-readrate_initial_burst", f"{sk + 6:.1f}"] if burst else []),
            *(["-ss", f"{seek_in:.3f}"] if seek_in > 0.01 else []),   # a file source (any media): ffmpeg seeks in it itself
            *(["-reinit_filter", "0"] if joined else []),   # a new frame size inside a clip would build the filters anew: the cut starts over, nothing comes out
            "-i", p)],
        "-filter_complex", graph,
    ]
    for i, level in enumerate(levels):
        _, crf, kbit = LEVELS[level]
        out = os.path.join(root, level)
        args += [
            *(["-ss", f"{skip:.3f}"] if skip > 0.01 else []),
            *(["-t", f"{length:.3f}"] if length is not None else []),
            "-map", f"[v{i}]", *([] if joined and not a_in else ["-map", f"[a{i}]" if a_in else "0:a:0?"]),
            *VIDEO, "-crf", str(crf), "-maxrate", f"{kbit}k", "-bufsize", f"{kbit * 2}k",
            *([] if joined else ["-af", "aresample=async=1"]), "-c:a", "aac", "-b:a", "48k", "-ac", "1",
            *out_args(out, n),
        ]
    return args


@dataclass
class Enc:
    """The session's one encoder (all light levels)."""
    proc: asyncio.subprocess.Process | None = None
    start: int = -1          # first segment of the running ffmpeg
    end: int = 0             # it makes segments below this one
    err: str = ""
    t_run: float = 0.0       # when it started (monotonic) — fast_camera/info "vod" shows how long its first segment took
    first_s: float | None = None
    levels: tuple[str, ...] = ()   # what it encodes: the level being watched and the one below (a step down never waits)

    @property
    def running(self) -> bool:
        return self.proc is not None and self.proc.returncode is None


@dataclass
class Level:
    name: str
    dir: str
    enc: Enc
    hit: float = 0.0         # when the player last asked this level for a segment
    init: bytes | None = None   # the first complete init segment (every restart rewrites init.mp4 in place)

    @property
    def running(self) -> bool:
        return self.enc.running and self.name in self.enc.levels

    @property
    def start(self) -> int:
        return self.enc.start

    ok: set[int] = field(default_factory=set)   # complete segments on disk
    run: dict[int, int] = field(default_factory=dict)   # … → the first segment of the run that made it

    def refresh(self) -> None:
        """ffmpeg rewrites run.m3u8 atomically (temp_file) right after each segment is finished: what it lists is complete.
        (fMP4 segments themselves are written in place: a file on disk can be half-written — the grey frames.)"""
        with contextlib.suppress(OSError):
            with open(os.path.join(self.dir, "run.m3u8"), encoding="utf-8") as f:
                for line in f:
                    if (m := SEG_RE.match(line.strip())) and int(m[1]) < self.enc.end:
                        if int(m[1]) not in self.ok:
                            self.ok.add(int(m[1]))
                            self.run[int(m[1])] = self.enc.start
                        if self.enc.first_s is None and int(m[1]) == self.enc.start:
                            self.enc.first_s = round(time.monotonic() - self.enc.t_run, 2)

    async def arefresh(self) -> None:
        """refresh() off the event loop (a file read there is a blocking call HA warns about)."""
        await asyncio.get_running_loop().run_in_executor(None, self.refresh)

    def made(self) -> int:
        """Highest complete segment of the running ffmpeg, counted from its start (start - 1 if none yet). After arefresh()."""
        n = self.start - 1
        while n + 1 in self.ok:
            n += 1
        return n

    def done(self, n: int) -> bool:
        """After arefresh()."""
        return n in self.ok

    def reset(self, n: int) -> None:
        """A new run from segment n rewrites n, n+1, … in place: forget them (and anything never finished)."""
        self.ok = {i for i in self.ok if i < n}
        with contextlib.suppress(OSError):
            os.remove(os.path.join(self.dir, "run.m3u8"))
        with contextlib.suppress(OSError):
            for f in os.listdir(self.dir):
                if (m := SEG_RE.match(f)) and int(m[1]) not in self.ok:
                    os.remove(os.path.join(self.dir, f))


@dataclass
class VodSession:
    sid: str
    src: str                 # the source: an HLS VOD playlist of the span (Frigate…) or a media file (any HA media-source, a URL)
    hd: list[tuple[float, str]]   # the playlist's segments: (duration, absolute URL); a file: one entry (its length, its URL)
    inits: list[str]         # the init segments the playlist names (none: not fMP4, or a file)
    maps: list[int]          # which of them each segment needs (-1: none)
    disc: set[int]           # segments with a discontinuity before them
    duration: float
    levels: list[str]
    dir: str
    lv: dict[str, Level] = field(default_factory=dict)
    enc: Enc = field(default_factory=Enc)
    file: bool = False       # a single media file: no "hd" level (the card plays the file itself), ffmpeg seeks in it
    asked: int = 0           # last segment the player asked for, on any level
    hit: float = field(default_factory=time.monotonic)
    setups: dict[int, asyncio.Task] = field(default_factory=dict)   # init index → its Setup (being) read
    base: Setup | None = None   # the first run's: every later one makes pieces of the same shape
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    blanks: int = 0          # pieces in a row that could not be made
    tried: set[int] = field(default_factory=set)   # … each of them
    pos: float = 0           # media time (s) the player last asked for, on any level: a new level starts encoding there

    @property
    def segs(self) -> list[float]:
        n = max(1, math.floor(self.duration / SEG_TIME))
        if self.duration - n * SEG_TIME >= 0.3:   # a tail long enough to hold frames of its own
            n += 1
        return [SEG_TIME] * (n - 1) + [round(self.duration - SEG_TIME * (n - 1), 3)]


class Vod:
    def __init__(self, binary: str, max_running: int = 3) -> None:
        self.binary = binary
        self.max_running = max_running
        self.sessions: dict[str, VodSession] = {}
        self._http: aiohttp.ClientSession | None = None
        self._gc: asyncio.Task | None = None
        self._few = asyncio.Semaphore(8)   # init segments read at once
        self._burst: bool | None = None   # ffmpeg ≥ 6.1 (-readrate_initial_burst): input paced to real time

    async def _can_burst(self) -> bool:
        if self._burst is None:
            self._burst = False
            with contextlib.suppress(Exception):
                p = await asyncio.create_subprocess_exec(self.binary, "-hide_banner", "-h", "full", stdin=asyncio.subprocess.DEVNULL,
                                                         stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.DEVNULL)
                out, _ = await asyncio.wait_for(p.communicate(), 15)
                self._burst = b"readrate_initial_burst" in out
        return self._burst

    def http(self) -> aiohttp.ClientSession:
        if self._http is None or self._http.closed:
            self._http = aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=60, sock_connect=10))
        return self._http

    async def _duration(self, src: str) -> float:
        """Length of a media file (ffmpeg's "Duration:" line; ffprobe is not in every HA install)."""
        p = await asyncio.create_subprocess_exec(self.binary, "-hide_banner", "-nostdin", "-rw_timeout", "15000000", "-i", src,
                                                 stdin=asyncio.subprocess.DEVNULL, stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.PIPE)
        _, err = await asyncio.wait_for(p.communicate(), 30)
        m = re.search(rb"Duration: (\d+):(\d+):(\d+(?:\.\d+)?)", err or b"")
        if not m:
            raise ValueError("not a playable media")
        return int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3])

    async def open(self, src: str, levels: list[str], at: float = 0) -> VodSession:
        """src: any recording — an HLS VOD playlist (Frigate's span; read once: its segment list = the original and the length) or a
        media file (an HA media-source item, e.g. a camera's SD-card file: ffmpeg reads it directly; no "hd" level).
        at = where the player will start (s): players ask for the init segment first, and the encoder then starts at that moment, not at the
        start of the span — up to 10 s of video were encoded for nothing before the first picture."""
        async with self.http().get(src) as r:
            r.raise_for_status()
            head = await r.content.read(4096)
            base = str(r.url)
            ctype = r.headers.get("Content-Type", "")
            hls = head.lstrip().startswith(b"#EXTM3U") or "mpegurl" in ctype.lower()
            text = (head + await r.content.read()).decode(errors="replace") if hls else ""
        if not hls:
            dur = await self._duration(src)
            s = await self._new(src, [(dur, src)], [], [-1], set(), dur, [l for l in levels if l in LEVELS], file=True)
            s.pos = at
            return s
        if "#EXT-X-STREAM-INF" in text:   # a master playlist: take its first variant
            uri = next(l for l in text.splitlines() if l and not l.startswith("#"))
            src = urljoin(base, uri)
            async with self.http().get(src) as r:
                r.raise_for_status()
                text = await r.text()
                base = str(r.url)
        segs, inits, maps, disc, init, dur = [], [], [], set(), -1, None
        for line in text.splitlines():
            if line.startswith("#EXTINF:"):
                dur = float(line[8:].split(",")[0])
            elif line.startswith("#EXT-X-MAP:"):
                m = re.search(r'URI="([^"]+)"', line)
                if m and (u := urljoin(base, m[1])) not in inits:
                    inits.append(u)
                init = inits.index(u) if m else -1
            elif line.startswith("#EXT-X-DISCONTINUITY") and not line.startswith("#EXT-X-DISCONTINUITY-"):
                disc.add(len(segs))
            elif line and not line.startswith("#") and dur is not None:
                segs.append((dur, urljoin(base, line)))
                maps.append(init)
                dur = None
        total = sum(d for d, _ in segs)
        if not segs or total < 0.5:
            raise ValueError("no recording in this span")
        s = await self._new(src, segs, inits, maps, disc, total, [l for l in levels if l in LEVELS or l == "hd"])
        s.pos, cum, i = at, 0.0, 0
        while i < len(segs) - 1 and cum + segs[i][0] <= at:
            cum += segs[i][0]
            i += 1
        self._scan(s, i)   # read while the player fetches its playlists
        return s

    async def _new(self, src: str, segs: list[tuple[float, str]], inits: list[str], maps: list[int], disc: set[int], total: float, names: list[str],
                   file: bool = False) -> VodSession:
        if not any(l in LEVELS for l in names):
            raise ValueError("no light level asked")
        sid = secrets.token_urlsafe(18)

        def mk() -> str:   # off the event loop
            root = tempfile.mkdtemp(prefix="fcc-vod-")
            for name in names:
                if name != "hd":
                    os.makedirs(os.path.join(root, name), exist_ok=True)
            return root

        s = VodSession(sid=sid, src=src, hd=segs, inits=inits, maps=maps, disc=disc, duration=total, levels=names, file=file,
                       dir=await asyncio.get_running_loop().run_in_executor(None, mk))
        for name in s.levels:
            if name != "hd":
                s.lv[name] = Level(name, os.path.join(s.dir, name), s.enc)
        self.sessions[sid] = s
        if self._gc is None or self._gc.done():
            self._gc = asyncio.get_running_loop().create_task(self._collect())
        return s

    # ── playlists ──
    def master(self, s: VodSession) -> str:
        out = ["#EXTM3U", "#EXT-X-VERSION:7", "#EXT-X-INDEPENDENT-SEGMENTS"]
        for name in sorted(s.levels, key=lambda l: BANDWIDTH[l]):
            out += [f"#EXT-X-STREAM-INF:BANDWIDTH={BANDWIDTH[name]},NAME=\"{name}\"", f"{name}/index.m3u8"]
        return "\n".join(out) + "\n"

    def level_playlist(self, s: VodSession, name: str) -> str:
        if name == "hd":
            out = ["#EXTM3U", "#EXT-X-VERSION:7", f"#EXT-X-TARGETDURATION:{math.ceil(max(d for d, _ in s.hd))}",
                   "#EXT-X-MEDIA-SEQUENCE:0", "#EXT-X-PLAYLIST-TYPE:VOD", "#EXT-X-INDEPENDENT-SEGMENTS"]
            for i, (d, _) in enumerate(s.hd):
                if i in s.disc:
                    out.append("#EXT-X-DISCONTINUITY")
                if s.maps[i] >= 0 and (i == 0 or s.maps[i] != s.maps[i - 1]):
                    out.append(f'#EXT-X-MAP:URI="init{s.maps[i]:05d}.mp4"')
                out += [f"#EXTINF:{d:.3f},", f"seg{i:05d}.m4s"]
        else:
            out = ["#EXTM3U", "#EXT-X-VERSION:7", f"#EXT-X-TARGETDURATION:{SEG_TIME}", "#EXT-X-MEDIA-SEQUENCE:0",
                   "#EXT-X-PLAYLIST-TYPE:VOD", "#EXT-X-INDEPENDENT-SEGMENTS", '#EXT-X-MAP:URI="init.mp4"']
            for i, d in enumerate(s.segs):
                out += [f"#EXTINF:{d:.3f},", f"seg{i:05d}.m4s"]
        out.append("#EXT-X-ENDLIST")
        return "\n".join(out) + "\n"

    # ── encoding ──
    @staticmethod
    def _pair(s: VodSession, name: str) -> list[str]:
        """Only the level being watched (the user's choice: CPU of the HA host over instant switches); another level starts
        encoding when the player switches to it. While the card prepares a switch (asks the next level ahead of time), the level
        still being watched keeps encoding beside it — then it ends with this run."""
        light = [l for l in s.levels if l != "hd"]
        name = name if name in light else light[-1]
        now = time.monotonic()
        # only a LOWER level keeps going beside it (a step up: it plays until the new one is ready); a step down drops the higher one
        # at once — that pair (360 + 720) held HA's 2 cores at 70–88%
        keep = [l for l in s.enc.levels if l != name and s.enc.running and now - s.lv[l].hit < 6 and LEVELS[l][0] < LEVELS[name][0]]
        return [name] + keep[:1]

    def _scan(self, s: VodSession, i: int) -> list[asyncio.Task | None]:
        """Start reading the init segments of SCAN clips from i on (each once). One init for the whole span: nothing to compare."""
        if len(s.inits) < 2:
            return []

        async def read(url: str) -> Setup | None:
            with contextlib.suppress(aiohttp.ClientError, asyncio.TimeoutError):
                async with self._few, self.http().get(url, timeout=aiohttp.ClientTimeout(total=5)) as r:
                    if r.status == 200:
                        return parse_setup(await r.read())
            return None

        for m in {x for x in s.maps[i:i + SCAN] if x >= 0}:
            if m not in s.setups or (s.setups[m].done() and (s.setups[m].cancelled() or s.setups[m].result() is None)):   # a failed one is asked again
                s.setups[m] = asyncio.get_running_loop().create_task(read(s.inits[m]))
        return [s.setups.get(m) for m in s.maps[i:i + SCAN]]

    async def _same(self, s: VodSession, i: int) -> tuple[list[Setup | None], int, bool]:
        """(setups of the clips from i on, how many of them share the first one's, whether another follows them). An init that
        could not be read counts as unchanged."""
        tasks = self._scan(s, i)
        if not tasks:
            return [], len(s.hd) - i, False
        got = [await asyncio.shield(t) if t else None for t in tasks]
        first = next((x for x in got if x), None)
        for k, x in enumerate(got):
            if x and first and x.sig != first.sig:
                return got, k, True
        return got, len(got), False

    async def _run(self, s: VodSession, n: int, name: str, blank: bool = False) -> None:
        if not any(l != "hd" for l in s.levels):
            return
        t0, cum, i = n * SEG_TIME, 0.0, 0   # the recording's segment that holds n·2 s
        while i < len(s.hd) - 1 and cum + s.hd[i][0] <= t0:
            cum += s.hd[i][0]
            i += 1
        total, end, length, parts = len(s.segs), len(s.segs), None, None
        got, same, change = await self._same(s, i)
        setup = next((x for x in got if x), None)
        if s.base is None:
            s.base = setup
        last = i + same   # this run's clips: i … last - 1
        if last < len(s.hd):
            edge = cum + sum(d for d, _ in s.hd[i:last])
            end = min(total, int((edge + 0.001) // SEG_TIME))
            if end > n:
                length = (end - n) * SEG_TIME
        else:
            edge = s.duration
        if end <= n and last < len(s.hd):   # the change is inside this very piece: join it from both sides
            end, length, parts = n + 1, s.segs[n], []
            at, j, stop = cum, i, min(t0 + s.segs[n], s.duration)
            while j < len(s.hd) and at < stop - 0.001:
                a, b = max(at, t0), min(at + s.hd[j][0], stop)
                parts.append(Part(await self._list(s, n, j, j + 1), a - at, b - a, (await self._same(s, j))[0][0] or setup))
                at += s.hd[j][0]
                j += 1
        elif setup and s.base and setup.sig != s.base.sig:
            parts = [Part(await self._list(s, n, i, last), t0 - cum, length or edge - t0, setup)]
        names = self._pair(s, name)   # before the running one is stopped (it may stay in the set)
        await self._stop(s.enc)
        if blank:
            end, parts = n + 1, None
        for lv in s.lv.values():   # what it still finished belongs to it, not to the next run
            await lv.arefresh()
        running = sorted((x for x in self.sessions.values() if x.enc.running), key=lambda x: x.hit)
        for old in running[: max(0, len(running) - self.max_running + 1)]:
            await self._stop(old.enc)
        if s.file:   # a file: ffmpeg seeks in it (no segment list to cut)
            src, cum = s.src, t0
        else:
            src = parts[0].src if parts else await self._list(s, n, i, last)
        for x in names:
            await asyncio.get_running_loop().run_in_executor(None, s.lv[x].reset, n)
        enc = s.enc
        enc.start, enc.end, enc.err, enc.levels, s.asked = n, end, "", tuple(names), max(s.asked, n)
        enc.t_run, enc.first_s = time.monotonic(), None
        args = (blank_args(self.binary, names, s.dir, n, s.segs[n], s.base) if blank else
                ladder_args(self.binary, src, names, s.dir, n, t0 - cum, await self._can_burst(),
                            seek_in=t0 if s.file else 0, length=length, parts=parts, base=s.base))
        enc.proc = await asyncio.create_subprocess_exec(*args,
                                                        stdin=asyncio.subprocess.DEVNULL, stdout=asyncio.subprocess.DEVNULL,
                                                        stderr=asyncio.subprocess.PIPE, preexec_fn=_low)
        proc = enc.proc

        async def wait() -> None:
            _, err = await proc.communicate()
            if proc.returncode and proc.returncode > 0 and enc.proc is proc:
                enc.err = (err or b"").decode(errors="replace").strip()[-400:] or f"ffmpeg exit {proc.returncode}"
                _LOGGER.warning("ffmpeg from segment %s: %s", n, enc.err)

        asyncio.get_running_loop().create_task(wait())
        _LOGGER.debug("vod %s %s from segment %s", s.sid[:6], "/".join(names), n)

    async def _list(self, s: VodSession, n: int, i: int, last: int) -> str:
        """A playlist for ffmpeg: the recording's segments i … last - 1, all read with the init segment of the first."""
        src = os.path.join(s.dir, f"src{n:05d}-{i}.m3u8")
        lines = ["#EXTM3U", "#EXT-X-VERSION:7", f"#EXT-X-TARGETDURATION:{math.ceil(max(d for d, _ in s.hd))}", "#EXT-X-PLAYLIST-TYPE:VOD"]
        if s.maps[i] >= 0:
            lines.append(f'#EXT-X-MAP:URI="{s.inits[s.maps[i]]}"')
        for d, u in s.hd[i:last]:
            lines += [f"#EXTINF:{d:.3f},", u]
        await asyncio.get_running_loop().run_in_executor(None, _write, src, "\n".join(lines + ["#EXT-X-ENDLIST"]) + "\n")
        return src

    async def _stop(self, enc: Enc) -> None:
        if enc.running:
            with contextlib.suppress(ProcessLookupError):
                enc.proc.kill()
            with contextlib.suppress(asyncio.TimeoutError, Exception):
                await asyncio.wait_for(enc.proc.wait(), 5)

    async def _segment(self, s: VodSession, lv: Level, n: int) -> str:
        path = os.path.join(lv.dir, f"seg{n:05d}.m4s")
        lv.hit = time.monotonic()
        s.asked, s.pos = n, n * SEG_TIME
        await lv.arefresh()
        if lv.done(n):
            return path
        async with s.lock:   # one start at a time: a second request finds what the first one started
            await lv.arefresh()
            if not lv.done(n) and not (lv.running and lv.start <= n <= lv.made() + SOON and n < s.enc.end):
                await self._run(s, n, lv.name)
        t0 = time.monotonic()
        while not lv.done(n):   # a half-written segment is never served (that was the grey frames)
            if not lv.running:   # ffmpeg ended: at the end of the span, or failed (or is being started again: that holds the lock)
                async with s.lock:
                    await lv.arefresh()
                if lv.running:
                    continue
                if lv.done(n):
                    break
                if await self._over(s, lv, n):
                    continue
                raise web.HTTPNotFound(text=s.enc.err or "segment not made")
            if time.monotonic() - t0 > WAIT_SEG:
                raise web.HTTPGatewayTimeout()
            await asyncio.sleep(0.05)
            s.hit = time.monotonic()
            await lv.arefresh()
        if n not in s.tried:
            s.blanks = 0
        return path

    async def _over(self, s: VodSession, lv: Level, n: int) -> bool:
        """The run ended by itself without piece n (a damaged clip, or one in which the camera changed its resolution): start again from
        n, and if n itself cannot be made, make it blank — one bad clip must not stop the rest. False: give up (the source is gone)."""
        async with s.lock:
            p = s.enc.proc
            if lv.running or lv.done(n) or p is None or s.base is None or p.returncode == -9 or not 0 <= s.enc.start <= n:
                return lv.running or lv.done(n)   # killed: another request took the encoder
            blank = s.enc.start == n
            if blank and (s.blanks >= BLANKS or n in s.tried):
                return False
            if blank:
                s.blanks += 1
                s.tried.add(n)
            await self._run(s, n, lv.name, blank)
            return True

    async def _init(self, s: VodSession, lv: Level) -> bytes:
        if lv.init:
            return lv.init
        path, pl = os.path.join(lv.dir, "init.mp4"), os.path.join(lv.dir, "run.m3u8")
        ex = lambda x: asyncio.get_running_loop().run_in_executor(None, os.path.exists, x)  # noqa: E731 — file checks off the event loop
        async with s.lock:
            if not await ex(path) and not lv.running:
                await self._run(s, min(int(s.pos // SEG_TIME), len(s.segs) - 1), lv.name)
        t0 = time.monotonic()
        while not (await ex(path) and await ex(pl)):   # written in place too: complete once the first segment is listed
            if not lv.running and not await ex(pl):
                async with s.lock:   # being started again?
                    pass
                if lv.running or await ex(pl) or await self._over(s, lv, s.enc.start):
                    continue
                raise web.HTTPNotFound(text=s.enc.err or "no init")
            if time.monotonic() - t0 > WAIT_SEG:
                raise web.HTTPGatewayTimeout()
            await asyncio.sleep(0.05)
        data = start_at_zero(await asyncio.get_running_loop().run_in_executor(None, _read, path))
        if data:
            lv.init = data
        return data

    async def _follow(self, s: VodSession) -> None:
        """The player is on HD: nothing light is encoded (only what is watched); its position is kept for a step down."""
        n = min(int(s.pos // SEG_TIME), len(s.segs) - 1)
        s.asked = n
        await self._stop(s.enc)

    # ── HTTP ──
    async def serve(self, request: web.Request, sid: str, path: str) -> web.StreamResponse:
        s = self.sessions.get(sid)
        if s is None:
            raise web.HTTPNotFound()
        s.hit = time.monotonic()
        hdr = {"Cache-Control": "no-store", "Access-Control-Allow-Origin": "*"}
        if path == "master.m3u8":
            return web.Response(text=self.master(s), content_type="application/vnd.apple.mpegurl", headers=hdr)
        name, _, file = path.partition("/")
        if name not in s.levels:
            raise web.HTTPNotFound()
        if file == "index.m3u8":
            return web.Response(text=self.level_playlist(s, name), content_type="application/vnd.apple.mpegurl", headers=hdr)
        hdr["Cache-Control"] = "max-age=3600"
        if name == "hd":
            return await self._proxy(request, s, file, hdr)
        lv = s.lv[name]
        if file == "init.mp4":
            return web.Response(body=await self._init(s, lv), content_type="video/mp4", headers=hdr)
        if m := SEG_RE.match(file):
            n = int(m[1])
            if n >= len(s.segs):
                raise web.HTTPNotFound()
            p = await self._segment(s, lv, n)
        else:
            raise web.HTTPNotFound()
        data = await asyncio.get_running_loop().run_in_executor(None, _read, p)
        if first := lv.run.get(n):
            data = shift_time(data, await self._init(s, lv), first * SEG_TIME)
        return web.Response(body=data, content_type="video/mp4", headers=hdr)

    async def _proxy(self, request: web.Request, s: VodSession, file: str, hdr: dict) -> web.StreamResponse:
        if (m := INIT_RE.match(file)) and int(m[1]) < len(s.inits):
            url = s.inits[int(m[1])]
        elif m := SEG_RE.match(file):
            i = int(m[1])
            if i >= len(s.hd):
                raise web.HTTPNotFound()
            url = s.hd[i][1]
            s.pos = sum(d for d, _ in s.hd[:i])
            await self._follow(s)
        else:
            raise web.HTTPNotFound()
        async with self.http().get(url) as r:
            if r.status != 200:
                raise web.HTTPBadGateway()
            resp = web.StreamResponse(headers={**hdr, "Content-Type": r.headers.get("Content-Type", "video/mp4")})
            if r.content_length:
                resp.content_length = r.content_length
            await resp.prepare(request)
            async for chunk in r.content.iter_chunked(65536):
                await resp.write(chunk)
            await resp.write_eof()
            return resp

    # ── housekeeping ──
    async def stop(self, sid: str) -> None:
        s = self.sessions.pop(sid, None)
        if s:
            for t in s.setups.values():
                t.cancel()
            await self._stop(s.enc)
            await asyncio.get_running_loop().run_in_executor(None, shutil.rmtree, s.dir, True)

    def diag(self) -> list[dict]:
        """What each session's encoder does (fast_camera/info): levels, from which segment, how long its first segment took."""
        now = time.monotonic()
        return [{"sid": x.sid[:6], "levels": list(x.enc.levels), "running": x.enc.running, "from": x.enc.start,
                 "first_s": x.enc.first_s, "age_s": round(now - x.enc.t_run, 1) if x.enc.t_run else None,
                 "made": {k: lv.made() for k, lv in x.lv.items() if lv.running}, "err": x.enc.err[-200:]} for x in self.sessions.values()]

    async def stop_all(self) -> None:
        for sid in list(self.sessions):
            await self.stop(sid)
        if self._gc:
            self._gc.cancel()
        if self._http:
            await self._http.close()

    async def _collect(self) -> None:
        while self.sessions:
            await asyncio.sleep(2)
            now = time.monotonic()
            for s in list(self.sessions.values()):
                if now - s.hit > 120:
                    await self.stop(s.sid)
                    continue
                lv = s.lv.get(s.enc.levels[0]) if s.enc.levels else None   # far enough ahead of the player (or the player is gone)
                if lv and lv.running:
                    await lv.arefresh()
                if lv and lv.running and (lv.made() - s.asked > AHEAD_STOP or now - s.hit > 30):
                    await self._stop(s.enc)


def _low() -> None:
    """ffmpeg below Home Assistant itself: encoding ahead never makes HA (or another viewer's request) wait for the CPU."""
    with contextlib.suppress(OSError):
        os.nice(10)


def _read(path: str) -> bytes:
    with open(path, "rb") as f:
        return f.read()


def _write(path: str, text: str) -> None:
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
