# Configuration

## Minimal

```yaml
type: custom:fast-camera-card
entity: camera.driveway
```

That's all. With `backend: auto` the card looks at the entity and picks the recorder engine and transport (the editor writes the result as `backend`):

| Entity | Tile (sub) | Expand / fullscreen (HD) | Snapshot | Events / PTZ |
|---|---|---|---|---|
| Frigate camera (`platform: frigate`) → `backend: frigate` | go2rtc stream `<camera>_sub` via the Frigate integration proxy | stream `<camera>` | `camera_proxy`, 360 px | ✓ Frigate |
| Reolink camera (`platform: reolink`) → `backend: reolink` | WebRTC of `entity` via Home Assistant | WebRTC of `hd` (default `*_clear` / `*_main`) | `camera_proxy`, 360 px | ✓ SD card / NVR recordings, events, zoom |
| Any other camera → `backend: ha` | WebRTC of `entity` via Home Assistant | WebRTC of `hd` (default `*_clear` / `*_main`) | `camera_proxy`, 360 px | hidden |
| Any, with `url` set | direct WebSocket to `url` | direct | `url/api/<camera>/latest.jpg` | ✓ |

All requests except the optional `url` mode go to Home Assistant itself, with your session: it works the same at home,
remotely and over HTTPS (Nabu Casa, Tailscale, reverse proxy).

## All options

```yaml
type: custom:fast-camera-card
entity: camera.driveway       # camera entity (required unless sd is set)
backend: auto                 # frigate | reolink | ha | auto — where recordings / events / PTZ come from
title: Driveway               # label (default: entity friendly name)

# sources — each: camera.xxx (WebRTC through HA) | Frigate go2rtc stream name | rtsp:// / http(s):// URL (via Frigate go2rtc)
sd: driveway_sub              # tile (default: Frigate <camera>_sub, else the entity)
hd: camera.driveway           # opened (default: Frigate entity, else *_fluent → *_clear / *_sub → *_main, else the entity)
quality: auto                 # auto | hd | sd

stream: driveway              # Frigate: HD fallback go2rtc stream when hd is the Frigate entity (default: camera name)

nvr:                          # recordings / events / PTZ of the backend engine (old name: frigate:)
  timeline: true
  timeline_window: 3600
  archive_days: 0             # 0 = whole archive
  events: true
  media_limit: 60             # events in the gallery
  known_sub_labels:           # sub labels of known objects: own colour + «Known» legend chip, the name in the event card; default: none
    my_truck: Truck           #   label: name shown (a plain list [my_truck] works too)
  ptz: auto                   # auto | true | false
  ptz_zoom: auto
  instance: frigate           # Frigate only (default: from the entity)

# optional direct mode — Frigate port 5000 has no authentication: trusted LAN only, not over HTTPS (README → Direct mode)
url: http://192.168.1.10:5000

ui_timeout: 6                 # seconds before controls hide (0 = never)
```

`camera: driveway` (old style) is still accepted and means `entity: camera.driveway`.

## Examples

Reolink camera through Home Assistant (fluent stream in the tile, clear stream in HD — picked automatically; recordings from the SD card / NVR):

```yaml
type: custom:fast-camera-card
entity: camera.porch_fluent
backend: reolink
```

Two Frigate cameras side by side:

```yaml
type: grid
cards:
  - type: custom:fast-camera-card
    entity: camera.driveway
  - type: custom:fast-camera-card
    entity: camera.garden
```

## Controls

| Action | Result |
|---|---|
| Tap / click | show or hide the controls (auto-hide after `ui_timeout`) |
| Double-tap / double-click | expand (HD); again — back to the tile |
| Tap outside, `Esc` | close expand / fullscreen / gallery |
| Pinch, wheel, 1× 2× 4× | digital zoom; drag to pan when zoomed |
| Arrows, 🔍 + / − | PTZ (Frigate; optical zoom also Reolink), hold to move |
| 🎞 | events gallery (Frigate / Reolink); tap an event to play its clip |
| 🔇 | sound on/off |
