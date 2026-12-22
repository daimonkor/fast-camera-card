/* How the live picture starts and starts again (stub Home Assistant, no camera).
   Run: xvfb-run -a node tests/start.cjs fast-camera-card.js   (CHROME_BIN = browser path)
   Cases: the card file runs before HA's own code, which then replaces the element registry → HA still finds the card;
   a browser that plays HLS only (the HA app on macOS) → the quick HLS of the camera's sub-stream, stills that move until it plays; that one fails → HA's own HLS
   at once, and no "no signal" plate while HA needs its 10 s; go2rtc answers with an error → the next tries after 0.5 s and 1 s, not after 20 s of silence;
   HD that keeps failing → the pause between its tries grows; a silent quick stream → a new start after 4 s. */
const pw = require('playwright'), http = require('http'), fs = require('fs');
const file = process.argv[2]; let pics = 0;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const page = m => `<!doctype html><body style="margin:0;background:#111"><div id=w style="width:640px"></div><script>
  const m = '${m}', app = m.startsWith('app'); window.calls = []; window.ws = [];
  if (app) { for (const k of ['MediaSource', 'ManagedMediaSource', 'RTCPeerConnection']) delete window[k];
    const P = HTMLMediaElement.prototype, d = Object.getOwnPropertyDescriptor(P, 'src'); P.canPlayType = () => 'maybe';
    Object.defineProperty(P, 'src', { ...d, set(u) { calls.push(['src', String(u).replace(location.origin, ''), performance.now()]); } }); }   // the app's player: only what it is given
  window.WebSocket = class { constructor(u) { ws.push([new URL(u).searchParams.get('src'), performance.now()]); setTimeout(() => this.onopen?.(), 5); }
    send() { setTimeout(() => this.onmessage?.({ data: JSON.stringify({ type: 'error', value: 'mse: dial tcp: i/o timeout' }) }), 5); } close() {} };
  const pic = '/pic?token=1', st = { state: 'idle', entity_id: 'camera.front', attributes: { camera_name: 'front', client_id: 'frigate', friendly_name: 'Front', entity_picture: pic } };
  window.hass = { language: 'en', states: { 'camera.front': st }, entities: { 'camera.front': { platform: 'frigate' } }, devices: {}, areas: {}, user: { is_admin: true }, config: { state: 'RUNNING', components: ['frigate'] },
    connection: { connected: true, addEventListener() {}, removeEventListener() {}, subscribeMessage: async () => () => {}, subscribeEvents: async () => () => {} }, hassUrl: p => location.origin + p, callService: async () => {},
    callWS: async x => { calls.push([x.type, x, performance.now()]);
      if (x.type === 'fast_camera/transcode' && m !== 'app-old') return { sid: 's', url: '/api/fast_camera/tc/s/index.m3u8' };
      if (x.type === 'camera/stream') return { url: '/api/hls/x/master_playlist.m3u8' };
      if (x.type === 'auth/sign_path') return { path: x.path + '&authSig=1' };
      throw { code: 'unknown_command', message: 'Unknown command.' }; } };
</script><script type=module>
  await import('/card.js');
  if (m === 'registry') {   // what HA's own code does when it comes second: another registry in place of the browser's (it still hands the names on to that one)
    const nat = window.customElements, def = new Map(), wait = new Map();
    const reg = { get: n => def.get(n), define(n, C) { if (def.has(n)) throw new Error(n + ' twice'); def.set(n, C); if (!nat.get(n)) nat.define(n, C); wait.get(n)?.(C); }, whenDefined: n => def.has(n) ? Promise.resolve(def.get(n)) : new Promise(r => wait.set(n, r)) };
    Object.defineProperty(window, 'customElements', { value: reg, configurable: true, writable: true });
    window.before = !!customElements.get('fast-camera-card'); customElements.define('home-assistant', class extends HTMLElement {});
  }
  const card = window.card = document.createElement('fast-camera-card'); window.t0 = performance.now(); card.setConfig({ entity: 'camera.front', offline_after: 2, hd_mode: m === 'mse' ? 'mse' : 'auto' }); card.hass = hass; document.getElementById('w').appendChild(card);
</script>`;
const srv = http.createServer((q, r) => { if (q.url.startsWith('/card.js')) { r.setHeader('content-type', 'text/javascript'); return r.end(fs.readFileSync(file)); }
  if (q.url.startsWith('/pic')) { pics++; r.setHeader('content-type', 'image/png'); return r.end(PNG); }
  if (q.url.startsWith('/?')) { r.setHeader('content-type', 'text/html'); return r.end(page(new URL(q.url, 'http://x').searchParams.get('m'))); } r.statusCode = 404; r.end(); }).listen(8773);
(async () => {
  const b = await pw.chromium.launch({ headless: false, executablePath: process.env.CHROME_BIN, args: ['--autoplay-policy=no-user-gesture-required'] });
  let ok = true; const res = (tag, good, info) => { console.log(tag.padEnd(34), good ? 'OK' : 'FAIL', JSON.stringify(info)); ok = ok && !!good; };
  const open = async m => { const p = await b.newPage({ viewport: { width: 1200, height: 800 } }); p.on('pageerror', e => { if (e.message !== 'Object') console.log('pageerror', e.message); }); pics = 0; await p.goto('http://localhost:8773/?m=' + m); await p.waitForFunction(() => window.card?.sub); return p; };
  let p = await open('registry');
  let r = await p.evaluate(() => ({ before, after: !!customElements.get('fast-camera-card'), editor: !!customElements.get('fast-camera-card-editor') }));
  res('card first, HA second', !r.before && r.after && r.editor, r); await p.close();

  p = await open('app'); await p.waitForTimeout(2600);
  r = await p.evaluate(() => ({ asked: calls.filter(c => c[0] === 'fast_camera/transcode').map(c => c[1]), src: calls.filter(c => c[0] === 'src').map(c => c[1]), hls: calls.some(c => c[0] === 'camera/stream'), kind: card.sub.kind })); r.pics = pics;
  res('HLS only: quick HLS', r.asked[0]?.level === 'copy' && r.asked[0].entity_id === 'camera.front' && r.asked[0].stream === 'front_sub' && r.src[0] === '/api/fast_camera/tc/s/index.m3u8' && !r.hls, r);
  res('HLS only: moving stills', r.pics >= 4, { pics: r.pics });
  // it plays, then nothing new comes
  r = await p.evaluate(async () => { card.subV.dispatchEvent(new Event('playing')); Object.defineProperty(card.subV, 'currentTime', { get: () => 1, set() {}, configurable: true }); card.subV.dispatchEvent(new Event('timeupdate')); const live = card.sub.live, a = performance.now();
    while (card.sub.live && performance.now() - a < 9000) await new Promise(f => setTimeout(f, 20)); const lost = performance.now() - a, n = calls.length; await new Promise(f => setTimeout(f, 700)); return { live, lost: Math.round(lost), again: calls.slice(n).some(c => c[0] === 'fast_camera/transcode') }; });
  res('quick HLS falls silent', r.live && r.lost > 3000 && r.lost < 6500 && r.again, r); await p.close();

  p = await open('app-old'); await p.waitForTimeout(4000);
  r = await p.evaluate(() => { const at = n => calls.find(c => c[0] === n)?.[2]; return { gap: Math.round(at('camera/stream') - at('fast_camera/transcode')), src: calls.filter(c => c[0] === 'src').map(c => c[1]), off: card.box.classList.contains('off'), wait: card.box.classList.contains('wait') }; });
  res('no server part: HA HLS at once', r.gap < 300 && /master_playlist/.test(r.src[0]) && !r.off && r.wait, r); await p.close();

  p = await open('mse'); await p.waitForTimeout(2300);
  r = await p.evaluate(() => ({ tries: ws.filter(w => w[0] === 'front_sub').map(w => Math.round(w[1] - t0)) }));
  res('go2rtc says error: again soon', r.tries.length >= 3 && r.tries[1] - r.tries[0] < 900 && r.tries[2] - r.tries[1] > 900 && r.tries[2] - r.tries[1] < 1600, r);
  r = await p.evaluate(async () => { const a = performance.now(); card._setMode('zoom'); await new Promise(f => setTimeout(f, 5000)); return { hd: ws.filter(w => w[0] === 'front').map(w => Math.round(w[1] - a)) }; });
  res('HD: the pause grows', r.hd.length >= 3 && r.hd.length <= 5 && r.hd.at(-1) - r.hd.at(-2) > 1500, r); await p.close();
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
