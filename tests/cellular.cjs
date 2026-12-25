/* On a mobile network Auto keeps the opened camera on the light stream; Original and Wi-Fi still play the original.
   Also: an original that keeps freezing gives way to the light stream, and an opened camera pauses the other cards.
   Run: xvfb-run -a node tests/cellular.cjs fast-camera-card.js   (CHROME_BIN, NODE_PATH) */
const pw = require('playwright'), http = require('http'), fs = require('fs');
const srv = http.createServer((q, r) => { if (q.url === '/card.js') { r.setHeader('content-type', 'text/javascript'); return r.end(fs.readFileSync(process.argv[2])); }
  r.setHeader('content-type', 'text/html'); r.end(`<!doctype html><div id=w style="width:360px"></div><script type=module>await import('/card.js'); const k = document.createElement('fast-camera-card'); k.setConfig({ sd: 'cam_sub', hd: 'cam' }); w.appendChild(k); window.card = k; setTimeout(() => window.ready = 1, 300)</script>`); }).listen(8792);
(async () => { const b = await pw.chromium.launch({ headless: false, executablePath: process.env.CHROME_BIN }); let ok = true;
  for (const [type, q, want] of [['cellular', 'auto', 0], ['cellular', 'hd', 1], ['wifi', 'auto', 1]]) { const p = await b.newPage();
    await p.addInitScript(t => Object.defineProperty(navigator, 'connection', { value: { type: t, effectiveType: '4g' } }), type);
    await p.goto('http://localhost:8792/'); await p.waitForFunction(() => window.ready);
    const n = await p.evaluate(async q => { let n = 0; card._stopAll(); card.subSrc = 'cam_sub'; card.hdSrc = 'cam'; card.hd = { live: false, start() { n++; }, stop() {} }; card.sub = { live: true, start() {}, stop() {} }; card._q = q; card._setMode('zoom'); await new Promise(r => setTimeout(r, 300)); return Math.min(1, n); }, q);
    console.log(n === want ? 'ok  ' : 'FAIL', type, q, 'original started:', n); ok = ok && n === want; await p.close(); }
  { const p = await b.newPage(); p.on('pageerror', e => { console.log(e.message); ok = false; }); await p.goto('http://localhost:8792/'); await p.waitForFunction(() => window.ready);
    const x = await p.evaluate(async () => { const sleep = t => new Promise(r => setTimeout(r, t)); let stops = 0, starts = 0, frames = Math.round(performance.now() / 40), lost = 0, moving = true;
      const o = document.createElement('fast-camera-card'); o.setConfig({ sd: 'other' }); w.appendChild(o); await sleep(200); o._kind = 'streams'; o._snapshot = () => {}; o._stopAll = () => stops++; o._start = () => starts++;
      card._stopAll(); card.subSrc = 'cam_sub'; card.hdSrc = 'cam'; card.sub = { live: true, start() {}, stop() {} }; card.hd = { live: false, start() { this.live = true; }, stop() { this.live = false; } };
      card.hdV.getVideoPlaybackQuality = () => ({ totalVideoFrames: moving ? (frames = Math.round(performance.now() / 40) - lost) : (frames = Math.round(performance.now() / 40) - (lost = Math.round(performance.now() / 40) - frames)), droppedVideoFrames: 0 });
      card._setMode('zoom'); await sleep(4000); const good = card.hd.live, paused = stops; for (let i = 0; i < 4; i++) { moving = false; await sleep(1600); moving = true; await sleep(2500); } const gaveUp = !card.hd.live && card._hdSlowUntil > Date.now();
      card._setMode('tile'); await sleep(5000); return { good, paused, gaveUp, resumed: starts }; });
    for (const [n, v] of [['a moving original stays', x.good], ['the other card is paused', x.paused > 0], ['a freezing original gives way', x.gaveUp], ['the other card resumes', x.resumed > 0]]) { console.log(v ? 'ok  ' : 'FAIL', n); ok = ok && v; } await p.close(); }
  await b.close(); srv.close(); process.exit(ok ? 0 : 1); })();
