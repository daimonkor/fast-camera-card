/* Timeline speed test (Frigate recordings) — what a tap on the timeline costs, by phase.
   Run it under a 4G profile (Playwright / CDP: Network.emulateNetworkConditions, cache disabled) to see the mobile case.
   Console: await fccTlPerf({ tag: 'fast-camera-card-dev', index: 0 }) → object; fccTlPerfText(r) → text.
   Measures:
     open      expanded view → timeline drawn (ms, KB of WebSocket answers by type)
     refresh   the 60 s timeline refresh (ms, KB)
     taps      tap → first recorded frame, for pieces not loaded yet (each tap ≥ 1 h from the others)
               with the card's own phases (new builds): segments, signature, hls.js ready, playlist, first piece (KB, s), metadata, frame
     inPiece   seek inside the loaded hour (only hls.js fetches a piece)
     hlsjs     hls.js module download (ms, KB) */
window.fccTlPerf = async ({ tag = 'fast-camera-card-dev', index = 0, taps = 4, inPiece = 3 } = {}) => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const find = (r, acc = []) => { r.querySelectorAll('*').forEach(e => { if (e.tagName === tag.toUpperCase()) acc.push(e); if (e.shadowRoot) find(e.shadowRoot, acc); }); return acc; };
  const until = async (fn, ms = 30000) => { const t0 = performance.now(); while (performance.now() - t0 < ms) { if (fn()) return Math.round(performance.now() - t0); await sleep(15); } return -1; };
  const med = a => { const b = a.filter(x => x >= 0).sort((x, y) => x - y); return b.length ? b[Math.floor((b.length - 1) / 2)] : -1; };
  const c = find(document)[index]; if (!c) return { error: `no <${tag}> #${index}` };
  await until(() => c._kind, 5000); if (c._kind !== 'frigate') return { error: 'not a Frigate camera: ' + c._kind };

  // WebSocket answers: time and size by message type
  const conn = (document.querySelector('home-assistant')?.hass || c._hass).connection; const ws = [];
  const orig = conn.sendMessagePromise; conn.sendMessagePromise = function (m) { const t = performance.now(), p = orig.call(this, m);
    p.then(r => ws.push({ type: m.type, ms: Math.round(performance.now() - t), kb: (typeof r === 'string' ? r.length : JSON.stringify(r ?? '').length) / 1024 }), () => {}); return p; };
  const wsSum = a => { const o = {}; for (const x of a) { const k = x.type.replace(/^frigate\//, ''); o[k] ||= { n: 0, kb: 0, ms: 0 }; o[k].n++; o[k].kb += x.kb; o[k].ms = Math.max(o[k].ms, x.ms); }
    for (const k in o) o[k].kb = Math.round(o[k].kb); return o; };
  const res = re => performance.getEntriesByType('resource').filter(e => re.test(e.name));
  const vodKB = since => Math.round(res(/\/vod\//).filter(e => e.startTime >= since).reduce((s, e) => s + (e.transferSize || e.encodedBodySize || 0), 0) / 1024);
  const out = { cam: c.c?.title || c.cam, origin: location.origin, ua: navigator.userAgent, conn: navigator.connection ? `${navigator.connection.effectiveType} ${navigator.connection.downlink} Mbit/s rtt ${navigator.connection.rtt}` : '-' };
  try {
    let a = []; for (let k = 0; k < 5; k++) { const t = performance.now(); await conn.sendMessagePromise({ type: 'ping' }); a.push(Math.round(performance.now() - t)); } out.ping = med(a);

    // 1. open the expanded view → timeline drawn
    if (c.mode && c.mode !== 'tile') { c._setMode('tile'); await sleep(800); }
    if (c.eng) { c.eng._sc = c.eng._ec = c.eng._sum = null; }   // cold caches (new builds)
    c._tl = null; ws.length = 0; let t0 = performance.now(); c._setMode('exp');
    out.open = { ms: await until(() => c._tl, 30000) }; await sleep(300); out.open.ws = wsSum(ws);
    // 2. the 60 s refresh
    ws.length = 0; const tl0 = c._tl; t0 = performance.now(); c._tlLoad(); await until(() => c._tl !== tl0, 30000);
    out.refresh = { ms: Math.round(performance.now() - t0), ws: wsSum(ws) };
    // hls.js module (loaded ahead by new builds; the old ones load it on the first tap)
    await sleep(1500);
    // 3. taps on pieces not loaded yet: 6 h window, points ≥ 1 h apart inside recorded ranges
    c._tlZoom(21600); await until(() => c._tl && c._tl.now - c._tl.from > 20000, 30000); await sleep(500);
    const R = c._tl.ranges.filter(r => r[1] - r[0] > 60), now = Date.now() / 1000; const pts = [];
    for (let k = 0; k < taps; k++) { const want = now - 1800 - k * 4500; const r = R.find(r => r[0] <= want && r[1] > want) || R.filter(r => r[1] < want).pop();
      if (r) pts.push(Math.min(want, r[1] - 30)); }
    out.taps = [];
    for (const t of pts) {
      ws.length = 0; const since = performance.now(); const n0 = (c._pbLog || []).length;
      c._seek(t);
      const ms = await until(() => c._pb && !c.box.classList.contains('wait') && c.pbV.currentTime > 0 && !c.pbV.paused, 30000);
      const live = !!(c.sub?.live || c.hd?.live || c.sub?.pc || c.hd?.pc || c.sub?.ws || c.hd?.ws || c.sub?.cur || c.hd?.cur);   // any live connection left during the recording
      await sleep(200); const ph = (c._pbLog || []).length > n0 ? c._pbLog[c._pbLog.length - 1] : null;
      out.taps.push({ ago: Math.round((now - t) / 60) + ' min', ms, live, off: c._pbNow() != null ? Math.round(c._pbNow() - t) : null, ph, ws: wsSum(ws), vodKB: vodKB(since) });
      await sleep(6000);   // let it play a moment (as a user would) — past the 4 s starter piece and the swap to the rest of the hour
    }
    // 4. seeks inside the loaded hour
    out.inPiece = [];
    for (let k = 0; k < inPiece && c._pb?.map?.length; k++) { const m = c._pb.map, a = m[0][0], b = m[m.length - 1][0] + m[m.length - 1][2];
      const t = a + (b - a) * (0.25 + 0.25 * k); if (b - a < 300) break; const since = performance.now(); c._seek(t);
      const v = c.pbV; const ms = await until(() => !v.seeking && v.readyState >= 3 && Math.abs((c._pbNow() ?? 0) - t) < 15, 30000);
      out.inPiece.push({ ms, vodKB: vodKB(since) }); await sleep(2000); }
    const h = res(/hls\.js@/).pop(); out.hlsjs = h ? { ms: Math.round(h.duration), kb: Math.round((h.transferSize || h.encodedBodySize || 0) / 1024), file: h.name.split('/').pop() } : null;
    out.summary = { tapMs: med(out.taps.map(x => x.ms)), inPieceMs: med(out.inPiece.map(x => x.ms)), openMs: out.open.ms, refreshMs: out.refresh.ms };
  } finally { conn.sendMessagePromise = orig; c._tlAct?.('live'); }
  return out;
};

window.fccTlPerfText = r => r.error ? r.error : [
  `Хронология · ${r.cam} · ping HA ${r.ping} мс · сеть ${r.conn}`,
  `открыть таймлайн   ${r.open.ms} мс   ${Object.entries(r.open.ws).map(([k, v]) => `${k} ×${v.n} ${v.kb} КБ`).join(', ')}`,
  `обновление (60 с)  ${r.refresh.ms} мс   ${Object.entries(r.refresh.ws).map(([k, v]) => `${k} ×${v.n} ${v.kb} КБ`).join(', ')}`,
  `hls.js             ${r.hlsjs ? `${r.hlsjs.ms} мс ${r.hlsjs.kb} КБ (${r.hlsjs.file})` : 'нативный HLS / не грузился'}`,
  `тап → кадр (новый кусок), медиана ${r.summary.tapMs} мс:`,
  ...r.taps.map(x => `  ${x.ago} назад: ${x.ms} мс, сдвиг ${x.off} с, видео ${x.vodKB} КБ${x.live ? ', ЖИВОЙ ПОТОК НЕ ОСТАНОВЛЕН' : ''}` + (x.ph ? ` · сегм ${x.ph.segs} подп ${x.ph.sign} hls ${x.ph.mod} плейл ${x.ph.manifest} 1-й кусок ${x.ph.frag} (${x.ph.fragKB} КБ, ${x.ph.fragS} с) кадр ${x.ph.frame}${x.ph.short ? ' (короткий кусок 4 с)' : ''}` : '')),
  `перемотка внутри часа, медиана ${r.summary.inPieceMs} мс: ${r.inPiece.map(x => `${x.ms} мс/${x.vodKB} КБ`).join(', ')}`,
].join('\n');
