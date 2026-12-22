/* "Update" on the HACS / Marketplace page must open our own update entity's dialog (the one with "Create backup").
   Run: node tests/update-dialog.cjs fast-camera-card.js   (CHROME_BIN = browser path, NODE_PATH = global node_modules) */
const pw = require('playwright'), http = require('http'), fs = require('fs');
const srv = http.createServer((q, r) => { if (q.url === '/card.js') { r.setHeader('content-type', 'text/javascript'); return r.end(fs.readFileSync(process.argv[2])); }
  r.setHeader('content-type', 'text/html'); r.end(`<!doctype html><home-assistant></home-assistant><script type=module>
  import '/card.js';
  const ha = document.querySelector('home-assistant'), page = document.createElement('div'); ha.attachShadow({ mode: 'open' }).appendChild(page);
  const url = n => 'https://github.com/' + n + '/releases/tag/v1';
  window.ask = (detail, { market = 'marketplace', own = {} } = {}) => {
    ha.hass = { entities: { 'update.a': { platform: market }, 'update.b': { platform: 'fast_camera' }, 'update.other': { platform: market }, 'camera.a': { platform: 'fast_camera' } },
      states: { 'update.a': { state: 'on', attributes: { supported_features: 23, release_url: url('daimonkor/fast-camera-card') } },
        'update.b': { state: 'on', attributes: { supported_features: 29 }, ...own }, 'update.other': { state: 'on', attributes: { supported_features: 23, release_url: url('x/y') } }, 'camera.a': { state: 'idle', attributes: {} } } };
    let got; ha.addEventListener('hass-more-info', e => { got = e.detail.entityId; }, { once: true });
    page.dispatchEvent(new CustomEvent('hass-more-info', { detail, bubbles: true, composed: true })); return got; };
  </script>`); }).listen(8773);
(async () => {
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME_BIN }), p = await b.newPage(); let ok = true;
  await p.goto('http://localhost:8773/'); await p.waitForFunction(() => window.ask);
  for (const [name, d, o, want] of [
    ['Marketplace page', { entityId: 'update.a' }, {}, 'update.b'],
    ['HACS under its old name', { entityId: 'update.a' }, { market: 'hacs' }, 'update.b'],
    ['info view', { entityId: 'update.a', view: 'info' }, {}, 'update.b'],
    ['settings view stays', { entityId: 'update.a', view: 'settings' }, {}, 'update.a'],
    ['ours unavailable', { entityId: 'update.a' }, { own: { state: 'unavailable' } }, 'update.a'],
    ['ours without backup', { entityId: 'update.a' }, { own: { attributes: { supported_features: 21 } } }, 'update.a'],
    ['another repo', { entityId: 'update.other' }, {}, 'update.other'],
    ['ours directly', { entityId: 'update.b' }, {}, 'update.b'],
    ['a camera', { entityId: 'camera.a' }, {}, 'camera.a'],
    ['dialog closed', { entityId: null }, {}, null]]) {
    const got = await p.evaluate(([d, o]) => ask(d, o), [d, o]); console.log(`${got === want ? 'OK  ' : 'FAIL'} ${name}: ${got}`); ok = ok && got === want; }
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
