/* The badge shows the resolution and the frames really shown per second: "640×480 · 15 fps"; no number on pause; one line, clear of the camera name.
   Run: xvfb-run -a node tests/fps.cjs fast-camera-card.js [shot dir]   (CHROME_BIN = browser path) */
const pw = require('playwright'), http = require('http'), fs = require('fs');
const [, , file, shots] = process.argv;
const srv = http.createServer((q, r) => { if (q.url.startsWith('/card.js')) { r.setHeader('content-type', 'text/javascript'); return r.end(fs.readFileSync(file)); }
  r.setHeader('content-type', 'text/html'); r.end(`<!doctype html><body style="margin:0;background:#111"><div id=w style="width:360px;margin:20px"></div><script type=module>
  import '/card.js';
  const c = document.createElement('canvas'); c.width = 2560; c.height = 1920; const x = c.getContext('2d'); let n = 0, iv;
  window.rate = f => { clearInterval(iv); iv = setInterval(() => { x.fillStyle = n % 2 ? '#456' : '#457'; x.fillRect(0, 0, 2560, 1920); x.fillStyle = '#fff'; x.fillRect(n++ * 20 % 2500, 900, 60, 60); }, 1000 / f); };
  rate(15);
  const card = document.createElement('fast-camera-card'); card.setConfig({ sd: 'cam', hd: 'camhd', title: 'Front' }); document.getElementById('w').appendChild(card); window.card = card;
  setTimeout(() => { card._snapshot = () => {}; card.sub?.stop?.(); card.sub = { live: true, stop() {}, start() {} }; card.subV.srcObject = c.captureStream(); card.subV.classList.add('live'); card.subV.play(); card._ld(); window.ready = true; }, 300);
  </script>`); }).listen(8769);
(async () => {
  const b = await pw.chromium.launch({ headless: false, executablePath: process.env.CHROME_BIN, args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 412, height: 800 } });
  await p.goto('http://localhost:8769/'); await p.waitForFunction(() => window.ready && card.subV.videoWidth > 0);
  const st = () => p.evaluate(() => { const r = card.st.getBoundingClientRect(), m = card.shadowRoot.querySelector('.name').getBoundingClientRect(); return { t: card.st.textContent, h: r.height, w: r.width, clear: m.width === 0 || m.right <= r.left || r.right <= m.left || m.bottom <= r.top }; });
  const fps = s => +(/^2560×1920 · (\d+) fps$/.exec(s.t)?.[1] || 0), res = [], ok = (n, v, x) => { res.push(v); console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); };
  await p.evaluate(() => { card.shadowRoot.querySelector('.name').textContent = 'Front door'; });
  await p.waitForTimeout(500); let s = await st(); ok('resolution alone at first', s.t === '2560×1920', s);
  await p.waitForTimeout(5500); s = await st(); ok('15 fps', Math.abs(fps(s) - 15) <= 1, s); ok('one line, clear of the name', s.h < 20 && s.clear, s);
  if (shots) await p.screenshot({ path: shots + '/tile.png' });
  await p.evaluate(() => { document.getElementById('w').style.width = '170px'; }); await p.waitForTimeout(1500); s = await st(); ok('narrow tile: the FPS gives way to the name', s.t === '2560×1920' && s.clear, s);
  if (shots) await p.screenshot({ path: shots + '/narrow.png' });
  await p.evaluate(() => { document.getElementById('w').style.width = '360px'; rate(5); }); await p.waitForTimeout(6500); s = await st(); ok('the stream slows down to 5 fps', Math.abs(fps(s) - 5) <= 1, s);
  await p.evaluate(() => card.subV.pause()); await p.waitForTimeout(1300); s = await st(); ok('pause: no number', s.t === '2560×1920', s);
  await p.evaluate(() => { rate(15); card.subV.play(); card._setMode('zoom'); }); await p.waitForTimeout(6000); s = await st(); ok('popup', Math.abs(fps(s) - 15) <= 1, s);
  if (shots) await p.screenshot({ path: shots + '/popup.png' });
  const seen = await p.evaluate(async () => { card.hd?.stop?.(); card.hd = { live: true, stop() {}, start() {} }; card.hdV.srcObject = card.subV.srcObject.clone(); card.hdV.classList.add('live'); await card.hdV.play(); const a = [];
    for (let i = 0; i < 20; i++) { await new Promise(r => setTimeout(r, 200)); a.push(card.st.textContent); } card.hd.live = false; for (let i = 0; i < 20; i++) { await new Promise(r => setTimeout(r, 200)); a.push(card.st.textContent); } return a; });
  ok('SD ↔ original: the number never drops out', seen.every(t => / fps$/.test(t)), seen.filter(t => !/ fps$/.test(t)));
  await p.evaluate(() => { card.subV.getVideoPlaybackQuality = () => ({ totalVideoFrames: 0, droppedVideoFrames: 0 }); }); await p.waitForTimeout(8000); s = await st(); ok('a browser that counts no frames of a live stream (Firefox, WebRTC)', Math.abs(fps(s) - 15) <= 1, s);
  await p.evaluate(() => { window.k = card._fpsTick; window.cnt = 0; card._fpsTick = () => cnt++; card.remove(); }); await p.waitForTimeout(1500); const c = await p.evaluate(() => cnt); ok('removed card stops measuring', c === 0, c);
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
