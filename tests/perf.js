/* Speed test for fast-camera-card (all cards on the page).
   Console: await fccPerf({ tag: 'fast-camera-card-dev', runs: 3 })
   Or open the dashboard with ?fcc_perf (dev card runs it and shows the table on screen).
   Measures per camera: snapshot, sub first frame, HD first frame (expand and pinch-zoom),
   bitrate / fps / resolution of sub and HD, live lag, restart after tab hide. Medians of `runs`. */
window.fccPerf = async ({ tag = 'fast-camera-card-dev', runs = 3, sample = 6, onProgress } = {}) => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const find = (r, acc = []) => { r.querySelectorAll('*').forEach(e => { if (e.tagName === tag.toUpperCase()) acc.push(e); if (e.shadowRoot) find(e.shadowRoot, acc); }); return acc; };
  const until = async (fn, ms = 15000) => { const t0 = performance.now(); while (performance.now() - t0 < ms) { if (fn()) return Math.round(performance.now() - t0); await sleep(15); } return -1; };
  const med = a => { const b = a.filter(x => x >= 0).sort((x, y) => x - y); return b.length ? b[Math.floor((b.length - 1) / 2)] : -1; };
  const span = a => { const b = a.filter(x => x >= 0); return b.length ? `${Math.min(...b)}–${Math.max(...b)}` : 'fail'; };
  const say = t => onProgress && onProgress(t);

  // count bytes of MSE websockets (new connections only)
  if (!window.__fccWsBytes) {
    window.__fccWsBytes = new Map(); const O = window.WebSocket;
    const W = function (u, p) { const w = p ? new O(u, p) : new O(u); const k = decodeURIComponent((String(u).match(/src=([^&]+)/) || [])[1] || '');
      if (k) w.addEventListener('message', e => { window.__fccWsBytes.set(k, (window.__fccWsBytes.get(k) || 0) + (e.data.byteLength || e.data.length || 0)); }); return w; };
    W.prototype = O.prototype; Object.setPrototypeOf(W, O); window.WebSocket = W;
  }
  const bytesOf = async (c, which) => {           // which: 'sub' | 'hd'
    const s = c[which];
    if (s && s.pc) { let n = 0; (await s.pc.getStats()).forEach(r => { if (r.type === 'inbound-rtp') n += r.bytesReceived || 0; }); return n; }
    return window.__fccWsBytes.get(which === 'sub' ? c.subSrc : c.hdSrc) || 0;
  };
  const fpsOf = (v, ms) => new Promise(res => { let n = 0; const t0 = performance.now();
    if (!v.requestVideoFrameCallback) { const q0 = v.getVideoPlaybackQuality?.().totalVideoFrames || 0; setTimeout(() => res(((v.getVideoPlaybackQuality?.().totalVideoFrames || 0) - q0) / (ms / 1000)), ms); return; }
    const f = () => { n++; if (performance.now() - t0 < ms) v.requestVideoFrameCallback(f); else res(n / ((performance.now() - t0) / 1000)); }; v.requestVideoFrameCallback(f); });
  const stream = async (c, which) => {           // bitrate kbit/s, fps, resolution, live lag over `sample` s
    const v = which === 'sub' ? c.subV : c.hdV; const b0 = await bytesOf(c, which); const t0 = performance.now();
    const fps = await fpsOf(v, sample * 1000); const dt = (performance.now() - t0) / 1000; const b1 = await bytesOf(c, which);
    const lag = v.buffered && v.buffered.length ? v.buffered.end(v.buffered.length - 1) - v.currentTime : null;
    let path = 'ws';
    if (c[which].pc) { const st = await c[which].pc.getStats(); let pair; st.forEach(r => { if (r.type === 'candidate-pair' && (r.nominated || r.selected) && r.state === 'succeeded') pair = r; });
      if (pair) { const l = st.get(pair.localCandidateId), rm = st.get(pair.remoteCandidateId);
        path = `${l?.candidateType}/${rm?.candidateType} ${rm?.address || rm?.ip || ''}:${rm?.port || ''} ${l?.protocol || ''} rtt ${pair.currentRoundTripTime != null ? Math.round(pair.currentRoundTripTime * 1000) + 'ms' : '-'}`; } }
    return { kbps: Math.round((b1 - b0) * 8 / dt / 1000), fps: +fps.toFixed(1), res: `${v.videoWidth}×${v.videoHeight}`, lag: lag == null ? '-' : lag.toFixed(2) + ' s', rate: c[which].rate?.()?.toFixed(2) ?? '-', path };
  };
  const pinch = async c => {
    const box = c.box; box.setPointerCapture = () => {};
    const r0 = box.getBoundingClientRect(), O = { x: r0.left + r0.width / 2, y: r0.top + r0.height / 2 };   // fingers stay put, the popup moves under them
    const pe = (t, id, x) => box.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: O.x + x, clientY: O.y, bubbles: true }));
    pe('pointerdown', 901, -30); pe('pointerdown', 902, 30);
    for (let i = 1; i <= 6; i++) { pe('pointermove', 901, -30 - i * 10); pe('pointermove', 902, 30 + i * 10); }
    pe('pointerup', 901, -90); pe('pointerup', 902, 90);
  };

  const out = []; const cards = find(document);
  const conn = navigator.connection ? `${navigator.connection.effectiveType || ''} ${navigator.connection.downlink || ''} Mbit/s` : '-';
  for (let i = 0; i < cards.length; i++) {
    const c = cards[i]; await until(() => c._kind, 5000);
    const name = c.c?.title || c.cam; say(`${name}: snapshot / sub…`);
    if (c.mode && c.mode !== 'tile') c._setMode('tile');
    const snap = [], sub = [], hdExp = [], hdZoom = [], vis = [];
    for (let k = 0; k < runs; k++) {
      c._stopAll(); c.box.classList.remove('hasimg'); c.img.removeAttribute('src'); await sleep(400);
      let t0 = performance.now(); c._start();
      const ti = await until(() => c.box.classList.contains('hasimg'), 6000); snap.push(ti);
      const ts = await until(() => c.sub.live, 15000); sub.push(ts >= 0 ? Math.round(performance.now() - t0) : -1);
      await sleep(800);
    }
    say(`${name}: sub stream ${sample} s…`); const subS = await stream(c, 'sub');
    for (let k = 0; k < runs; k++) {
      say(`${name}: HD expand ${k + 1}/${runs}…`);
      const t0 = performance.now(); c._setMode('exp');
      const t = await until(() => c.hd.live, 15000); hdExp.push(t >= 0 ? Math.round(performance.now() - t0) : -1);
      if (k === runs - 1) { say(`${name}: HD stream ${sample} s…`); var hdS = await stream(c, 'hd'); }
      c._setMode('tile'); await sleep(1200);
    }
    for (let k = 0; k < runs; k++) {
      say(`${name}: pinch → HD ${k + 1}/${runs}…`);
      const t0 = performance.now(); await pinch(c);
      const t = await until(() => c.hd.live, 15000); hdZoom.push(t >= 0 ? Math.round(performance.now() - t0) : -1);
      c._setMode('tile'); await sleep(1200);
    }
    for (let k = 0; k < runs; k++) {
      say(`${name}: hide/show ${k + 1}/${runs}…`);
      c._hideGrace = 0; Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); c._vis && c._vis(); await sleep(400);
      delete document.visibilityState; const t0 = performance.now(); c._vis && c._vis();
      const t = await until(() => c.sub.live, 15000); vis.push(t >= 0 ? Math.round(performance.now() - t0) : -1); await sleep(800);
    }
    out.push({ name, kind: c._kind, snap: [med(snap), span(snap)], sub: [med(sub), span(sub)], hdExp: [med(hdExp), span(hdExp)], hdZoom: [med(hdZoom), span(hdZoom)], vis: [med(vis), span(vis)], subS, hdS });
  }
  let wsRtt = '-'; try { const h = document.querySelector('home-assistant')?.hass; if (h) { const a = []; for (let k = 0; k < 5; k++) { const t = performance.now(); await h.callWS({ type: 'ping' }); a.push(performance.now() - t); } wsRtt = Math.round(med(a.map(Math.round))) + ' ms'; } } catch (_) {}
  return { origin: location.origin, wsRtt, ua: navigator.userAgent, screen: `${innerWidth}×${innerHeight} dpr ${devicePixelRatio}`, conn, runs, cams: out };
};

window.fccPerfText = r => [
  `Скорость · ${r.origin} · ping HA ${r.wsRtt}`,
  `${r.screen} · сеть ${r.conn} · медиана из ${r.runs}`,
  ...r.cams.flatMap(c => [
    '',
    `■ ${c.name} (${c.kind})`,
    `  снимок          ${c.snap[0]} мс  (${c.snap[1]})`,
    `  sub 1-й кадр    ${c.sub[0]} мс  (${c.sub[1]})`,
    `  HD развернуть   ${c.hdExp[0]} мс  (${c.hdExp[1]})`,
    `  HD по щипку     ${c.hdZoom[0]} мс  (${c.hdZoom[1]})`,
    `  после фона      ${c.vis[0]} мс  (${c.vis[1]})`,
    `  sub: ${c.subS.res} ${c.subS.fps} fps ${c.subS.kbps} кбит/с лаг ${c.subS.lag} темп ${c.subS.rate}`,
    `  HD:  ${c.hdS?.res} ${c.hdS?.fps} fps ${c.hdS?.kbps} кбит/с лаг ${c.hdS?.lag} темп ${c.hdS?.rate}`,
    ...(c.hdS?.path && c.hdS.path !== 'ws' ? [`  путь HD (webrtc): ${c.hdS.path}`] : c.kind === 'frigate' ? ['  HD: MSE (запасной поток)'] : []),
  ]),
].join('\n');
