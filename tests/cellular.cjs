/* On a mobile network Auto keeps the opened camera on the light stream; Original and Wi-Fi still play the original.
   Run: xvfb-run -a node tests/cellular.cjs fast-camera-card.js   (CHROME_BIN, NODE_PATH) */
const pw = require('playwright'), http = require('http'), fs = require('fs');
const srv = http.createServer((q, r) => { if (q.url === '/card.js') { r.setHeader('content-type', 'text/javascript'); return r.end(fs.readFileSync(process.argv[2])); }
  r.setHeader('content-type', 'text/html'); r.end(`<!doctype html><div id=w style="width:360px"></div><script type=module>await import('/card.js'); const k = document.createElement('fast-camera-card'); k.setConfig({ sd: 'cam_sub', hd: 'cam' }); w.appendChild(k); window.card = k; setTimeout(() => window.ready = 1, 300)</script>`); }).listen(8792);
(async () => { const b = await pw.chromium.launch({ headless: false, executablePath: process.env.CHROME_BIN }); let ok = true;
  for (const [type, q, want] of [['cellular', 'auto', 0], ['cellular', 'hd', 1], ['wifi', 'auto', 1]]) { const p = await b.newPage();
    await p.addInitScript(t => Object.defineProperty(navigator, 'connection', { value: { type: t, effectiveType: '4g' } }), type);
    await p.goto('http://localhost:8792/'); await p.waitForFunction(() => window.ready);
    const n = await p.evaluate(async q => { let n = 0; card._stopAll(); card.subSrc = 'cam_sub'; card.hdSrc = 'cam'; card.hd = { live: false, start() { n++; }, stop() {} }; card.sub = { live: true, start() {}, stop() {} }; card._q = q; card._setMode('zoom'); await new Promise(r => setTimeout(r, 300)); return Math.min(1, n); }, q);
    console.log(n === want ? 'ok  ' : 'FAIL', type, q, 'original started:', n); ok = ok && n === want; await p.close(); }
  await b.close(); srv.close(); process.exit(ok ? 0 : 1); })();
