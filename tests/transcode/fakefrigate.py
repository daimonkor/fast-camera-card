"""Fake Frigate VOD at :8765 — /vod/<cam>/start/<s>/end/<e>/index.m3u8 over a looping 10 min source (10 s fMP4 segments)."""
import math, re
from aiohttp import web
SRC = '/tmp/tc/src10'; N = 60
async def vod(req):
    tail = req.match_info['tail']
    m = re.match(r'^[^/]+/start/([\d.]+)/end/([\d.]+)/index\.m3u8$', tail)
    if m:
        s, e = float(m[1]), float(m[2]); n = max(1, math.ceil((e - s) / 10)); i0 = int(s // 10) % N
        out = ['#EXTM3U', '#EXT-X-VERSION:7', '#EXT-X-TARGETDURATION:10', '#EXT-X-PLAYLIST-TYPE:VOD', '#EXT-X-MAP:URI="init.mp4"']
        for k in range(n):
            i = (i0 + k) % N
            if k and i == 0: out.append('#EXT-X-DISCONTINUITY')
            out += ['#EXTINF:10.000,', f'seg/{i}.m4s']
        out.append('#EXT-X-ENDLIST')
        return web.Response(text='\n'.join(out) + '\n', content_type='application/vnd.apple.mpegurl')
    m = re.search(r'/(init\.mp4|seg/(\d+)\.m4s)$', '/' + tail)
    if m: return web.FileResponse(f"{SRC}/init.mp4" if m[1] == 'init.mp4' else f"{SRC}/s{m[2]}.m4s", headers={'Content-Type': 'video/mp4'})
    raise web.HTTPNotFound()
app = web.Application(); app.router.add_get('/vod/{tail:.+}', vod)
web.run_app(app, port=8765, print=None)
