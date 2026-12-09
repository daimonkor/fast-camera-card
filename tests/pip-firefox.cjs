/* Firefox picture-in-picture: the window must move from SD to HD once HD plays (Firefox refuses to move PiP to another <video> without a fresh click).
   Emulated in Chromium: Firefox UA, no Document PiP (http), requestPictureInPicture needs user activation, HD comes 6 s after the click.
   Also emulated: Firefox closes the PiP window when the PiP video gets a new srcObject.
   Run: xvfb-run -a node tests/pip-firefox.cjs fast-camera-card.js   (CHROME=1 → Chrome Document PiP, CHROME=http → Chrome native PiP, for comparison; CHROME_BIN = browser path)
   Expected: "after 8 s: pipv 2048x1536" (before the fix: "sub 640x480"). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs');
const file = process.argv[2];
const srv = http.createServer((q, r) => { if (q.url.startsWith('/card.js')) { r.setHeader('content-type', 'text/javascript'); return r.end(fs.readFileSync(file)); }
  r.setHeader('content-type', 'text/html'); r.end(`<!doctype html><body style="margin:0"><div id=w style="width:640px;height:480px"></div><script type=module>
  import '/card.js';
  const mk = (w, h, col) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); let i = 0;
    setInterval(() => { x.fillStyle = col; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect((i++ * 7) % w, 10, 20, 20); }, 50); return c.captureStream(20); };
  const card = document.createElement('fast-camera-card'); card.setConfig({ sd: 'cam' }); document.getElementById('w').appendChild(card);
  window.card = card;
  setTimeout(() => { card.subV.srcObject = mk(640, 480, 'red'); card.subV.play();
    card.hd = { live: false, stop() { this.live = false; card.hdV.srcObject = null; } };
    card._startHd = () => setTimeout(() => { card.hdV.srcObject = mk(2048, 1536, 'blue'); card.hdV.play(); card.hd.live = true; }, 6000);
    window.ready = true; }, 300);
  </script>`); }).listen(8765);
(async () => {
  const b = await chromium.launch({ headless: false, executablePath: process.env.CHROME_BIN, args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = process.env.CHROME ? await b.newContext() : await b.newContext({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:146.0) Gecko/20100101 Firefox/146.0' });
  if (process.env.CHROME === 'http') await ctx.addInitScript(() => { Object.defineProperty(window, 'documentPictureInPicture', { value: undefined }); });   // Chrome over http: native video PiP
  if (!process.env.CHROME) await ctx.addInitScript(() => { delete window.documentPictureInPicture; Object.defineProperty(Document.prototype, 'pictureInPictureEnabled', { get: () => undefined }); Object.defineProperty(window, 'documentPictureInPicture', { value: undefined });
    const so = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'srcObject');   // Firefox closes its PiP window when the PiP video gets a new srcObject
    Object.defineProperty(HTMLMediaElement.prototype, 'srcObject', { configurable: true, get() { return so.get.call(this); }, set(v) { if (this.getRootNode().pictureInPictureElement === this && v !== so.get.call(this)) document.exitPictureInPicture(); so.set.call(this, v); } });
    const orig = HTMLVideoElement.prototype.requestPictureInPicture;   // Firefox-like: no PiP request without a fresh click
    HTMLVideoElement.prototype.requestPictureInPicture = function () { if (!navigator.userActivation.isActive) return Promise.reject(new DOMException('needs user activation (emulated Firefox)', 'NotAllowedError'));
      if (this.hasAttribute('disablepictureinpicture')) return Promise.reject(new DOMException('disablePictureInPicture', 'InvalidStateError')); return orig.call(this); }; });
  const p = await ctx.newPage(); p.on('console', m => {});
  await p.goto('http://localhost:8765/'); await p.waitForFunction(() => window.ready && card.subV.videoWidth > 0);
  console.log('pip btn display:', await p.evaluate(() => getComputedStyle(card.shadowRoot.querySelector('[data-a=pip]')).display), 'data-pip', await p.evaluate(() => card.box.dataset.pip));
  console.log('sub toggle disabled:', await p.evaluate(() => card.subV.hasAttribute('disablepictureinpicture')));
  await p.mouse.click(5, 470); console.log('activation', await p.evaluate(() => navigator.userActivation.isActive)); await p.evaluate(() => { card._pip(); });
  const st = () => p.evaluate(() => { if (card._dpw) return 'docpip ' + (card._dpSrc?.className) + ' ' + card._dpv?.videoWidth; const e = card.shadowRoot.pictureInPictureElement; return e ? `${e.className} ${e.videoWidth}x${e.videoHeight}` : 'none'; });
  await p.waitForTimeout(400); console.log('after click:', await st());
  await p.waitForTimeout(8000); console.log('after 8 s:', await st(), 'hd live', await p.evaluate(() => card.hd.live), 'sub muted', await p.evaluate(() => card.subV.muted));
  console.log('sound on:', await p.evaluate(() => { card._act('mute'); const w = card._ffp || card._dpv || card.shadowRoot.pictureInPictureElement; return `card muted ${card.muted}, window muted ${w && w.muted}, sub muted ${card.subV.muted}`; }));
  for (let i = 1; i <= 4; i++) console.log(`window mute #${i}:`, await p.evaluate(async () => { const w = card._ffp || card.shadowRoot.pictureInPictureElement; if (!w || card._dpw) return 'n/a'; w.muted = !w.muted; await new Promise(r => setTimeout(r, 300)); return `card muted ${card.muted}, sub muted ${card.subV.muted}, window muted ${w.muted}`; }));
  if (process.env.CHROME === '1') for (let i = 1; i <= 2; i++) console.log(`window pause #${i}:`, await p.evaluate(async () => { const pp = card._dpw.document.querySelector('.pp'); pp.click(); await new Promise(r => setTimeout(r, 300)); return `paused ${!!card._msPaused}, button ${pp.title}, hd live ${card.hd.live}`; }));
  await p.evaluate(() => card._dpw ? card._dpw.close() : document.exitPictureInPicture()); await p.waitForTimeout(500);
  console.log('after exit:', await st(), 'inPip', await p.evaluate(() => card._inPip()), 'hd live', await p.evaluate(() => card.hd.live), 'pipv src', await p.evaluate(() => !!card.shadowRoot.querySelector('video.pipv')?.srcObject));
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
