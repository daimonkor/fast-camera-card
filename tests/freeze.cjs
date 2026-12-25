/* A WebRTC picture that froze in Firefox (clock runs, totalVideoFrames stays 0) must count as standing still; a moving or unseen one must not.
   Run: node tests/freeze.cjs fast-camera-card.js */
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const cut = (from, to) => src.slice(src.indexOf(from), src.indexOf(to));
const fccStill = new Function('document', 'innerWidth', 'innerHeight', cut('// a video nobody sees', '// frames shown so far') + cut('// Firefox counts no frames', 'const fccFrames') + 'return fccStill;')({ hidden: false }, 1000, 800);
const run = (moving, top, ticks = 10) => { let cb; const v = { currentTime: 0, srcObject: {}, getVideoPlaybackQuality: () => ({ totalVideoFrames: 0 }), requestVideoFrameCallback: f => { cb = f; }, getBoundingClientRect: () => ({ width: 300, top, bottom: top + 200, left: 0, right: 300 }) };
  const still = fccStill(v); let n = 0, shown = 0; for (let i = 0; i < ticks; i++) { v.currentTime++; if (moving || i < 3) cb?.(0, { presentedFrames: shown += 10 }); n = still(); } return n; };
let ok = true; for (const [name, good, n] of [['frozen picture is noticed', x => x >= 4, run(false, 0, 5)], ['moving picture is not', x => x === 0, run(true, 0)], ['scrolled away is not', x => x === 0, run(false, 2000)]]) { const g = good(n); ok = ok && g; console.log(g ? 'ok  ' : 'FAIL', name, n); }
process.exit(ok ? 0 : 1);
