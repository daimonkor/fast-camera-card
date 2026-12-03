/* Real screen-rotation test for fast-camera-card (phone): open the dashboard with ?fcc_rotate and rotate the phone when asked.
   Checks: an open view (expanded, pinch popup) goes fullscreen in landscape like YouTube and comes back in portrait,
   the picture fills the screen, HD keeps playing, the popup is re-fitted and centred, the page layout does not move.
   say(text) shows the instruction on screen; returns { pass, fail, results[] }. */
window.fccRotate = async ({ tag = 'fast-camera-card-dev', index = 0, say = () => {}, waitMs = 90000 } = {}) => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const find = (r, acc = []) => { r.querySelectorAll('*').forEach(e => { if (e.tagName === tag.toUpperCase()) acc.push(e); if (e.shadowRoot) find(e.shadowRoot, acc); }); return acc; };
  const until = async (fn, ms = 8000) => { const t0 = performance.now(); while (performance.now() - t0 < ms) { if (fn()) return Math.round(performance.now() - t0); await sleep(50); } return -1; };
  const results = []; const ok = (name, cond, info = '') => results.push({ name, ok: !!cond, info: String(info) });
  const land = () => matchMedia('(orientation: landscape)').matches || innerWidth > innerHeight, T0 = performance.now();
  const vp = () => ({ w: window.visualViewport?.width || innerWidth, h: window.visualViewport?.height || innerHeight });
  const c = find(document)[index]; if (!c) return { pass: 0, fail: 1, results: [{ name: 'card found', ok: false }] };
  await until(() => c._kind, 5000); const box = c.box;
  ok('phone / touch screen', matchMedia('(pointer: coarse)').matches, navigator.userAgent.slice(0, 60));
  if (land()) { say('Поверни телефон ВЕРТИКАЛЬНО, чтобы начать'); await until(() => !land(), waitMs); await sleep(800); }
  const fills = () => { const r = box.getBoundingClientRect(), v = vp(); return Math.abs(r.width - v.w) < 4 && Math.abs(r.height - v.h) < 4 && r.left > -3 && r.top > -3; };
  const centred = () => { const r = box.getBoundingClientRect(), v = vp(); return Math.abs(r.left + r.width / 2 - v.w / 2) < 4 && Math.abs(r.top + r.height / 2 - v.h / 2) < 4 && r.top >= -1 && r.bottom <= v.h + 1 && r.left >= -1 && r.right <= v.w + 1; };
  const host0 = c.getBoundingClientRect().height;

  for (const start of ['exp', 'zoom']) {
    const name = start === 'exp' ? 'развёрнутый вид' : 'попап щипка';
    c.scrollIntoView({ block: 'center' }); await sleep(400);
    if (c.mode && c.mode !== 'tile') c._setMode('tile'); await sleep(200);
    c._setMode(start); if (start === 'zoom') c._zoomTo(1.6); await until(() => c.hd.live, 8000);
    say(`${start === 'exp' ? '1/3' : '2/3'} · ${name} открыт.\nПоверни телефон ГОРИЗОНТАЛЬНО`);
    const tl = await until(land, waitMs); if (tl < 0) { ok(`${start}: rotated to landscape`, false, 'timeout — not rotated'); c._setMode('tile'); continue; }
    await sleep(900);
    ok(`${start} → landscape: fullscreen`, c.mode === 'full', c.mode);
    ok(`${start} → landscape: picture fills the screen`, fills(), JSON.stringify(box.getBoundingClientRect().toJSON?.() || {}).slice(0, 80) + ' vp ' + JSON.stringify(vp()));
    ok(`${start} → landscape: HD still playing`, c.hd.live || c._pb, c.hd.live ? 'HD' : c._pb ? 'recording' : 'no HD');
    ok(`${start} → landscape: timeline shown`, c._kind !== 'frigate' || getComputedStyle(c.shadowRoot.querySelector('.tl')).display !== 'none');
    say(`Теперь поверни телефон обратно ВЕРТИКАЛЬНО`);
    const tp = await until(() => !land(), waitMs); if (tp < 0) { ok(`${start}: rotated back`, false, 'timeout'); c._setMode('tile'); continue; }
    await sleep(900);
    ok(`portrait → back to ${start}`, c.mode === start, c.mode);
    if (start === 'zoom') ok('popup re-fitted and centred after rotation', centred(), JSON.stringify(box.getBoundingClientRect().toJSON?.() || {}).slice(0, 80));
    else { const r = box.getBoundingClientRect(), v = vp(); ok('expanded view inside the screen', r.left >= -1 && r.right <= v.w + 1 && r.top >= -1 && r.bottom <= v.h + 1); }
    ok('HD still playing after rotation', c.hd.live || c._pb);
    c._setMode('tile'); await sleep(400);
    ok('page layout unchanged', Math.abs(c.getBoundingClientRect().height - host0) < 2, `${Math.round(host0)} → ${Math.round(c.getBoundingClientRect().height)} px`);
  }
  // a tile must NOT go fullscreen when the phone is rotated (only an open view does)
  say('3/3 · камера в плитке.\nПоверни ГОРИЗОНТАЛЬНО, потом обратно');
  if ((await until(land, waitMs)) >= 0) { await sleep(900); ok('tile stays a tile in landscape', (c.mode || 'tile') === 'tile', c.mode); await until(() => !land(), waitMs); await sleep(500); }
  else ok('tile stays a tile in landscape', false, 'timeout — not rotated');
  const fail = results.filter(r => !r.ok).length;
  return { total_s: Math.round((performance.now() - T0) / 1000), pass: results.length - fail, fail, results };
};
