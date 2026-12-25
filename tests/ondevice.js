/* On-device tests of the released card: a dashboard resource (/local/fcc-dev/ondevice.js, next to smoke.js and perf.js).
   Open a dashboard with ?fcc_smoke (~1 min) or ?fcc_perf (several minutes): the test runs on this phone / browser, shows the result on screen
   and leaves it in Home Assistant's notifications. */
(() => {
  if (window.__fccOnDevice) return; window.__fccOnDevice = true;
  const TAG = 'fast-camera-card';
  const version = () => { const u = performance.getEntriesByType('resource').map(e => e.name).find(n => /\/fast-camera-card\.js\?v=/.test(n)); return u ? new URL(u).searchParams.get('v') : ''; };
  // one test at a time; the flag leaves the address at once, so a page reload does not start the test again
  const take = k => {
    const u = new URL(location.href); if (!u.searchParams.has(k)) return false;
    u.searchParams.delete(k); history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    if (window.__fccTestBusy) return false;
    return window.__fccTestBusy = true;
  };
  const notify = async (id, title, text) => {
    try {
      await document.querySelector('home-assistant')?.hass?.callService('persistent_notification', 'create',
        { notification_id: id, title: `${TAG} ${version()} — ${title} ${new Date().toLocaleString()}`, message: '```\n' + text + '\n```' });
    } catch (e) { console.warn('fcc notify', e); }
  };
  const run = (key, wait, test) => {
    if (!take(key)) return;
    setTimeout(async () => {
      const box = document.createElement('pre');
      box.style.cssText = 'position:fixed;left:8px;right:8px;bottom:calc(8px + var(--app-safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));max-height:60vh;overflow:auto;z-index:100000;background:#000e;color:#fff;font:12px/1.35 monospace;padding:10px;border-radius:10px;white-space:pre-wrap;margin:0';
      const say = t => { box.textContent = `${TAG} ${version()}${t}`; };
      say(`: ${wait}, don't touch the screen`); document.body.appendChild(box);
      box.addEventListener('click', () => { if (box.dataset.done) box.remove(); });
      try {
        const r = await test(say); say(` — ${r.text}\n\n(tap to close)`); box.style.borderLeft = `6px solid ${r.color}`;
        await notify(key, r.title, r.text);
      } catch (e) { box.textContent += '\n\nERROR: ' + (e.message || e) + '\n\n(tap to close)'; }
      box.dataset.done = 1; window.__fccTestBusy = false;
    }, 6000);
  };
  const go = () => {
    run('fcc_smoke', 'card test running… (~1 min)', async () => {
      await import('/local/fcc-dev/smoke.js?' + Date.now());
      const r = await window.fccSmoke({ tag: TAG, longRun: 5 });
      return { title: `тест карточки: ${r.fail ? 'FAIL ' + r.fail : 'OK'}`, color: r.fail ? '#e53935' : '#43a047',
        text: `PASS ${r.pass} / FAIL ${r.fail} (${r.total_s ?? 0} s)\n${navigator.userAgent}\n${innerWidth}×${innerHeight} dpr ${devicePixelRatio}\n\n` +
          r.results.map(x => `${x.ok ? '✓' : '✗'} ${x.name}${x.info ? ' — ' + x.info : ''}`).join('\n') };
    });
    run('fcc_perf', 'speed test… (several minutes)', async say => {
      await import('/local/fcc-dev/perf.js?' + Date.now());
      const r = await window.fccPerf({ tag: TAG, runs: 3, sample: 6, onProgress: t => say(`: speed test…\n${t}`) });
      window.__fccPerfResult = r;
      return { title: 'тест скорости', color: '#03a9f4', text: 'DONE\n' + window.fccPerfText(r) };
    });
  };
  go(); window.addEventListener('location-changed', go);   // the dashboard buttons only change the address, the page stays
})();
