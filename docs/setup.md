# NVR setup for the fastest start

The card is only as fast as the stream behind it. These settings matter most.

## 1. Two streams per camera

Create a low-resolution stream for the tile and keep the main stream for HD.
In Frigate's go2rtc section:

```yaml
go2rtc:
  streams:
    driveway:
      - rtsp://user:pass@CAMERA_IP:554/main
    driveway_sub:
      - rtsp://user:pass@CAMERA_IP:554/sub
```

Avoid adding transcoding sources (for example `ffmpeg:...#audio=opus`) to streams the card uses unless you need them:
every transcoder starts with the first viewer and adds seconds of delay.

## 2. Keep the sub-stream warm

```yaml
go2rtc:
  preload:
    driveway_sub:
```

With `preload` go2rtc keeps the camera connection open, so the first frame arrives without an RTSP handshake.

## 3. Key-frame interval

MSE can only start playing at a key frame. Set the camera's I-frame interval to **1× frame rate** (one key frame per second)
on the stream used by the tile. With 2×–4× the start can take several seconds.

## 4. Network access and HTTPS

The browser connects to `url` directly. That means:

- On the LAN or via a VPN (e.g. Tailscale/WireGuard) use `http://<nvr-ip>:5000`.
- If Home Assistant is opened over **HTTPS**, browsers block `http://` and `ws://` requests from the page (mixed content).
  Then `url` must also be HTTPS, e.g. a reverse proxy in front of the NVR with a valid certificate.
- Port 5000 of Frigate has no authentication — do not expose it to the internet.

## 5. Frigate integration (optional)

The events gallery and PTZ use the Frigate integration in Home Assistant. Without it, live view and snapshot still work.
