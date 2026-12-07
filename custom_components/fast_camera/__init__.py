"""Fast Camera Card — server part: a light recording stream for slow links (4G).

Home Assistant re-encodes a Frigate recording to 360p / 540p / 720p with ffmpeg while it plays
(see transcode.py). The card asks over the WebSocket API; only recordings of a known Frigate instance can be
asked for (camera name + time span), never an arbitrary URL.
"""

from __future__ import annotations

import logging
import re
from typing import Any

import voluptuous as vol
from aiohttp import web

from homeassistant.components import websocket_api
from homeassistant.components.http import HomeAssistantView
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback

from .const import DOMAIN, LEVELS, MAX_SPAN, VERSION
import base64

from .transcode import Transcoder, grab_frame

_LOGGER = logging.getLogger(__name__)
CAMERA_RE = re.compile(r"^[A-Za-z0-9_-]{1,64}$")


def _ffmpeg_binary(hass: HomeAssistant) -> str:
    try:
        from homeassistant.components.ffmpeg import get_ffmpeg_manager

        return get_ffmpeg_manager(hass).binary
    except Exception:  # noqa: BLE001 — ffmpeg integration not loaded: the binary in the HA container
        return "ffmpeg"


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


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    tc = Transcoder(_ffmpeg_binary(hass))
    hass.data[DOMAIN] = tc
    if not hass.data.get(f"{DOMAIN}_registered"):   # views / commands can't be unregistered: once per HA run
        hass.data[f"{DOMAIN}_registered"] = True
        hass.http.register_view(StreamView(hass))
        websocket_api.async_register_command(hass, ws_info)
        websocket_api.async_register_command(hass, ws_transcode)
        websocket_api.async_register_command(hass, ws_stop)
        websocket_api.async_register_command(hass, ws_frame)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    tc: Transcoder | None = hass.data.pop(DOMAIN, None)
    if tc:
        await tc.stop_all()
    return True


def _tc(hass: HomeAssistant) -> Transcoder | None:
    return hass.data.get(DOMAIN)


@websocket_api.websocket_command({vol.Required("type"): "fast_camera/info"})
@callback
def ws_info(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    connection.send_result(msg["id"], {"version": VERSION, "transcode": _tc(hass) is not None, "frame": _tc(hass) is not None, "levels": list(LEVELS)})


@websocket_api.websocket_command({
    vol.Required("type"): "fast_camera/transcode",
    vol.Optional("instance_id"): str,
    vol.Required("camera"): str,
    vol.Required("start"): vol.Coerce(float),
    vol.Required("end"): vol.Coerce(float),
    vol.Required("level"): vol.In(list(LEVELS)),
})
@websocket_api.async_response
async def ws_transcode(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    tc = _tc(hass)
    if tc is None:
        connection.send_error(msg["id"], "not_loaded", "Fast Camera Card integration is not set up")
        return
    cam, start, end = msg["camera"], msg["start"], msg["end"]
    if not CAMERA_RE.match(cam) or not 0 < end - start <= MAX_SPAN or start < 1e9:
        connection.send_error(msg["id"], "invalid", "bad camera or time span")
        return
    base = _frigate_url(hass, msg.get("instance_id"))
    if not base:
        connection.send_error(msg["id"], "no_frigate", "Frigate instance not found")
        return
    src = f"{base}/vod/{cam}/start/{start:.2f}/end/{end:.2f}/index.m3u8"
    try:
        st = await tc.start(src, msg["level"])
    except Exception as err:  # noqa: BLE001
        _LOGGER.warning("could not start ffmpeg: %s", err)
        connection.send_error(msg["id"], "ffmpeg", str(err))
        return
    connection.send_result(msg["id"], {"sid": st.sid, "url": f"/api/fast_camera/tc/{st.sid}/index.m3u8"})


@websocket_api.websocket_command({
    vol.Required("type"): "fast_camera/frame",
    vol.Optional("instance_id"): str,
    vol.Required("camera"): str,
    vol.Required("time"): vol.Coerce(float),
    vol.Optional("height", default=540): vol.All(vol.Coerce(int), vol.Range(min=120, max=1080)),
})
@websocket_api.async_response
async def ws_frame(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """A still of the recording at a moment, right after a tap on the timeline (one round trip, ~40 KB): shown while the stream starts."""
    tc = _tc(hass)
    cam, t = msg["camera"], msg["time"]
    base = _frigate_url(hass, msg.get("instance_id"))
    if tc is None or not base or not CAMERA_RE.match(cam) or t < 1e9:
        connection.send_error(msg["id"], "invalid", "no Frigate instance or bad camera / time")
        return
    try:
        jpg = await grab_frame(tc.binary, f"{base}/vod/{cam}/start/{t:.2f}/end/{t + 3:.2f}/index.m3u8", msg["height"])
    except Exception as err:  # noqa: BLE001
        connection.send_error(msg["id"], "no_frame", str(err) or "timeout")
        return
    connection.send_result(msg["id"], {"jpeg": base64.b64encode(jpg).decode()})


@websocket_api.websocket_command({vol.Required("type"): "fast_camera/transcode/stop", vol.Required("sid"): str})
@websocket_api.async_response
async def ws_stop(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    if tc := _tc(hass):
        await tc.stop(msg["sid"])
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
