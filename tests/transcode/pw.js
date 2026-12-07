const { chromium } = require('playwright');
const tok = require('/tmp/hatokens.json'); const H = 'http://127.0.0.1:8123';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1000, height: 640 }, recordVideo: { dir: '/tmp/tc/vid/' + (process.env.NAME || 'x'), size: { width: 1000, height: 640 } } });
  await ctx.addInitScript(t => { localStorage.setItem('hassTokens', JSON.stringify(t)); localStorage.setItem('fcc_debug', '1'); }, { ...tok, hassUrl: 'http://127.0.0.1:8123', clientId: 'http://127.0.0.1:8123/', expires: Date.now() + 1800e3 });
  await ctx.route(/cdn\.jsdelivr\.net\/npm\/hls\.js@1\.5\.20\/dist\/(.+)$/, (r) => r.fulfill({ path: '/tmp/tc/package/dist/' + r.request().url().split('/dist/')[1], contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } }));
  const p = await ctx.newPage(); const logs = []; p.on('console', m => { const t = m.text(); if (/fast-camera|tap→frame/.test(t)) logs.push(t); });
  const cdp = await ctx.newCDPSession(p); await cdp.send('Network.enable');
  await p.goto(H + '/lovelace/cam'); await p.waitForTimeout(8000);
  if (process.env.G4) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 9e6 / 8 * (+process.env.G4 || 1), uploadThroughput: 1.5e6 / 8 });

  const card = () => p.evaluateHandle(() => { const f = (r) => { for (const e of r.querySelectorAll('*')) { if (e.tagName === 'FAST-CAMERA-CARD') return e; if (e.shadowRoot) { const x = f(e.shadowRoot); if (x) return x; } } }; return f(document); });
  const c = await card(); console.log('card', !!(await c.evaluate(x => !!x)), await c.evaluate(x => ({ eng: x.eng?.constructor.name, tl: !!x._tl, tcLv: x._tcLv })));
  if (process.env.DROP) setTimeout(() => cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: +process.env.DROP * 1e6 / 8, uploadThroughput: 1.5e6 / 8 }).then(() => console.log('DROPPED')), +process.env.DROPAT * 1000);
  await p.evaluate(([lbl]) => { const d = document.createElement('div'); d.id = 'cap'; d.style.cssText = 'position:fixed;left:270px;bottom:8px;z-index:99999;background:#000c;color:#fff;font:16px/1.35 monospace;padding:8px 12px;border-radius:8px;white-space:pre';
    document.body.appendChild(d); const t0 = performance.now(); window.__net = lbl;
    setInterval(() => { const f = r => { for (const e of r.querySelectorAll('*')) { if (e.tagName === 'FAST-CAMERA-CARD') return e; if (e.shadowRoot) { const x = f(e.shadowRoot); if (x) return x; } } }, x = f(document);
      const st = x?._pbSt, bw = JSON.parse(localStorage.getItem('fcc_bw') || 'null');
      d.textContent = `сеть: ${window.__net}   прошло ${((performance.now() - t0) / 1000).toFixed(1)} с\nкачество: ${x?._pbCur?.lv === 'hd' ? 'HD (оригинал 2048×1536)' : x?._pbCur?.lv ? x._pbCur.lv + 'p (лёгкий поток)' : '—'}   замер связи: ${bw ? (bw.bps / 1e6).toFixed(1) + ' Мбит/с' : '—'}\nпоследний клик: стоп-кадр ${st?.still ? Math.round(st.still - st.at) + ' мс' : '—'}, видео ${st?.frame ? Math.round(st.frame - st.at) + ' мс' : '…'}${x?.pbV && x.pbV.readyState < 3 && st?.frame ? '   ⏸ буферизация' : ''}`; }, 250); }, [process.env.LBL || '']);
  if (process.env.DROP) setTimeout(() => p.evaluate(l => { window.__net = l; }, process.env.LBL2), +process.env.DROPAT * 1000);
  const res = await c.evaluate(async (x, W) => { localStorage.removeItem('fcc_bw'); const t = Date.now() / 1000 - 1200; x._seek(t);
    const t0 = performance.now(); const out = {};
    for (let i = 0; i < 200; i++) { await new Promise(r => setTimeout(r, 100)); const st = x._pbSt;
      if (st?.still && !out.still) out.still = Math.round(st.still - t0); if (st?.frame) { out.frame = Math.round(st.frame - t0); break; } }
    out.trace = []; for (let i = 0; i < W; i++) { await new Promise(r => setTimeout(r, 5000)); out.trace.push([i * 5 + 5, +(x._pbNow() - t).toFixed(1), x._pbCur?.lv, x.pbV.readyState, Math.round((JSON.parse(localStorage.getItem('fcc_bw') || 'null')?.bps || 0) / 1000)]); } out.cur = x._pbNow() - t; out.lv = x._pbCur?.lv; out.btn = x.shadowRoot.querySelector('[data-t=pq]').textContent; out.hidden = x.shadowRoot.querySelector('[data-t=pq]').hidden; out.bw = JSON.parse(localStorage.getItem('fcc_bw') || 'null'); out.log = x._pbLog.map(l => JSON.stringify(l)); return out; }, +(process.env.W || 1));
  console.log("RES " + JSON.stringify(res)); console.log(logs.slice(-6).join('\n'));
  await p.screenshot({ path: '/tmp/tc/shot.png' }); await ctx.close(); await b.close();
})();
