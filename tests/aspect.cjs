/* The camera's resolution changes while the card is on screen (4:3 → 16:9, back, a tall doorbell): the popup, the expanded view and the tile take the new
   shape without a reload, both when the size changes inside the running stream and when the stream drops and comes back.
   Run: xvfb-run -a node tests/aspect.cjs fast-camera-card.js [shot dir]   (CHROME_BIN = browser path, NODE_PATH = global node_modules) */
const pw = require('playwright'), http = require('http'), fs = require('fs');
const [, , file, shots] = process.argv;
const srv = http.createServer((q, r) => { if (q.url.startsWith('/card.js')) { r.setHeader('content-type', 'text/javascript'); return r.end(fs.readFileSync(file)); }
  r.setHeader('content-type', 'text/html'); r.end(`<!doctype html><body style="margin:0;background:#111"><div id=w style="max-width:480px;margin:0"></div><script type=module>
  customElements.define('ha-card', class extends HTMLElement { constructor() { super(); this.style.display = 'block'; } });
  window.cam = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); let n = 0;
    setInterval(() => { const W = c.width, H = c.height; x.fillStyle = '#456'; x.fillRect(0, 0, W, H); x.strokeStyle = '#fb0'; x.lineWidth = 16; x.strokeRect(8, 8, W - 16, H - 16);
      x.beginPath(); x.arc(W / 2, H / 2, H / 4, 0, 7); x.stroke(); x.fillStyle = '#fff'; x.fillRect(n++ * 9 % W, 30, 20, 20); }, 40); return c; };
  await import('/card.js'); const k = document.createElement('fast-camera-card'); k.setConfig({ sd: 'cam', title: 'Attic' }); document.getElementById('w').appendChild(k); window.card = k;
  // a stand-in stream with the real one's contract: live flag, class, _ld on every change
  const mk = v => ({ live: false, start() {}, stop() { this.live = false; v.classList.remove('live'); v.srcObject = null; v.load(); k._ld(); },
    async play(c) { v.srcObject = c.captureStream(25); v.play(); await new Promise(r => v.requestVideoFrameCallback(r)); this.live = true; v.classList.add('live'); k._ld(); } });
  setTimeout(() => { k._snapshot = () => {}; k._startHd = () => {}; k._stopAll(); k.sub = mk(k.subV); k.hd = mk(k.hdV); k._setOff?.(false); k._tileArInit?.('fcc-ar:test'); k.box.classList.remove('notl', 'norec'); window.ready = true; }, 300);
  </script>`); }).listen(8771);
(async () => {
  const b = await pw.chromium.launch({ headless: false, executablePath: process.env.CHROME_BIN, args: ['--autoplay-policy=no-user-gesture-required'] }); let all = true;
  const ok = (n, v, x) => { all = all && v; console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); }, near = (a, w) => Math.abs(a / w - 1) < 0.015;
  const run = async (tag, viewport) => { const cx = await b.newContext({ viewport }), p = await cx.newPage(); p.on('pageerror', e => ok(tag + ' pageerror', false, e.message));
    const open = async () => { await p.goto('http://localhost:8771/'); await p.waitForFunction(() => window.ready); };
    const shape = () => p.evaluate(() => { const b = card.box, m = card.mode && card.mode !== 'tile'; return b.offsetWidth / (b.offsetHeight - (m ? card.shadowRoot.querySelector('.tl').offsetHeight : 0)); });
    const shot = n => shots && p.screenshot({ path: `${shots}/${tag}-${n}.png` });
    const phone = viewport.width < 600;
    await open(); ok(tag + ' tile before any video: 4:3', near(await shape(), 4 / 3), await shape());
    for (const mode of ['tile', 'zoom', 'exp']) for (const how of ['same stream', 'reconnect']) {
      await p.evaluate(async m => { card._setMode('tile'); card.sub.stop(); window.c1 = cam(1024, 768); await card.sub.play(c1); if (m !== 'tile') card._setMode(m); }, mode); await p.waitForTimeout(400); const a = await shape();
      if (how === 'reconnect') { await p.evaluate(() => card.sub.stop()); await p.waitForTimeout(300); const g = await shape(); ok(`${tag} ${mode} the gap keeps the shape`, Math.abs(g - a) < 0.01, [a, g]); await p.evaluate(() => card.sub.play(cam(1280, 720))); }
      else await p.evaluate(() => { c1.width = 1280; c1.height = 720; });
      await p.waitForTimeout(500); const z = await shape(); if (how === 'reconnect') await shot(mode);
      if (phone && mode === 'zoom') ok(`${tag} ${mode} ${how}: the whole screen, picture whole`, await p.evaluate(() => getComputedStyle(card.subV).objectFit === 'contain' && card.box.offsetWidth === innerWidth), z);
      else ok(`${tag} ${mode} ${how}: 4:3 → 16:9`, near(a, 4 / 3) && near(z, 16 / 9), [a, z]); }
    // changed while the popup was open → the tile has the new shape after closing, and right from the next page load
    await p.evaluate(() => card._setMode('tile')); await p.waitForTimeout(200); ok(tag + ' tile after closing: 16:9', near(await shape(), 16 / 9), await shape());
    await open(); ok(tag + ' next load starts at 16:9', near(await shape(), 16 / 9), await shape());
    // the original (4:3) over a 16:9 sub-stream, then the original drops while the sub plays on: no resize event, only the live flags change
    if (!phone) { await p.evaluate(async () => { await card.sub.play(cam(1280, 720)); card._setMode('zoom'); await card.hd.play(cam(1024, 768)); }); await p.waitForTimeout(300); const h = await shape();
      await p.evaluate(() => card.hd.stop()); await p.waitForTimeout(300); const s = await shape(); ok(tag + ' popup: original 4:3 drops to SD 16:9', near(h, 4 / 3) && near(s, 16 / 9), [h, s]); }
    await p.evaluate(async () => { card._setMode('tile'); card.sub.stop(); await card.sub.play(cam(480, 854)); }); await p.waitForTimeout(300);
    ok(tag + ' tall doorbell: tile stops at 3:4, picture whole', near(await shape(), 0.75) && await p.evaluate(() => getComputedStyle(card.subV).objectFit === 'contain'), await shape());
    await p.evaluate(async () => { card.sub.stop(); await card.sub.play(cam(2048, 1536)); }); await p.waitForTimeout(300); ok(tag + ' back to 4:3', near(await shape(), 4 / 3), await shape());
    await cx.close(); };
  await Promise.all([run('desktop', { width: 1440, height: 900 }), run('phone', { width: 390, height: 844 })]);
  await b.close(); srv.close(); process.exit(all ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
