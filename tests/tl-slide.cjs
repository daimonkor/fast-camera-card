/* Sliding timeline + zoom buttons (stub engine, simulated playback; desktop + phone screenshots).
   Run: xvfb-run -a node tests/tl-slide.cjs fast-camera-card.js [out-dir]   (CHROME_BIN = browser path; MDI_JS = path to @mdi/js/mdi.js draws the icons)
   Checks: a recording that plays past 80 % pushes a past window ahead without moving the playhead back, the window turns live at "now";
   the live window slides with the clock; no sliding for 4 s after a zoom nor when the user moved the window away; − / + halve / double. */
const pw = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const file = process.argv[2], outDir = process.argv[3] || '/tmp';
const srv = http.createServer((q, r) => { if (q.url === '/mdi.js') { r.setHeader('content-type', 'text/javascript'); return r.end(process.env.MDI_JS ? fs.readFileSync(process.env.MDI_JS) : ''); }
  if (q.url.startsWith('/card.js')) { r.setHeader('content-type', 'text/javascript'); return r.end(fs.readFileSync(file)); }
  r.setHeader('content-type', 'text/html'); r.end(`<!doctype html><html lang=ru><meta name=viewport content="width=device-width,initial-scale=1"><body style="margin:0;background:#111;color:#fff"><div id=w style="max-width:640px;margin:20px"></div><script type=module>
  import * as M from '/mdi.js';
  customElements.define('ha-icon', class extends HTMLElement { static get observedAttributes() { return ['icon']; }
    attributeChangedCallback() { const n = 'mdi' + (this.getAttribute('icon') || '').replace(/^mdi:/, '').replace(/(^|-)([a-z0-9])/g, (_, a, b) => b.toUpperCase()), d = M[n] || '';
      this.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" style="display:block;fill:currentColor"><path d="' + d + '"/></svg>'; } });
  await import('/card.js');
  const c = document.createElement('canvas'); c.width = 1280; c.height = 960; const x = c.getContext('2d'); setInterval(() => { x.fillStyle = '#456'; x.fillRect(0, 0, 1280, 960); }, 40);
  const card = document.createElement('fast-camera-card'); card.setConfig({ sd: 'cam', title: 'Front door' }); document.getElementById('w').appendChild(card); window.card = card;
  window.loads = 0;
  setTimeout(() => { card.subV.srcObject = c.captureStream(25); card.subV.play();
    card.eng = { caps: { timeline: true, events: true }, archiveFrom: async () => Date.now() / 1000 - 3 * 86400,
      timeline: async (f, t) => { window.loads++; const ev = []; for (let s = Math.ceil(f / 97) * 97; s < t; s += 97) ev.push({ start: s, end: s + 20, label: s % 3 ? 'person' : 'car' }); return { ranges: [[f - 60, t]], events: ev }; } };
    card.c = { ...card.c, show_timeline: true }; card.box.classList.remove('notl', 'norec'); window.ready = true; }, 300);
  </script>`); }).listen(8768);
const st = p => p.evaluate(() => { const tl = card._tl, t = card._pbNow(); return { w: tl.now - tl.from, endAgo: Date.now() / 1000 - tl.now, x: t == null ? null : (t - tl.from) / (tl.now - tl.from), fix: !!card._tlFix, from: tl.from, label: card.shadowRoot.querySelector('[data-t=win]').textContent }; });
let ok = true; const check = (tag, c, v) => { console.log(tag, c ? 'OK' : 'FAIL', JSON.stringify(v)); ok = ok && c; };
async function run(b, vp, tag) {
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: tag === 'phone' ? 2 : 1, hasTouch: tag === 'phone', isMobile: tag === 'phone' });
  p.on('pageerror', e => { console.log('pageerror', e.message); ok = false; });
  await p.goto('http://localhost:8768/'); await p.waitForFunction(() => window.ready && card.subV.videoWidth > 0);
  await p.evaluate(() => card._setMode('zoom')); await p.waitForTimeout(600);
  // a past 20 min window ending 40 min ago, a recording playing at 75 % of it (8× simulated: 2 s of recording per 250 ms tick)
  await p.evaluate(() => { const now = Date.now() / 1000; card._tlZoom(1200); card._tlFix = [now - 3600, now - 2400]; card._tlUser = 0; card._tlLoad();
    window.simT = now - 3600 + 900; card._pb = { t0: simT }; card.box.classList.add('pb'); card._pbNow = () => window.simT;
    window.simIv = setInterval(() => { simT += 2; card._tlHead(); }, 250); });
  await p.waitForTimeout(1200); let a = await st(p); check(tag + ' before 80 %: no slide', a.fix && Math.abs(a.endAgo - 2400) < 3, a);
  await p.waitForTimeout(9000); let b1 = await st(p); check(tag + ' past 80 %: slides, playhead ≈ 80 %', b1.fix && b1.endAgo < 2395 && b1.x > 0.79 && b1.x < 0.83, b1);
  await p.evaluate(() => card._showUi(true)); await p.waitForTimeout(300); await p.screenshot({ path: path.join(outDir, `tl-slide-${tag}.png`) });
  // a playhead left at 95 % (a tap near the edge) stays there: the window moves exactly as fast as the video, never faster
  await p.evaluate(() => { const tl = card._tl; simT = tl.from + 0.95 * (tl.now - tl.from); card._tlUser = 0; }); const e0 = await st(p);
  await p.waitForTimeout(3000); const e1 = await st(p); const dt = await p.evaluate(() => simT);
  check(tag + ' window moves with the video, not faster', Math.abs(e1.x - e0.x) < 0.005 && e1.from > e0.from, { x0: e0.x, x1: e1.x });
  // the user zooms: no slide for 4 s
  await p.evaluate(() => card._tlAct('zout')); const z0 = await st(p); check(tag + ' − doubles the window', Math.abs(z0.w - 2400) < 2, z0);
  await p.waitForTimeout(2000); const z1 = await st(p); check(tag + ' no slide right after a zoom', Math.abs(z1.from - z0.from) < 0.5, { z0: z0.from, z1: z1.from });
  await p.evaluate(() => card._tlAct('zin')); const z2 = await st(p); check(tag + ' + halves the window', Math.abs(z2.w - 1200) < 2, z2);
  // the user moves the window away (yesterday): the playhead is out of view, no slide
  await p.evaluate(() => { card._pickDay(Date.now() / 1000 - 86400); }); await p.waitForTimeout(500); const y0 = await st(p);
  await p.waitForTimeout(5000); const y1 = await st(p); check(tag + ' window moved away by the user stays', y0.from === y1.from, { y0: y0.from, y1: y1.from });
  // manual pan: desktop = sideways trackpad swipe / Shift + wheel, phone = two fingers moving together (pinch centre)
  { const r = await p.evaluate(() => { const b = card.trk.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width }; });
    const p0 = await st(p);
    if (tag === 'desktop') { await p.mouse.move(r.x, r.y); await p.mouse.wheel(-r.w / 4, 0); await p.waitForTimeout(200); const p1 = await st(p);
      check(tag + ' sideways wheel pans back a quarter', Math.abs((p0.from - p1.from) - p0.w / 4) < p0.w * 0.02 && Math.abs(p1.w - p0.w) < 1, { d: p0.from - p1.from, w: p0.w });
      await p.keyboard.down('Shift'); await p.mouse.wheel(0, r.w / 4); await p.keyboard.up('Shift'); await p.waitForTimeout(200); const p2 = await st(p);
      check(tag + ' Shift + wheel pans forward', Math.abs(p2.from - p0.from) < p0.w * 0.02, { d: p2.from - p0.from });
      await p.evaluate(() => { window.seeks = []; card._seek = t => seeks.push(t); });
      await p.mouse.move(r.x, r.y); await p.mouse.down(); for (let k = 1; k <= 10; k++) await p.mouse.move(r.x + k * r.w / 40, r.y); await p.mouse.up(); await p.waitForTimeout(200); const p3 = await st(p);
      check(tag + ' mouse drag right pans back a quarter, no seek', Math.abs((p2.from - p3.from) - p0.w / 4) < p0.w * 0.02 && !(await p.evaluate(() => seeks.length)), { d: p2.from - p3.from });
      await p.mouse.click(r.x, r.y); const sk = await p.evaluate(() => seeks.slice()); const want = p3.from + p3.w / 2;
      check(tag + ' mouse click plays that moment', sk.length === 1 && Math.abs(sk[0] - want) < p3.w * 0.01, { sk, want });
      await p.evaluate(() => { delete card._seek; }); }
    else { const cdp = await p.context().newCDPSession(p), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((x, i) => ({ x, y: r.y, id: i })) });
      await T('touchStart', [r.x - 60, r.x + 60]); for (let k = 1; k <= 10; k++) { await T('touchMove', [r.x - 60 + k * r.w / 40, r.x + 60 + k * r.w / 40]); await p.waitForTimeout(16); } await T('touchEnd', []);
      await p.waitForTimeout(200); const p1 = await st(p);
      check(tag + ' two fingers moving right pan back a quarter, same scale', Math.abs((p0.from - p1.from) - p0.w / 4) < p0.w * 0.03 && Math.abs(p1.w - p0.w) < p0.w * 0.01, { d: p0.from - p1.from, w0: p0.w, w1: p1.w }); } }
  // back to a window around the playhead and fast playback up to now → the window becomes the live one
  await p.evaluate(() => { const now = Date.now() / 1000; card._tlFix = [simT - 900, simT + 300]; card._tlWin = 1200; card._tlUser = 0; card._tlIn = undefined; card._tlLoad(); clearInterval(simIv);
    simIv = setInterval(() => { simT = Math.min(Date.now() / 1000 - 1, simT + 60); card._tlHead(); }, 100); });
  await p.waitForTimeout(6000); const l = await st(p); check(tag + ' reaches now → live window', !l.fix && l.endAgo < 2, l);
  await p.evaluate(() => { clearInterval(simIv); card._pb = null; card.box.classList.remove('pb'); card._pbNow = () => null; });
  const f0 = await st(p); await p.waitForTimeout(2200); const f1 = await st(p); check(tag + ' live window slides with the clock', f1.from - f0.from > 1.5, { d: f1.from - f0.from });
  await p.evaluate(() => card._showUi(true)); await p.waitForTimeout(300); await p.screenshot({ path: path.join(outDir, `tl-live-${tag}.png`) });
  // the panel keeps its height whatever the row shows (time with a date or none, legend chips or none): the popup does not jump
  { const H = await p.evaluate(async () => { const R = card.shadowRoot, tl = R.querySelector('.tl'), tt = R.querySelector('.tlt'), lg = R.querySelector('.lgd'), out = [], f = () => new Promise(r => requestAnimationFrame(() => r(tl.offsetHeight)));
      const pq = R.querySelector('[data-t=pq]'); pq.textContent = 'A · 1080p';
      for (const [t, on] of [['', false], ['12:00:03 · 12.12.2026', true], ['', true], ['22:27:29', false]]) { tt.textContent = t; lg.classList.toggle('on', on); pq.hidden = !on; if (on && !lg.innerHTML) lg.innerHTML = '<button><i></i>x</button>'; out.push(await f()); }
      pq.hidden = true; card._tlDraw(); return out; });
    // (a phone's popup is the full screen height: its first row may still wrap when playback adds ⏸ and the time; the popup does not resize)
    if (tag === 'desktop') check(tag + ' panel height stable', new Set(H).size === 1, H); else console.log(tag, 'panel heights', JSON.stringify(H)); }
  console.log(tag, 'loads', await p.evaluate(() => loads)); await p.close();
}
(async () => {
  const b = await pw.chromium.launch({ headless: false, executablePath: process.env.CHROME_BIN, args: ['--autoplay-policy=no-user-gesture-required'] });
  await run(b, { width: 1440, height: 900 }, 'desktop'); await run(b, { width: 390, height: 844 }, 'phone');
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
