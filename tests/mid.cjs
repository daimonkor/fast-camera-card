/* The middle stream: Auto steps original → middle → light; on a mobile network it starts at the middle one; "Original" chosen by hand stops
   the light stream under it and closing brings it back; the live quality label says what plays.
   Run: xvfb-run -a node tests/mid.cjs fast-camera-card.js   (CHROME_BIN, NODE_PATH) */
const pw = require('playwright'), http = require('http'), fs = require('fs');
const srv = http.createServer((q, r) => { if (q.url === '/card.js') { r.setHeader('content-type', 'text/javascript'); return r.end(fs.readFileSync(process.argv[2])); }
  r.setHeader('content-type', 'text/html'); r.end(`<!doctype html><div id=w style="width:360px"></div><script type=module>await import('/card.js'); const k = document.createElement('fast-camera-card'); k.setConfig({ sd: 'cam_sub', hd: 'cam', mid: 'cam_mid' }); w.appendChild(k); window.card = k; setTimeout(() => window.ready = 1, 300)</script>`); }).listen(8793);
(async () => { const b = await pw.chromium.launch({ headless: false, executablePath: process.env.CHROME_BIN }); let ok = true;
  const res = (n, v, x) => { console.log(v ? 'ok  ' : 'FAIL', n, x ?? ''); ok = ok && !!v; };
  for (const type of ['wifi', 'cellular']) { const p = await b.newPage(); p.on('pageerror', e => res('pageerror', false, e.message));
    await p.addInitScript(t => Object.defineProperty(navigator, 'connection', { value: { type: t, effectiveType: '4g' } }), type);
    await p.goto('http://localhost:8793/'); await p.waitForFunction(() => window.ready);
    const x = await p.evaluate(async () => { const sleep = t => new Promise(r => setTimeout(r, t)), log = [];
      const mk = n => ({ live: false, start(src, on) { log.push(n + ' start'); this.live = true; setTimeout(on, 20); card._ld(); }, stop() { if (this.live) log.push(n + ' stop'); this.live = false; } });
      card._stopAll(); card._tcLv = ['360']; card._kind = 'streams'; card.subSrc = 'cam_sub'; card.hdSrc = card.hdFullSrc = 'cam';
      card.sub = mk('sub'); card.hd = card.hdFull = mk('full'); card.hdMid = mk('mid'); card._hdLv = 'full'; card._snapshot = () => {};
      Object.defineProperty(card.hdV, 'videoHeight', { get: () => 768 }); card.sub.live = true;
      const out = {}, lab = () => card.shadowRoot.querySelector('[data-t=pq]').textContent, now = () => [card._hdLv, card.hdMid.live, card.hdFull.live, card.sub.live];
      card._setMode('zoom'); await sleep(300); out.open = now(); out.openLab = lab();
      card._hdGiveUp('test'); await sleep(200); out.down1 = now(); out.lab1 = lab();
      card._hdGiveUp('test'); await sleep(200); out.down2 = now(); out.lab2 = lab();
      card._midSlowUntil = card._hdSlowUntil = 0; card._hdUp(); await sleep(200); out.up = now();
      card._setQ('hd'); card._hdSlowUntil = 0; card.hd.stop(); card._startHd(); await sleep(200); out.orig = now();
      card._setMode('tile'); await sleep(200); out.closed = now(); return out; });
    const j = JSON.stringify;
    if (type === 'wifi') { res('wifi: Auto opens the original', j(x.open) === j(['full', false, true, true]), j(x.open)); res('one step down: the middle stream', j(x.down1) === j(['mid', true, false, true]), j(x.down1));
      res('labels', x.lab1 === 'A · 768p' && x.lab2 === 'A · SD', j([x.openLab, x.lab1, x.lab2])); res('two steps down: the light stream', !x.down2[1] && !x.down2[2] && x.down2[3], j(x.down2)); }
    if (type === 'wifi') res('climbs back to the original', j(x.up) === j(['full', false, true, true]), j(x.up));
    else res('mobile: Auto starts at the middle stream', j(x.open) === j(['mid', true, false, true]), j(x.open));
    res(type + ': Original by hand stops the light stream', j(x.orig) === j(['full', false, true, false]), j(x.orig)); res(type + ': closing brings it back', x.closed[3] && !x.closed[1] && !x.closed[2], j(x.closed)); await p.close(); }
  await b.close(); srv.close(); process.exit(ok ? 0 : 1); })();
