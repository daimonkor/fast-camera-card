/* Phone: the open camera keeps its buttons out of the status bar, the camera cutout and the home strip, in portrait, in landscape and after a rotation.
   The insets come the way the Home Assistant app sends them (--app-safe-area-inset-* on <html>), also LATER than the resize of a rotation.
   Run: xvfb-run -a node tests/safe-area.cjs fast-camera-card.js [out-dir]   (CHROME_BIN = browser path, NODE_PATH = global node_modules, MDI_JS = @mdi/js/mdi.js for icons) */
const pw = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const file = process.argv[2], outDir = process.argv[3] || '/tmp';
const srv = http.createServer((q, r) => { if (q.url === '/mdi.js') { r.setHeader('content-type', 'text/javascript'); return r.end(process.env.MDI_JS ? fs.readFileSync(process.env.MDI_JS) : ''); }
  if (q.url.startsWith('/card.js')) { r.setHeader('content-type', 'text/javascript'); return r.end(fs.readFileSync(file)); }
  r.setHeader('content-type', 'text/html'); r.end(`<!doctype html><html lang=ru><meta name=viewport content="width=device-width,initial-scale=1"><body style="margin:0;background:#111;color:#fff"><div id=w style="max-width:640px;margin:60px 8px"></div><script type=module>
  import * as M from '/mdi.js';
  customElements.define('ha-icon', class extends HTMLElement { static get observedAttributes() { return ['icon']; }
    attributeChangedCallback() { const n = 'mdi' + (this.getAttribute('icon') || '').replace(/^mdi:/, '').replace(/(^|-)([a-z0-9])/g, (_, a, b) => b.toUpperCase()), d = M[n] || '';
      this.innerHTML = '<svg viewBox="0 0 24 24" style="display:block;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px);fill:currentColor"><path d="' + d + '"/></svg>'; } });
  await import('/card.js');
  const c = document.createElement('canvas'); c.width = 640; c.height = 480; const x = c.getContext('2d'); setInterval(() => { x.fillStyle = '#456'; x.fillRect(0, 0, 640, 480); }, 40);
  const card = document.createElement('fast-camera-card'); card.setConfig({ sd: 'cam', title: 'Front door', rotate_fullscreen: !location.search.includes('norot') }); document.getElementById('w').appendChild(card); window.card = card;
  setTimeout(() => { card.subV.srcObject = c.captureStream(25); card.subV.play();
    card.eng = { caps: { timeline: true, events: true }, archiveFrom: async () => Date.now() / 1000 - 3 * 86400,
      timeline: async (f, t) => { const ev = []; for (let s = Math.ceil(f / 397) * 397; s < t; s += 397) ev.push({ start: s, end: s + 20, label: s % 3 ? 'person' : 'car' }); return { ranges: [[f - 60, t]], events: ev }; } };
    card.c = { ...card.c, show_timeline: true }; card.box.classList.remove('notl', 'norec'); window.ready = true; }, 300);
  </script>`); }).listen(8771);
const PORT = [{ width: 360, height: 780 }, [38, 0, 20, 0]], LAND = [{ width: 780, height: 360 }, [24, 24, 20, 38]];   // [size, insets: top right bottom left] of a phone with a punch hole
(async () => {
  const b = await pw.chromium.launch({ headless: false, executablePath: process.env.CHROME_BIN, args: ['--autoplay-policy=no-user-gesture-required'] }); let ok = true;
  const put = (p, i) => p.evaluate(i => { ['top', 'right', 'bottom', 'left'].forEach((n, k) => document.documentElement.style.setProperty('--app-safe-area-inset-' + n, i[k] + 'px'));
    let g = document.getElementById('sb') || document.documentElement.appendChild(Object.assign(document.createElement('div'), { id: 'sb' })); g.style.cssText = `position:fixed;inset:0;z-index:99999;pointer-events:none;border:solid #f0f5;border-width:${i.map(n => n + 'px').join(' ')}`; }, i);
  const check = async (p, tag, ins, want) => { await p.waitForTimeout(700); await p.evaluate(() => card._showUi(true)); await p.waitForTimeout(250);
    const r = await p.evaluate(ins => { const R = card.shadowRoot, W = innerWidth, H = innerHeight, bad = [], pic = card.box.getBoundingClientRect();
      const hit = (e, n) => { const q = e.getBoundingClientRect(); if (q.width && getComputedStyle(e).visibility !== 'hidden' && (q.top < ins[0] - .5 || q.left < ins[3] - .5 || q.right > W - ins[1] + .5 || q.bottom > H - ins[2] + .5)) bad.push(`${n} ${Math.round(q.left)},${Math.round(q.top)}–${Math.round(q.right)},${Math.round(q.bottom)}`); };
      R.querySelectorAll('.bar button,.tlb button,.trk,.leg button').forEach(e => hit(e, e.dataset.a || e.dataset.t || e.className));
      const q = e => e.getBoundingClientRect(), top = [...R.querySelectorAll('.bar button')].map(q).filter(r => r.width), pad = [...R.querySelectorAll('.oz button,.pad button')];
      pad.forEach(e => { hit(e, e.dataset.ptz || 'zoom'); const a = q(e); if (a.width && top.some(t => a.left < t.right && a.right > t.left && a.top < t.bottom && a.bottom > t.top)) bad.push((e.dataset.ptz || 'zoom') + ' over the top buttons'); });
      card._menu(true); hit(R.querySelector('.menu'), 'menu'); card._menu(false); card._showUi(true);
      card.gal.classList.add('on'); R.querySelectorAll('.gal .ghead button').forEach(e => hit(e, 'events ' + e.dataset.g)); card.gal.classList.remove('on');
      const bar = R.querySelector('.bar').getBoundingClientRect(); for (const s of ['.toast', '.evc']) if (!card.box.matches('.exp') && R.querySelector(s).offsetTop + pic.top < bar.bottom - 1 && !card.box.matches('.zpc')) bad.push(s + ' over the buttons');
      return { mode: card.mode, box: [pic.left, pic.top, pic.width, pic.height].map(Math.round).join(','), panel: R.querySelector('.tl').offsetHeight, bad }; }, ins);
    const good = !r.bad.length && (!want || r.mode === want); ok = ok && good; console.log(tag.padEnd(34), good ? 'OK' : 'FAIL', JSON.stringify(r));
    await p.screenshot({ path: path.join(outDir, 'safe-' + tag.replace(/\W+/g, '-') + '.png') }); };
  for (const rot of [true, false]) for (const mode of ['zoom', 'exp', 'full']) { const cx = await b.newContext({ viewport: PORT[0], hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const open = async v => { const p = await cx.newPage(); p.on('pageerror', e => { console.log('pageerror', e.message); ok = false; }); await p.setViewportSize(v[0]);
      await p.goto('http://localhost:8771/' + (rot ? '' : '?norot')); await p.waitForFunction(() => window.ready && card.subV.videoWidth > 0); await put(p, v[1]);
      await p.evaluate(m => { card.box.requestFullscreen = null; card._setMode(m); }, mode); return p; };   // no real fullscreen: the window keeps the size and the system bars
    const t = mode + (rot ? '' : ' no-rotate'); let p = await open(PORT); await check(p, t + ' portrait', PORT[1], mode);
    await p.setViewportSize(LAND[0]); await p.waitForTimeout(300); await put(p, LAND[1]); await check(p, t + ' turned to landscape', LAND[1], rot ? 'full' : mode);
    await p.setViewportSize(PORT[0]); await p.waitForTimeout(300); await put(p, PORT[1]); await check(p, t + ' back to portrait', PORT[1], mode); await p.close();
    p = await open(LAND); await check(p, t + ' opened in landscape', LAND[1]); await p.close(); await cx.close(); }
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
