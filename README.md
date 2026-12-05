# Fast Camera Card

[![hacs](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz)
[![release](https://img.shields.io/github/v/release/daimonkor/fast-camera-card)](https://github.com/daimonkor/fast-camera-card/releases)

A Home Assistant Lovelace card that shows a camera **as fast as possible** and then improves the picture step by step:

1. **Instant snapshot** — a small, fresh JPEG is shown immediately on every open (no stale frame).
2. **Live sub-stream** — low-resolution live video via MSE over a go2rtc WebSocket, usually first frame in ~1–2 s.
3. **HD stream** — the main stream starts only when the card is expanded or fullscreen; the sub-stream keeps playing until HD delivers its first frame, so there is never a black gap.

**Self-contained:** the only required option is a camera entity. Everything goes through Home Assistant, so it works
locally, remotely and over HTTPS without exposing anything else. Frigate is **optional** — see [Ways to use it](#ways-to-use-it-with-or-without-frigate).

Документация на русском: [docs/README.ru.md](docs/README.ru.md)

## Features

- Snapshot → sub-stream → HD, with automatic reconnect on tab return and on stalled streams
- **Expand** and **fullscreen**: opened views look like a phone player: the picture on top, the controls and timeline in a panel under it, the page dimmed and blurred behind; on a phone portrait screen the expanded view is a bottom sheet. The system Back gesture / button closes an opened view
- Tap — show/hide controls; double-tap / double-click — expand; tap outside or `Esc` — close
- Clean YouTube-style controls: flat icons on soft gradients; sound, **photo**, **picture-in-picture**, fullscreen on top, the rest (events, expand, 1× / 2× / 4×) in the ⋮ menu
- **Save photo** of the current frame in full resolution (live: a fresh full-size camera picture or the HD frame; history: the recorded frame), file name `Camera_YYYY-MM-DD_HH-MM-SS.jpg`; in the HA companion app it goes to Downloads under that name, in a phone browser it opens the share sheet
- **Picture in picture** (browser): starts at once, switches to HD as soon as HD plays (quality Auto / HD); the ⋮ Quality menu also changes the PiP window. Chrome / Edge / Firefox desktop on an **HTTPS** dashboard get a window of their own with **Auto / HD / SD** and sound buttons (Document Picture-in-Picture; browsers allow it on HTTPS only). In the HA Android app the ▣ button opens fullscreen and asks to go Home — the app keeps the video in a mini window (picture only, no controls)
- **Quality** (⋮ menu): Auto (sub-stream on the tile, HD when opened, SD on a slow link) / HD (HD everywhere, no fallback) / SD (sub-stream only); remembered per camera on this device, default from `quality:`. Works for any source that has two streams: Frigate, HA cameras with a main/sub pair, `sd` + `hd`
- Digital zoom: 1× / 2× / 4× (⋮ menu), pinch, mouse wheel, drag to pan
- **Recorder engines**: recordings, events and PTZ come from the chosen `backend` — **Frigate** (Frigate integration) or **Reolink** (the camera's SD card / NVR through Home Assistant's Reolink integration); plain cameras work without either
- **PTZ** buttons (pan/tilt/optical zoom, hold to move) through the Frigate integration; optical zoom of Reolink cameras through their zoom entity
- **Timeline** of recordings (Frigate or Reolink) in expanded / fullscreen / zoom views: drag back in time, ⟲10 / ⟳10 s, 1–8× speed, 1 / 6 / 24 h window, LIVE to return
  - pinch (or mouse wheel) on the timeline zooms the time scale from 10 min to 4 days; ‹ date › picks any day of the archive (00:00–24:00)
  - pause / play (centre button like YouTube), ⟲10 / ⟳10 seek inside the loaded piece without reloading, the last frame stays while the next piece loads
  - motion-only recordings: a tap in a gap jumps to the next recording and says so
  - coloured **event marks** (person, vehicle, animal, sound, motion); a tap on a mark plays the event from 2 s before and shows its card: snapshot, time, kind, zone, length, recognised name / plate and the Frigate GenAI description
  - the legend under the timeline is a filter: a tap hides / shows that kind (remembered on this device)
  - short motion clips (Reolink SD card) play back to back: the next clip loads in the background once the current one is downloaded
  - mute works for the recording too: sound follows what is on screen
- **Pinch on the tile** opens a zoom popup over the page, keeping the picture proportions (the whole frame at the largest size that fits; the next pinch zooms in); rotating the phone switches expanded / popup views to fullscreen and back
- HD over WebRTC through Home Assistant (~1 s), automatic fallback to MSE / HLS; "no signal" screen with retry
- **Events gallery**: recent events of the camera with label and time (thumbnails with Frigate); tap to play the clip
- Sound on/off
- **Visual editor** with every option, grouped (video, recordings, controls, advanced); shows what automatic choices resolve to
- English and Russian UI (follows the Home Assistant language)

## Ways to use it (with or without Frigate)

| | How the card is set up | What you get | What it needs |
|---|---|---|---|
| **1. Any camera entity** | `entity: camera.driveway` (Reolink, ONVIF, generic…) | snapshot → live → HD (WebRTC through HA's go2rtc), photo, picture-in-picture, quality switch when a main/sub pair exists (`*_clear` / `*_main`) | nothing but Home Assistant 2024.11+ |
| **2. Frigate camera** (recommended with Frigate) | `entity: camera.front` from the Frigate integration | everything from 1 **plus** timeline of recordings, playback, events gallery with clips, optical zoom / PTZ | the [Frigate integration](https://github.com/blakeblackshear/frigate-hass-integration) |
| **2b. Reolink camera** (no Frigate) | `entity: camera.driveway_fluent` from the Reolink integration, `backend: reolink` | everything from 1 **plus** timeline and playback of the recordings on the camera's SD card / NVR, events (person, vehicle, …) with clips, optical zoom | the Reolink integration, a camera / NVR with recording |
| **3. Any streams** | `sd:` / `hd:` (RTSP URL, go2rtc name or camera entity), no entity | live + HD, photo, quality switch; no timeline / events | the Frigate integration — Frigate's go2rtc pulls the URL |
| **4. Direct to Frigate** (`url`) | `entity` + `url: http://<frigate>:5000` | like 2, skipping the HA hop | LAN only, Frigate's **unauthenticated** port — not recommended, see below |

### How the card talks to Frigate (modes 2 and 3)

The card never talks to Frigate itself and holds **no Frigate credentials**. It asks Home Assistant as the logged-in
dashboard user; the Frigate integration forwards the request with its own account:

| Card feature | Request to Home Assistant | Frigate endpoint behind it |
|---|---|---|
| tile live / MSE fallback / `rtsp:` streams | WebSocket `/api/frigate/<instance>/mse/api/ws?src=…` (signed with `auth/sign_path`, 60 s) | go2rtc `/live/mse/api/ws` |
| recording playback | `/api/frigate/<instance>/vod/<camera>/start/<t>/end/<t>/index.m3u8` (signed, 1 h) | `/vod/…` |
| timeline (recorded pieces) | WS `frigate/recordings/get` | `/api/<camera>/recordings` |
| event marks, events gallery | WS `frigate/events/get` | `/api/events` |
| thumbnails, snapshots, clips | `/api/frigate/<instance>/notifications/<id>/{thumbnail.jpg,snapshot.jpg,clip.mp4}` | `/api/events/<id>/…` |
| zoom / PTZ buttons shown? | WS `frigate/ptz/info` | `/api/<camera>/ptz/info` |
| zoom / PTZ move | service `frigate.ptz` | MQTT |

HD of a Frigate camera goes over WebRTC through Home Assistant's own go2rtc (`camera/webrtc/offer`), the first
picture is the entity's `camera_proxy` snapshot — neither touches the Frigate API.

### Connecting the Frigate integration safely

Frigate has two ports: **8971** — authenticated UI/API with roles; **5000** — internal, no authentication, every request
is treated as **admin**. Recommended setup:

1. In Frigate (Settings → Users) create a separate user for Home Assistant with the **`viewer`** role
   (a custom role limited to some cameras also works — the card only shows those cameras).
2. Point the Frigate integration at `http://<frigate>:8971` with that user (auth mode *login*; the integration logs in and
   refreshes Frigate's JWT itself — Frigate has no long-lived API tokens). With Frigate's TLS on, use `https://` and turn
   off certificate validation for a self-signed certificate.
3. Do not publish port 5000 outside the Frigate host / Docker network.

The `viewer` role covers everything the card uses (streams, recordings, events, clips, PTZ info). Only admin-only
integration features are lost: manual events (`frigate.create_event` / `end_event`) and face lists (a harmless 403 for
`/api/faces` appears in the log when face recognition is used).

### Direct mode (`url`) — only for a trusted LAN

`url` makes the browser fetch snapshots and streams straight from Frigate's port 5000. That port has no authentication
(anyone on the network gets admin access), the browser blocks it on an HTTPS dashboard (mixed content), and it stops
working once port 5000 is closed. Prefer mode 2.

## Requirements

| What | Needed for | Required? | Install |
|---|---|---|---|
| Home Assistant **2024.11+** | everything (built-in WebRTC / go2rtc) | **required** | — |
| [HACS](https://hacs.xyz/docs/use/download/download/) | installing / updating the card | **required** (or the manual way below) | see hacs.xyz |
| **Fast Camera Card** (this repo, HACS → Dashboard) | the card itself | **required** | [![Add to HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=daimonkor&repository=fast-camera-card&category=plugin) |
| **Frigate integration** (HACS → Integration) | `backend: frigate`: timeline, recordings, events, PTZ, go2rtc streams / `rtsp://` in `sd`/`hd` | required **only for Frigate features** | [![Add to HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=blakeblackshear&repository=frigate-hass-integration&category=integration) then [![Add integration](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=frigate) |
| **Frigate NVR add-on** (or Frigate on another host) | the NVR the Frigate integration talks to | required **only for Frigate features**, if Frigate is not running elsewhere | 1. [![Add add-on repository](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fblakeblackshear%2Ffrigate-hass-addons) 2. [![Install add-on](https://my.home-assistant.io/badges/supervisor_addon.svg)](https://my.home-assistant.io/redirect/supervisor_addon/?addon=ccab4aaf_frigate&repository_url=https%3A%2F%2Fgithub.com%2Fblakeblackshear%2Ffrigate-hass-addons) |
| **Reolink integration** (built into HA) | `backend: reolink`: SD-card / NVR recordings, events, zoom, floodlight, siren | required **only for Reolink features** | [![Add integration](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=reolink) |

Ordinary camera entities (`backend: ha`) need nothing but the card. Recommended for Frigate: streams `<camera>` (HD) and
`<camera>_sub` (tile) in Frigate's go2rtc config — see [docs/setup.md](docs/setup.md); connect the integration with a
*viewer* user on port 8971, see [Connecting the Frigate integration safely](#connecting-the-frigate-integration-safely).

## Installation

### HACS (recommended)
1. [![Add to HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=daimonkor&repository=fast-camera-card&category=plugin) — or HACS → ⋮ → **Custom repositories** → add `https://github.com/daimonkor/fast-camera-card`, type **Dashboard**.
2. Install **Fast Camera Card** and reload the browser.

### Manual
Copy `fast-camera-card.js` to `config/www/` and add a dashboard resource `/local/fast-camera-card.js` (type *JavaScript module*).

## Configuration

Minimal:

```yaml
type: custom:fast-camera-card
entity: camera.driveway
```

Every option is also in the **visual editor**; the YAML keeps only what differs from the defaults. Nothing else is decided
silently — the only automatic choices are `backend: auto` and empty `sd` / `hd`, and the editor shows what they resolve to.

| Option | Default | Description |
|---|---|---|
| `entity` | — | Camera entity (required unless `sd` is set) |
| `controls` | — | Buttons on the picture: floodlight, siren, two-way audio or **any entity** — see **Buttons** below |
| `backend` | `auto` | Where recordings / events / PTZ come from. `frigate` — the Frigate integration (timeline, events, PTZ, go2rtc streams); `reolink` — the Reolink integration (SD card / NVR recordings, events, zoom); `ha` — live video only (`sd`/`hd` must be camera entities); `auto` — `frigate` for an entity of the Frigate integration, `reolink` for one of the Reolink integration, else `ha` |
| `title` | entity name | Label shown on the card |
| **Video** | | |
| `sd` | Frigate: `<camera>_sub`; HA: `entity` | Tile source — see **Sources** below |
| `hd` | Frigate: the entity (WebRTC, fallback stream `stream` / `<camera>`); HA: `*_clear` / `*_main` sibling, else `entity`; no entity: `sd` | Source for expand / fullscreen / forced HD |
| `quality` | `auto` | `auto` (SD on the tile, HD when opened) · `hd` · `sd`; the ⋮ menu choice overrides it on that device |
| `slow_link` | `true` | quality `auto`: drop HD to SD when the link delivers < 0.85× real time (retry after 2 min) |
| `snapshot` / `snapshot_height` | `true` / `360` | Fresh still picture before live video, its height in px (`0` = full size) |
| `sd_mode` / `hd_mode` | `auto` | Transport when the source is a camera entity: `auto` (WebRTC, then fallback), `webrtc`, `mse`, `hls` |
| **`nvr:` block — recordings, events, PTZ from the `backend` engine** (ignored with `backend: ha`; `frigate:` is accepted as the same block) | | |
| `nvr.timeline` | `true` | Recordings timeline in the opened views |
| `nvr.timeline_window` | `3600` | Seconds shown when the timeline opens |
| `nvr.archive_days` | `0` | How far back the day picker / zoom go; `0` = the oldest recording |
| `nvr.events` / `nvr.media_limit` | `true` / `60` | Events gallery in the ⋮ menu, number of events in it |
| `nvr.ptz` / `nvr.ptz_zoom` | `auto` | PTZ arrows / optical zoom ±: `auto` (what the engine reports), `true`, `false` |
| `nvr.instance` | from the entity | Frigate only: integration `instance_id` |
| **What to show** (all `true`) | | |
| `show_mute` · `show_photo` · `show_pip` · `show_fullscreen` | `true` | Top-bar buttons |
| `show_menu` · `show_expand` · `show_zoom` · `show_quality` | `true` | ⋮ menu and its items; ⋮ hides itself when nothing is left in it |
| `show_name` · `show_status` | `true` | Camera name on the tile, HD / SD badge |
| **Controls** | | |
| `double_tap` | `expand` | `expand`, `fullscreen`, `none` |
| `pinch_popup` | `true` | Pinch on the tile opens a zoom popup over the page |
| `rotate_fullscreen` | `true` | Phone turned landscape → an open view goes fullscreen (and back) |
| `muted` | `true` | Start without sound (browsers allow sound only after a tap) |
| `ui_timeout` | `6` | Seconds until the controls hide (`0` = never) |
| **Advanced** | | |
| `hide_grace` | `2.5` | Seconds the streams keep running after the page is hidden |
| `offline_after` | `9` | Seconds without a picture before the "no signal" screen |
| `url` | — | Direct Frigate host, e.g. `http://192.168.1.10:5000` — unauthenticated port, trusted LAN only (see [Direct mode](#direct-mode-url--only-for-a-trusted-lan)) |

Examples — the recorder is always named in `backend`, its options in `nvr:`:

```yaml
type: custom:fast-camera-card
entity: camera.front
backend: frigate          # frigate | reolink | ha | auto — the editor always writes it
nvr:
  ptz: false              # no pan / tilt, optical zoom stays
  timeline_window: 21600
---
type: custom:fast-camera-card
entity: camera.attic_fluent  # Reolink integration, no Frigate
backend: reolink
```

**Reolink engine** — what to expect: playback goes file by file from the camera's SD card / NVR (Reolink records motion
clips, so the timeline has gaps; a tap in a gap jumps to the next clip); events are the clips' AI labels (person,
vehicle, animal…) without thumbnails; optical zoom uses the camera's `number.*_zoom` entity, pan/tilt is not wired yet.
Everything goes through Home Assistant's media source (`media_source/resolve_media`) — the card holds no camera credentials.

Without a recorder integration the card works with `backend: ha` and camera entities; if a card needs Frigate
(`backend: frigate`, or a go2rtc stream name / URL in `sd` / `hd`) and the integration is missing, it says so on the card.
Flat keys (`ptz:`, `timeline:`, `events:` …) are still accepted.

**Sources** (`sd` / `hd`) — each is one of:
- `camera.xxx` — a Home Assistant camera entity: WebRTC through HA's go2rtc (fallback MSE for Frigate cameras, HLS otherwise);
- *(Frigate)* a stream name from Frigate's go2rtc config, e.g. `front_sub` — MSE through the HA Frigate proxy;
- *(Frigate)* a URL, e.g. `rtsp://user:pass@192.168.1.20:554/sub` — pulled by Frigate's go2rtc, MSE through the HA Frigate proxy.
  Without Frigate add the RTSP URL to Home Assistant as a camera (Generic Camera integration) and use that entity.

```yaml
type: custom:fast-camera-card
entity: camera.front     # Frigate camera: timeline, events, PTZ
sd: front_sub            # tile
hd: camera.front         # opened (WebRTC through HA)
---
type: custom:fast-camera-card   # no entity, no Frigate camera: just two streams
title: Garage
sd: rtsp://user:pass@192.168.1.30:554/h264Preview_01_sub
hd: rtsp://user:pass@192.168.1.30:554/h264Preview_01_main
```

Older options still work as aliases: `sub_stream` / `rtsp` → `sd`; `hd_entity` / `rtsp_hd` → `hd`; `sub_mode` → `sd_mode`; `stream` = the HD
fallback stream of a Frigate camera.

More: [docs/configuration.md](docs/configuration.md) · [docs/setup.md](docs/setup.md) · [docs/troubleshooting.md](docs/troubleshooting.md)


## Buttons (`controls:`)

A list; its order is the order of the buttons. Anything that does not fit in one row of the top bar goes to the ⋮ menu (from the end of the list).
Nothing is picked automatically: an item without an entity gives no button. In the visual editor the dropdowns list every entity of the right type —
the camera's own device first, then its area, then the rest.

```yaml
controls:
  - preset: talk                     # 🎤 two-way audio (needs HTTPS and a speaker backchannel in go2rtc)
    source: card                     # card = this card's live stream; or a go2rtc stream name / camera.xxx
    level: number.front_volume       # speaker volume slider while talking
  - preset: light                    # 🔦
    entity: light.front_floodlight
    level: self                      # brightness slider (dimmable light)
    level_from: number.front_floodlight_turn_on_brightness   # optional: brightness shown before turning on
  - preset: siren                    # 🚨
    entity: siren.front_siren
    level: number.front_volume       # volume slider; `self` = the siren's own volume_level
    duration: 10                     # s; 0 = until turned off
  - entity: lock.gate                # any entity
    icon: mdi:gate-open
    confirm: on                      # ask only before unlocking
  - entity: script.open_gate
    name: Gate
  - entity: cover.garage
    level: self                      # position slider
    place: menu                      # straight to ⋮
```

| Key | Values |
|---|---|
| `preset` | `light`, `siren`, `talk` — icon, colour and confirm defaults; a plain string (`- light`) is a preset, a string with a dot is an entity |
| `entity` | any `light`, `switch`, `input_boolean`, `siren`, `fan`, `cover`, `valve`, `lock`, `button`, `input_button`, `script`, `scene`, `automation`, `number`, `input_number`, `media_player` |
| `source` | talk only: `card`, a go2rtc stream (Frigate) or `camera.xxx` |
| `action` | `toggle` (default for on/off types), `on` (only turn on / open), `press` (default for button / script / scene / automation), `hold` (on while held); `number` / `media_player` open their slider |
| `level` | slider: `self` (the entity's own brightness / volume / speed / position) or another `number` / `input_number` / `media_player` |
| `confirm` | `true`, `false`, `on` (ask only before turning on); presets light / siren: `true` |
| `duration` | s; passed to the service when it takes one (siren), otherwise the card switches it off itself |
| `data` | extra service data (`tone`, `code`, script variables…) |
| `name` · `icon` · `icon_off` · `color` · `place` (`bar` / `menu`) | look and placement |

Entities that report no state (a Reolink siren, buttons, scripts) are lit by the card while it knows they are on.
Configs written before 1.27 (`light`, `siren`, `talk`, `volume`, `light_level`, `siren_volume`, … keys) keep working with their old automatic search;
opening the card in the visual editor converts them to `controls:` once, with what was found written out.

## Development and releases

- `main` — development; changes are tested on a separate test dashboard first.
- Tests (run in the browser on a dashboard with the card): `tests/smoke.js` (card behaviour), `tests/perf.js` (speed), `tests/rotate.js` (phone rotation). Load one and call `await fccSmoke({ tag: 'fast-camera-card' })`, `fccPerf(...)` or `fccRotate(...)`.
- `release` — only tested code. Pushing `main` → `release` makes a GitHub Action create release `v<FCC_VERSION>`; HACS then offers the update.
- The version is the `FCC_VERSION` constant at the top of `fast-camera-card.js`; without bumping it no release is created.
