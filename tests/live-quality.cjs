/* The bar's quality button in LIVE must switch the live picture too (bug 1.34.2: it changed only the recording quality,
   so «Оригинал» after Auto had dropped live to SD on a slow link left the picture at 640×480).
   Run: xvfb-run -a node tests/live-quality.cjs fast-camera-card.js   (CHROME_BIN = browser path) */
const pw = require('playwright'), http = require('http'), fs = require('fs');
const file = process.argv[2];
const srv = http.createServer((q, r) => { if (q.url.startsWith('/card.js')) { r.setHeader('content-type', 'text/javascript'); return r.end(fs.readFileSync(file)); }
  r.setHeader('content-type', 'text/html'); r.end(`<!doctype html><body style="margin:0;background:#111"><div id=w style="width:640px;height:480px;margin:40px"></div><script type=module>
  import '/card.js';
  const c = document.createElement('canvas'); c.width = 640; c.height = 480; const x = c.getContext('2d'); setInterval(() => { x.fillStyle = '#456'; x.fillRect(0, 0, 640, 480); }, 40);
  const card = document.createElement('fast-camera-card'); card.setConfig({ sd: 'cam', hd: 'camhd', title: 'Front' }); document.getElementById('w').appendChild(card); window.card = card;
  setTimeout(() => { card.subV.srcObject = c.captureStream(25); card.subV.play(); window.ready = true; }, 300);
  </script>`); }).listen(8768);
(async () => {
  const b = await pw.chromium.launch({ headless: false, executablePath: process.env.CHROME_BIN, args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 412, height: 900 } });
  await p.goto('http://localhost:8768/'); await p.waitForFunction(() => window.ready && card.subV.videoWidth > 0);
  const r = await p.evaluate(async () => {
    const out = [];
    card._tcLv = ['360', '540', 'hd']; card.hd = { live: false, start() { window.hdStarts = (window.hdStarts || 0) + 1; }, stop() {} }; card.hdSrc = 'camhd'; card._noFrigate = false; card._snapshot = () => {}; card.sub = { live: true, stop() {}, start() {} };
    card._setMode('zoom'); await new Promise(f => setTimeout(f, 300));
    card._hdSlowUntil = Date.now() + 120000; window.hdStarts = 0;   // Auto gave up HD on a slow link
    const pq = card.shadowRoot.querySelector('[data-t=pq]'); card._pqUi();
    for (let i = 0; i < 3 && card._qMode() !== 'hd'; i++) card._tlAct ? card._tlAct('pq') : pq.click();
    out.push({ label: pq.textContent, recMode: card._qMode(), live: card._qual, hdStarts: window.hdStarts, menuOn: card.shadowRoot.querySelector('.mq .on')?.dataset.a });
    card._setQ('sd'); out.push({ afterMenuSd: card._qMode(), label: pq.textContent });
    return out; });
  console.log(JSON.stringify(r));
  const ok = r[0].recMode === 'hd' && r[0].live === 'hd' && r[0].hdStarts >= 1 && r[1].afterMenuSd === 'sd';
  console.log(ok ? 'OK' : 'FAIL'); await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
