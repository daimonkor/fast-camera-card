# Fast Camera Card

[![hacs](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz)
[![release](https://img.shields.io/github/v/release/daimonkor/fast-camera-card)](https://github.com/daimonkor/fast-camera-card/releases)

A Home Assistant Lovelace card that shows a camera **as fast as possible** and then improves the picture step by step:

1. **Instant snapshot** — a small, fresh JPEG is shown immediately on every open (no stale frame).
2. **Live sub-stream** — low-resolution live video via MSE over a go2rtc WebSocket, usually first frame in ~1–2 s.
3. **HD stream** — the main stream starts only when the card is expanded or fullscreen; the sub-stream keeps playing until HD delivers its first frame, so there is never a black gap.

**Self-contained:** the only required option is a camera entity. Everything goes through Home Assistant, so it works
locally, remotely and over HTTPS without exposing anything else:

| Camera entity | Live video | Extras |
|---|---|---|
| [Frigate](https://frigate.video) integration camera | MSE through the Frigate integration proxy (signed WebSocket) | events gallery, PTZ |
| any other camera (Reolink, ONVIF, generic RTSP…) | WebRTC through Home Assistant's built-in go2rtc | — |

Optionally `url` points the card **directly** at a Frigate host on the LAN (skips the HA hop).

Документация на русском: [docs/README.ru.md](docs/README.ru.md)

## Features

- Snapshot → sub-stream → HD, with automatic reconnect on tab return and on stalled streams
- **Expand** (large overlay) and **fullscreen**
- Tap — show/hide controls; double-tap / double-click — expand; tap outside or `Esc` — close
- Clean YouTube-style controls: flat icons on soft gradients; sound, **photo**, **picture-in-picture**, fullscreen on top, the rest (events, expand, 1× / 2× / 4×) in the ⋮ menu
- **Save photo** of the current frame in full resolution (live: a fresh full-size camera picture or the HD frame; history: the recorded frame), file name `Camera_YYYY-MM-DD_HH-MM-SS.jpg`; in the HA companion app it goes to Downloads under that name, in a phone browser it opens the share sheet
- **Picture in picture** (browser); in the HA Android app the ▣ button opens fullscreen and asks to go Home — the app keeps the video in a mini window (picture only, no controls)
- **Quality** (⋮ menu): Auto (sub-stream on the tile, HD when opened, SD on a slow link) / HD (HD everywhere, no fallback) / SD (sub-stream only); remembered per camera on this device, default from `quality:`. Works for any source that has two streams: Frigate, HA cameras with a main/sub pair, `rtsp:` + `rtsp_hd:`
- Digital zoom: 1× / 2× / 4× (⋮ menu), pinch, mouse wheel, drag to pan
- **PTZ** buttons (pan/tilt/optical zoom, hold to move) through the Frigate integration
- **Timeline** of recordings (Frigate cameras) in expanded / fullscreen / zoom views: drag back in time, ⟲10 / ⟳10 s, 1–8× speed, 1 / 6 / 24 h window, LIVE to return
  - pinch (or mouse wheel) on the timeline zooms the time scale from 10 min to 4 days; ‹ date › picks any day of the archive (00:00–24:00)
  - pause / play (centre button like YouTube), ⟲10 / ⟳10 seek inside the loaded piece without reloading, the last frame stays while the next piece loads
  - motion-only recordings: a tap in a gap jumps to the next recording and says so
- **Pinch on the tile** opens a zoom popup over the page; rotating the phone switches expanded / popup views to fullscreen and back
- HD over WebRTC through Home Assistant (~1 s), automatic fallback to MSE / HLS; "no signal" screen with retry
- **Events gallery**: recent events of the camera with thumbnails, label and time; tap to play the clip
- Sound on/off
- English and Russian UI (follows the Home Assistant language)

## Requirements

- Home Assistant 2024.11+ (built-in WebRTC / go2rtc) — nothing else for ordinary camera entities.
- For Frigate cameras: the [Frigate integration](https://github.com/blakeblackshear/frigate-hass-integration). Streams `<camera>` (HD) and `<camera>_sub` (tile) in Frigate's go2rtc config are recommended — see [docs/setup.md](docs/setup.md).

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
entity: camera.driveway
```

| Option | Default | Description |
|---|---|---|
| `entity` | — (required) | Camera entity |
| `title` | entity name | Label shown on the card |
| `hd_entity` | `*_clear` / `*_main` sibling, else `entity` | Non-Frigate cameras: entity used for HD (expand / fullscreen) |
| `stream` | `<camera>` | Frigate cameras: go2rtc stream for HD |
| `sub_stream` | `<camera>_sub` | Frigate cameras: go2rtc stream for the tile |
| `url` | — | Optional direct Frigate host, e.g. `http://192.168.1.10:5000` (LAN only, no HTTPS) |
| `instance` | from the entity | Frigate integration `instance_id` |
| `media_limit` | `60` | Number of events in the gallery |
| `quality` | `auto` | Default quality: `auto`, `hd`, `sd` (the ⋮ menu choice overrides it on that device) |
| `ui_timeout` | `6` | Seconds before the controls hide (`0` = never) |
| `rtsp` / `rtsp_hd` | — | Play any RTSP URL without a camera entity (tile / HD). Pulled by Frigate's go2rtc through the HA Frigate integration (or directly with `url`) |
| `ptz` / `ptz_zoom` | `auto` | Show PTZ arrows / zoom buttons: `auto`, `true`, `false` |
| `hd_mode` / `sub_mode` | `auto` | Transport for HD / tile: `auto`, `webrtc`, `mse`, `hls` |

More: [docs/configuration.md](docs/configuration.md) · [docs/setup.md](docs/setup.md) · [docs/troubleshooting.md](docs/troubleshooting.md)

## Development and releases

- `main` — development; changes are tested on a separate test dashboard first.
- Tests (run in the browser on a dashboard with the card): `tests/smoke.js` (card behaviour), `tests/perf.js` (speed), `tests/rotate.js` (phone rotation). Load one and call `await fccSmoke({ tag: 'fast-camera-card' })`, `fccPerf(...)` or `fccRotate(...)`.
- `release` — only tested code. Pushing `main` → `release` makes a GitHub Action create release `v<FCC_VERSION>`; HACS then offers the update.
- The version is the `FCC_VERSION` constant at the top of `fast-camera-card.js`; without bumping it no release is created.
