"""Light recording stream: ffmpeg re-encodes a recorder's HLS recording to a small HLS stream on the fly.

Plain asyncio + aiohttp (no Home Assistant imports), so it can be tested on its own.
The card asks for a stream over the WebSocket API (authenticated), gets an unguessable stream id and plays
/api/fast_camera/tc/<id>/index.m3u8 with hls.js / the built-in player. ffmpeg writes 2 s fMP4 segments into a temp folder;
the playlist is an EVENT playlist that grows until ffmpeg is done (then #EXT-X-ENDLIST). A request for a segment that is
not written yet waits for it. A stream nobody asks for any more is stopped and its files deleted.

A live camera can also be passed on as it is (level "copy", copy_args): for players that know HLS only — the Home Assistant app
on macOS has neither MediaSource nor WebRTC. Home Assistant's own HLS answers after the first whole segment (6 s and more)
and stops 30 s after the last viewer, so a camera nobody had just watched took 10–12 s to show; this one takes about 2 s.
"""

from __future__ import annotations

import asyncio
import contextlib
import logging
import os
import re
import secrets
import shutil
import tempfile
import time
from dataclasses import dataclass, field

from aiohttp import web

from .const import COPY, COPY_LIST, COPY_SEG, COPY_START, COPY_STUCK, FPS, IDLE_DROP, IDLE_KILL, LEVELS, MAX_COPY, MAX_LIVE, MAX_RUNNING, SEG_TIME

_LOGGER = logging.getLogger(__name__)

NAME_RE = re.compile(r"^(index\.m3u8|init\.mp4|seg\d{5}\.m4s)$")
WAIT_PLAYLIST = 20.0     # s: first segment (source download + encode of 2 s)
WAIT_SEGMENT = 30.0      # s: a segment ahead of the encoder


def input_args(src: str, seek: float = 0) -> list[str]:
    """Input options: a recording over HTTP (Frigate VOD playlist, an HA media file — seek s into it) or a live RTSP camera."""
    if src.startswith(("rtsp://", "rtsps://")):
        return ["-rtsp_transport", "tcp", "-timeout", "10000000", "-i", src]
    return [*(["-ss", f"{seek:.2f}"] if seek > 0.05 else []), "-rw_timeout", "15000000", "-i", src]


def ffmpeg_args(binary: str, src: str, level: str, out: str, seek: float = 0, live: bool = False) -> list[str]:
    """ffmpeg command: src → out/index.m3u8 + init.mp4 + seg00000.m4s… (a recording: an EVENT playlist that grows to its end;
    live: a sliding window of 6 segments)"""
    height, crf, kbit = LEVELS[level]
    hls = (["-hls_list_size", "6", "-hls_flags", "delete_segments+temp_file+independent_segments"] if live else
           ["-hls_list_size", "0", "-hls_playlist_type", "event", "-hls_flags", "temp_file+independent_segments"])
    return [
        binary, "-hide_banner", "-nostdin", "-loglevel", "error",
        "-dts_delta_threshold", "1000", "-fflags", "+genpts+igndts",   # Frigate's VOD has non-monotonic dts; sound: joins looked like 10 s jumps
        "-skip_loop_filter", "all", "-flags2", "+fast",   # a downscale: no deblocking in the decoder (≈25% of decoding, invisible here)
        *input_args(src, seek),
        "-map", "0:v:0", "-map", "0:a:0?",
        # light denoise after scaling: camera noise (night, snow) otherwise eats the bits and shows as crawling blocks
        "-vf", f"fps={FPS},scale=-2:'min({height},ih)',hqdn3d=1.5:1.5:6:6",
        "-c:v", "libx264", "-preset", "superfast", "-profile:v", "main", "-pix_fmt", "yuv420p",
        "-bf", "0",   # no B-frames (the cameras send none): a player joining a segment or a piece never waits on a later frame — no grey / green smear
        "-crf", str(crf), "-maxrate", f"{kbit}k", "-bufsize", f"{kbit * 2}k",
        "-force_key_frames", f"expr:gte(t,n_forced*{SEG_TIME})", "-sc_threshold", "0",
        "-fps_mode", "cfr", "-threads", "2",   # even frame times: passed-through Frigate times put a ~0-length frame after each key frame → grey in Chrome
        "-af", "aresample=async=1", "-c:a", "aac", "-b:a", "48k", "-ac", "1",
        "-f", "hls", "-hls_time", str(SEG_TIME), *hls, "-hls_segment_type", "fmp4",
        "-hls_fmp4_init_filename", "init.mp4",
        "-hls_segment_filename", os.path.join(out, "seg%05d.m4s"),
        os.path.join(out, "index.m3u8"),
    ]


def copy_args(binary: str, src: str, out: str) -> list[str]:
    """ffmpeg command for a live camera as it is: src → out/index.m3u8 + init.mp4 + pieces of COPY_SEG s, picture untouched
    (almost no CPU), sound to AAC (cameras also send G.711, which HLS players don't take)."""
    return [
        binary, "-hide_banner", "-nostdin", "-loglevel", "error",
        "-fpsprobesize", "0",   # don't watch 20 frames to guess the frame rate first: 1–2 s
        *input_args(src),
        "-map", "0:v:0", "-map", "0:a:0?", "-c:v", "copy", "-af", "aresample=async=1", "-c:a", "aac", "-b:a", "48k", "-ac", "1",
        "-max_interleave_delta", "1000000",   # a sound track that stays silent holds the picture back for 1 s, not 10
        "-f", "hls", "-hls_time", str(COPY_SEG), "-hls_list_size", str(COPY_LIST), "-hls_delete_threshold", "10",
        "-hls_flags", "split_by_time+delete_segments+omit_endlist+temp_file", "-hls_segment_type", "fmp4",
        "-hls_fmp4_init_filename", "init.mp4",
        "-hls_segment_filename", os.path.join(out, "seg%05d.m4s"),
        os.path.join(out, "index.m3u8"),
    ]


async def grab_frame(binary: str, src: str, height: int = 540, timeout: float = 15, seek: float = 0) -> bytes:
    """One JPEG of the first frame of src (a Frigate recording cut at the moment asked starts at the key frame there; a file: seek s in)."""
    proc = await asyncio.create_subprocess_exec(
        binary, "-hide_banner", "-nostdin", "-loglevel", "error", *input_args(src, seek),
        "-map", "0:v:0", "-frames:v", "1", "-vf", f"scale=-2:'min({height},ih)'", "-q:v", "6", "-f", "image2", "-c:v", "mjpeg", "pipe:1",
        stdin=asyncio.subprocess.DEVNULL, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE)
    try:
        out, err = await asyncio.wait_for(proc.communicate(), timeout)
    except asyncio.TimeoutError:
        with contextlib.suppress(ProcessLookupError):
            proc.kill()
        raise
    if not out:
        raise RuntimeError((err or b"").decode(errors="replace").strip()[-300:] or "no frame")
    return out


@dataclass
class Stream:
    sid: str
    src: str
    level: str
    dir: str
    live: bool = False
    created: float = field(default_factory=time.monotonic)
    hit: float = field(default_factory=time.monotonic)
    proc: asyncio.subprocess.Process | None = None
    done: asyncio.Event = field(default_factory=asyncio.Event)
    err: str = ""

    @property
    def running(self) -> bool:
        return self.proc is not None and self.proc.returncode is None


class Transcoder:
    """Streams being encoded / served."""

    def diag(self) -> list[dict]:
        """Running streams for fast_camera/info (no source: it can hold a camera's password)."""
        now = time.monotonic()
        return [{"sid": x.sid[:6], "level": x.level, "live": x.live, "running": x.running, "age_s": round(now - x.created, 1),
                 "idle_s": round(now - x.hit, 1)} for x in self.streams.values()]

    def __init__(self, binary: str = "ffmpeg") -> None:
        self.binary = binary
        self.streams: dict[str, Stream] = {}
        self._gc: asyncio.Task | None = None
        self._lock = asyncio.Lock()

    async def copy(self, src: str) -> Stream:
        """A live camera as it is. One ffmpeg per source for all its viewers; it goes on for IDLE_DROP s after the last one left,
        so whoever comes back soon has the picture at once."""
        async with self._lock:   # two tiles of one camera ask in the same moment
            copies = sorted((s for s in self.streams.values() if s.level == COPY and s.running), key=lambda s: s.hit)
            if st := next((s for s in copies if s.src == src), None):
                if not await asyncio.get_running_loop().run_in_executor(None, _stuck, st):
                    st.hit = time.monotonic()
                    return st
                copies.remove(st)   # still connected, but nothing comes from the camera any more: a new connection
                await self.stop(st.sid)
            if len(copies) >= MAX_COPY:
                if time.monotonic() - copies[0].hit < 10:   # someone watches each of them
                    raise RuntimeError("busy: too many live streams")
                await self.stop(copies[0].sid)
            return await self._open(src, COPY, live=True)

    async def start(self, src: str, level: str, seek: float = 0, live: bool = False) -> Stream:
        if level not in LEVELS:
            raise ValueError(f"unknown level {level}")
        if live and sum(1 for s in self.streams.values() if s.live and s.running and s.level != COPY) >= MAX_LIVE:
            raise RuntimeError("busy: too many live light streams")   # the card falls back to the camera's own stream
        running = sorted((s for s in self.streams.values() if s.running and not s.live), key=lambda s: s.hit)
        for old in running[: max(0, len(running) - MAX_RUNNING + 1)]:   # oldest first: a seek leaves the previous stream behind
            await self._kill(old)
        return await self._open(src, level, seek, live)

    async def _open(self, src: str, level: str, seek: float = 0, live: bool = False) -> Stream:
        sid, copy = secrets.token_urlsafe(18), level == COPY
        st = Stream(sid=sid, src=src, level=level, live=live, dir=await asyncio.get_running_loop().run_in_executor(None, _folder, copy))
        self.streams[sid] = st
        args = copy_args(self.binary, src, st.dir) if copy else ffmpeg_args(self.binary, src, level, st.dir, seek, live)
        st.proc = await asyncio.create_subprocess_exec(*args, preexec_fn=None if copy else _low, stdin=asyncio.subprocess.DEVNULL,
                                                       stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.PIPE)
        asyncio.get_running_loop().create_task(self._wait(st))
        if self._gc is None or self._gc.done():
            self._gc = asyncio.get_running_loop().create_task(self._collect())
        _LOGGER.debug("stream %s: %s @ %s", sid[:6], _safe(src.split("?")[0]), level)
        return st

    async def _wait(self, st: Stream) -> None:
        assert st.proc is not None
        _, err = await st.proc.communicate()
        if st.proc.returncode not in (0, None) and not st.err:
            st.err = _safe((err or b"").decode(errors="replace")).strip()[-500:] or f"ffmpeg exit {st.proc.returncode}"
            if st.proc.returncode > 0:
                _LOGGER.warning("ffmpeg failed for %s: %s", _safe(st.src), st.err)
        st.done.set()

    async def _kill(self, st: Stream) -> None:
        if st.running:
            st.err = st.err or "stopped"
            with contextlib.suppress(ProcessLookupError):
                st.proc.kill()
            with contextlib.suppress(asyncio.TimeoutError):
                await asyncio.wait_for(st.done.wait(), 5)

    async def stop(self, sid: str) -> None:
        st = self.streams.pop(sid, None)
        if st:
            await self._kill(st)
            await asyncio.get_running_loop().run_in_executor(None, shutil.rmtree, st.dir, True)

    async def stop_all(self) -> None:
        for sid in list(self.streams):
            await self.stop(sid)
        if self._gc:
            self._gc.cancel()

    async def _collect(self) -> None:
        while self.streams:
            await asyncio.sleep(10)
            now = time.monotonic()
            for st in list(self.streams.values()):
                if now - st.hit > IDLE_DROP:
                    await self.stop(st.sid)
                elif st.running and st.level != COPY and now - st.hit > IDLE_KILL:
                    await self._kill(st)

    async def serve(self, sid: str, name: str) -> web.StreamResponse:
        st = self.streams.get(sid)
        if st is None or not NAME_RE.match(name):
            raise web.HTTPNotFound()
        if st.live:
            return _answer(name, await self._live(st, name))
        st.hit = time.monotonic()
        path = os.path.join(st.dir, name)
        limit = WAIT_PLAYLIST if name == "index.m3u8" else WAIT_SEGMENT
        t0 = time.monotonic()
        m = re.match(r"seg(\d{5})\.m4s$", name)
        nxt = os.path.join(st.dir, f"seg{int(m[1]) + 1:05d}.m4s") if m else None
        # ffmpeg writes fMP4 segments in place: one is complete once the next exists or ffmpeg has ended (a half-written one = grey frames)
        ex = lambda x: asyncio.get_running_loop().run_in_executor(None, os.path.exists, x)  # noqa: E731 — file checks off the event loop

        async def ready() -> bool:
            return await ex(path) and (nxt is None or st.done.is_set() or await ex(nxt))

        while not await ready():   # not written yet: wait for the encoder (it runs several times faster than real time)
            if st.done.is_set() or time.monotonic() - t0 > limit:
                if not await ex(path):
                    raise web.HTTPNotFound(text=st.err or "no such segment")
                break
            await asyncio.sleep(0.1)
            st.hit = time.monotonic()
        return _answer(name, await asyncio.get_running_loop().run_in_executor(None, _read, path))   # no blocking file I/O in HA's event loop

    async def _live(self, st: Stream, name: str) -> bytes:
        """A file of a live stream. The playlist: once it has enough pieces for the player to start. A piece: as soon as the playlist
        names it — ffmpeg does that after closing the file, so it is whole (no waiting for the next one)."""
        loop, t0 = asyncio.get_running_loop(), time.monotonic()
        need, m = COPY_START if st.level == COPY else 1, re.match(r"seg(\d{5})\.m4s$", name)
        while True:
            if st.done.is_set():   # the camera is gone: an error, not an old playlist — the card starts again at once
                raise web.HTTPNotFound(text="the stream has ended")
            st.hit = time.monotonic()
            index = await loop.run_in_executor(None, _read_if, os.path.join(st.dir, "index.m3u8"))
            segs = re.findall(rb"^seg(\d{5})\.m4s", index or b"", re.M)
            if name == "index.m3u8" and len(segs) >= need:
                if st.level == COPY and await loop.run_in_executor(None, _stuck, st):   # not the last seconds before the camera fell silent as if they were live
                    raise web.HTTPNotFound(text="nothing new from the camera")
                return index.replace(b"TARGETDURATION:0\n", b"TARGETDURATION:1\n")   # ffmpeg rounds 0.5 s to 0
            if segs and (name == "init.mp4" or m and int(m[1]) <= int(segs[-1])):
                data = await loop.run_in_executor(None, _read_if, os.path.join(st.dir, name))
                if data is None:   # left the playlist long ago
                    raise web.HTTPNotFound(text="no such segment")
                return data.replace(b"hev1", b"hvc1", 1) if name == "init.mp4" else data   # H.265: Apple's player takes it under this name only
            if time.monotonic() - t0 > WAIT_PLAYLIST:
                raise web.HTTPNotFound(text="no picture from the camera")
            await asyncio.sleep(0.05)


def _safe(text: str) -> str:
    """No camera password in the log (ffmpeg's own messages repeat the address)."""
    return re.sub(r"//[^/@\s]*@", "//***@", text)


def _answer(name: str, data: bytes) -> web.Response:
    return web.Response(body=data, content_type="application/vnd.apple.mpegurl" if name == "index.m3u8" else "video/mp4",
                        headers={"Cache-Control": "no-store", "Access-Control-Allow-Origin": "*"})


def _read(path: str) -> bytes:
    with open(path, "rb") as f:
        return f.read()


def _read_if(path: str) -> bytes | None:
    try:
        return _read(path)
    except OSError:
        return None


def _stuck(st: Stream) -> bool:
    """No new piece for COPY_STUCK s (ffmpeg writes the playlist anew with each one). ffmpeg itself waits 10 s for a silent camera."""
    try:
        return time.time() - os.stat(os.path.join(st.dir, "index.m3u8")).st_mtime > COPY_STUCK
    except OSError:   # none yet: it is just starting
        return False


def _folder(ram: bool) -> str:
    """A folder for a stream's files. ram: live pieces are written all the time and deleted seconds later — to memory when it has room,
    not to the disk (often an SD card)."""
    if ram:
        with contextlib.suppress(OSError, AttributeError):
            fs = os.statvfs("/dev/shm")
            if fs.f_bavail * fs.f_frsize > 32 << 20:
                return tempfile.mkdtemp("", "fcc-tc-", "/dev/shm")
    return tempfile.mkdtemp("", "fcc-tc-")


def _low() -> None:
    """ffmpeg below Home Assistant itself (encoding never makes HA wait for the CPU)."""
    with contextlib.suppress(OSError):
        os.nice(10)
