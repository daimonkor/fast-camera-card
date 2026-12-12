/* ⋮ menu must drop down right under the ⋮ button (desktop zoom popup + tile).
   Run: xvfb-run -a node tests/menu-pos.cjs fast-camera-card.js [out-dir]   (CHROME_BIN = browser path)
   Prints the button/menu right edges and the gap; expects |dx| ≤ 1 and 0 < gap ≤ 14 (popup: the menu starts 4 px under the header strip). */
const pw = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const file = process.argv[2], outDir = process.argv[3] || '/tmp';
const srv = http.createServer((q, r) => { if (q.url.startsWith('/card.js')) { r.setHeader('content-type', 'text/javascript'); return r.end(fs.readFileSync(file)); }
  r.setHeader('content-type', 'text/html'); r.end(`<!doctype html><body style="margin:0;background:#111"><div id=w style="width:640px;height:480px;margin:40px"></div><script type=module>
  import '/card.js';
  const c = document.createElement('canvas'); c.width = 1280; c.height = 960; const x = c.getContext('2d'); setInterval(() => { x.fillStyle = '#456'; x.fillRect(0, 0, 1280, 960); }, 40);
  const card = document.createElement('fast-camera-card'); card.setConfig({ sd: 'cam', title: 'Front door' }); document.getElementById('w').appendChild(card); window.card = card;
  setTimeout(() => { card.subV.srcObject = c.captureStream(25); card.subV.play(); window.ready = true; }, 300);
  </script>`); }).listen(8767);
const chk = async (p, tag) => {
  const r = await p.evaluate(() => { const R = card.shadowRoot, b = R.querySelector('[data-a=more]').getBoundingClientRect(), m = R.querySelector('.menu').getBoundingClientRect();
    return { dx: Math.round(m.right - b.right), gap: Math.round(m.top - b.bottom) }; });
  const ok = Math.abs(r.dx) <= 1 && r.gap > 0 && r.gap <= 14; console.log(tag, JSON.stringify(r), ok ? 'OK' : 'FAIL'); return ok;
};
(async () => {
  const b = await pw.chromium.launch({ headless: false, executablePath: process.env.CHROME_BIN, args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto('http://localhost:8767/'); await p.waitForFunction(() => window.ready && card.subV.videoWidth > 0);
  let ok = true;
  await p.evaluate(() => card._menu(true)); await p.waitForTimeout(300); ok = await chk(p, 'tile ') && ok;
  await p.screenshot({ path: path.join(outDir, 'menu-tile.png') }); await p.evaluate(() => card._menu(false));
  await p.evaluate(() => card._setMode('zoom')); await p.waitForTimeout(800);
  await p.evaluate(() => card._menu(true)); await p.waitForTimeout(300); ok = await chk(p, 'popup') && ok;
  await p.screenshot({ path: path.join(outDir, 'menu-popup.png') });
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
