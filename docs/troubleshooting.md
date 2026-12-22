# Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Card error `Set "entity"…` | `entity` is missing in the card config. |
| Black tile, no snapshot | The entity has no image — check it in Home Assistant (Developer tools → States → `entity_picture`). |
| Snapshot, but video never starts (Frigate) | Wrong `sd` stream name in Frigate's go2rtc config, or a codec the browser can't play via MSE (H.264 is safest). |
| Snapshot, but video never starts (other camera) | The entity has no stream, or WebRTC is blocked by the network — check the camera in HA's own more-info dialog. |
| Home Assistant app on a Mac: the video needs 10 s and more | Update the integration to 1.35.0 or newer: it makes its own quick HLS for that app (2–3 s, at once if the camera was watched in the last 2 minutes). Slower than that all the time: Home Assistant can't reach the camera's stream directly — open the camera in HA's own more-info dialog to compare. |
| "Custom element doesn't exist: fast-camera-card" now and then, gone after a reload | Fixed in 1.35.0 (the card's file had run before Home Assistant's own code). |
| Works on the LAN, not remotely | You use `url` (direct mode). Remove it — without `url` everything goes through Home Assistant. |
| Video starts after 4–6 s | Key-frame interval too long — set it to 1× frame rate; add `preload` (Frigate). |
| Short freezes in HD | Normal MSE lag is ~0.7 s; the card catches up with playback speed and seeks only if it falls > 4 s behind. Frequent freezes mean the device decodes the HD stream too slowly — use a lighter `hd` source or set quality to SD. |
| Small resolution in the badge in fullscreen, no HD | The link to Home Assistant is slower than the HD stream (e.g. remote access through a relay): the card measured media arriving slower than real time and stays on the sub-stream instead of playing HD in slow motion. It retries HD after 2 minutes. Pick **Original** in the ⋮ menu to force it. |
| Recordings load slowly over 4G / remote access | With Auto the recording starts as a light stream made by Home Assistant's ffmpeg (see [README](../README.md#what-ffmpeg-does-here-in-plain-words)); the label over the still says what it is waiting for. **Original** always waits for the full recording. |
| No timeline / events | They come from Frigate or the Reolink integration; with `backend: ha` there are none. |
| No PTZ buttons | Pan / tilt arrows are Frigate only; Reolink cameras get optical zoom only. |
| "The Frigate integration is not installed" after an HA restart | Wait a few seconds: the card asks Home Assistant again by itself and on Retry. If it stays, check that the Frigate integration loaded (Settings → Devices & services). |
| Events gallery: error | Frigate integration not loaded, or wrong `instance`. |
| Old version after update | Reload the page; in the companion app — pull down to refresh. |

Browser test: `tests/smoke.js` (see README). The card prints its version to the console: `fast-camera-card 1.x.y`.
