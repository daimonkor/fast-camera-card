# Fast Camera Card

[![hacs](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz)
[![release](https://img.shields.io/github/v/release/daimonkor/fast-camera-card)](https://github.com/daimonkor/fast-camera-card/releases)

A Home Assistant Lovelace card that shows a camera **as fast as possible** and then improves the picture step by step:

1. **Instant snapshot** — a small, fresh JPEG is shown immediately on every open (no stale frame).
2. **Live sub-stream** — low-resolution live video via MSE over a go2rtc WebSocket, usually first frame in ~1–2 s.
3. **HD stream** — the main stream starts only when the card is expanded or fullscreen; the sub-stream keeps playing until HD delivers its first frame, so there is never a black gap.

Video goes **directly from the browser to the NVR** (go2rtc), not through the Home Assistant proxy.

Документация на русском: [docs/README.ru.md](docs/README.ru.md)

## Features

- Snapshot → sub-stream → HD, with automatic reconnect on tab return and on stalled streams
- **Expand** (large overlay) and **fullscreen**
- Tap — show/hide controls; double-tap / double-click — expand; tap outside or `Esc` — close
- Digital zoom: 1× / 2× / 4× buttons, pinch, mouse wheel, drag to pan
- **PTZ** buttons (pan/tilt/optical zoom, hold to move) through the Frigate integration
- **Events gallery**: recent events of the camera with thumbnails, label and time; tap to play the clip
- Sound on/off
- English and Russian UI (follows the Home Assistant language)

## Requirements

- An NVR exposing the **go2rtc MSE WebSocket** (`/live/mse/api/ws`) and snapshot/event HTTP API — e.g. [Frigate](https://frigate.video) 0.14+ (port 5000).
- For the events gallery and PTZ: the [Frigate integration](https://github.com/blakeblackshear/frigate-hass-integration) in Home Assistant.
- The browser/app must reach the NVR address directly (LAN or VPN). See [docs/setup.md](docs/setup.md) about HTTPS.

## Installation

### HACS (recommended)
1. HACS → ⋮ → **Custom repositories** → add `https://github.com/daimonkor/fast-camera-card`, type **Dashboard**.
2. Install **Fast Camera Card** and reload the browser.

### Manual
Copy `fast-camera-card.js` to `config/www/` and add a dashboard resource `/local/fast-camera-card.js` (type *JavaScript module*).

## Configuration

Minimal:

```yaml
type: custom:fast-camera-card
camera: driveway
url: http://nvr.local:5000
```

| Option | Required | Default | Description |
|---|---|---|---|
| `camera` | yes | — | Camera name in the NVR (used for snapshot, events and PTZ) |
| `url` | yes | — | NVR base URL, e.g. `http://nvr.local:5000` (`host:port` also accepted) |
| `title` | no | `camera` | Label shown on the card |
| `stream` | no | `<camera>` | go2rtc stream for HD (expand / fullscreen) |
| `sub_stream` | no | `<camera>_sub` | go2rtc stream for the tile |
| `entity` | no | `camera.<camera>` | Camera entity used for PTZ |
| `instance` | no | `frigate` | Frigate integration `instance_id` (events gallery) |
| `media_limit` | no | `60` | Number of events in the gallery |
| `ui_timeout` | no | `3` | Seconds before the controls hide (`0` = never) |

More: [docs/configuration.md](docs/configuration.md) · [docs/setup.md](docs/setup.md) · [docs/troubleshooting.md](docs/troubleshooting.md)

## Development and releases

- `main` — development; changes are tested on a separate test dashboard first.
- Tests: `tests/smoke.js` — a browser smoke test (35 checks: load timing, overlay, double-tap, HD stability, gallery, visibility, config). Load it on a dashboard with the card and run `await fccSmoke({ tag: 'fast-camera-card', longRun: 60 })` in the console.
- `release` — only tested code. Pushing `main` → `release` makes a GitHub Action create release `v<FCC_VERSION>`; HACS then offers the update.
- The version is the `FCC_VERSION` constant at the top of `fast-camera-card.js`; without bumping it no release is created.
