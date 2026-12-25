"""Recordings through vod.py with a real ffmpeg: a camera whose encoder changed inside the span, and one media file.
pip install pytest aiohttp; pytest tests/vod   (needs ffmpeg with libx264, FFMPEG = another one for vod.py; no Home Assistant)

The picture is the second it was taken at, in 8 black / white columns (bits), so a decoded frame tells its own time."""
import asyncio, importlib, os, pathlib, re, subprocess, sys, types

import pytest
from aiohttp import web

ROOT = pathlib.Path(__file__).parents[2] / "custom_components" / "fast_camera"
sys.modules.setdefault("fc", types.ModuleType("fc")).__path__ = [str(ROOT)]
vod = importlib.import_module("fc.vod")

CLIP = 5   # s
SOUND = ["-f", "lavfi", "-i", "sine=r=16000"]
GROUPS = [   # (size, x264 options, sound): an encoder's clips; 3 clips each
    ("320x240", ["-profile:v", "high", "-refs", "3"], True),
    ("320x240", ["-profile:v", "main", "-x264-params", "ref=1:8x8dct=0:weightp=0"], True),
    ("320x180", ["-profile:v", "baseline"], False),
]


def ff(*args, data=None):
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", *args], input=data, capture_output=True, check=False)
    return r.stdout, r.stderr.decode()


def picture(size, start):
    return ["-f", "lavfi", "-i", f"color=black:s={size}:r=10,format=gray,geq=lum='16+219*mod(floor(floor(T+{start}+0.001)/pow(2\\,floor(X/40)))\\,2)',format=yuv420p"]


@pytest.fixture(scope="module")
def media(tmp_path_factory):
    d = tmp_path_factory.mktemp("media")
    for g, (size, opts, sound) in enumerate(GROUPS):
        out = d / str(g)
        out.mkdir()
        err = ff(*picture(size, g * 15), *(SOUND if sound else []), "-t", "15", "-c:v", "libx264", *opts, "-bf", "0", "-c:a", "aac",
                 "-force_key_frames", f"expr:gte(t,n_forced*{CLIP})", "-f", "hls", "-hls_time", str(CLIP), "-hls_list_size", "0",
                 "-hls_segment_type", "fmp4", "-hls_segment_filename", str(out / "%d.m4s"), str(out / "x.m3u8"))[1]
        assert not err
    # a clip in which the camera changed its resolution (both sizes under one header), 10–15 s, and one that cannot be decoded at all
    ts = b""
    for size, start, secs in (("320x240", 10, 2), ("320x180", 12, 3)):
        assert not ff(*picture(size, start), "-t", str(secs), "-c:v", "libx264", "-bf", "0", "-g", "10", "-output_ts_offset", str(start), str(d / "p.ts"))[1]
        ts += (d / "p.ts").read_bytes()
    (d / "m").mkdir()
    err = ff("-f", "mpegts", "-i", "-", *SOUND, "-map", "0:v", "-map", "1:a", "-t", "5", "-c:v", "copy", "-c:a", "aac", "-f", "hls", "-hls_time", "9", "-hls_segment_type", "fmp4",
       "-hls_segment_filename", str(d / "m" / "%d.m4s"), str(d / "m" / "x.m3u8"), data=ts)[1]
    assert (d / "m" / "0.m4s").stat().st_size > 1000, err
    (d / "b").mkdir()
    (d / "b" / "init.mp4").write_bytes((d / "1" / "init.mp4").read_bytes())
    (d / "b" / "0.m4s").write_bytes(b"\0" * 5000)
    assert not ff(*picture("320x240", 0), *SOUND, "-t", "21", "-c:v", "libx264", "-c:a", "aac", str(d / "file.mp4"))[1]
    return d


def playlist(clips, each):
    out = ["#EXTM3U", "#EXT-X-VERSION:7", "#EXT-X-TARGETDURATION:5"]
    if not each:
        out.append('#EXT-X-MAP:URI="0/init.mp4"')
    for i in range(clips):
        if each:
            out += (["#EXT-X-DISCONTINUITY"] if i else []) + [f'#EXT-X-MAP:URI="{i // 3}/init.mp4?c={i}"']   # as Frigate: another address for each clip
        out += [f"#EXTINF:{CLIP}.000,", f"{i // 3}/{i % 3}.m4s"]
    return "\n".join([*out, "#EXT-X-ENDLIST"])


def special(kind):
    """0–10 s one encoder, 10–15 s the odd clip, 15–30 s the next encoder."""
    out = ["#EXTM3U", "#EXT-X-VERSION:7", "#EXT-X-TARGETDURATION:5"]
    for i, c in enumerate(["0/0", "0/1", f"{kind}/0", "1/0", "1/1", "1/2"]):
        out += ["#EXT-X-DISCONTINUITY", f'#EXT-X-MAP:URI="{c[0]}/init.mp4?c={i}"', f"#EXTINF:{CLIP}.000,", f"{c}.m4s"]
    return "\n".join([*out, "#EXT-X-ENDLIST"])


def with_server(media, body):
    async def run():
        app = web.Application()
        app.router.add_get("/{name}.m3u8", playlists)
        app.router.add_static("/", media)
        runner = web.AppRunner(app)
        await runner.setup()
        site = web.TCPSite(runner, "127.0.0.1", 0)
        await site.start()
        v = vod.Vod(os.environ.get("FFMPEG", "ffmpeg"))
        try:
            await body(v, f"http://127.0.0.1:{site._server.sockets[0].getsockname()[1]}")
        finally:
            await v.stop_all()
            await runner.cleanup()

    async def playlists(request):
        name = request.match_info["name"]
        if name in ("m", "b"):
            return web.Response(text=special(name), content_type="application/vnd.apple.mpegurl")
        each = name == "each"
        return web.Response(text=playlist(9 if each else 3, each), content_type="application/vnd.apple.mpegurl")

    asyncio.run(asyncio.wait_for(run(), 100))


async def check(v, s, level, pieces, boxed=False):
    """Each piece: no decoding errors, 30 frames, every one from its own second, its own time in the span."""
    lv = s.lv[level]
    for n in pieces:
        path = await v._segment(s, lv, n)
        init = await v._init(s, lv)
        b = vod.shift_time(pathlib.Path(path).read_bytes(), init, lv.run[n] * 2)
        raw, err = ff("-i", "-", "-map", "0:v", "-fps_mode", "passthrough", "-vf", "scale=320:240", "-f", "rawvideo", "-pix_fmt", "gray", "-", data=init + b)
        assert not err, (n, err)
        size = 320 * 240
        rows = [raw[i * size + 120 * 320:][:320] for i in range(len(raw) // size)]
        assert abs(len(rows) - s.segs[n] * 15) <= 1, (n, len(rows))
        left, step = (40, 30) if boxed and n < 15 else (0, 40)   # a 4:3 picture in a 16:9 frame: bars at the sides
        secs = [sum((r[int(left + (c + 0.5) * step)] > 128) << c for c in range(8)) for r in rows]
        assert all(x in (n * 2, n * 2 + 1) or (x == n * 2 - 1 and i < 3) for i, x in enumerate(secs)), (n, secs)
        i = b.find(b"tfdt")
        scale = int.from_bytes(init[init.find(b"mdhd") + 16:][:4], "big")
        assert abs(int.from_bytes(b[i + 8:i + 16], "big") / scale - n * 2) < 0.2, n


def test_encoder_changes(media):
    async def body(v, url):
        s = await v.open(f"{url}/each.m3u8", ["360", "hd"])
        assert s.duration == 45
        await check(v, s, "360", [0, 6, 7, 8, 9, 13, 14, 15, 16, 22])   # changes at 15 s (inside piece 7) and 30 s (between 14 and 15)
        await check(v, s, "360", [7, 1, 21])
        assert len({t.result().sig for t in s.setups.values()}) == 3
        assert max(lv.end for lv in [s.enc]) == 23

        hd = v.level_playlist(s, "hd")
        assert hd.count("#EXT-X-MAP") == 9 and hd.count("#EXT-X-DISCONTINUITY") == 8
    with_server(media, body)


def test_first_run_after_the_change(media):
    """The first run gives the level its init segment: older clips are then brought to the later ones' shape."""
    async def body(v, url):
        s = await v.open(f"{url}/each.m3u8", ["360"])
        await check(v, s, "360", [16, 15, 0, 7, 14], boxed=True)
    with_server(media, body)


def test_one_init_as_before(media):
    async def body(v, url):
        s = await v.open(f"{url}/one.m3u8", ["360", "hd"])
        await check(v, s, "360", [0, 1, 6, 3])
        assert not s.setups and s.enc.end == len(s.segs)   # nothing to compare, runs go to the end of the span
        hd = v.level_playlist(s, "hd")
        assert hd.count("#EXT-X-MAP") == 1 and "DISCONTINUITY" not in hd
    with_server(media, body)


def test_file(media):
    async def body(v, url):
        s = await v.open(f"{url}/file.mp4", ["360", "540"])
        assert s.file and not s.setups and re.fullmatch(r"2[01]\.\d+", str(s.duration))
        await check(v, s, "360", [0, 1, 7, 4])
        await check(v, s, "540", [4])
    with_server(media, body)


def test_setup_ignores_bitrate(media):
    b = (media / "0" / "init.mp4").read_bytes()
    a = vod.parse_setup(b)
    assert (a.w, a.h, a.rate) == (320, 240, 16000)
    i = b.find(b"btrt")
    assert i > 0 and vod.parse_setup(b[:i + 8] + b"\x01\x02\x03\x04\x05\x06\x07\x08" + b[i + 16:]) == a
    assert vod.parse_setup((media / "1" / "init.mp4").read_bytes()).sig != a.sig


@pytest.mark.parametrize("kind", ["m", "b"])
def test_odd_clip_does_not_stop_the_rest(media, kind):
    async def body(v, url):
        for order in ([4, 5, 6, 7, 8, 9], [7, 8, 5, 3], [5, 14]):   # through it; a tap on its end; a tap inside
            s = await v.open(f"{url}/{kind}.m3u8", ["360"])
            for n in order:
                if n in (5, 6, 7):
                    assert pathlib.Path(await v._segment(s, s.lv["360"], n)).stat().st_size > 500, n
                    assert await v._init(s, s.lv["360"])
                else:
                    await check(v, s, "360", [n])
            assert kind == "b" or not s.tried, s.tried   # both sizes are shown, nothing blank
            await v.stop(s.sid)
    with_server(media, body)


def test_source_gone_is_an_error(media):
    async def body(v, url):
        s = await v.open(f"{url}/each.m3u8", ["360"])
        await check(v, s, "360", [0])
        s.hd = [(d, u.replace("m4s", "gone")) for d, u in s.hd]
        made = 0
        with pytest.raises(web.HTTPNotFound):
            for n in range(10, 22):
                await v._segment(s, s.lv["360"], n)
                made += 1
        assert made <= vod.BLANKS
    with_server(media, body)


@pytest.mark.parametrize("name", ["each", "one"])
def test_starts_where_the_player_starts(media, name):
    """The player asks for the init segment before the piece it will show: the encoder must start at that piece."""
    async def body(v, url):
        s = await v.open(f"{url}/{name}.m3u8", ["360"], at=8.8)
        assert await v._init(s, s.lv["360"])
        assert s.enc.start == 4
        await check(v, s, "360", [4, 5])
        assert s.enc.start == 4
        await check(v, s, "360", [0])
        s = await v.open(f"{url}/{name}.m3u8", ["360"], at=9999)   # beyond the end: the last piece
        assert await v._init(s, s.lv["360"])
    with_server(media, body)
