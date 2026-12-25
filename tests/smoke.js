/* Browser smoke test for fast-camera-card.
   Paste into the DevTools console on a dashboard with the card (or inject it), then:
     await fccSmoke()                       // tests the first card found
     await fccSmoke({ tag: 'fast-camera-card-dev', index: 1, longRun: 30 })
   Returns { pass, fail, results[] }. PTZ calls are mocked — the camera does not move. */
window.fccSmoke = async ({ tag = 'fast-camera-card', index = 0, longRun = 20 } = {}) => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const find = (r, acc = []) => { r.querySelectorAll('*').forEach(e => { if (e.tagName === tag.toUpperCase()) acc.push(e); if (e.shadowRoot) find(e.shadowRoot, acc); }); return acc; };
  const until = async (fn, ms = 8000) => { const t0 = performance.now(); while (performance.now() - t0 < ms) { if (fn()) return Math.round(performance.now() - t0); await sleep(20); } return -1; };
  const headY = () => find(document)[index]?.box.classList.contains('zpc') ? 26 : 0;   // desktop popup: its 52 px header strip is above the box, the two are centred together
  const results = []; const ok = (name, cond, info = '') => results.push({ name, ok: !!cond, info: String(info) });

  const cards = find(document); const c = cards[index];
  if (!c) return { pass: 0, fail: 1, results: [{ name: 'card found', ok: false, info: `no <${tag}> #${index}` }] };
  await until(() => c._kind, 5000);
  const R = c.shadowRoot, box = c.box, hd = c.hdV; const frigate = c._kind === 'frigate' || c._kind === 'direct';   // timeline / events / PTZ only for Frigate camera entities
  ok('transport resolved', !!c._kind, c._kind + ' · sub=' + c.subSrc + ' · hd=' + c.hdSrc);
  box.setPointerCapture = () => {};                                // synthetic pointers can't be captured
  const ptzCalls = []; c._ptz = (a, g) => ptzCalls.push(a + (g ? ':' + g : ''));
  const tap = (id, type = 'touch', target = box) => { const b = box.getBoundingClientRect(); const o = { pointerId: id, pointerType: type, clientX: b.left + b.width * 0.3, clientY: b.top + b.height * 0.55, bubbles: true };   // empty picture area, away from the buttons
    target.dispatchEvent(new PointerEvent('pointerdown', o)); target.dispatchEvent(new PointerEvent('pointerup', o)); };
  const evs = []; const T0 = performance.now(); ['seeking', 'waiting'].forEach(n => hd.addEventListener(n, () => evs.push(n)));
  if (c.mode && c.mode !== 'tile') c._setMode('tile');

  // 1. cold start: skeleton/spinner → snapshot → live sub
  c._stopAll(); box.classList.remove('hasimg'); c.img.removeAttribute('src');
  const t0 = performance.now(); c._start();
  ok('loader shown at start', box.classList.contains('wait'));
  const tImg = c.c.entity ? await until(() => box.classList.contains('hasimg')) : 0;
  ok(c.c.entity ? 'snapshot < 1.5 s' : 'no entity → no snapshot (live only)', tImg >= 0 && tImg < 1500, tImg + ' ms');
  if (c.c.entity) { await sleep(300); ok('snapshot is the picture on the tile (stage image, shown)', c.img.parentElement === c.stage && +getComputedStyle(c.img).opacity > 0.5, `${c.img.parentElement?.className} · opacity ${getComputedStyle(c.img).opacity}`); }
  const tSub = await until(() => c.sub.live);
  ok('sub live < 4 s', tSub >= 0 && tSub < 4000, tSub + ' ms');
  ok('loader hidden when live', !box.classList.contains('wait'));
  ok('posters transparent', [...R.querySelectorAll('video')].every(v => (v.getAttribute('poster') || '').startsWith('data:image/gif')));

  // 2. overlay: tap toggles, auto-hides with countdown
  tap(1); await sleep(50); ok('tap shows controls', c.ui.classList.contains('on'));
  await sleep(450); tap(2); await sleep(50); ok('2nd tap hides controls', !c.ui.classList.contains('on'));
  await sleep(450); c._showUi(); const tout = (c.c.ui_timeout ?? 6) * 1000;
  await sleep(tout / 2); ok('controls still shown half-way', c.ui.classList.contains('on')); ok('no countdown bar on top', !R.querySelector('.tmr').getClientRects().length);
  await sleep(tout / 2 + 300); ok(`controls auto-hide after ${tout / 1000} s`, !c.ui.classList.contains('on'));
  { const hid = sel => !R.querySelector(sel).getClientRects().length, cfg = c.c.ptz;
    ok('PTZ arrows follow config (ptz: ' + (cfg ?? 'auto') + ')', cfg === false ? hid('[data-ptz="move:up"]') : cfg === true ? !hid('[data-ptz="move:up"]') : true, hid('[data-ptz="move:up"]') ? 'hidden' : 'shown'); }
  if (frigate) {
  const ptzCls = [...c.box.classList].filter(x => x === 'noptz' || x === 'nozoom'); c.box.classList.remove('noptz', 'nozoom');   // press logic tested even when the buttons are off
  const up = R.querySelector('[data-ptz="move:up"]'); c._showUi();
  up.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, bubbles: true }));
  await sleep(tout + 500); ok('controls stay while PTZ held', c.ui.classList.contains('on'));
  up.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, bubbles: true }));
  ok('PTZ move + stop sent (mocked)', ptzCalls.join() === 'move:up,stop', ptzCalls.join());
  await sleep(tout + 300); ok('controls hide after PTZ release', !c.ui.classList.contains('on'));
  c.box.classList.add(...ptzCls);
  } else ok('PTZ / events hidden for non-Frigate camera', getComputedStyle(R.querySelector('.pad')).display === 'none');

  // 3. double-tap → expand, Android ghost click ignored, HD comes up without backlog replay
  await sleep(400); tap(3); await sleep(120); tap(4); c.backEl.click();
  await sleep(100); ok('double-tap opens the popup (ghost click ignored)', c.mode === 'zoom', c.mode);
  ok('sub keeps playing while HD loads', c.sub.live);
  const light = () => !!c._lightOnly?.();   // Auto on a mobile / weak link: the light stream only, HD is not started on purpose
  if (light()) { await sleep(3000); ok('mobile / weak link: the light stream plays, HD is not started', light() && c.sub.live && !c.hd.live, 'HD checks skipped'); }
  else {
  const tHd = await until(() => c.hd.live, 10000);
  ok('HD live < 6 s', tHd >= 0 && tHd < 6000, tHd + ' ms');
  const lagAt = () => hd.buffered.length ? hd.buffered.end(hd.buffered.length - 1) - hd.currentTime : 0;
  ok('HD revealed near live edge (< 1.5 s)', lagAt() < 1.5, lagAt().toFixed(2) + ' s');

  // 4. long run in expanded mode: no seek loops / freezes
  const seeks0 = evs.filter(e => e === 'seeking').length; let frozen = 0, maxLag = 0, last = hd.currentTime;
  for (let i = 0; i < longRun * 2; i++) { await sleep(500); maxLag = Math.max(maxLag, lagAt()); if (hd.currentTime === last) frozen++; last = hd.currentTime; }
  const seeks = evs.filter(e => e === 'seeking').length - seeks0;
  ok(`${longRun} s HD: no seeks`, seeks === 0, seeks + ' seeks');
  ok(`${longRun} s HD: no frozen 0.5 s ticks`, frozen === 0, frozen + ' ticks');
  ok(`${longRun} s HD: max lag < 2 s`, maxLag < 2, maxLag.toFixed(2) + ' s');
  ok('HD still live (no watchdog restart)', c.hd.live);

  // 4b. slow link → falls back to the sub-stream instead of slow-motion HD (Frigate/MSE only)
  if (c.hd.rate && c.hd.kind !== 'webrtc') { const real = c.hd.rate;   /* WebRTC adapts its bitrate itself */ c.hd.rate = () => 0.3; await sleep(3600);
    ok('slow link → HD stopped, SD shown', !c.hd.live && c.st.textContent === 'SD' && c.sub.live, c.st.textContent);
    ok('no HD loader in SD fallback', !box.classList.contains('hdwait'));
    c.hd.rate = real; c._hdSlowUntil = 0; }
  }
  // 5. close → instant hide, no placeholder
  if (box.classList.contains('zpc')) c.backEl.click(); else R.querySelector('[data-a=close]').click(); await sleep(30);   // a phone's popup covers the whole screen: ✕ only
  ok('backdrop click (phone: ✕) closes', c.mode === 'tile', c.mode);
  ok('HD hidden instantly', getComputedStyle(hd).opacity === '0' && getComputedStyle(hd).transitionDuration === '0s');
  ok('sub still live after close', c.sub.live);

  // 6. full mode class + Esc
  c._setMode('full'); await sleep(100); ok('full mode', box.classList.contains('full'));
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await sleep(100);
  ok('Esc closes full', c.mode === 'tile', c.mode); if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});

  // 7. digital zoom
  c._zoomTo(2); ok('zoom 2×', c.z.s === 2); c._zoomTo(1); ok('zoom back 1×', c.z.s === 1);
  // 7b. pinch on a tile → zoom view (full height, HD), pinch back to 1× + release → tile
  { let O = null;   // fingers stay where they touched (screen coords) — the popup moves under them
    const pe = (t, id, x, y) => { if (!O) { const r = box.getBoundingClientRect(); O = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; } box.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: O.x + x, clientY: O.y + y, bubbles: true })); };
    if (c.mode && c.mode !== 'tile') c._setMode('tile');
    const host0 = c.getBoundingClientRect();
    pe('pointerdown', 31, -30, 0); pe('pointerdown', 32, 30, 0);
    for (let i = 1; i <= 8; i++) { pe('pointermove', 31, -30 - i * 10, 0); pe('pointermove', 32, 30 + i * 10, 0); }
    ok('pinch opens zoom view', c.mode === 'zoom');
    { const h1 = c.getBoundingClientRect(), r = box.getBoundingClientRect(), vh = window.visualViewport?.height || innerHeight;
      ok('pinch opens a popup — page layout does not move', Math.abs(h1.height - host0.height) < 1 && Math.abs(h1.top - host0.top) < 1 && getComputedStyle(box).position === 'fixed' && c.backEl.classList.contains('on'), `card ${Math.round(host0.height)}→${Math.round(h1.height)} px`);
      ok('popup stays on screen', r.top >= -1 && r.bottom <= vh + 1, `y ${Math.round(r.top)}–${Math.round(r.bottom)} of ${Math.round(vh)}`);
      const vw = window.visualViewport?.width || innerWidth, full = r.height >= vh * 0.9 - 2 || r.width >= vw * 0.96 - 2;
      ok('popup is centred on screen', (Math.abs(r.left + r.width / 2 - vw / 2) < 3 && Math.abs(r.top + r.height / 2 - vh / 2 - headY()) < 3), `centre ${Math.round(r.left + r.width / 2)},${Math.round(r.top + r.height / 2)} vs ${Math.round(vw / 2)},${Math.round(vh / 2)}`); }
    await sleep(250);   // the popup's opening animation (scale .96 → 1, 180 ms) is over
    { const r = box.getBoundingClientRect(), vw = window.visualViewport?.width || innerWidth, vh = window.visualViewport?.height || innerHeight, phone = vw <= 600 && vh > vw;
      ok('popup is a player over the page (phone: the whole screen; else a window inside 32 px margins)', phone ? Math.abs(r.width - vw) < 2 && Math.abs(r.height - vh) < 2 : r.width <= vw - 62 && r.height + 52 <= vh - 62, `${Math.round(r.width)}×${Math.round(r.height)} of ${Math.round(vw)}×${Math.round(vh)}`); }
    ok('the opening pinch only opens the popup (whole frame at 1×)', c.z.s === 1, c.z.s.toFixed(2));
    { const r = box.getBoundingClientRect(), st = c.stage.getBoundingClientRect();
      ok('zoomed picture is clipped by the popup', (getComputedStyle(box).overflow === 'hidden' || getComputedStyle(box).clipPath.startsWith('inset(')) &&   /* desktop popup: clip-path, so that its header can stand above the box */ st.left <= r.left + 1 && st.right >= r.right - 1, `popup ${Math.round(r.width)} px, picture ${Math.round(st.width)} px`); }
    if (!light()) { const tHdZ = await until(() => c.hd.live, 10000); ok('HD in zoom view < 6 s', tHdZ >= 0 && tHdZ < 6000, tHdZ + ' ms'); }
    for (let i = 1; i <= 12; i++) { pe('pointermove', 31, -110 + i * 9, 0); pe('pointermove', 32, 110 - i * 9, 0); }
    pe('pointerup', 31, -2, 0); pe('pointerup', 32, 2, 0); await sleep(400);
    ok('pinch back under 1× springs back to 1×, popup stays open', c.mode === 'zoom' && c.z.s === 1, c.mode + ' z=' + c.z.s.toFixed(2));
    R.querySelector('[data-a=close]').click(); await sleep(100); ok('close button → tile, HD stopped', (c.mode || 'tile') === 'tile' && !c.hd.live, c.mode); }

  // 7d. one finger over a tile scrolls the page (browser takes the gesture → pointercancel, no tap)
  { if (c.mode && c.mode !== 'tile') c._setMode('tile'); await sleep(50);
    ok('tile lets the page scroll (touch-action pan-y)', getComputedStyle(box).touchAction === 'pan-y', getComputedStyle(box).touchAction);
    { const r = box.getBoundingClientRect(); let el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), chain = [];
      while (el && el.shadowRoot) { const inner = el.shadowRoot.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!inner || inner === el) break; el = inner; }
      let bad = null; for (let e = el, i = 0; e && i < 40; i++) { const ta = e.nodeType === 1 ? getComputedStyle(e).touchAction : ''; const ov = e.nodeType === 1 ? getComputedStyle(e).overflowY : '';
        chain.push((e.tagName || '#') + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '') + ':' + ta + (ov !== 'visible' && ov ? '/' + ov : ''));
        if (ta && ta !== 'auto' && ta !== 'pan-y' && ta !== 'manipulation' && !bad) bad = e.tagName; e = e.parentNode?.host || e.parentNode; if (e === document) break; }
      ok('nothing above the tile blocks scrolling', !bad, (bad ? 'blocked by ' + bad + ' · ' : '') + chain.slice(0, 14).join(' > ')); }
    const uiOn = c.ui.classList.contains('on'), r = box.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    box.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 41, pointerType: 'touch', clientX: x, clientY: y, bubbles: true }));
    box.dispatchEvent(new PointerEvent('pointermove', { pointerId: 41, pointerType: 'touch', clientX: x, clientY: y - 30, bubbles: true }));
    box.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 41, pointerType: 'touch', clientX: x, clientY: y - 30, bubbles: true }));
    await sleep(50); ok('scroll gesture is not a tap', c.ui.classList.contains('on') === uiOn && (c.mode || 'tile') === 'tile', c.mode);
    c._setMode('zoom'); await sleep(50); ok('popup blocks page scroll (touch-action none)', getComputedStyle(box).touchAction === 'none');
    { const r = box.getBoundingClientRect(), vw = window.visualViewport?.width || innerWidth, vh = window.visualViewport?.height || innerHeight;
      ok('popup at 1× is centred too', c.z.s === 1 && Math.abs(r.left + r.width / 2 - vw / 2) < 3 && Math.abs(r.top + r.height / 2 - vh / 2 - headY()) < 3, `centre ${Math.round(r.left + r.width / 2)},${Math.round(r.top + r.height / 2)} vs ${Math.round(vw / 2)},${Math.round(vh / 2)}`); }
    c._setMode('tile'); }
  // 7c. wheel: plain wheel on a tile scrolls the page; a small trackpad pinch (Ctrl+wheel) zooms a little, not to 90% at once
  { const we = (dy, ctrl) => { const r = box.getBoundingClientRect(); const ev = new WheelEvent('wheel', { deltaY: dy, ctrlKey: ctrl, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, cancelable: true }); box.dispatchEvent(ev); return ev.defaultPrevented; };
    if (c.mode && c.mode !== 'tile') c._setMode('tile');
    const prevented = we(-100, false); ok('plain wheel on a tile scrolls the page', (c.mode || 'tile') === 'tile' && !prevented, c.mode);
    for (let i = 0; i < 5; i++) we(-3, true);
    ok('trackpad pinch on a tile only opens the popup (whole frame at 1×)', c.mode === 'zoom' && c.z.s === 1, c.mode + ' z=' + c.z.s.toFixed(2));
    await sleep(400); for (let i = 0; i < 5; i++) we(-3, true);
    ok('next small trackpad pinch → small zoom', c.mode === 'zoom' && c.z.s > 1.05 && c.z.s < 1.4, c.mode + ' z=' + c.z.s.toFixed(2));
    for (let i = 0; i < 40 && c.mode === 'zoom'; i++) we(10, true);
    ok('pinch back with the trackpad → 1×, popup stays', c.mode === 'zoom' && c.z.s === 1, c.mode + ' z=' + c.z.s.toFixed(2)); c._setMode('tile'); }

  // 7e. stream down → "no signal" screen (blurred snapshot, countdown, retry), retry brings the picture back
  { if (c.mode && c.mode !== 'tile') c._setMode('tile');
    const realStart = c.sub.start.bind(c.sub); c.sub.start = () => {};          // the stream "cannot connect" for a moment
    c._fails = 2; c.sub.stop(); c._subFailed(); await sleep(150);
    const ov = R.querySelector('.off-ov'), vis = el => getComputedStyle(el).display !== 'none' && el.getClientRects().length > 0;
    ok('stream down → "no signal" screen', box.classList.contains('off') && vis(ov), R.querySelector('.off-ov .t2').textContent);
    ok('no empty / broken picture behind it', !c.img.getAttribute('src') ? getComputedStyle(c.img).visibility === 'hidden' : getComputedStyle(c.img).filter.includes('blur'), c.img.getAttribute('src') ? 'blurred snapshot' : 'no snapshot → backdrop');
    ok('retry button visible', vis(R.querySelector('[data-a=retry]')));
    c.sub.start = realStart; clearTimeout(c._rt);
    R.querySelector('[data-a=retry]').click();
    const t = await until(() => c.sub.live && !box.classList.contains('off'), 10000);
    ok('retry → live again, screen gone', t >= 0, t + ' ms'); }

  // 7f. timeline (Frigate): shown in the expanded view, drag back → recording plays, LIVE → back to live
  if (frigate && c.base) { c._setMode('exp'); await sleep(300);
    ok('direct url mode: no timeline (needs the HA Frigate integration)', getComputedStyle(R.querySelector('.tl')).display === 'none'); c._setMode('tile'); }
  if (frigate && !c.base) { c._setMode('exp'); await until(() => c._tl, 6000);
    const tl = R.querySelector('.tl'), shown = getComputedStyle(tl).display !== 'none';
    ok('timeline in the expanded view', shown && c._tl && R.querySelectorAll('.rec i').length > 0, (c._tl ? R.querySelectorAll('.rec i').length + ' recorded ranges, ' + c._tl.ev.length + ' events' : 'no data'));
    c._setMode('tile'); ok('no timeline on the tile', getComputedStyle(tl).display === 'none'); c._setMode('exp'); await until(() => c._tl, 6000);
    const trk = c.trk.getBoundingClientRect(), x = trk.left + trk.width * 0.25, pe = (t, cx) => c.trk.dispatchEvent(new PointerEvent(t, { pointerId: 51, pointerType: 'touch', clientX: cx, clientY: trk.top + trk.height / 2, bubbles: true }));
    const asked = c._tlT(x), t0 = performance.now(); pe('pointerdown', x); pe('pointerup', x);   // the scale then glides under the playhead: remember the moment now
    await sleep(60); const evc = R.querySelector('.evc'), snapped = evc.classList.contains('on') && evc._ev;   // the tap landed on an event mark → that event, 2 s before it (its card hides after 5 s: look now)
    const tp = await until(() => c._pb && c.pbV.currentTime > 0.2 && !c.pbV.paused, 25000);
    const want = snapped ? +snapped.start - 2 : asked, got = c._pbNow();
    ok('tap on the timeline → recording plays < 6 s', tp >= 0 && tp < 6000 && c.box.classList.contains('pb'), tp + ' ms, ' + (c.pbV.videoWidth + '×' + c.pbV.videoHeight));
    // no recording at `want` (motion-only retention) → the card jumps to the next segment: check that against Frigate itself
    let gapTo = null; if (got != null && got - want > 15) { const J = r => typeof r === 'string' ? JSON.parse(r) : r;
      const segs = J(await c._hass.callWS({ type: 'frigate/recordings/get', instance_id: c.inst, camera: c.cam, after: Math.floor(want) - 12, before: Math.ceil(got) + 12 }));
      const covered = segs.some(x => x.start_time <= want && x.end_time > want); const next = segs.filter(x => x.start_time > want).sort((a, b) => a.start_time - b.start_time)[0];
      if (!covered && next) gapTo = next.start_time; }
    ok('plays the chosen moment (or the next recording after a gap)', got != null && (Math.abs(got - want) < 15 || (gapTo != null && Math.abs(got - gapTo) < 15)),
      (got == null ? '-' : gapTo != null ? `gap → next recording, ${Math.round(got - gapTo)} s off it` : Math.round(got - want) + ' s off') + (snapped ? ' (event mark)' : ''));
    ok('live streams stopped while watching a recording', !c.sub.live && !c.hd.live);
    R.querySelector('[data-t=live]').click();
    const tl2 = await until(() => !c._pb && (c.sub.live || c.hd.live), 10000);
    ok('LIVE → back to live', tl2 >= 0 && !c.box.classList.contains('pb'), tl2 + ' ms');
    c._setMode('tile'); }

  // 7g. rotation logic (simulated; the real one: ?fcc_rotate): open view → fullscreen in landscape → back in portrait; tile stays
  { c._setMode('exp'); c._onOrient(true, true); ok('rotate: expanded → fullscreen', c.mode === 'full', c.mode);
    c._onOrient(false, true); ok('rotate back: fullscreen → expanded', c.mode === 'exp', c.mode); c._setMode('tile');
    c._setMode('zoom'); c._zoomTo(1.5); c._onOrient(true, true); ok('rotate: popup → fullscreen', c.mode === 'full', c.mode);
    c._onOrient(false, true); const r = box.getBoundingClientRect(), vw = window.visualViewport?.width || innerWidth, vh = window.visualViewport?.height || innerHeight;
    ok('rotate back: popup again & centred', c.mode === 'zoom' && Math.abs(r.left + r.width / 2 - vw / 2) < 3 && Math.abs(r.top + r.height / 2 - vh / 2 - headY()) < 3, `${c.mode} ${Math.round(r.width)}×${Math.round(r.height)}`);
    c._setMode('tile'); c._onOrient(true, true); ok('rotate: tile stays a tile', (c.mode || 'tile') === 'tile', c.mode); c._onOrient(false, true); }

  // 8. events gallery (Frigate only)
  if (frigate) {
  await c._openMedia(); const n = R.querySelectorAll('.grid .it').length;
  ok('gallery loads events', n > 0 || /msg/.test(c.grid.innerHTML), n + ' events');
  if (n) { R.querySelector('.grid .it').click(); const tClip = await until(() => c.vv.readyState >= 2 || (c.vi.complete && c.vi.naturalWidth), 25000);
    ok('event opens (clip / snapshot) < 8 s', tClip >= 0 && tClip < 8000, tClip + ' ms'); ok('live paused during clip', !c.sub.live); c._closeView(); }
  c._closeMedia(); const tBack = await until(() => c.sub.live, 6000); ok('live resumes after gallery', tBack >= 0, tBack + ' ms');
  }

  // 9. tab hidden → visible restarts streams
  const hg = c.c.hide_grace; c.c.hide_grace = 0;   // no grace period in the test
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); c._vis && c._vis();
  await sleep(300); const stopped = !c.sub.live;
  delete document.visibilityState; c._vis && c._vis(); const tVis = await until(() => c.sub.live, 6000);
  c.c.hide_grace = hg; ok('stops when hidden, restarts when visible', stopped && tVis >= 0, tVis + ' ms');

  // 10. config validation
  const el = document.createElement(tag); let e1 = '';
  try { el.setConfig({}); } catch (e) { e1 = e.message; }
  ok('missing entity → error', !!e1, e1);
  let e2 = ''; try { document.createElement(tag).setConfig({ entity: 'camera.x' }); } catch (e) { e2 = e.message; }
  ok('entity alone is enough (no url)', !e2, e2);
  const el2 = document.createElement(tag); el2.setConfig({ camera: 'x', url: 'https://nvr:5000/' });
  ok('https url → wss', el2.base.ws === 'wss://nvr:5000', el2.base.ws);


  // 11. controls (floodlight / siren / any entity): confirm dialog (with its slider) and Cancel — service calls mocked, nothing is switched
  const calls = [], hass0 = c._hass; c._hass = new Proxy(hass0, { get: (t, k) => k === 'callService' ? (...a) => { calls.push(a.slice(0, 2).join('.')); return Promise.resolve(); } : t[k] });
  const dlg = () => document.querySelector('.fcc-confirm');
  ok('controls resolved', Array.isArray(c._ctls), (c._ctls || []).map(x => x.id + '=' + x.e).join(' ') + (c._talkCtl ? ' talk=' + c._talkCtl.cfg.source : ''));
  for (const x of c._ctls || []) {
    ok(`${x.id} (${x.e}): one button visible (bar or ⋮)`, !!x.bb && !!x.mb && x.bb.hidden !== x.mb.hidden);
    const st = hass0.states[x.e]?.state;
    if (x._on || !st || st === 'unavailable' || x.act === 'level' || x.act === 'hold' || !(x.confirm === true || x.confirm === 'on')) { ok(`${x.id}: dialog check skipped (${st})`, true); continue; }
    const n0 = calls.length; c._act(x.id); const tD = await until(dlg, 2000);
    ok(`${x.id}: confirm dialog opens`, tD >= 0, tD + ' ms');
    const rg = dlg()?.querySelector('.sl input'), L = c._ctlLv(x), want = !!L && x.act !== 'press' && (!L.self || !!L.A.onData);
    ok(`${x.id}: slider in the dialog ${want ? 'shown' : 'absent'}`, !!rg === want, rg ? rg.value + ' of ' + rg.max : '-');
    dlg()?.querySelector('[data-c=no]')?.click(); await until(() => !dlg(), 2000);
    ok(`${x.id}: Cancel closes, nothing switched`, !dlg() && calls.length === n0, calls.join(','));
  }
  if (c._hass !== hass0 && c._hass.callService !== hass0.callService) c._hass = hass0;

  const fail = results.filter(r => !r.ok).length;
  return { version: ([...performance.getEntriesByType('resource')].map(e => e.name).find(n => n.includes(tag.endsWith('-dev') ? 'fast-camera-card-dev.js' : '/fast-camera-card.js')) || '').split('?')[1], total_s: Math.round((performance.now() - T0) / 1000), pass: results.length - fail, fail, results };
};
