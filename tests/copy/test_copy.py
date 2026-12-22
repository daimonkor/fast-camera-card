"""The live stream passed on as it is (level "copy") — real ffmpeg, no Home Assistant.
Run: pip install aiohttp pytest pytest-asyncio; pytest tests/copy -o asyncio_mode=auto   (ffmpeg with libx264 / libx265 in PATH)"""
import asyncio
import os
import re
import signal
import socket
import subprocess
import sys
import time
import types

import pytest
from aiohttp import web

ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "custom_components", "fast_camera")
pkg = types.ModuleType("fc")
pkg.__path__ = [ROOT]   # the integration's modules without its __init__ (that one needs Home Assistant)
sys.modules["fc"] = pkg

from fc import transcode  # noqa: E402
from fc.transcode import Transcoder  # noqa: E402


@pytest.fixture(scope="session")
def clips(tmp_path_factory):
    """An H.264 camera with a key frame every 2 s and sound, an H.265 one without sound."""
    d = tmp_path_factory.mktemp("clips")
    run = lambda *a: subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *a], check=True)  # noqa: E731
    run("-f", "lavfi", "-i", "testsrc2=s=640x480:r=10", "-f", "lavfi", "-i", "sine=f=300:r=8000", "-t", "20", "-c:v", "libx264", "-preset", "ultrafast",
        "-bf", "0", "-g", "20", "-sc_threshold", "0", "-pix_fmt", "yuv420p", "-c:a", "pcm_mulaw", str(d / "h264.mkv"))
    run("-f", "lavfi", "-i", "testsrc2=s=320x240:r=10", "-t", "20", "-c:v", "libx265", "-preset", "ultrafast", "-x265-params",
        "bframes=0:keyint=20:min-keyint=20:log-level=error", "-pix_fmt", "yuv420p", str(d / "h265.mkv"))
    return d


@pytest.fixture
def camera(clips):
    """camera("h264") → the address of a camera that sends the clip in real time (Matroska over TCP, one viewer)."""
    procs = []

    def start(name):
        with socket.socket() as s:
            s.bind(("127.0.0.1", 0))
            port = s.getsockname()[1]
        procs.append(subprocess.Popen(["ffmpeg", "-hide_banner", "-loglevel", "quiet", "-re", "-i", str(clips / f"{name}.mkv"), "-c", "copy", "-f", "matroska",
                                       "-flush_packets", "1", f"tcp://127.0.0.1:{port}?listen=1"]))
        time.sleep(0.4)
        return f"tcp://127.0.0.1:{port}", procs[-1]

    yield start
    for p in procs:
        p.kill()
        p.wait()


@pytest.fixture
async def tc():
    t = Transcoder()
    yield t
    dirs = [s.dir for s in t.streams.values()]
    await t.stop_all()
    assert not any(os.path.exists(d) for d in dirs)   # nothing left on the disk / in memory


def pieces(body):
    return re.findall(r"^(seg\d{5}\.m4s)$", body.decode(), re.M)


async def test_starts_fast_and_goes_on(tc, camera):
    src, _ = camera("h264")
    t0 = time.monotonic()
    st = await tc.copy(src)
    body = (await tc.serve(st.sid, "index.m3u8")).body
    took = time.monotonic() - t0
    text = body.decode()
    assert took < 4.5, took   # connect + 4 pieces of 0.5 s
    assert len(pieces(body)) >= 4 and "TARGETDURATION:1\n" in text and "ENDLIST" not in text and 'MAP:URI="init.mp4"' in text
    assert all(0.4 <= float(x) <= 0.7 for x in re.findall(r"EXTINF:([\d.]+)", text))   # cut between key frames (2 s apart) too
    t1 = time.monotonic()
    init = (await tc.serve(st.sid, "init.mp4")).body
    data = b"".join([(await tc.serve(st.sid, n)).body for n in pieces(body)])
    assert time.monotonic() - t1 < 0.5   # everything the playlist names is there at once
    assert b"avc1" in init and b"mp4a" in init   # sound: G.711 → AAC
    probe = subprocess.run(["ffprobe", "-hide_banner", "-loglevel", "error", "-count_packets", "-select_streams", "v", "-show_entries", "stream=codec_name,nb_read_packets",
                            "-of", "csv=p=0", "-"], input=init + data, capture_output=True, check=True)
    name, n = probe.stdout.decode().strip().split(",")
    assert name == "h264" and int(n) >= 5 * len(pieces(body)) - 1 and not probe.stderr
    await asyncio.sleep(1.2)
    later = (await tc.serve(st.sid, "index.m3u8")).body
    assert int(pieces(later)[-1][3:8]) >= int(pieces(body)[-1][3:8]) + 2   # it goes on


async def test_one_ffmpeg_for_all_viewers(tc, camera):
    src, _ = camera("h264")
    a, b = await asyncio.gather(tc.copy(src), tc.copy(src))
    assert a is b and len(tc.streams) == 1
    await tc.serve(a.sid, "index.m3u8")
    t0 = time.monotonic()
    assert await tc.copy(src) is a
    await tc.serve(a.sid, "index.m3u8")
    assert time.monotonic() - t0 < 0.2   # already running: at once


async def test_camera_gone_is_an_error_then_a_new_start(tc, camera):
    src, cam = camera("h264")
    st = await tc.copy(src)
    await tc.serve(st.sid, "index.m3u8")
    cam.kill()
    await asyncio.wait_for(st.done.wait(), 5)
    with pytest.raises(web.HTTPNotFound):   # not the old playlist: the player would wait on it
        await tc.serve(st.sid, "index.m3u8")
    src2, _ = camera("h264")
    st.src = src2   # the same camera is back
    new = await tc.copy(src2)
    assert new is not st
    await tc.serve(new.sid, "index.m3u8")


async def test_silent_camera_is_not_shown_as_live(tc, camera, monkeypatch):
    """The connection is still open but nothing comes through it: an error and a new connection, not the last old seconds once more."""
    monkeypatch.setattr(transcode, "COPY_STUCK", 1.5)
    src, cam = camera("h264")
    st = await tc.copy(src)
    await tc.serve(st.sid, "index.m3u8")
    cam.send_signal(signal.SIGSTOP)
    await asyncio.sleep(2.5)
    assert st.running
    with pytest.raises(web.HTTPNotFound):
        await tc.serve(st.sid, "index.m3u8")
    new = await tc.copy(src)
    assert new is not st and not st.running and list(tc.streams) == [new.sid]


async def test_no_camera(tc):
    st = await tc.copy("tcp://user:secret@127.0.0.1:9")
    t0 = time.monotonic()
    with pytest.raises(web.HTTPNotFound):
        await tc.serve(st.sid, "index.m3u8")
    assert time.monotonic() - t0 < 3
    assert "secret" not in st.err


async def test_h265_name_for_apple(tc, camera):
    src, _ = camera("h265")
    st = await tc.copy(src)
    await tc.serve(st.sid, "index.m3u8")
    init = (await tc.serve(st.sid, "init.mp4")).body
    assert b"hvc1" in init and b"hev1" not in init and b"hvcC" in init and b"mp4a" not in init


async def test_stays_after_the_last_viewer_then_goes(tc, camera, monkeypatch):
    src, _ = camera("h264")
    st = await tc.copy(src)
    await tc.serve(st.sid, "index.m3u8")
    st.hit -= 60   # a minute without viewers: longer than IDLE_KILL (the re-encoded ones stop then)
    monkeypatch.setattr(transcode.asyncio, "sleep", (lambda real: lambda s: real(min(s, 0.2)))(asyncio.sleep))   # the collector looks every 10 s
    tc._gc.cancel()
    tc._gc = asyncio.get_running_loop().create_task(tc._collect())
    await asyncio.sleep(0.2)
    await asyncio.sleep(0.2)
    await asyncio.sleep(0.2)
    assert st.running and st.sid in tc.streams
    st.hit -= 61
    for _ in range(10):
        await asyncio.sleep(0.2)
    assert st.sid not in tc.streams and not st.running and not os.path.exists(st.dir)


async def test_limit(tc, monkeypatch):
    monkeypatch.setattr(transcode, "MAX_COPY", 2)
    monkeypatch.setattr(transcode, "copy_args", lambda binary, src, out: ["sleep", "30"])
    a, b = await tc.copy("rtsp://a/1"), await tc.copy("rtsp://a/2")
    with pytest.raises(RuntimeError, match="busy"):   # both are watched
        await tc.copy("rtsp://a/3")
    a.hit -= 11   # nobody has asked for a's pieces for 11 s
    c = await tc.copy("rtsp://a/3")
    assert set(tc.streams) == {b.sid, c.sid} and not a.running


async def test_light_live_piece_does_not_wait_for_the_next(tc, camera):
    """The re-encoded live copy (cameras with one stream only): its first piece is ready with the playlist, not 2 s later."""
    src, _ = camera("h264")
    st = await tc.start(src, "540", live=True)
    first = pieces((await tc.serve(st.sid, "index.m3u8")).body)[0]
    t0 = time.monotonic()
    data = (await tc.serve(st.sid, first)).body
    assert time.monotonic() - t0 < 0.3 and len(data) > 1000
