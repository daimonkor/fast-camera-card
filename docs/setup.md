# Camera setup for the fastest start

The card is only as fast as the stream behind it.

## Any camera entity (WebRTC through Home Assistant)

Nothing to configure: Home Assistant 2024.11+ ships go2rtc and serves WebRTC for every camera entity that has a stream.
Use a low-resolution entity for the tile (e.g. Reolink `*_fluent`) — the card picks the matching `*_clear` entity for HD.

## Frigate cameras

### 1. Two streams per camera

```yaml
go2rtc:
  streams:
    driveway:
      - rtsp://user:pass@CAMERA_IP:554/main
    driveway_sub:
      - rtsp://user:pass@CAMERA_IP:554/sub
```

Avoid transcoding sources (for example `ffmpeg:...#audio=opus`) on streams the card uses: every transcoder starts with
the first viewer and adds seconds of delay.

### 2. Keep the sub-stream warm

```yaml
go2rtc:
  preload:
    driveway_sub:
```

### 3. Key-frame interval

MSE starts at a key frame. Set the camera's I-frame interval to **1× frame rate** on the tile stream.

## Optional: direct mode (`url`)

`url` connects the browser straight to Frigate (port 5000), skipping Home Assistant. It is only useful on the LAN:
over HTTPS the browser blocks `http://` / `ws://` requests (mixed content), and port 5000 has no authentication —
never expose it to the internet. Without `url` everything goes through Home Assistant and works everywhere.
