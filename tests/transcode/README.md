# Light-stream test bench (no camera, no real Frigate)

Real Home Assistant + this repo's `custom_components/fast_camera` + a Frigate stub, in a headless browser under throttled links.

1. Source: `ffmpeg -f lavfi -i testsrc2=size=2048x1536:rate=18 -f lavfi -i sine -t 600 -c:v libx264 -b:v 3200k -g 36 -c:a aac -f hls -hls_time 10 -hls_segment_type fmp4 -hls_segment_filename 's%d.m4s' index.m3u8` into /tmp/tc/src10
2. `python3 fakefrigate.py` — Frigate's `/vod/<cam>/start/<s>/end/<e>/index.m3u8` on :8765
3. HA config: `custom_components/frigate` = `frigate_stub/` (recordings/get, VOD proxy), `custom_components/fast_camera`, the card as `/local/fcc.js` (a copy, not a symlink), a panel view with `backend: frigate, camera: front`; onboard, add both integrations
4. `G4=0.11 W=8 node pw.js | python3 sum.py` — G4 = share of 9 Mbit/s (150 ms latency), W = 5 s steps to watch; `DROP=1 DROPAT=50` drops the link to 1 Mbit/s mid-play; `NAME=x` records a video into vid/x
