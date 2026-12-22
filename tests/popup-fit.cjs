/* The desktop pinch popup opens at the picture's own shape at once: no black side bands while the controls panel finishes laying out
   (the first panel measure used to be skipped, so the bands stayed until HD came and re-fitted the window).
   Run: xvfb-run -a node tests/popup-fit.cjs fast-camera-card.js   (CHROME_BIN = browser path, NODE_PATH = global node_modules) */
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
(async () => {
  const b = await pw.chromium.launch({ headless: false, executablePath: process.env.CHROME_BIN }); let ok = true;
  for (const [vp, tag] of [[{ width: 1440, height: 900 }, 'desktop'], [{ width: 1280, height: 600 }, 'desktop-low'], [{ width: 390, height: 844 }, 'phone']]) {
    const p = await b.newPage({ viewport: vp }); p.on('pageerror', e => { console.log('pageerror', e.message); ok = false; });
    await p.goto('http://localhost:8768/'); await p.waitForFunction(() => window.ready && card.subV.videoWidth > 0);
    const r = await p.evaluate(async () => { card._setMode('zoom'); const s = card.shadowRoot, pic = () => { const b = card.box.getBoundingClientRect(); return b.width / (b.height - s.querySelector('.tl').offsetHeight); };
      await new Promise(r => setTimeout(r, 150)); const a = pic(); await new Promise(r => setTimeout(r, 1000)); return { at150: +a.toFixed(3), at1150: +pic().toFixed(3), phone: !card.box.classList.contains('zpc') }; });
    const good = r.phone || (Math.abs(r.at150 - 4 / 3) < 0.02 && Math.abs(r.at1150 - 4 / 3) < 0.02);
    console.log(tag.padEnd(12), good ? 'OK' : 'FAIL', JSON.stringify(r)); ok = ok && good; await p.close(); }
  // the window must fit without waiting for the ResizeObserver: at 1400×875 the panel wraps to two rows only after the first sizing (808 px wide, side bands)
  for (const mode of ['zoom', 'exp']) { const p = await b.newPage({ viewport: { width: 1400, height: 875 } }); p.on('pageerror', e => { console.log('pageerror', e.message); ok = false; });
    await p.addInitScript(() => { window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }; });
    await p.goto('http://localhost:8768/'); await p.waitForFunction(() => window.ready && card.subV.videoWidth > 0);
    const r = await p.evaluate(async mode => { const s = card.shadowRoot; card._setMode(mode); await new Promise(r => setTimeout(r, 400));   // past the opening animation
      const b = card.box, h = s.querySelector('.tl').offsetHeight; return { w: b.offsetWidth, panel: h, ar: +(b.offsetWidth / (b.offsetHeight - h)).toFixed(3) }; }, mode);
    const good = Math.abs(r.ar - 4 / 3) < 0.02; console.log(('no-RO ' + mode).padEnd(12), good ? 'OK' : 'FAIL', JSON.stringify(r)); ok = ok && good; await p.close(); }
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
