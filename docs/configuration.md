# Configuration

## Options

```yaml
type: custom:fast-camera-card
camera: driveway              # required — camera name in the NVR
url: http://nvr.local:5000    # required — NVR base URL
title: Driveway               # optional — label on the card
stream: driveway              # optional — HD stream (default: <camera>)
sub_stream: driveway_sub      # optional — tile stream (default: <camera>_sub)
entity: camera.driveway       # optional — entity for PTZ (default: camera.<camera>)
instance: frigate             # optional — Frigate integration instance_id
media_limit: 60               # optional — events in the gallery
ui_timeout: 3                 # optional — seconds before controls hide (0 = never)
```

`url` accepts `http://host:port`, `https://host:port` or just `host:port` (then `http://` is assumed).
The WebSocket address is derived from it (`http` → `ws`, `https` → `wss`).

`frigate:` is accepted as an old alias of `url`.

## What each part uses

| Part | Request |
|---|---|
| Snapshot | `GET <url>/api/<camera>/latest.jpg?height=360` |
| Live video | WebSocket `<url>/live/mse/api/ws?src=<sub_stream>` / `<stream>` |
| Events list | Home Assistant WebSocket `frigate/events/get` (Frigate integration) |
| Thumbnails / clips | `GET <url>/api/events/<id>/thumbnail.webp`, `.../clip.mp4`, `.../snapshot.jpg` |
| PTZ | service `frigate.ptz` on `entity` |

## Examples

Two cameras side by side in a sections view:

```yaml
type: grid
cards:
  - type: custom:fast-camera-card
    camera: driveway
    url: http://nvr.local:5000
  - type: custom:fast-camera-card
    camera: garden
    url: http://nvr.local:5000
```

Custom stream names (e.g. go2rtc streams not following the `_sub` convention):

```yaml
type: custom:fast-camera-card
camera: porch
url: http://nvr.local:5000
stream: porch_main
sub_stream: porch_low
```

## Controls

| Action | Result |
|---|---|
| Tap / click | show or hide the controls |
| Double-tap / double-click | expand (HD); again — back to the tile |
| Tap outside, `Esc` | close expand / fullscreen / gallery |
| Pinch, wheel, 1× 2× 4× | digital zoom; drag to pan when zoomed |
| Arrows, 🔍 + / − | PTZ (hold to move) |
| 🎞 | events gallery; tap an event to play its clip |
| 🔇 | sound on/off |
