/* An event of the gallery: the light stream in Auto on a mobile network and in SD, the original clip on Wi-Fi, in Original and when the
   light stream fails; the server's session is dropped on close.
   Run: xvfb-run -a node tests/gallery.cjs fast-camera-card.js   (CHROME_BIN, NODE_PATH) */
const pw = require('playwright'), http = require('http'), fs = require('fs');
const srv = http.createServer((q, r) => { if (q.url === '/card.js') { r.setHeader('content-type', 'text/javascript'); return r.end(fs.readFileSync(process.argv[2])); }
  r.setHeader('content-type', 'text/html'); r.end(`<!doctype html><div id=w style="width:360px"></div><script type=module>await import('/card.js'); const k = document.createElement('fast-camera-card'); k.setConfig({ sd: 'cam_sub', hd: 'cam' }); w.appendChild(k); window.card = k; setTimeout(() => window.ready = 1, 300)</script>`); }).listen(8793);
(async () => { const b = await pw.chromium.launch({ headless: false, executablePath: process.env.CHROME_BIN }); let ok = true;
  const say = (n, c, i) => { console.log(c ? 'ok  ' : 'FAIL', n, i === undefined ? '' : JSON.stringify(i)); ok = ok && c; };
  for (const [name, net, q, how, light] of [['mobile, Auto', 'cellular', 'auto', '', true], ['mobile, Original', 'cellular', 'hd', '', false], ['Wi-Fi, Auto', 'wifi', 'auto', '', false], ['Wi-Fi, SD', 'wifi', 'sd', '', true],
    ['mobile, no server part', 'cellular', 'auto', 'noserver', false], ['mobile, no recording', 'cellular', 'auto', 'none', false], ['mobile, the stream breaks', 'cellular', 'auto', 'fatal', false], ['mobile, closed while it opens', 'cellular', 'auto', 'close', null]]) {
    const p = await b.newPage(); p.on('pageerror', e => say(name + ': ' + e.message, false));
    await p.addInitScript(t => { Object.defineProperty(navigator, 'connection', { value: { type: t, effectiveType: '4g' } });
      window.Hls = class { static isSupported() { return true; } static Events = new Proxy({}, { get: (_, k) => k }); constructor(c) { this.c = c; this.h = {}; window.hls = this; } on(e, f) { this.h[e] = f; } loadSource(u) { this.u = u; } attachMedia() {} destroy() { this.dead = true; } }; }, net);
    await p.goto('http://localhost:8793/'); await p.waitForFunction(() => window.ready);
    const x = await p.evaluate(async ([q, how]) => { const sleep = t => new Promise(r => setTimeout(r, t)), drops = [], asked = []; sessionStorage.setItem('fcc_q', q); card._stopAll(); card._start = () => {};
      card.eng = { abr: true, serial: false, tcLevels: async () => how === 'noserver' ? null : ['360', '540', '720'], drop: p => drops.push(p.sid), media: async () => ({ url: '/clip.mp4', kind: 'mp4' }),
        playback: async (t, end, st, lv) => { asked.push([t, end, lv]); if (how === 'close') await sleep(300); return how === 'none' ? null : { url: '/light.m3u8', kind: 'hls', offset: 7, lv: 'abr', sid: 's1', levels: ['360', '540', '720', 'hd'] }; } };
      const e = { id: '1', start: 1000, end: 1020, clip: true }; const pl = card._play(e, 'x'); if (how === 'close') { await sleep(100); card._closeView(); } await pl; await sleep(50); if (window.hls) { hls.autoLevelCapping = -1; hls.h.MANIFEST_PARSED?.(); }   // hls.js clears an earlier cap
     
      if (how === 'fatal') { hls.h.ERROR('', { fatal: true, details: 'x' }); await sleep(100); }
      const r = { light: !!card._vvHls && !card._vvHls.dead && card._vvHls.u === '/light.m3u8', src: card.vv.getAttribute('src'), at: window.hls?.c.startPosition, cap: window.hls?.autoLevelCapping, asked: asked[0] }; card._closeView(); r.drops = drops; return r; }, [q, how]);
    if (light === true) say(name + ': light stream from the event', x.light && !x.src && x.at === 7 && x.cap >= 0 && x.cap <= 2 && x.asked[0] === 998 && x.asked[1] === 1023 && x.drops.join() === 's1', x);
    else if (light === false) say(name + ': original clip', !x.light && x.src === '/clip.mp4' && (how === 'fatal' ? x.drops.join() === 's1' : !x.drops.length), x);
    else say(name + ': nothing plays, the session is dropped', !x.light && !x.src && x.drops.join() === 's1', x);
    await p.close(); }
  await b.close(); srv.close(); process.exit(ok ? 0 : 1); })();
