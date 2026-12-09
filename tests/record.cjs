/* Video recording (● → mm:ss → ■ → file). Stub page: SD = 640×480 red canvas stream with a tone, after 3 s HD = 2048×1536 blue (the swap must not break the file).
   Run: xvfb-run -a node tests/record.cjs fast-camera-card.js [out-dir]   (CHROME_BIN = browser path; FIREFOX=1 → Playwright's Firefox if installed)
   Expected: badge counts, a download "<camera>_YYYY-MM-DD_HH-MM-SS.mp4|webm" of ~7 s with video + audio. */
const pw = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const file = process.argv[2], outDir = process.argv[3] || '/tmp';
const srv = http.createServer((q, r) => { if (q.url.startsWith('/card.js')) { r.setHeader('content-type', 'text/javascript'); return r.end(fs.readFileSync(file)); }
  r.setHeader('content-type', 'text/html'); r.end(`<!doctype html><body style="margin:0"><div id=w style="width:640px;height:480px"></div><script type=module>
  import '/card.js';
  const ac = new AudioContext(); const tone = () => { const o = ac.createOscillator(), d = ac.createMediaStreamDestination(); o.frequency.value = 440; o.connect(d); o.start(); return d.stream.getAudioTracks()[0]; };
  const mk = (w, h, col, au) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); let i = 0;
    setInterval(() => { x.fillStyle = col; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect((i++ * 7) % w, 10, 40, 40); }, 40); const s = c.captureStream(25); if (au) s.addTrack(tone()); return s; };
  const card = document.createElement('fast-camera-card'); card.setConfig({ sd: 'cam', title: 'Front door' }); document.getElementById('w').appendChild(card);
  window.card = card;
  setTimeout(() => { card.subV.srcObject = mk(640, 480, 'red', true); card.subV.play();
    card.hd = { live: false, stop() { this.live = false; card.hdV.srcObject = null; } };
    window.goHd = () => { card.hdV.srcObject = mk(2048, 1536, 'blue', false); card.hdV.play(); card.hd.live = true; };
    window.ready = true; }, 300);
  </script>`); }).listen(8766);
(async () => {
  const ff = !!process.env.FIREFOX;
  const b = ff ? await pw.firefox.launch({ headless: false }) : await pw.chromium.launch({ headless: false, executablePath: process.env.CHROME_BIN, args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ acceptDownloads: true }), p = await ctx.newPage();
  p.on('console', m => { if (/fast-camera-card|rec/i.test(m.text())) console.log('  console:', m.text()); });
  await p.goto('http://localhost:8766/'); await p.waitForFunction(() => window.ready && card.subV.videoWidth > 0);
  const R = s => p.evaluate(s);
  console.log('button display:', await R(() => getComputedStyle(card.shadowRoot.querySelector('.bar [data-a=rec]')).display), '· type', await R(() => card.constructor.recType()));
  await p.mouse.click(320, 240);   // a user gesture (AudioContext)
  await R(() => card.shadowRoot.querySelector('.bar [data-a=rec]').click());
  await p.waitForTimeout(3000); await R(() => window.goHd());
  await p.waitForTimeout(1500); console.log('badge:', await R(() => card.shadowRoot.querySelector('.recb span').textContent), 'visible', await R(() => getComputedStyle(card.shadowRoot.querySelector('.recb')).display), 'btn on', await R(() => card.shadowRoot.querySelector('.bar [data-a=rec]').classList.contains('on')));
  await p.waitForTimeout(2500);
  const dl = p.waitForEvent('download', { timeout: 15000 });
  await R(() => card.shadowRoot.querySelector('.recb').click());   // stop from the badge
  const d = await dl, out = path.join(outDir, d.suggestedFilename()); await d.saveAs(out);
  console.log('file:', d.suggestedFilename(), fs.statSync(out).size, 'bytes · badge after', await R(() => getComputedStyle(card.shadowRoot.querySelector('.recb')).display), '· canvas left', await R(() => !!card.shadowRoot.querySelector('canvas.reccv')));
  console.log('OUT=' + out);
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
