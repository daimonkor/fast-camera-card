"""Constants of the Fast Camera Card server part."""

DOMAIN = "fast_camera"
VERSION = "1.32.0"

# light stream levels: height (px), video bitrate (kbit/s). The original recording ("hd") is played by the card directly.
LEVELS: dict[str, tuple[int, int]] = {
    "360": (360, 300),
    "540": (540, 600),
    "720": (720, 1000),
}

MAX_SPAN = 3600          # s of recording one stream may cover
MAX_LIVE = 2             # live light streams (cameras without a sub-stream) at once: ~0.5–1 core each
MAX_RUNNING = 3          # ffmpeg processes at once (one viewer: the playing piece + the preloaded next one + a spare)
IDLE_KILL = 30           # s without a request from the player → stop ffmpeg
IDLE_DROP = 120          # s without a request → delete the stream's files
SEG_TIME = 2             # s per HLS segment (= key frame interval)
