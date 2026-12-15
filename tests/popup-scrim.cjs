/* The open view (pinch popup / expanded) must always be ABOVE its blurred scrim — never "only blur".
   Run: xvfb-run -a node tests/popup-scrim.cjs fast-camera-card.js   (CHROME_BIN = browser path, NODE_PATH = global node_modules)
   Cases: opened while the card is still hidden by the page-load wait (1.34.1 fade: the scrim covered the popup until the fade ended);
   ha-card styled like HA does (transition: all) or by a theme (--ha-card-backdrop-filter, a transform): the card became a stacking
   context / containing block and the popup sat under the scrim. Checked by what is on top at the popup's centre right after opening. */
const pw = require('playwright'), http = require('http'), fs = require('fs');
const file = process.argv[2];
const srv = http.createServer((q, r) => { if (q.url.startsWith('/card.js')) { r.setHeader('content-type', 'text/javascript'); return r.end(fs.readFileSync(file)); }
  const css = decodeURIComponent(new URL(q.url, 'http://x').searchParams.get('css') || '');
  r.setHeader('content-type', 'text/html'); r.end(`<!doctype html><style>ha-card{display:block;transition:all .3s ease-out;position:relative}${css}</style><body style="margin:0;background:#888"><div id=w style="width:390px;margin-top:200px"></div><script type=module>
  import '/card.js';
  const card = document.createElement('fast-camera-card'); card.setConfig({ sd: 'cam', title: 'Front' });
  document.getElementById('w').appendChild(card); window.card = card;
  window.topAt = () => { const b = card.shadowRoot.querySelector('.box').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + Math.min(b.height, innerHeight) / 3;
    const e = card.shadowRoot.elementsFromPoint(x, y)[0]; return e ? e.className : null; };
  </script>`); }).listen(8771);
(async () => {
  const b = await pw.chromium.launch({ headless: false, executablePath: process.env.CHROME_BIN });
  let ok = true;
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    const p = await b.newPage({ viewport: vp });
    for (const [name, css, wait] of [['during page-load wait', '', 30], ['after load', '', 1500], ['theme backdrop-filter', 'ha-card{backdrop-filter:blur(4px)}', 1500], ['card transform', 'ha-card{transform:translateZ(0)}', 1500]]) {
      for (const m of ['zoom', 'exp']) {
        await p.goto('http://localhost:8771/?css=' + encodeURIComponent(css)); await p.waitForTimeout(wait);
        const r = await p.evaluate(async m => { card._setMode(m); const o = []; for (const t of [40, 400]) { await new Promise(r => setTimeout(r, t === 40 ? 40 : 360)); o.push(topAt()); } return o; }, m);
        const good = r.every(c => /\bbox\b/.test(c || '') || (c || '').length && !/\bback\b/.test(c));
        console.log(`${vp.width}px ${m.padEnd(4)} ${name.padEnd(22)} ${good ? 'OK' : 'FAIL'} ${JSON.stringify(r)}`); ok = ok && good;
      }
    }
    await p.close();
  }
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
