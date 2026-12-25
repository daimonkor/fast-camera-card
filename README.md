# Fast Camera Card

[![hacs](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz)
[![release](https://img.shields.io/github/v/release/daimonkor/fast-camera-card)](https://github.com/daimonkor/fast-camera-card/releases)

A camera card for Home Assistant that shows a picture **at once** and then makes it better:

1. **Snapshot** — a small fresh JPEG the moment the card opens.
2. **Live** — the low-resolution sub-stream, first frame in about 1–2 s.
3. **HD** — the main stream, only when you expand the card or go fullscreen. Live keeps playing until HD has a frame, so the picture never goes black.

Everything goes through Home Assistant, so it works at home, remotely and over HTTPS. All you need is a camera entity.
Frigate and the Reolink integration are optional: with them you also get recordings, a timeline and events.

Документация на русском: [docs/README.ru.md](docs/README.ru.md) · Українською: [docs/README.uk.md](docs/README.uk.md)

## Contents

- [Quick start](#quick-start)
- [What you get](#what-you-get)
- [Pick your setup](#pick-your-setup)
- [Buttons on the picture (`controls:`)](#buttons-on-the-picture-controls)
- [All options](#all-options)
- [Slow connection: light stream from Home Assistant](#slow-connection-4g-weak-wi-fi-light-stream-from-home-assistant)
- [What ffmpeg does here, in plain words](#what-ffmpeg-does-here-in-plain-words)
- [Updates with a backup, like add-ons](#updates-with-a-backup-like-add-ons)
- [Frigate: how the card talks to it, and safe setup](#frigate-how-the-card-talks-to-it-and-safe-setup)
- [Help, bugs and ideas](#help-bugs-and-ideas)
- [Development and releases](#development-and-releases)

## Quick start

1. Install with HACS: [![Add to HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=daimonkor&repository=fast-camera-card&category=integration)
   (or HACS → ⋮ → **Custom repositories** → `https://github.com/daimonkor/fast-camera-card`, type **Integration**) → **Download** → restart Home Assistant →
   [![Add integration](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=fast_camera) (one click, nothing to fill in). That's all: the integration brings the card with it and loads it on every dashboard (no dashboard resource),
   and one HACS update updates both.
   Without HACS: copy `custom_components/fast_camera` from the release's `fast_camera.zip` to `config/custom_components/`, restart, add the integration.
   *Updating from 1.32 or older* (installed as a HACS **Dashboard** item): HACS → Fast Camera Card → ⋮ → **Remove**, then add it again as above with type
   **Integration**. If you had added `/hacsfiles/…` or `/local/fast-camera-card.js` as a dashboard resource by hand, delete it (Settings → Dashboards → ⋮ → Resources).
2. Add a card:

   ```yaml
   type: custom:fast-camera-card
   entity: camera.driveway
   ```

3. Open the card in the **visual editor**. Every option is there, grouped, and it shows what the automatic choices resolve to.
   The YAML keeps only what you changed.

Needs Home Assistant **2024.11** or newer (the **Create backup** switch on updates needs Home Assistant's backup system from 2025.1).
Nothing else to install: the video conversion for slow links uses the ffmpeg that is already inside Home Assistant (see [below](#what-ffmpeg-does-here-in-plain-words)).

## What you get

**Video**
- Snapshot → live → HD, with automatic reconnect when the tab comes back or a stream stalls; a "no signal" screen with Retry. While the video is still starting, the still picture is refreshed again and again, so the tile shows what happens now from the first moment.
- Loading shows only a thin bar at the bottom of the picture, never a spinner over it.
- HD over WebRTC through Home Assistant (about 1 s), falling back to MSE / HLS by itself; for a camera without Frigate, a 720p copy from the integration is the last resort.
- **Quality** in the ⋮ menu: **Auto** (sub-stream on the tile, the original when opened, SD on a slow link), **Original** (the camera's full quality, never re-encoded, no automatic fallback), **720p** (a copy made by the integration, for cameras not in Frigate) or **SD**. A quality picked by hand lasts while the view is open; closing it goes back to the card's `quality`.
- The **resolution badge** in the bottom corner shows the real size of the picture that plays now and how many frames per second are really shown (e.g. `2048×1536 · 15 fps`).
- **Recovers by itself after a Home Assistant restart**: while HA starts the card shows loading instead of an error, then picks Frigate and the streams up again without a page reload.
- Digital zoom 1× / 2× / 4×, pinch, mouse wheel, drag to pan. The pinch works like in phone camera apps (Reolink): the picture stays under your fingers, two fingers pan while zooming, it springs back at the edges, a swipe glides on, a double tap on a zoomed picture returns to 1×. A pinch on the tile opens a player popup over the page (whole frame); the next pinch zooms; the picture is letterboxed in it and zooming fills the black bands first, like the Reolink app.
- **Save photo** of the current frame in full resolution, as `Camera_YYYY-MM-DD_HH-MM-SS.jpg`.
- **Record video** of what the card shows (live or a recording being played): ● starts, a red `● 01:23` timer runs at the bottom, ■ (or a tap on the timer) stops and saves `Camera_YYYY-MM-DD_HH-MM-SS.mp4` (WebM where the browser cannot write MP4). The SD → HD switch and quality changes during the recording do not break the file; sound is recorded when the stream has it. Recording is done in the browser, so it sends nothing extra over a slow link; it stops by itself after 30 minutes. On a phone the file goes to the share sheet (Gallery, Telegram…), in the HA app to its downloads.
- **Picture in picture**. On an HTTPS dashboard in desktop Chrome / Edge / Firefox it gets its own window with Auto / HD / SD, sound, microphone, the `controls:` buttons (floodlight, siren… — ones that ask for confirmation need a second tap) and photo. Opening it keeps the sound on. Over plain http browsers only give their own video window: it switches to HD a few seconds after opening and has pause (stops the stream, no traffic) and sound; the microphone stays on the card. In the Home Assistant app the mini window shows the sound / quality state; the app does not let a page add buttons there.
- **Phone fullscreen** keeps the buttons clear of the camera cutout (portrait and landscape).
- **Home Assistant app on macOS** (and other browsers without MediaSource / WebRTC): live video goes over HLS there. The integration makes a quick HLS for it — the camera's own stream, unchanged, in half-second pieces: the picture is there in 2–3 s, and at once if the camera was watched in the last 2 minutes (Home Assistant's own HLS, the fallback, needs 10–12 s). For camera entities; a card that only has a go2rtc stream name cannot play in that app.
- Sound on / off.

**Opened views**
- The tile and the opened views take the shape of the camera's picture (4:3, 16:9…) and follow it when the camera's resolution changes, without a page reload.
- Tap shows or hides the buttons. A double tap or a pinch on the tile opens the camera popup (whole frame, with the timeline). A click on the dimmed page around it or `Esc` closes it.
- **On a desktop** the popup fills the browser window up to a 32 px margin and follows the picture's shape (no black bands at the sides). Its buttons sit in a header strip above the picture, so they never cover the camera's name and clock; the close button ✕ is the last button of that strip, at the right end, as in Material 3 dialogs.
- **On a phone** the popup takes the whole screen height; the expanded view held upright is a bottom sheet; turning the phone sideways goes fullscreen. The system Back gesture (Android, also in the Home Assistant app) closes the view.
- Opened views look like a phone video player: the picture on top, buttons and timeline below, the page dimmed behind. "Expand" is not in the ⋮ menu where the picture is already as big as it gets (popup, fullscreen).

**Recordings** (with Frigate or the Reolink integration)
- **Timeline** in the opened views: ⟲10 / ⟳10 s, 1–8× speed, like the Reolink app: the playhead stays in the centre and the scale moves under it; drag (finger or mouse, with a fling) to scroll in time, tap a point to play it, pinch / mouse wheel / − + to zoom from 10 minutes to 4 days; the scale slides along while a recording plays (the playhead never runs off the right edge) and with the clock in live, pick any day of the archive, LIVE to come back.
  In live, ⟳10 s and the speed are shown greyed out (they work only in a recording); ⟲10 s jumps into the recording. A window over two days shows a short date range (`07.12 – 08.12`).
- **A tap on the timeline** shows a still of that moment at once, then the video; gaps are skipped to the next recording. On a slow link the recording comes as a light stream, see [Slow connection](#slow-connection-4g-weak-wi-fi-light-stream-from-home-assistant).
- Coloured **event marks** (person, vehicle, animal, sound, motion). A tap plays the event from 2 s before and shows its card: snapshot, time, zone, length, recognised name or plate, Frigate's GenAI description.
  The legend under the timeline is a filter.
- **Events gallery** in the ⋮ menu; a tap plays the clip.
- **PTZ** arrows and optical zoom (Frigate); optical zoom on Reolink cameras.

**Buttons** for the camera's floodlight, siren, two-way audio (talk through the camera's speaker) or any other Home Assistant entity, such as a gate or a lock.
See [Buttons on the picture](#buttons-on-the-picture-controls).

The interface follows the Home Assistant language (English, Russian, Ukrainian; other languages get English).

## Pick your setup

| Setup | What you get | What it needs |
|---|---|---|
| **Any camera entity** (Reolink, ONVIF, generic…) | live video, HD, photo, picture in picture, quality switch (a main / sub pair `*_clear` / `*_main`, or the integration's 720p / 540p copy for a camera with one stream) | nothing else |
| **Frigate camera** — recommended with Frigate | all of the above **plus** timeline, recordings, events with clips, PTZ | the [Frigate integration](https://github.com/blakeblackshear/frigate-hass-integration) |
| **Reolink camera**, no Frigate | all of the first row **plus** timeline and recordings from the camera's SD card / NVR, events with clips, optical zoom | the Reolink integration (built into HA) |
| **Just streams**, no entity | live and HD from RTSP URLs or go2rtc stream names, photo, quality switch | the Frigate integration (its go2rtc pulls the URL) |

Where recordings come from is set by `backend`: `frigate`, `reolink`, `ha` (live video only) or `auto`
(Frigate for a Frigate camera, Reolink for a Reolink camera, otherwise `ha`). The editor always writes it out.
Recording options go in one `nvr:` block.

```yaml
# Frigate camera
type: custom:fast-camera-card
entity: camera.front
backend: frigate
nvr:
  ptz: false              # no pan / tilt arrows, optical zoom stays
  timeline_window: 21600  # timeline opens on the last 6 hours
```

```yaml
# Reolink camera, no Frigate
type: custom:fast-camera-card
entity: camera.attic_fluent
backend: reolink
```

```yaml
# two streams, no entity (needs the Frigate integration)
type: custom:fast-camera-card
title: Garage
sd: rtsp://user:pass@192.168.1.30:554/h264Preview_01_sub
hd: rtsp://user:pass@192.168.1.30:554/h264Preview_01_main
```

**About Reolink recordings.** The camera records motion clips, so the timeline has gaps; a tap in a gap jumps to the next clip,
and short clips play back to back. Events are the clips' AI labels (person, vehicle, animal…) without thumbnails. Optical zoom
uses the camera's `number.*_zoom` entity; pan / tilt is not wired yet. The card goes through Home Assistant's media source and
never sees the camera's password.

**Without any recorder** use `backend: ha` with camera entities. An RTSP camera can be added to Home Assistant with the
Generic Camera integration. If a card needs Frigate and the integration is missing, the card says so.

**What to install**

| What | Needed for | Install |
|---|---|---|
| Home Assistant 2024.11+ | everything | — |
| [HACS](https://hacs.xyz/docs/use/download/download/) | installing and updating the card (or copy it by hand) | see hacs.xyz |
| Fast Camera Card | the card and its small server part (one integration) | [![Add to HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=daimonkor&repository=fast-camera-card&category=integration) then [![Add integration](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=fast_camera) |
| Frigate integration | `backend: frigate`, go2rtc stream names and `rtsp://` in `sd` / `hd` | [![Add to HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=blakeblackshear&repository=frigate-hass-integration&category=integration) then [![Add integration](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=frigate) |
| Frigate NVR add-on (or Frigate on another host) | the recorder the Frigate integration talks to | [![Add add-on repository](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fblakeblackshear%2Ffrigate-hass-addons) [![Install add-on](https://my.home-assistant.io/badges/supervisor_addon.svg)](https://my.home-assistant.io/redirect/supervisor_addon/?addon=ccab4aaf_frigate&repository_url=https%3A%2F%2Fgithub.com%2Fblakeblackshear%2Ffrigate-hass-addons) |
| Reolink integration | `backend: reolink` | [![Add integration](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=reolink) |

With Frigate, name the streams `<camera>` (HD) and `<camera>_sub` (tile) in Frigate's go2rtc config — see [docs/setup.md](docs/setup.md).

## Buttons on the picture (`controls:`)

`controls:` is a list of buttons, in the order they appear. Whatever does not fit in one row moves to the ⋮ menu, starting from the end of the list.
**No `controls:` means no buttons.** The card never looks for entities by itself.

The easiest way is the visual editor, section **Buttons**: add a button, pick a preset or an entity. The dropdowns list every entity
of the right type, with the camera's own device first, then its area, then the rest.

```yaml
controls:
  - preset: talk                     # 🎤 two-way audio
    source: card                     # this card's stream; or a go2rtc stream name / camera.xxx
    level: number.front_volume       # speaker volume slider while talking
  - preset: light                    # 🔦 floodlight
    entity: light.front_floodlight
    level: self                      # brightness slider
    level_from: number.front_floodlight_turn_on_brightness   # optional: brightness shown before turning on
  - preset: siren                    # 🚨
    entity: siren.front_siren
    level: number.front_volume       # volume slider
    duration: 10                     # seconds; 0 = until turned off
  - entity: lock.gate                # any entity
    icon: mdi:gate-open
    confirm: on                      # ask only before unlocking
  - entity: script.open_gate
    name: Gate
  - entity: cover.garage
    level: self                      # position slider
    place: menu                      # always in ⋮
```

| Key | What it does |
|---|---|
| `preset` | `light`, `siren` or `talk`: sets the icon, colour and whether to ask first. A plain string works too: `- light` is a preset, `- switch.porch` is an entity |
| `entity` | the entity to control: `light`, `switch`, `input_boolean`, `siren`, `fan`, `cover`, `valve`, `lock`, `button`, `input_button`, `script`, `scene`, `automation`, `number`, `input_number`, `media_player` |
| `source` | talk only: `card` (this card's stream), a go2rtc stream name (Frigate) or `camera.xxx` |
| `action` | `toggle` (default for things that turn on and off), `on` (only turn on / open), `press` (default for buttons, scripts, scenes, automations), `hold` (on while you hold it). `number` and `media_player` open a slider |
| `level` | a slider: `self` (the entity's own brightness, volume, speed or position) or another `number` / `input_number` / `media_player` |
| `confirm` | `true` (ask before every switch), `false` (never), `on` (ask only before turning on). Light and siren ask by default |
| `duration` | seconds; sent to the service when it accepts one (siren), otherwise the card turns it off itself |
| `data` | extra service data (`tone`, `code`, script variables…) |
| `name`, `icon`, `icon_off`, `color` | how the button looks |
| `place` | `bar` (default) or `menu` |

Two-way audio needs an **HTTPS** dashboard and a camera whose go2rtc stream has a speaker backchannel. Tap to talk, tap again to stop.
Entities that report no state (a Reolink siren, buttons, scripts) are lit by the card while it knows they are on.

> **Upgrading from 1.27 or older:** the old keys `light`, `siren`, `talk`, `volume`, `light_level`, `siren_volume`, `show_light`… are no longer read.
> Add the buttons again under `controls:` (in the editor: section **Buttons**).

## All options

| Option | Default | What it does |
|---|---|---|
| `entity` | — | Camera entity. Required unless `sd` is set |
| `title` | entity name | Name shown on the card |
| `backend` | `auto` | Where recordings, events and PTZ come from: `frigate`, `reolink`, `ha` or `auto` (see [Pick your setup](#pick-your-setup)) |
| `controls` | — | Buttons on the picture, see [above](#buttons-on-the-picture-controls) |
| **Video** | | |
| `sd` | Frigate: `<camera>_sub`; otherwise `entity` | Source for the tile |
| `hd` | Frigate: the entity; otherwise its `*_clear` / `*_main` sibling, else `entity` | Source for expanded / fullscreen / HD |
| `mid` | — | Optional middle stream (a go2rtc name, e.g. `front_mid`): in Auto an opened camera steps original → middle → `sd` on a weak link and climbs back; also a choice in the quality menu |
| `quality` | `auto` | `auto`, `hd` (shown as Original: the camera's own full quality), `720` (a 720p copy encoded by the Fast Camera server, for cameras not in Frigate) or `sd`; a quality picked in the ⋮ menu or on the timeline lasts while the view is open; closing it goes back to this one. A quality chosen by hand is kept, with no automatic fallback |
| `slow_link` | `true` | In `auto`, drop HD to SD when the connection can't keep up (retries after 2 minutes) |
| `snapshot` / `snapshot_height` | `true` / `360` | Show a still picture before live video; its height in px (`0` = full size) |
| `sd_mode` / `hd_mode` | `auto` | Transport for camera entities: `auto`, `webrtc`, `mse`, `hls`; `sd_mode: light` = the integration's 540p copy on the tile (a camera with one stream) |
| **Recordings** — the `nvr:` block, ignored with `backend: ha` | | |
| `nvr.timeline` | `true` | Timeline in the opened views |
| `nvr.timeline_window` | `3600` | Seconds shown when the timeline opens |
| `nvr.archive_days` | `0` | How far back you can go; `0` = to the oldest recording |
| `nvr.events` / `nvr.media_limit` | `true` / `60` | Events gallery in the ⋮ menu and how many events it holds |
| `nvr.known_sub_labels` | none | Sub labels of objects you know (e.g. `[my_truck]` from Frigate object classification). Their events are marked as **Known**: own colour on the timeline, a separate «Known» legend chip with its count (tap to hide / show), «Known: my_truck» in the event card and the gallery. Nothing is removed; Frigate alerts and notifications are not affected. Case-insensitive |
| `nvr.ptz` / `nvr.ptz_zoom` | `auto` | PTZ arrows / optical zoom: `auto` (what the recorder reports), `true`, `false` |
| `nvr.instance` | from the entity | Frigate only: the integration's `instance_id` |
| `nvr.quality` | `auto` | Recording quality when a recording starts: `auto`, `hd` (Original) or `sd` (the light stream) |
| **What to show** | | |
| `show_mute`, `show_photo`, `show_record`, `show_pip`, `show_fullscreen` | `true` | Top bar buttons |
| `show_menu`, `show_expand`, `show_zoom`, `show_quality`, `show_events` | `true` | The ⋮ menu and its items; ⋮ hides itself when empty |
| `show_name`, `show_status`, `show_timeline` | `true` | Camera name, resolution and FPS badge (bottom corner, the size and frame rate of the picture that plays now), timeline |
| **Behaviour** | | |
| `double_tap` | `expand` | `expand` (the popup a pinch opens, with the timeline), `fullscreen` or `none` |
| `pinch_popup` | `true` | Pinch on the tile opens a zoom popup |
| `rotate_fullscreen` | `true` | Turning the phone sideways makes an open view fullscreen |
| `muted` | `true` | Start without sound (browsers allow sound only after a tap) |
| `ui_timeout` | `6` | Seconds until the buttons hide (`0` = never) |
| **Advanced** | | |
| `hide_grace` | `2.5` | Seconds the streams keep running after the page is hidden |
| `offline_after` | `9` | Seconds without a picture before "no signal" |
| `url` | — | Talk to Frigate directly, e.g. `http://192.168.1.10:5000`. Trusted LAN only, see [below](#direct-mode-url) |

**Sources** (`sd` / `hd`) can be:
- `camera.xxx` — a Home Assistant camera (WebRTC through HA);
- a stream name from Frigate's go2rtc config, e.g. `front_sub` (Frigate integration);
- a URL, e.g. `rtsp://user:pass@192.168.1.20:554/sub`, pulled by Frigate's go2rtc (Frigate integration).

```yaml
type: custom:fast-camera-card
entity: camera.front     # Frigate camera: timeline, events, PTZ
sd: front_sub            # tile
hd: camera.front         # opened, WebRTC through HA
```

Older names still work: `sub_stream` / `rtsp` → `sd`, `hd_entity` / `rtsp_hd` → `hd`, `sub_mode` → `sd_mode`, a `frigate:` block = `nvr:`,
flat `ptz:` / `timeline:` / `events:` = the same keys in `nvr:`. `stream` is the HD fallback stream of a Frigate camera.

More: [docs/configuration.md](docs/configuration.md) · [docs/setup.md](docs/setup.md) · [docs/troubleshooting.md](docs/troubleshooting.md)

## Slow connection (4G, weak Wi-Fi): light stream from Home Assistant

The Fast Camera Card integration (`custom_components/fast_camera`, installed with the card) has a small server part. With it, Home Assistant re-encodes recordings to a light stream on the fly with its own ffmpeg (360p / 540p / 720p, 0.3–1.5 Mbit/s instead of 3–4 Mbit/s of the original). How it works: [What ffmpeg does here](#what-ffmpeg-does-here-in-plain-words).

- **A tap on the timeline** shows a still of that moment at once (~0.2–0.4 s), then the video starts in 540p (~2–3 s on 1 Mbit/s).
- **Quality button** while a recording plays: **Auto** (starts light, goes up to the original only on a steady measured connection, about 5 Mbit/s or more; down when it stalls), **Original** (always the recorder's own video, waits on a slow link), **SD** (always the light stream). A choice lasts while the view is open; `nvr: { quality: auto | hd | sd }` sets the default.
- **One player per recording, like YouTube**, for any source (a Frigate hour, a Reolink file, any Home Assistant media-source recording). The quality changes inside the same buffer, with no pause and no grey frames. Only the level being watched is encoded. A camera that records its own light copy (Reolink sub-stream files) plays that copy and nothing is encoded.
- **When loading takes longer than a second**, the still shows what it is waiting for: "The camera is looking for the recording on its card…" (Reolink), "Compressing for a slow connection…" or "The camera is sending the video · 350 KB/s".
- **Gaps are skipped.** A tap where nothing was recorded plays the next recording. With nothing recorded after that moment, the card goes live.
- **Any source, Frigate not needed:** the server takes a Home Assistant camera entity (live), any media-source recording and, when installed, a Frigate recording span. Recordings on the timeline today: Frigate and Reolink (SD card / NVR through the HA Reolink integration).
- **A camera with one stream only** (plain RTSP, no sub-stream): the tile plays a light 540p copy, HD stays the camera's own stream (`sd_mode: light` forces it, another `sd_mode` turns it off).

It is part of the Fast Camera Card integration (see Quick start): nothing extra to install or configure.

Load: only the quality being watched is encoded (another one starts when the player switches), at twice real time after a quick start, at low priority so Home Assistant itself stays responsive; the encoder stops once it is 30 s ahead of the viewer, and on HD nothing is encoded. At most 3 recording streams and 2 live streams run at once; a stream nobody watches stops after 30 s.

## What ffmpeg does here, in plain words

**ffmpeg** is the standard free program for converting video. Home Assistant already has it inside (it uses it for cameras and streams), so Fast Camera Card adds nothing to install: its server part runs the same ffmpeg. Only on a Home Assistant Core install in a Python venv must ffmpeg be installed on the system yourself.

**Why it is needed.** Cameras record in full quality, for example 2048×1536 at 3–4 Mbit/s. On home Wi-Fi that plays at once. Over 4G, a weak Wi-Fi or remote access through a relay (Tailscale, Nabu Casa) the link often carries 1 Mbit/s or less, and the original then loads for a long time or stutters. ffmpeg makes a smaller copy of the same video while you watch (360p, 540p or 720p, 0.3–1.5 Mbit/s), and that copy plays without waiting. On a fast link nothing is converted: the original plays as it is.

**How it works**, for a tap on the timeline:

1. **A still at once.** The card asks the integration for a frame of that moment. ffmpeg reads a few seconds of the recording, takes one frame and returns a small JPEG, shown in about 0.2–0.4 s.
2. **One player with a quality ladder**, like YouTube. The integration gives the card a playlist (HLS) with the levels 360 / 540 / 720 and the original. Each level is the recording cut into 2-second pieces.
3. **Pieces are made on demand.** When the player asks for a piece of a light level, ffmpeg starts at that point: it reads the recording from the recorder (a Frigate recording, a Reolink file through Home Assistant, any media-source file), decodes it once, makes the picture smaller, removes a little noise and encodes H.264 with a key frame every 2 s and mono AAC sound. The pieces go to a temporary folder, and Home Assistant serves them through its own web server with its own login.
4. **The player picks the level.** It measures how fast pieces arrive and moves up or down inside the same buffer, without a pause or a grey frame. On **Original** the recorder's own pieces pass through unchanged and ffmpeg does not run.
5. **It stops by itself.** ffmpeg stops once it is 30 s ahead of what you watch, or when nobody has asked for 30 s; the temporary files are deleted after 2 minutes.

**Live video** is re-encoded only for a camera with one stream (no sub-stream): the tile then plays a light 540p copy, and an opened view uses a 720p copy if WebRTC and HLS show no picture. A camera with a sub-stream, or a Frigate camera, plays live as it is. Where only HLS plays (the Home Assistant app on macOS, or WebRTC finds no way) ffmpeg cuts the live stream into half-second pieces without touching the picture: about 1–3 % of a processor core per camera, one process for all viewers, stopped 2 minutes after the last one.

**Load on Home Assistant.** Software encoding (x264, "superfast") on Home Assistant's own processor, no video card needed. So that Home Assistant itself stays responsive, ffmpeg runs at a low priority, reads the recording at most at twice real time after a quick start, encodes only the level being watched, and at most 3 recording and 2 live conversions run at once (plus up to 8 live streams that are only cut into pieces, not re-encoded). One light stream takes roughly half to one processor core.

**Privacy.** Everything stays inside Home Assistant: ffmpeg gets recordings through Home Assistant (signed short-lived links) or the Frigate integration, stream links are random and expire, and camera passwords are hidden in the log.

### Showing the streams as they are on 4G, step by step

Goal: on a slow link the card does not shrink or re-encode anything, it shows exactly what the camera and the recorder give. Settings are **per card**: repeat this for every camera card.

1. Open the dashboard → ✏️ **Edit dashboard** → click the camera card → the card editor opens.
2. Section **Video (works without Frigate)**:
   - **SD transport (camera entity)** → `WebRTC` (`sd_mode: webrtc`). The Home Assistant app on macOS has no WebRTC: there the card takes HLS by itself, whatever is set here.
   - **HD transport (camera entity)** → `WebRTC` (`hd_mode: webrtc`).
   - **Auto: drop to SD on a slow link** → off (`slow_link: false`). This is not ffmpeg: in Auto the card switches an opened view from the original back to the camera's sub-stream when the link can't keep up. Off = the original stays, even if it stutters.
   - For a **Frigate camera** leave both transports on `Auto`: Frigate's live video never goes through ffmpeg; only the last switch matters.
3. At the bottom of the editor → **Show code editor** and add the recordings line (it has no field in the visual editor):
   ```yaml
   nvr:
     quality: hd      # recordings start as the original, never the light stream
   ```
4. **Save.**

The whole card then looks like this:

```yaml
type: custom:fast-camera-card
entity: camera.driveway
sd_mode: webrtc      # tile: the camera's own stream
hd_mode: webrtc      # opened view: the camera's own main stream, no 720p copy
slow_link: false     # opened view: stay on the original on a slow link (not ffmpeg)
nvr:
  quality: hd        # recordings: the original, passed through untouched
```

What you see on 4G after that:

| Where | What plays | On a slow link |
|---|---|---|
| Tile | the camera's sub-stream as is (a camera with one stream: its only stream) | loads slower, no light copy |
| Opened view / fullscreen | the camera's main stream as is | stays on it, may stutter |
| Recording after a timeline tap | Frigate's own recording / the camera's own file | first frame can take tens of seconds |
| Resolution badge | the real size and frame rate of what plays, e.g. `2048×1536 · 15 fps` | — |

`Default quality` (`quality`) stays **Auto**: the tile plays the sub-stream and the opened view the original. `Original` (`quality: hd`) would play the main stream on the tile too, which is heavy on 4G.

What still touches ffmpeg, and why: see the table and the list below.

### Turning ffmpeg off

There is no single "off" switch: ffmpeg runs only when the card asks for a light copy, and three card options make sure it never asks. Set them per card: `sd_mode` and `hd_mode` are in the visual editor, section **Video** (SD / HD transport); `nvr.quality` is YAML only (the editor's code view):

```yaml
type: custom:fast-camera-card
entity: camera.driveway
sd_mode: webrtc      # tile
hd_mode: webrtc      # opened view
nvr:
  quality: hd        # recordings
```

What each one does, and what you give up:

| Option | Without it (`auto`) | With it | What you lose |
|---|---|---|---|
| `sd_mode: webrtc` (or `hls`) | A camera with one stream only (no sub-stream) gets a light 540p copy on the tile, made by ffmpeg | The tile plays the camera's own stream | On a slow link that camera's tile loads its full stream. With `webrtc` there is no fallback to HLS if WebRTC finds no way (the Home Assistant app on macOS, which has no WebRTC, plays HLS anyway) |
| `hd_mode: webrtc` (or `hls`) | An opened view of a non-Frigate camera tries WebRTC, then HLS (the integration's quick one, then Home Assistant's own), and as a last resort a 720p copy made by ffmpeg; the ⋮ menu offers **720p** | Only the chosen transport, no 720p copy, no **720p** item in the menu | If that transport shows nothing, the view stays on the sub-stream / "no signal" instead of the copy |
| `nvr.quality: hd` | Recordings start in **Auto**: a light stream encoded by ffmpeg, the original only on a steady fast link | Recordings always start as the **Original**: Frigate's own HLS or the camera's file, passed through untouched | Over 4G / a relay the first frame of a recording can take tens of seconds |

Frigate cameras are never re-encoded for live video (their sub-stream comes from Frigate's go2rtc), so for them only `nvr.quality` matters.

Three things still go through ffmpeg even with all three:

- **The still frame after a tap on the timeline**: one small JPEG of that moment (a fraction of a second of work, nothing runs afterwards).
- **A quality picked by hand**: the recording quality button on the timeline still offers Auto / SD, and picking one starts ffmpeg for that view. The choice lasts until the view is closed. `show_quality: false` hides only the ⋮ menu item, not this button.
- **Live video in the Home Assistant app on macOS**: ffmpeg only cuts the camera's stream into pieces for it, nothing is re-encoded.

If you never want ffmpeg to run at all, the only way today is to not use recordings, not to watch in the macOS app, and keep the three options above; removing the integration is not an option, because it is also what loads the card.

## Updates with a backup, like add-ons

The integration has its own update entity, **Fast Camera Card** (Settings → Updates). Its update dialog has Home Assistant's **Create backup** switch, the same as add-ons and ESPHome have. **Update** on the HACS / Marketplace page opens this dialog too. With it on, Home Assistant makes a backup before the update (Settings → System → Backups: Home Assistant settings with `custom_components`, without the database and add-ons, so it is quick; the newest such backup is kept), then installs the new version: through HACS when HACS manages the integration, otherwise straight from the GitHub release. Then restart Home Assistant (a repair offers it). To go back, restore that backup in Settings → System → Backups.

HACS's own update entry for this repository is hidden, so the update is not listed twice; it comes back if the integration is removed.

## Frigate: how the card talks to it, and safe setup

The card never talks to Frigate itself and holds **no Frigate password**. It asks Home Assistant as the logged-in user,
and the Frigate integration forwards the request with its own account:

| Card feature | Request to Home Assistant | Frigate behind it |
|---|---|---|
| live, MSE fallback, `rtsp:` streams | WebSocket `/api/frigate/<instance>/mse/api/ws?src=…` (signed link, 60 s) | go2rtc `/live/mse/api/ws` |
| playing recordings | `/api/frigate/<instance>/vod/<camera>/start/<t>/end/<t>/index.m3u8` (signed, 1 h) | `/vod/…` |
| timeline | WS `frigate/recordings/get` (only the part not loaded yet), `frigate/recordings/summary` for windows over 1.5 days | `/api/<camera>/recordings`, `/api/<camera>/recordings/summary` |
| event marks, events gallery | WS `frigate/events/get` | `/api/events` |
| thumbnails, snapshots, clips | `/api/frigate/<instance>/notifications/<id>/…` | `/api/events/<id>/…` |
| PTZ buttons | WS `frigate/ptz/info`, service `frigate.ptz` | `/api/<camera>/ptz/info`, MQTT |

HD of a Frigate camera goes over WebRTC through Home Assistant's own go2rtc and the first picture is the entity's snapshot; neither touches the Frigate API.

**Safe setup.** Frigate has two ports: **8971** with logins and roles, and **5000** with no login at all (every request is admin).

1. In Frigate (Settings → Users) create a user for Home Assistant with the **`viewer`** role.
2. Point the Frigate integration at `http://<frigate>:8971` with that user (auth mode *login*).
3. Don't expose port 5000 outside the Frigate host / Docker network.

The `viewer` role covers everything the card uses. You only lose admin-only integration features: manual events and the face list
(a harmless 403 for `/api/faces` in the log).

### Direct mode (`url`)

`url` makes the browser fetch straight from Frigate's port 5000. That port has no login, the browser blocks it on an HTTPS dashboard,
and it stops working once the port is closed. Use it only on a trusted LAN; the normal setup above is better.

## Help, bugs and ideas

- First look at [docs/troubleshooting.md](docs/troubleshooting.md).
- Bugs and ideas go to [GitHub Issues](https://github.com/daimonkor/fast-camera-card/issues). Please write: the version (Settings → Updates, or the `fast-camera-card 1.x.y` line in the browser console), the Home Assistant version, the camera kind (Frigate / Reolink / other), the device and app (browser, Home Assistant app on Android / iOS), at home or remote, and what you did and what you saw.
- Useful logs: Settings → System → Logs filtered by `fast_camera`, and the browser console lines that start with `fast-camera-card` or `[fcc]`.
- Don't paste camera passwords or `rtsp://user:pass@…` links; replace them with `***`.

## Development and releases

- `main` is development; changes are tried on a separate test dashboard first.
- Tests run in the browser on a dashboard with the card: `tests/smoke.js` (behaviour), `tests/perf.js` (speed), `tests/tl-perf.js` (timeline: tap → recorded frame, by phase; run it under a 4G network profile), `tests/rotate.js` (phone rotation).
  Load one and call `await fccSmoke({ tag: 'fast-camera-card' })`, `fccPerf(...)` or `fccRotate(...)`.
- The version is `FCC_VERSION` at the top of `fast-camera-card.js`, the same in `custom_components/fast_camera/manifest.json` and `const.py`
  (the release checks it). Pushing `main` to the `release` branch makes a GitHub Action publish release `v<FCC_VERSION>` with `fast_camera.zip`
  (the integration with the card inside, in `www/`), and HACS offers the update. Without a version bump no release is made.
- Release notes live in [CHANGELOG.md](CHANGELOG.md): the version's section becomes the GitHub release text that Home Assistant
  and HACS show in the update dialog (no section, no release). Commit subjects carry a type the way a user reads them:
  `feat:` (Added), `fix:` (Fixed), `change:` / `perf:` (Changed); `chore/refactor/docs/test/ci:` stay out.
  `tools/install_hooks.sh` turns on hooks that keep an "Unreleased" draft from commits; `python3 tools/changelog.py release X.Y.Z`
  makes it the version section and sets the version in all three files, then reread it, write the summary line and commit `release: X.Y.Z`.
