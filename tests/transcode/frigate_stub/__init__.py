"""Frigate stub for tests: recordings/get with continuous 10 s segments, a VOD proxy to the fake Frigate at :8765."""
import time, aiohttp, voluptuous as vol
from aiohttp import web
from homeassistant.components import websocket_api
from homeassistant.components.http import HomeAssistantView
from homeassistant.core import callback

async def async_setup_entry(hass, entry):
    hass.data.setdefault("frigate", {})[entry.entry_id] = {"config": {"mqtt": {"client_id": "frigate"}}}
    websocket_api.async_register_command(hass, ws_rec)
    websocket_api.async_register_command(hass, ws_ev)
    websocket_api.async_register_command(hass, ws_sum)
    hass.http.register_view(Vod())
    return True

@websocket_api.websocket_command({vol.Required("type"): "frigate/recordings/get", vol.Required("instance_id"): str, vol.Required("camera"): str, vol.Optional("after"): vol.Coerce(float), vol.Optional("before"): vol.Coerce(float)})
@callback
def ws_rec(hass, conn, msg):
    now = time.time(); a = max(msg.get("after", now - 7200), now - 3 * 86400); b = min(msg.get("before", now), now - 15)
    s = int(a // 10 * 10); out = []
    while s < b: out.append({"start_time": float(s), "end_time": float(s + 10)}); s += 10
    conn.send_result(msg["id"], out)

@websocket_api.websocket_command({vol.Required("type"): "frigate/events/get", vol.Extra: object})
@callback
def ws_ev(hass, conn, msg): conn.send_result(msg["id"], [])

@websocket_api.websocket_command({vol.Required("type"): "frigate/recordings/summary", vol.Extra: object})
@callback
def ws_sum(hass, conn, msg): conn.send_result(msg["id"], [])

class Vod(HomeAssistantView):
    url = "/api/frigate/{inst}/vod/{tail:.+}"; name = "api:frigate:vod"; requires_auth = False
    async def get(self, request, inst, tail):
        async with aiohttp.ClientSession() as s, s.get(f"http://127.0.0.1:8765/vod/{tail}") as r:
            return web.Response(body=await r.read(), status=r.status, content_type=r.content_type)
