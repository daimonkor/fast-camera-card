"""Constants of the Fast Camera Card server part."""

DOMAIN = "fast_camera"
VERSION = "1.35.1"

# light stream levels: height (px), quality (x264 CRF), video bitrate cap (kbit/s). The original recording ("hd") is played by the card
# directly. CRF + a cap: a still yard costs ~0.3 Mbit/s, motion / snow / night noise gets up to the cap instead of turning into blocks.
LEVELS: dict[str, tuple[int, int, int]] = {
    "360": (360, 25, 500),
    "540": (540, 24, 900),
    "720": (720, 23, 1500),
}

MAX_SPAN = 3600          # s of recording one stream may cover
MAX_LIVE = 2             # live light streams (cameras without a sub-stream) at once: ~0.5–1 core each
MAX_COPY = 8             # live streams passed on as they are (transcode.copy_args) at once: ~1 % of a core each
MAX_RUNNING = 3          # ffmpeg processes at once (one viewer: the playing piece + the preloaded next one + a spare)
IDLE_KILL = 30           # s without a request from the player → stop ffmpeg
IDLE_DROP = 120          # s without a request → delete the stream's files
FPS = 15                 # light levels: even 15 fps (a key frame exactly every 30 frames = 2 s)
SEG_TIME = 2             # s per HLS segment (= key frame interval)
COPY = "copy"            # "level" of a live stream that is not re-encoded
COPY_SEG = 0.5           # s per piece of it, cut between key frames too
COPY_START = 4           # pieces before its playlist is given out: AVPlayer (the HA app on macOS) starts moving with 4, not with 3
COPY_LIST = 8            # pieces in the playlist: the player starts 3 s behind the newest one
COPY_STUCK = 5           # s without a new piece: the camera has fallen silent
