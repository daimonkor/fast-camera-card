/* Timeline like the Reolink app: the playhead is a fixed line in the centre, the scale moves under it (stub engine, simulated playback).
   Run: xvfb-run -a node tests/tl-slide.cjs fast-camera-card.js [out-dir]   (CHROME_BIN = browser path; MDI_JS = path to @mdi/js/mdi.js draws the icons)
   Checks: the scale moves exactly as fast as the video / the clock; − / + and pinch zoom around the centre; drag (mouse / finger) scrolls with
   the recording paused and plays from the centre on release; a fling rolls on; a tap glides that point to the centre and plays; day pick;
   the panel keeps its height (desktop); screenshots. */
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
  setTimeout(() => { card.subV.srcObject = c.captureStream(25); card.subV.play();
    card.eng = { caps: { timeline: true, events: true }, archiveFrom: async () => Date.now() / 1000 - 3 * 86400,
      timeline: async (f, t) => { if (window.slowTl) await new Promise(r => setTimeout(r, window.slowTl)); const ev = []; for (let s = Math.ceil(f / 97) * 97; s < t; s += 97) ev.push({ start: s, end: s + 20, label: s % 3 ? 'person' : 'car' }); return { ranges: [[f - 60, t]], events: ev }; } };
    card.c = { ...card.c, show_timeline: true }; card.box.classList.remove('notl', 'norec'); window.ready = true; }, 300);
  </script>`); }).listen(8768);
const st = p => p.evaluate(() => { const tl = card._tl, c = (tl.from + tl.now) / 2; return { w: Math.round(tl.now - tl.from), c, t: card._pbNow(), ago: Date.now() / 1000 - c, ph: card.shadowRoot.querySelector('.ph').style.left, label: card.shadowRoot.querySelector('[data-t=win]').textContent }; });
let ok = true; const check = (tag, c, v) => { console.log(tag, c ? 'OK' : 'FAIL', JSON.stringify(v)); ok = ok && c; };
async function run(b, vp, tag) {
  const phone = tag === 'phone';
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: phone ? 2 : 1, hasTouch: phone, isMobile: phone });
  p.on('pageerror', e => { console.log('pageerror', e.message); ok = false; });
  await p.goto('http://localhost:8768/'); await p.waitForFunction(() => window.ready && card.subV.videoWidth > 0);
  await p.evaluate(() => card._setMode('zoom')); await p.waitForTimeout(600);
  // live: centred on now, the future hatched, moving with the clock
  await p.evaluate(() => card._tlZoom(1200)); await p.waitForTimeout(800);
  const l0 = await st(p); await p.waitForTimeout(2100); const l1 = await st(p);
  check(tag + ' live: centre = now, moves with the clock, future hatched', Math.abs(l0.ago) < 1.5 && l1.c - l0.c > 1.5 && l1.c - l0.c < 3.2 && await p.evaluate(() => !!card.shadowRoot.querySelector('.rec .fut')), { ago: l0.ago, d: l1.c - l0.c });
  // live: a slow load (1.5 s) after − still lands (the moving clock must not restart it every second); the bar stops at now
  { const r = await p.evaluate(async () => { window.slowTl = 1500; card._tlZoom(21600); for (let i = 0; i < 40 && card._tl.have[3] !== 21600; i++) await new Promise(r => setTimeout(r, 200)); window.slowTl = 0;
      const h = card._tl.have, fut = card.shadowRoot.querySelector('.rec .fut'), bars = [...card.shadowRoot.querySelectorAll('.rec>i')];
      const right = Math.max(...bars.map(i => parseFloat(i.style.left) + parseFloat(i.style.width))); card._tlZoom(1200); return { w: h[3], right }; });
    await p.waitForTimeout(800);
    check(tag + ' live: slow load after − lands, recording bar ends at now', r.w === 21600 && Math.abs(r.right - 50) < 1, r); }
  // live: the time row shows the clock, the panel keeps its height when a finger touches the timeline
  { const h0 = await p.evaluate(() => card.shadowRoot.querySelector('.tl').offsetHeight), tt = await p.evaluate(() => card.shadowRoot.querySelector('.tlt').textContent);
    await p.evaluate(() => { card._tlC = Date.now() / 1000 - 30; card._tlHead(); }); const h1 = await p.evaluate(() => card.shadowRoot.querySelector('.tl').offsetHeight); await p.evaluate(() => { card._tlC = null; });
    check(tag + ' live: time row shows the clock, no jump on touch', /\d\d:\d\d:\d\d/.test(tt) && h0 === h1, { tt, h0, h1 }); }
  // a recording plays (simulated 8×): the centre is the playhead, the scale moves exactly as fast as the video
  await p.evaluate(() => { const now = Date.now() / 1000; window.seeks = []; window.simT = now - 3000; card._pb = { t0: simT }; card.box.classList.add('pb'); card._pbNow = () => window.simT;
    card._seek = t => { seeks.push(t); simT = t; card._tlHead(); }; card._goLive = () => { seeks.push('live'); card._pb = null; card._pbNow = () => null; };
    window.simIv = setInterval(() => { simT += 2; card._tlHead(); }, 250); card._tlLoad(); });
  await p.waitForTimeout(1000); const a0 = await st(p); await p.waitForTimeout(2000); const a1 = await st(p);
  check(tag + ' playing: centre = playhead, playhead line at 50 %', Math.abs(a1.c - a1.t) < 0.01 && a1.ph === '50%', a1);
  check(tag + ' scale moves exactly with the video', Math.abs((a1.c - a0.c) - (a1.t - a0.t)) < 0.01 && a1.c > a0.c, { dc: a1.c - a0.c, dt: a1.t - a0.t });
  { const tk = await p.evaluate(async () => { const w = card._win; card._tlZoom(600); await new Promise(r => setTimeout(r, 300)); const xs = [...card.shadowRoot.querySelectorAll('.tks>i')].map(i => parseFloat(i.style.left)); card._tlZoom(w); return xs; });
    check(tag + ' 10 min: labels every ' + (phone ? '2 min' : 'minute') + ', up to the right edge', tk.length >= (phone ? 4 : 9) && Math.max(...tk) > 75, tk); }
  // − / + around the centre
  await p.evaluate(() => card._tlAct('zout')); const z0 = await st(p); check(tag + ' − doubles the window around the centre', z0.w === 2400 && Math.abs(z0.c - z0.t) < 0.01, z0);
  await p.evaluate(() => card._tlAct('zin')); const z1 = await st(p); check(tag + ' + halves it', z1.w === 1200, z1);
  await p.evaluate(() => card._showUi(true)); await p.waitForTimeout(300); await p.screenshot({ path: path.join(outDir, `tl-centre-${tag}.png`) });
  const r = await p.evaluate(() => { const b = card.trk.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width }; });
  const cdp = await p.context().newCDPSession(p), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((x, i) => ({ x, y: r.y, id: i })) });
  // drag right a quarter, slowly: the centre goes back a quarter window, the recording is paused meanwhile, plays from the centre on release
  { const c0 = (await st(p)).c; await p.evaluate(() => { clearInterval(simIv); seeks.length = 0; card.pbV.play = async () => { window.played = 1; }; });
    if (phone) { await T('touchStart', [r.x]); for (let k = 1; k <= 10; k++) { await T('touchMove', [r.x + k * r.w / 40]); await p.waitForTimeout(40); } }
    else { await p.mouse.move(r.x, r.y); await p.mouse.down(); for (let k = 1; k <= 10; k++) { await p.mouse.move(r.x + k * r.w / 40, r.y); await p.waitForTimeout(40); } }
    const mid = await st(p), dragging = await p.evaluate(() => card.trk.classList.contains('drag'));
    await p.waitForTimeout(150); if (phone) await T('touchEnd', []); else await p.mouse.up(); await p.waitForTimeout(250);
    const sk = await p.evaluate(() => seeks.slice());
    check(tag + ' drag scrolls the scale back a quarter (line stays in the centre)', Math.abs((c0 - mid.c) - 300) < 12 && dragging && mid.ph === '50%', { d: c0 - mid.c });
    check(tag + ' release plays from the centre', sk.length >= 1 && Math.abs(sk[sk.length - 1] - mid.c) < 12, { sk, c: mid.c }); }
  // fling: a fast flick rolls on after the release
  { await p.evaluate(() => { seeks.length = 0; }); const c0 = (await st(p)).c;
    if (phone) { await T('touchStart', [r.x]); for (let k = 1; k <= 5; k++) { await T('touchMove', [r.x + k * r.w / 30]); await p.waitForTimeout(8); } await T('touchEnd', []); }
    else { await p.mouse.move(r.x, r.y); await p.mouse.down(); for (let k = 1; k <= 5; k++) { await p.mouse.move(r.x + k * r.w / 30, r.y); await p.waitForTimeout(8); } await p.mouse.up(); }
    const atUp = (await st(p)).c; await p.waitForTimeout(1500); const after = await st(p), sk = await p.evaluate(() => seeks.slice());
    check(tag + ' fling rolls on after the release, then plays', (c0 - after.c) > (c0 - atUp) + 30 && sk.length >= 1, { drag: c0 - atUp, total: c0 - after.c, sk: sk.length }); }
  // tap at 75 %: that point glides to the centre (0.3 s) and plays
  { await p.evaluate(() => { seeks.length = 0; card.shadowRoot.querySelector('.evs').innerHTML = ''; card._evNear = () => null; }); const c0 = await st(p), want = c0.c + 0.25 * c0.w;
    if (phone) { await T('touchStart', [r.x + r.w / 4]); await T('touchEnd', []); } else await p.mouse.click(r.x + r.w / 4, r.y);
    await p.waitForTimeout(80); const g = await st(p); await p.waitForTimeout(500); const t1 = await st(p), sk = await p.evaluate(() => seeks.slice());
    check(tag + ' tap glides that point to the centre and plays it', Math.abs(t1.c - want) < c0.w * 0.01 && g.c < want - 1 && g.c > c0.c && sk.length === 1 && Math.abs(sk[0] - want) < c0.w * 0.01, { c0: c0.c, mid: g.c, c1: t1.c, want, sk }); }
  // a tap into a gap: the seek lands at once at the next recording (+16 min) — the scale must follow it, not stay at the tapped point
  { await p.evaluate(() => { seeks.length = 0; card._seek = t => { seeks.push(t); simT = t + 960; card._tlHead(); }; window.simIv = setInterval(() => { simT += 0.25; card._tlHead(); }, 250); });
    if (phone) { await T('touchStart', [r.x + r.w / 4]); await T('touchEnd', []); } else await p.mouse.click(r.x + r.w / 4, r.y);
    await p.waitForTimeout(1500); const gp = await st(p);
    check(tag + ' tap into a gap: the scale follows the next recording', Math.abs(gp.c - gp.t) < 0.5 && await p.evaluate(() => card._tlC == null), { c: gp.c, t: gp.t });
    await p.evaluate(() => { clearInterval(simIv); card._seek = t => { seeks.push(t); simT = t; card._tlHead(); }; }); }
  // snap: released in a gap within ~20 px of a recording edge → glides to that edge and plays there (end: its last 3 s); far from edges: plays where released
  for (const [name, mk, want] of [['near the end of a recording', c => [[c - 600, c - 8], [c + 400, c + 900]], c => c - 11], ['near the start of a recording', c => [[c - 900, c - 400], [c + 8, c + 600]], c => c + 8], ['far from both edges', c => [[c - 900, c - 200], [c + 200, c + 600]], c => c]]) {
    await p.evaluate(() => { seeks.length = 0; });
    if (phone) { await T('touchStart', [r.x]); for (let k = 1; k <= 6; k++) { await T('touchMove', [r.x + k * r.w / 60]); await p.waitForTimeout(40); } }
    else { await p.mouse.move(r.x, r.y); await p.mouse.down(); for (let k = 1; k <= 6; k++) { await p.mouse.move(r.x + k * r.w / 60, r.y); await p.waitForTimeout(40); } }
    const c = (await st(p)).c; await p.evaluate(rg => { card._tl.ranges = rg; card._tlDraw(); }, mk(c));
    if (phone) await T('touchMove', [r.x + 6 * r.w / 60 + 1]); else await p.mouse.move(r.x + 6 * r.w / 60 + 1, r.y);
    await p.waitForTimeout(100);
    const c1 = (await st(p)).c, magOn = await p.evaluate(() => getComputedStyle(card.shadowRoot.querySelector('.trk .mag')).display !== 'none');
    await p.waitForTimeout(150); if (phone) await T('touchEnd', []); else await p.mouse.up(); await p.waitForTimeout(600);
    const sk = await p.evaluate(() => seeks.slice()), w = want(c), far = name.startsWith('far'), magOff = await p.evaluate(() => getComputedStyle(card.shadowRoot.querySelector('.trk .mag')).display === 'none');
    check(tag + ' snap: released ' + name, sk.length >= 1 && Math.abs(sk[sk.length - 1] - (far ? c1 : w)) < 1.5 && magOn === !far && magOff, { sk, want: far ? c1 : w, magOn }); }
  // pinch (phone) / wheel (desktop) zoom around the centre
  { const c0 = await st(p);
    if (phone) { await T('touchStart', [r.x - 40, r.x + 40]); for (let k = 1; k <= 10; k++) await T('touchMove', [r.x - 40 - k * 4, r.x + 40 + k * 4]); await T('touchEnd', []); }
    else { await p.mouse.move(r.x + 50, r.y); await p.mouse.wheel(0, -200); }
    await p.waitForTimeout(200); const c1 = await st(p);
    check(tag + (phone ? ' pinch' : ' wheel') + ' zooms in around the centre', c1.w < c0.w * 0.85 && Math.abs(c1.c - c0.c) < 1, { w0: c0.w, w1: c1.w, dc: c1.c - c0.c }); }
  // day: ‹ plays the previous day from 00:00, centred there
  { await p.evaluate(() => { seeks.length = 0; card._tlAct('dprev'); }); await p.waitForTimeout(300); const d = await st(p), sk = await p.evaluate(() => seeks.slice());
    const want = await p.evaluate(() => { const x = new Date(); x.setHours(0, 0, 0, 0); return x.getTime() / 1000 - 86400; });
    check(tag + ' ‹ plays the previous day from its start', sk.length === 1 && Math.abs(sk[0] - want) < 3700 && Math.abs(d.c - sk[0]) < 1, { sk, want, c: d.c }); }
  // the panel keeps its height whatever the row shows (desktop)
  { const H = await p.evaluate(async () => { const R = card.shadowRoot, tl = R.querySelector('.tl'), tt = R.querySelector('.tlt'), lg = R.querySelector('.lgd'), out = [], f = () => new Promise(r => requestAnimationFrame(() => r(tl.offsetHeight)));
      const pq = R.querySelector('[data-t=pq]'); pq.textContent = 'A · 1080p';
      for (const [t, on] of [['', false], ['12:00:03 · 12.12.2026', true], ['', true], ['22:27:29', false]]) { tt.textContent = t; lg.classList.toggle('on', on); pq.hidden = !on; if (on && !lg.innerHTML) lg.innerHTML = '<button><i></i>x</button>'; out.push(await f()); }
      pq.hidden = true; card._tlDraw(); return out; });
    if (!phone) check(tag + ' panel height stable', new Set(H).size === 1, H); else console.log(tag, 'panel heights', JSON.stringify(H)); }
  await p.close();
}
(async () => {
  const b = await pw.chromium.launch({ headless: false, executablePath: process.env.CHROME_BIN, args: ['--autoplay-policy=no-user-gesture-required'] });
  await run(b, { width: 1440, height: 900 }, 'desktop'); await run(b, { width: 390, height: 844 }, 'phone');
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
