/* Page load: the card must not be seen moving while the dashboard above it is still growing (badges get text, late cards).
   Run: xvfb-run -a node tests/load-settle.cjs fast-camera-card.js   (CHROME_BIN = browser path)
   Cases: content above grows at 150 / 270 ms (gaps measured on the Overview dashboard: 100–150 ms) → the card shows only at its final place, ~0.3 s after the last move;
   static page → shows after ~0.3 s; layout that never calms down → shows at the 3 s cap; opening a view ends the wait at once. */
const pw = require('playwright'), http = require('http'), fs = require('fs');
const file = process.argv[2];
const srv = http.createServer((q, r) => { if (q.url.startsWith('/card.js')) { r.setHeader('content-type', 'text/javascript'); return r.end(fs.readFileSync(file)); }
  const mode = new URL(q.url, 'http://x').searchParams.get('m') || 'grow';
  r.setHeader('content-type', 'text/html'); r.end(`<!doctype html><body style="margin:0;background:#111"><div id=top style="height:40px;background:#345"></div><div id=w style="width:390px"></div><script type=module>
  import '/card.js';
  const card = document.createElement('fast-camera-card'); card.setConfig({ sd: 'cam', title: 'Front' }); const t0 = performance.now();
  document.getElementById('w').appendChild(card); window.card = card; const top = document.getElementById('top'), log = window.log = [];
  if ('${mode}' === 'grow') { setTimeout(() => top.style.height = '220px', 150); setTimeout(() => top.style.height = '540px', 270); }
  if ('${mode}' === 'busy') { let n = 0; setInterval(() => top.style.height = (40 + (n++ % 2) * 20) + 'px', 100); }
  const tick = () => { const hc = card.shadowRoot.querySelector('ha-card'); log.push({ t: performance.now() - t0, y: Math.round(card.getBoundingClientRect().top), op: +getComputedStyle(hc).opacity });
    if (performance.now() - t0 < 4000) requestAnimationFrame(tick); else window.done = true; };
  requestAnimationFrame(tick);
  </script>`); }).listen(8768);
(async () => {
  const b = await pw.chromium.launch({ headless: false, executablePath: process.env.CHROME_BIN });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  let ok = true; const res = (tag, good, info) => { console.log(tag, good ? 'OK' : 'FAIL', info); ok = ok && good; };
  for (const m of ['grow', 'static', 'busy']) {
    await p.goto('http://localhost:8768/?m=' + m); await p.waitForFunction(() => window.done, null, { timeout: 10000 });
    const log = await p.evaluate(() => window.log), finalY = log[log.length - 1].y;
    const firstVis = log.find(x => x.op > 0), movedVisible = log.filter(x => x.op > 0 && x.y !== finalY).length;
    const lastMove = [...log].reverse().find((x, i, a) => a[i + 1] && a[i + 1].y !== x.y)?.t || 0;
    const info = JSON.stringify({ shownAt: Math.round(firstVis?.t), lastMove: Math.round(lastMove), finalY, movedVisible });
    if (m === 'grow') res('grow  ', firstVis && movedVisible === 0 && firstVis.t > 520 && firstVis.t < 800, info);
    if (m === 'static') res('static', firstVis && firstVis.t >= 250 && firstVis.t < 600, info);
    if (m === 'busy') res('busy  ', firstVis && firstVis.t >= 2900 && firstVis.t < 3400, info);
  }
  await p.goto('http://localhost:8768/?m=static'); await p.waitForTimeout(50);
  const op = await p.evaluate(async () => { card._setMode('zoom'); await new Promise(r => setTimeout(r, 400)); return +getComputedStyle(card.shadowRoot.querySelector('ha-card')).opacity; });
  res('view  ', op === 1, JSON.stringify({ opacityAfterOpen: op }));
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
