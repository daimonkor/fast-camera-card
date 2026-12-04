# Configuration

## Minimal

```yaml
type: custom:fast-camera-card
entity: camera.driveway
```

That's all. The card looks at the entity and picks the transport itself:

| Entity | Tile (sub) | Expand / fullscreen (HD) | Snapshot | Events / PTZ |
|---|---|---|---|---|
| Frigate camera (`platform: frigate`) | go2rtc stream `<camera>_sub` via the Frigate integration proxy | stream `<camera>` | `camera_proxy`, 360 px | ✓ |
| Any other camera | WebRTC of `entity` via Home Assistant | WebRTC of `hd_entity` | `camera_proxy`, 360 px | hidden |
| Any, with `url` set | direct WebSocket to `url` | direct | `url/api/<camera>/latest.jpg` | ✓ |

All requests except the optional `url` mode go to Home Assistant itself, with your session: it works the same at home,
remotely and over HTTPS (Nabu Casa, Tailscale, reverse proxy).

## All options

```yaml
type: custom:fast-camera-card
entity: camera.driveway       # required — camera entity
title: Driveway               # label (default: entity friendly name)

# non-Frigate cameras
hd_entity: camera.driveway_clear   # HD entity (default: *_fluent → *_clear, *_sub → *_main if it exists, else entity)

# Frigate cameras
stream: driveway              # HD go2rtc stream (default: camera name)
sub_stream: driveway_sub      # tile go2rtc stream (default: <camera>_sub)
instance: frigate             # Frigate integration instance (default: from the entity)
media_limit: 60               # events in the gallery

# optional direct mode — Frigate port 5000 has no authentication: trusted LAN only, not over HTTPS (README → Direct mode)
url: http://192.168.1.10:5000

ui_timeout: 6                 # seconds before controls hide (0 = never)
```

`camera: driveway` (old style) is still accepted and means `entity: camera.driveway`.

## Examples

Reolink camera through Home Assistant (fluent stream in the tile, clear stream in HD — picked automatically):

```yaml
type: custom:fast-camera-card
entity: camera.porch_fluent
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
| Arrows, 🔍 + / − | PTZ, Frigate cameras (hold to move) |
| 🎞 | events gallery, Frigate cameras; tap an event to play its clip |
| 🔇 | sound on/off |
