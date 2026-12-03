/* Browser smoke test for fast-camera-card.
   Paste into the DevTools console on a dashboard with the card (or inject it), then:
     await fccSmoke()                       // tests the first card found
     await fccSmoke({ tag: 'fast-camera-card-dev', index: 1, longRun: 30 })
   Returns { pass, fail, results[] }. PTZ calls are mocked — the camera does not move. */
window.fccSmoke = async ({ tag = 'fast-camera-card', index = 0, longRun = 20 } = {}) => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const find = (r, acc = []) => { r.querySelectorAll('*').forEach(e => { if (e.tagName === tag.toUpperCase()) acc.push(e); if (e.shadowRoot) find(e.shadowRoot, acc); }); return acc; };
  const until = async (fn, ms = 8000) => { const t0 = performance.now(); while (performance.now() - t0 < ms) { if (fn()) return Math.round(performance.now() - t0); await sleep(20); } return -1; };
  const results = []; const ok = (name, cond, info = '') => results.push({ name, ok: !!cond, info: String(info) });

  const cards = find(document); const c = cards[index];
  if (!c) return { pass: 0, fail: 1, results: [{ name: 'card found', ok: false, info: `no <${tag}> #${index}` }] };
  await until(() => c._kind, 5000);
  const R = c.shadowRoot, box = c.box, hd = c.hdV; const frigate = c._kind !== 'webrtc';
  ok('transport resolved', !!c._kind, c._kind + ' · sub=' + c.subSrc + ' · hd=' + c.hdSrc);
  box.setPointerCapture = () => {};                                // synthetic pointers can't be captured
  const ptzCalls = []; c._ptz = (a, g) => ptzCalls.push(a + (g ? ':' + g : ''));
  const tap = (id, type = 'touch', target = box) => { const b = box.getBoundingClientRect(); const o = { pointerId: id, pointerType: type, clientX: b.left + 40, clientY: b.top + 40, bubbles: true };
    target.dispatchEvent(new PointerEvent('pointerdown', o)); target.dispatchEvent(new PointerEvent('pointerup', o)); };
  const evs = []; const T0 = performance.now(); ['seeking', 'waiting'].forEach(n => hd.addEventListener(n, () => evs.push(n)));
  if (c.mode && c.mode !== 'tile') c._setMode('tile');

  // 1. cold start: skeleton/spinner → snapshot → live sub
  c._stopAll(); box.classList.remove('hasimg'); c.img.removeAttribute('src');
  const t0 = performance.now(); c._start();
  ok('loader shown at start', box.classList.contains('wait'));
  const tImg = await until(() => box.classList.contains('hasimg'));
  ok('snapshot < 1.5 s', tImg >= 0 && tImg < 1500, tImg + ' ms');
  const tSub = await until(() => c.sub.live);
  ok('sub live < 4 s', tSub >= 0 && tSub < 4000, tSub + ' ms');
  ok('loader hidden when live', !box.classList.contains('wait'));
  ok('posters transparent', [...R.querySelectorAll('video')].every(v => (v.getAttribute('poster') || '').startsWith('data:image/gif')));

  // 2. overlay: tap toggles, auto-hides with countdown
  tap(1); await sleep(50); ok('tap shows controls', c.ui.classList.contains('on'));
  await sleep(450); tap(2); await sleep(50); ok('2nd tap hides controls', !c.ui.classList.contains('on'));
  await sleep(450); c._showUi(); const tout = (c.c.ui_timeout ?? 6) * 1000;
  await sleep(tout / 2); ok('countdown running', parseFloat(getComputedStyle(R.querySelector('.tmr')).width) > 0);
  await sleep(tout / 2 + 300); ok(`controls auto-hide after ${tout / 1000} s`, !c.ui.classList.contains('on'));
  if (frigate) {
  const up = R.querySelector('[data-ptz="move:up"]'); c._showUi();
  up.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, bubbles: true }));
  await sleep(tout + 500); ok('controls stay while PTZ held', c.ui.classList.contains('on'));
  up.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, bubbles: true }));
  ok('PTZ move + stop sent (mocked)', ptzCalls.join() === 'move:up,stop', ptzCalls.join());
  await sleep(tout + 300); ok('controls hide after PTZ release', !c.ui.classList.contains('on'));
  } else ok('PTZ / events hidden for non-Frigate camera', getComputedStyle(R.querySelector('.pad')).display === 'none');

  // 3. double-tap → expand, Android ghost click ignored, HD comes up without backlog replay
  await sleep(400); tap(3); await sleep(120); tap(4); c.backEl.click();
  await sleep(100); ok('double-tap expands (ghost click ignored)', c.mode === 'exp', c.mode);
  ok('sub keeps playing while HD loads', c.sub.live);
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
  if (c.hd.rate) { const real = c.hd.rate; c.hd.rate = () => 0.3; await sleep(3600);
    ok('slow link → HD stopped, SD shown', !c.hd.live && c.st.textContent === 'SD' && c.sub.live, c.st.textContent);
    ok('no HD loader in SD fallback', !box.classList.contains('hdwait'));
    c.hd.rate = real; c._hdSlowUntil = 0; }
  // 5. close → instant hide, no placeholder
  c.backEl.click(); await sleep(30);
  ok('backdrop click closes', c.mode === 'tile', c.mode);
  ok('HD hidden instantly', getComputedStyle(hd).opacity === '0' && getComputedStyle(hd).transitionDuration === '0s');
  ok('sub still live after close', c.sub.live);

  // 6. full mode class + Esc
  c._setMode('full'); await sleep(100); ok('full mode', box.classList.contains('full'));
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await sleep(100);
  ok('Esc closes full', c.mode === 'tile', c.mode); if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});

  // 7. digital zoom
  c._zoomTo(2); ok('zoom 2×', c.z.s === 2); c._zoomTo(1); ok('zoom back 1×', c.z.s === 1);

  // 8. events gallery (Frigate only)
  if (frigate) {
  await c._openMedia(); const n = R.querySelectorAll('.grid .it').length;
  ok('gallery loads events', n > 0 || /msg/.test(c.grid.innerHTML), n + ' events');
  if (n) { R.querySelector('.grid .it').click(); const tClip = await until(() => c.vv.readyState >= 2 || (c.vi.complete && c.vi.naturalWidth), 8000);
    ok('event opens (clip / snapshot)', tClip >= 0, tClip + ' ms'); ok('live paused during clip', !c.sub.live); c._closeView(); }
  c._closeMedia(); const tBack = await until(() => c.sub.live, 6000); ok('live resumes after gallery', tBack >= 0, tBack + ' ms');
  }

  // 9. tab hidden → visible restarts streams
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); c._vis && c._vis();
  await sleep(300); const stopped = !c.sub.live;
  delete document.visibilityState; c._vis && c._vis(); const tVis = await until(() => c.sub.live, 6000);
  ok('stops when hidden, restarts when visible', stopped && tVis >= 0, tVis + ' ms');

  // 10. config validation
  const el = document.createElement(tag); let e1 = '';
  try { el.setConfig({}); } catch (e) { e1 = e.message; }
  ok('missing entity → error', !!e1, e1);
  let e2 = ''; try { document.createElement(tag).setConfig({ entity: 'camera.x' }); } catch (e) { e2 = e.message; }
  ok('entity alone is enough (no url)', !e2, e2);
  const el2 = document.createElement(tag); el2.setConfig({ camera: 'x', url: 'https://nvr:5000/' });
  ok('https url → wss', el2.base.ws === 'wss://nvr:5000', el2.base.ws);

  const fail = results.filter(r => !r.ok).length;
  return { version: ([...performance.getEntriesByType('resource')].map(e => e.name).find(n => n.includes(tag.endsWith('-dev') ? 'fast-camera-card-dev.js' : '/fast-camera-card.js')) || '').split('?')[1], total_s: Math.round((performance.now() - T0) / 1000), pass: results.length - fail, fail, results };
};
