# Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Card error `Set "url"…` | `url` is missing in the card config (it has no default). |
| Black tile, no snapshot | The browser can't reach `url`. Open `<url>/api/<camera>/latest.jpg` in the same browser/app. |
| Works on the LAN, not remotely | The device must reach the NVR address (VPN), or use an HTTPS `url` — see [setup](setup.md#4-network-access-and-https). |
| Snapshot shows but video never starts | Wrong `sub_stream` name, or the stream has a codec the browser can't play via MSE (H.264 is safest). |
| Short freezes in HD | Normal MSE lag is ~0.7 s; the card catches up with playback speed and seeks only if it falls > 4 s behind. Frequent freezes mean the device decodes the HD stream too slowly — use a lighter `stream`. |
| Video starts after 4–6 s | Key-frame interval too long — set it to 1× frame rate; add `preload`. |
| go2rtc answers slowly, all streams lag | A transcoding source (e.g. `#audio=opus`) on a frequently used stream — remove it. |
| Events gallery: "No events" / error | Frigate integration not installed, or wrong `instance`. |
| PTZ buttons do nothing | Camera has no ONVIF PTZ in the NVR, or `entity` is wrong. |
| Old version after update | Reload the page; in the companion app — pull down to refresh or clear the frontend cache. |

The card prints its version to the browser console: `fast-camera-card 1.x.y`.
