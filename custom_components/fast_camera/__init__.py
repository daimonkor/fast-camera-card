"""Fast Camera Card — server part: a light recording stream for slow links (4G).

A universal stream tool: any video Home Assistant knows goes in, the card's format comes out. Home Assistant
re-encodes it to 360p / 540p / 720p with ffmpeg while it plays (transcode.py: one level; vod.py: all levels in one
multi-quality playlist), and makes a still of any moment. Sources: a Home Assistant camera entity (live), any
media-source item (recordings of any integration: Reolink, local media…) and, when Frigate is installed, a Frigate
recording span. The card asks over the WebSocket API; never an arbitrary URL.
"""

from __future__ import annotations

import asyncio
import base64
import contextlib
import gzip
import logging
import os
import re
from datetime import timedelta
from typing import Any
from urllib.parse import urlsplit, urlunsplit

import voluptuous as vol
from aiohttp import web

from homeassistant.components import websocket_api
from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import HomeAssistantView, StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_HOMEASSISTANT_STOP
from homeassistant.core import Event, HomeAssistant, callback

from .const import COPY, DOMAIN, LEVELS, MAX_SPAN, VERSION

from .transcode import Transcoder, grab_frame
from .vod import Vod

_LOGGER = logging.getLogger(__name__)
CAMERA_RE = re.compile(r"^[A-Za-z0-9_-]{1,64}$")


def _ffmpeg_binary(hass: HomeAssistant) -> str:
    try:
        from homeassistant.components.ffmpeg import get_ffmpeg_manager

        return get_ffmpeg_manager(hass).binary
    except Exception:  # noqa: BLE001 — ffmpeg integration not loaded: the binary in the HA container
        return "ffmpeg"


def _frigate_vod(hass: HomeAssistant, url: str) -> str:
    """"vod/clip" for Frigate 0.17 and newer: its playlist names an init segment for each recorded clip. The plain "vod" gives the last
    clip's for the whole span, and what was recorded before a change of the camera's encoder decodes to grey or stripes."""
    for entry in hass.config_entries.async_entries("frigate"):
        if str(entry.data.get("url", "")).rstrip("/") == url:
            model = str((hass.data.get("frigate", {}).get(entry.entry_id) or {}).get("model") or "")   # "<integration>/<Frigate version>"
            if (m := re.match(r"(\d+)\.(\d+)", model.rpartition("/")[2])) and (int(m[1]), int(m[2])) >= (0, 17):
                return "vod/clip"
    return "vod"


def _frigate_url(hass: HomeAssistant, instance_id: str | None) -> str | None:
    """Frigate's own URL (as set in the Frigate integration) for the card's instance id."""
    entries = hass.config_entries.async_entries("frigate")
    data = hass.data.get("frigate", {})
    for entry in entries:
        cfg = (data.get(entry.entry_id) or {}).get("config") or {}
        inst = (cfg.get("mqtt") or {}).get("client_id") or "frigate"
        if instance_id in (None, "", inst):
            return str(entry.data.get("url", "")).rstrip("/") or None
    if len(entries) == 1:
        return str(entries[0].data.get("url", "")).rstrip("/") or None
    return None


CARD_URL = "/fast_camera/fast-camera-card.js"


def _gzip_card(path: str) -> None:
    """Keep www/fast-camera-card.js.gz equal to the card: aiohttp serves a .gz / .br next to a file instead of the file itself,
    so a copy left from another version would load the wrong card. Rewritten whenever its content differs."""
    gz = path + ".gz"
    with contextlib.suppress(OSError):
        os.remove(path + ".br")   # never made by us: an old one would win over the card
    try:
        with open(path, "rb") as f:
            data = f.read()
        if os.path.isfile(gz):
            with contextlib.suppress(OSError, EOFError, gzip.BadGzipFile):
                with gzip.open(gz, "rb") as f:
                    if f.read() == data:
                        return
        tmp = gz + ".tmp"
        with gzip.open(tmp, "wb", compresslevel=9) as f:
            f.write(data)
        os.replace(tmp, gz)
    except OSError as err:   # read-only install: serve the card itself, never a stale copy
        _LOGGER.debug("no gzip copy of the card: %s", err)
        with contextlib.suppress(OSError):
            os.remove(gz)


async def _register_card(hass: HomeAssistant) -> None:
    """The card ships inside the integration (one HACS update for both): served by HA and loaded on every dashboard,
    no dashboard resource to add. ?v= changes with each version, so browsers and the app fetch the new card at once."""
    path = os.path.join(os.path.dirname(__file__), "www", "fast-camera-card.js")
    if not await hass.async_add_executor_job(os.path.isfile, path):   # a source checkout: the card is loaded as a resource instead
        _LOGGER.debug("no bundled card at %s", path)
        return
    await hass.async_add_executor_job(_gzip_card, path)
    # cached for a month: ?v= changes with every version. Without it the browser / the app asked HA again on some page loads
    # (and over a slow link waited for the whole card), the dashboard drew first and the camera cards popped in later, pushing
    # the cards below them down. The .gz copy next to the card is sent instead of it (~105 KB instead of ~330 KB).
    await hass.http.async_register_static_paths([StaticPathConfig(CARD_URL, path, True)])
    add_extra_js_url(hass, f"{CARD_URL}?v={VERSION}")


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    tc = Transcoder(_ffmpeg_binary(hass))
    tc.vod = Vod(tc.binary)
    hass.data[DOMAIN] = tc
    if not hass.data.get(f"{DOMAIN}_registered"):   # views / commands can't be unregistered: once per HA run
        hass.data[f"{DOMAIN}_registered"] = True
        await _register_card(hass)
        hass.http.register_view(StreamView(hass))
        hass.http.register_view(VodView(hass))
        websocket_api.async_register_command(hass, ws_vod)
        websocket_api.async_register_command(hass, ws_info)
        websocket_api.async_register_command(hass, ws_transcode)
        websocket_api.async_register_command(hass, ws_stop)
        websocket_api.async_register_command(hass, ws_frame)
    from homeassistant.helpers import issue_registry as ir

    ir.async_delete_issue(hass, DOMAIN, "restart_required")   # HA has restarted since an update from GitHub
    hass.async_add_executor_job(_drop_old_copies, hass.config.path(".fast_camera_backup"))

    async def _stop(_: Event) -> None:   # no ffmpeg left behind when Home Assistant itself stops (it does not unload entries then)
        await tc.stop_all()
        await tc.vod.stop_all()

    entry.async_on_unload(hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STOP, _stop))
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


PLATFORMS = ["update"]   # the update entity: HA's own update dialog with the "Create backup" switch (update.py)


def _drop_old_copies(path: str) -> None:
    """1.33.15–1.33.17 kept their own copies here; backups are Home Assistant's own now."""
    import shutil

    shutil.rmtree(path, ignore_errors=True)


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """The integration is removed: HACS's own update entity (hidden while ours was there) comes back."""
    from homeassistant.helpers import entity_registry as er

    from .update import hacs_entity_id

    reg = er.async_get(hass)
    if (eid := hacs_entity_id(hass)) and (ent := reg.async_get(eid)) and ent.hidden_by is er.RegistryEntryHider.INTEGRATION:
        reg.async_update_entity(eid, hidden_by=None)


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    tc: Transcoder | None = hass.data.pop(DOMAIN, None)
    if tc:
        await tc.stop_all()
        await tc.vod.stop_all()
    return True


def _tc(hass: HomeAssistant) -> Transcoder | None:
    return hass.data.get(DOMAIN)


@websocket_api.websocket_command({vol.Required("type"): "fast_camera/info"})
@callback
def ws_info(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    connection.send_result(msg["id"], {"version": VERSION, "transcode": _tc(hass) is not None, "frame": _tc(hass) is not None, "live": _tc(hass) is not None, "copy": _tc(hass) is not None, "vod_at": True, "levels": list(LEVELS),
                                          "paced": getattr(getattr(_tc(hass), "vod", None), "_burst", None),
                                          "vod": _tc(hass).vod.diag() if _tc(hass) and getattr(_tc(hass), "vod", None) else [],
                                          "streams": _tc(hass).diag() if _tc(hass) else []})   # ffmpeg reads at 2× real time (None: not asked yet)


# what to encode — one of: a Frigate recording (camera + start/end), an HA media-source recording (media_id, e.g. Reolink's
# SD card / NVR files, seek s into it), or a camera entity's live stream (entity_id: an RTSP camera without a sub-stream)
SOURCE = {
    vol.Optional("instance_id"): str,
    vol.Optional("camera"): str,
    vol.Optional("start"): vol.Coerce(float),
    vol.Optional("end"): vol.Coerce(float),
    vol.Optional("media_id"): vol.All(str, vol.Match(r"^media-source://")),
    vol.Optional("seek", default=0): vol.All(vol.Coerce(float), vol.Range(min=0, max=86400)),
    vol.Optional("entity_id"): vol.All(str, vol.Match(r"^camera\.[a-z0-9_]+$")),
}


def _local_base(hass: HomeAssistant) -> str:
    api = hass.config.api
    return f"{'https' if api and api.use_ssl else 'http'}://127.0.0.1:{api.port if api else 8123}"


async def _source(hass: HomeAssistant, msg: dict[str, Any], frame: float | None = None, each_init: bool = False) -> tuple[str, float, bool]:
    """(input URL, seek s, live) for a request; ValueError if it names nothing usable. frame = the moment of a still.
    each_init: a Frigate span as a playlist with an init segment per clip (vod.py reads such; one ffmpeg over all of it may not)."""
    if "media_id" in msg:
        from homeassistant.components.http.auth import async_sign_path
        from homeassistant.components.media_source import async_resolve_media

        media = await async_resolve_media(hass, msg["media_id"], None)
        url = media.url
        if url.startswith("/"):   # an HA path (e.g. /api/reolink/video/…): ffmpeg fetches it from HA itself, signed
            url = _local_base(hass) + async_sign_path(hass, url, timedelta(hours=2), use_content_user=True)
        return url, msg["seek"], False
    if "entity_id" in msg:
        from homeassistant.components.camera import async_get_stream_source

        src = await async_get_stream_source(hass, msg["entity_id"])
        if not src:
            raise ValueError("this camera has no stream source")
        return src, 0, True
    cam = msg.get("camera", "")
    if not CAMERA_RE.match(cam):
        raise ValueError("bad camera")
    base = _frigate_url(hass, msg.get("instance_id"))
    if not base:
        raise ValueError("Frigate instance not found")
    if frame is not None:
        return f"{base}/{_frigate_vod(hass, base)}/{cam}/start/{frame:.2f}/end/{frame + 3:.2f}/index.m3u8", 0, False
    start, end = msg.get("start"), msg.get("end")
    if start is None or end is None or not 0 < end - start <= MAX_SPAN or start < 1e9:
        raise ValueError("bad time span")
    vod = _frigate_vod(hass, base) if each_init else "vod"
    return f"{base}/{vod}/{cam}/start/{start:.2f}/end/{end:.2f}/index.m3u8", 0, False


def _other_stream(hass: HomeAssistant, entity_id: str, src: str, name: str) -> str:
    """Another stream of the go2rtc that a Frigate camera comes from (its sub-stream): rtsp://host:8554/front → rtsp://host:8554/front_sub.
    Only the last part of the camera's own address changes, and only for a Frigate camera."""
    from homeassistant.helpers import entity_registry as er

    ent, url = er.async_get(hass).async_get(entity_id), urlsplit(src)
    if ent is None or ent.platform != "frigate" or url.scheme not in ("rtsp", "rtsps"):
        raise ValueError("stream: for Frigate cameras only")
    return urlunsplit((url.scheme, url.netloc, f"{url.path.rpartition('/')[0]}/{name}", "", ""))


@websocket_api.websocket_command({
    vol.Required("type"): "fast_camera/transcode",
    vol.Required("level"): vol.In([*LEVELS, COPY]),   # copy: a live camera (entity_id) as it is, for players that know HLS only
    vol.Optional("stream"): vol.All(str, vol.Match(CAMERA_RE)),   # with copy: the go2rtc stream to take instead (a Frigate camera's sub-stream)
    **SOURCE,
})
@websocket_api.async_response
async def ws_transcode(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    tc = _tc(hass)
    if tc is None:
        connection.send_error(msg["id"], "not_loaded", "Fast Camera Card integration is not set up")
        return
    if "entity_id" in msg and not connection.user.permissions.check_entity(msg["entity_id"], "read"):
        connection.send_error(msg["id"], "unauthorized", "no access to this camera")
        return
    try:
        src, seek, live = await _source(hass, msg)
        if msg["level"] != COPY:
            st = await tc.start(src, msg["level"], seek, live)
        elif live:
            st = await tc.copy(_other_stream(hass, msg["entity_id"], src, msg["stream"]) if "stream" in msg else src)
        else:
            raise ValueError("copy: a live camera only (entity_id)")
    except Exception as err:  # noqa: BLE001
        connection.send_error(msg["id"], "invalid" if isinstance(err, ValueError) else "ffmpeg", str(err))
        return
    connection.send_result(msg["id"], {"sid": st.sid, "url": f"/api/fast_camera/tc/{st.sid}/index.m3u8", "live": live})


@websocket_api.websocket_command({
    vol.Required("type"): "fast_camera/frame",
    vol.Optional("time"): vol.Coerce(float),
    vol.Optional("height", default=540): vol.All(vol.Coerce(int), vol.Range(min=120, max=1080)),
    **SOURCE,
})
@websocket_api.async_response
async def ws_frame(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """A still of the recording at a moment, right after a tap on the timeline (one round trip, ~20–40 KB): shown while the stream starts.
    At most 2 at once (fast scrubbing would start one ffmpeg per tap): the rest wait, a stale one is answered busy."""
    tc = _tc(hass)
    if tc is None or "entity_id" in msg or ("media_id" not in msg and msg.get("time", 0) < 1e9):
        connection.send_error(msg["id"], "invalid", "a recording: camera + time or a media_id")
        return
    try:
        src, seek, _ = await _source(hass, msg, None if "media_id" in msg else msg["time"])
        sem = hass.data.setdefault(f"{DOMAIN}_frames", asyncio.Semaphore(2))
        async with asyncio.timeout(8):
            async with sem:
                jpg = await grab_frame(tc.binary, src, msg["height"], seek=seek)
    except Exception as err:  # noqa: BLE001
        connection.send_error(msg["id"], "no_frame", str(err) or "busy / timeout")
        return
    connection.send_result(msg["id"], {"jpeg": base64.b64encode(jpg).decode()})


@websocket_api.websocket_command({
    vol.Required("type"): "fast_camera/vod",
    **SOURCE,
    vol.Optional("levels", default=["360", "540", "720", "hd"]): [vol.In([*LEVELS, "hd"])],
    vol.Optional("at", default=0): vol.All(vol.Coerce(float), vol.Range(min=0, max=86400)),   # s into the span where the player will start
})
@websocket_api.async_response
async def ws_vod(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Any recording as one multi-quality playlist (the player switches quality itself, like YouTube): a Frigate span (camera +
    start/end) or an HA media-source item (media_id: any integration's recordings). A file source has no "hd" level: the card plays
    the original file itself."""
    tc = _tc(hass)
    if tc is None:
        connection.send_error(msg["id"], "not_loaded", "Fast Camera Card integration is not set up")
        return
    if "entity_id" in msg:
        connection.send_error(msg["id"], "invalid", "a recording (camera + start/end or media_id), not a live camera")
        return
    try:
        src, _, _ = await _source(hass, msg, each_init=True)
        s = await tc.vod.open(src, msg["levels"], msg["at"])
    except Exception as err:  # noqa: BLE001
        connection.send_error(msg["id"], "invalid" if isinstance(err, ValueError) else "vod", str(err) or type(err).__name__)
        return
    connection.send_result(msg["id"], {"sid": s.sid, "url": f"/api/fast_camera/vod/{s.sid}/master.m3u8", "levels": s.levels, "duration": s.duration})


@websocket_api.websocket_command({vol.Required("type"): "fast_camera/transcode/stop", vol.Required("sid"): str})
@websocket_api.async_response
async def ws_stop(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    if tc := _tc(hass):
        if (st := tc.streams.get(msg["sid"])) is None or st.level != COPY:   # a copy is shared: others may be watching it
            await tc.stop(msg["sid"])
        await tc.vod.stop(msg["sid"])
    connection.send_result(msg["id"])


class StreamView(HomeAssistantView):
    """Playlist and segments of a stream. No auth header (players fetch segments by relative URL):
    the stream id is a 144-bit random token handed out over the authenticated WebSocket, valid while the stream lives."""

    url = "/api/fast_camera/tc/{sid}/{name}"
    name = "api:fast_camera:tc"
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass

    async def get(self, request: web.Request, sid: str, name: str) -> web.StreamResponse:
        tc = _tc(self.hass)
        if tc is None:
            raise web.HTTPNotFound()
        return await tc.serve(sid, name)


class VodView(HomeAssistantView):
    """A multi-quality session's playlists and segments; the session id is the token (as StreamView)."""

    url = "/api/fast_camera/vod/{sid}/{path:.+}"
    name = "api:fast_camera:vod"
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass

    async def get(self, request: web.Request, sid: str, path: str) -> web.StreamResponse:
        tc = _tc(self.hass)
        if tc is None:
            raise web.HTTPNotFound()
        return await tc.vod.serve(request, sid, path)
