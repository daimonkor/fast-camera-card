/* fccSps / FccNoDelay: the SPS that says "no reordered frames" — checked by ffmpeg's own H.264 parser and decoder on many kinds of streams, and the
   whole way through go2rtc's kind of fMP4 (a header, then a fragment per frame).
   Run: node tests/sps.cjs fast-camera-card.js   (ffmpeg with libx264 in PATH) */
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const src = fs.readFileSync(process.argv[2] || 'fast-camera-card.js', 'utf8'), a = src.indexOf('const fccSps = '), b = src.indexOf('const FCC_BF = ');
const { fccSps, FccNoDelay, fccBox } = new Function(src.slice(a, b) + '; return { fccSps, FccNoDelay, fccBox };')();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sps-')); let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const ff = (...x) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', ...x], { maxBuffer: 1 << 28 }); if (r.status) throw new Error(x.join(' ') + '\n' + r.stderr.toString().slice(-600)); return r; };
const nals = u => { const o = []; for (let i = 0; i + 3 < u.length; i++) if (!u[i] && !u[i + 1] && u[i + 2] === 1) { if (o.length) o[o.length - 1].end = u[i - 1] ? i : i - 1; o.push({ at: i + 3, end: u.length }); i += 2; } return o.map(x => u.subarray(x.at, x.end)); };
const join = l => Buffer.concat(l.flatMap(x => [Buffer.from([0, 0, 0, 1]), Buffer.from(x)]));
// ffmpeg's reading of the SPS in a stream
const trace = l => { fs.writeFileSync(tmp + '/t.h264', join(l)); const t = ff('-i', tmp + '/t.h264', '-c', 'copy', '-bsf:v', 'trace_headers', '-frames:v', '1', '-f', 'null', '-').stderr.toString(); const s = t.slice(t.indexOf('Sequence Parameter Set')); const e = s.indexOf('Picture Parameter Set');
  const f = {}; for (const m of (e > 0 ? s.slice(0, e) : s).matchAll(/\d+\s+(\w[\w\[\]]*)\s+[01]+ = (-?\d+)/g)) f[m[1]] ??= +m[2]; return f; };
const md5 = l => { fs.writeFileSync(tmp + '/m.h264', join(l)); return ff('-loglevel', 'error', '-i', tmp + '/m.h264', '-f', 'framemd5', '-').stdout.toString().split('\n').filter(x => x && x[0] !== '#').map(x => x.split(',').pop().trim()).join(); };
// what cameras send: x264's SPS without its VUI (vui) or with a VUI that lacks the last part (restr). Cut with ffmpeg's bit positions, not with the code under test
const cut = (l, what) => { const sps = l.find(x => (x[0] & 31) === 7); fs.writeFileSync(tmp + '/c.h264', join(l)); const t = ff('-i', tmp + '/c.h264', '-c', 'copy', '-bsf:v', 'trace_headers', '-frames:v', '1', '-f', 'null', '-').stderr.toString();
  const m = t.slice(t.indexOf('Sequence Parameter Set')).match(new RegExp(`(\\d+)\\s+${what === 'vui' ? 'vui_parameters_present_flag' : 'bitstream_restriction_flag'}\\s`)), at = +m[1];
  const r = []; for (let i = 0; i < sps.length; i++) if (!(i > 2 && sps[i] === 3 && !sps[i - 1] && !sps[i - 2])) r.push(sps[i]);
  let bits = r.map(x => x.toString(2).padStart(8, '0')).join('').slice(0, at) + '01'; while (bits.length & 7) bits += '0';
  const q = []; for (let i = 0, z = 0; i < bits.length; i += 8) { const v = parseInt(bits.slice(i, i + 8), 2); if (z > 1 && v < 4) { q.push(3); z = 0; } q.push(v); z = v ? 0 : z + 1; } return Buffer.from(q); };
const V = {
  'high 640x480 key 1 s': ['640x480', '-profile:v high -g 10'], 'main 1920x1080 (cropped)': ['1920x1080', '-profile:v main -g 20'], 'baseline 320x240': ['320x240', '-profile:v baseline -g 10'],
  'high, 1 ref': ['640x480', '-refs 1 -g 10'], 'high, 4 refs': ['640x480', '-refs 4 -g 10'], 'poc type 0 → 2 (zerolatency)': ['640x480', '-tune zerolatency -g 10'],
  'hrd + timing': ['640x480', '-x264-params nal-hrd=cbr:vbv-bufsize=300:vbv-maxrate=300:bitrate=300 -g 10'], 'vcl hrd': ['640x480', '-x264-params nal-hrd=vbr:vbv-bufsize=900:vbv-maxrate=600:bitrate=300 -g 10'],
  'colours, full range, sar': ['640x480', '-x264-params colorprim=bt709:transfer=bt709:colormatrix=bt709:fullrange=on:sar=40/33:videoformat=pal:chromaloc=1:overscan=show -g 10'],
  'scaling lists': ['640x480', '-x264-params cqm=jvt -profile:v high -g 10'], 'interlaced': ['640x480', '-x264-params tff=1 -g 10'], 'intra only': ['640x480', '-g 1'],
  '4:2:2': ['640x480', '-pix_fmt yuv422p -g 10'], '4:4:4': ['640x480', '-pix_fmt yuv444p -g 10'], '10 bit': ['640x480', '-pix_fmt yuv420p10le -g 10'], 'B-frames': ['640x480', '-bf 2 -g 20', true], 'B-pyramid': ['640x480', '-bf 4 -x264-params b-pyramid=normal -g 20', true],
};
for (const [name, [size, opt, B]] of Object.entries(V)) {
  const f = tmp + '/v.h264', o = opt.split(' '); ff('-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `testsrc2=s=${size}:r=10`, '-t', '1.5', '-c:v', 'libx264', '-preset', 'veryfast', ...(o.includes('-bf') ? [] : ['-bf', '0']), ...(o.includes('-pix_fmt') ? [] : ['-pix_fmt', 'yuv420p']), ...o, f);
  const l = nals(fs.readFileSync(f)), sps = l.find(x => (x[0] & 31) === 7), before = trace(l), ref = md5(l);
  if (before.bitstream_restriction_flag && !B) ok(fccSps(sps) === null, name + ': says it already → left alone'); else ok(fccSps(sps) !== null, name + ': reorder > 0');
  for (const what of ['vui', 'restr']) {
    const cam = cut(l, what), old = trace([cam, ...l.filter(x => (x[0] & 31) !== 7)]); ok(!old.bitstream_restriction_flag, `${name}/${what}: the camera's SPS says nothing (test set-up)`);
    const nal = fccSps(cam); if (!nal) { ok(false, `${name}/${what}: not rewritten`); continue; }
    const m = l.map(x => (x[0] & 31) === 7 ? nal : x), t = trace(m), keep = { ...old }; delete keep.vui_parameters_present_flag; delete keep.bitstream_restriction_flag; delete keep.rbsp_stop_one_bit; delete keep.rbsp_alignment_zero_bit;
    ok(t.bitstream_restriction_flag === 1 && t.max_num_reorder_frames === 0 && t.max_dec_frame_buffering === Math.max(1, before.max_num_ref_frames), `${name}/${what}: ${t.bitstream_restriction_flag} ${t.max_num_reorder_frames} ${t.max_dec_frame_buffering} refs ${before.max_num_ref_frames}`);
    for (const k in keep) ok(t[k] === keep[k], `${name}/${what}: ${k} ${keep[k]} → ${t[k]}`);
    ok(fccSps(nal) === null, `${name}/${what}: twice = once`);
    if (!B) ok(md5(m) === ref, `${name}/${what}: the same picture`);
  }
}
for (const x of [[], [0x67], [0x67, 100, 0, 31], [0x67, 100, 0, 31, 0, 0, 0, 0, 0, 0], new Array(40).fill(0xff)]) ok(fccSps(Uint8Array.from(x)) === null, 'garbage: ' + x.slice(0, 5));

// go2rtc's fMP4: header + a fragment per frame, SPS and PPS in front of each key frame too
const mp4 = (opt, strip) => { const f = tmp + '/s.h264'; ff('-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=640x480:r=10', '-t', '2.5', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', ...opt, f);
  let l = nals(fs.readFileSync(f)).filter(x => (x[0] & 31) !== 6); const cam = strip ? cut(l, 'vui') : null; if (cam) l = l.map(x => (x[0] & 31) === 7 ? cam : x);
  fs.writeFileSync(f, join(l)); ff('-loglevel', 'error', '-y', '-r', '10', '-i', f, '-f', 'lavfi', '-i', 'sine=r=16000', '-t', '2.5', '-c:v', 'copy', '-c:a', 'aac', '-ac', '1', '-bsf:v', 'dump_extra=freq=keyframe', '-movflags', 'empty_moov+default_base_moof+frag_every_frame', '-f', 'mp4', tmp + '/s.mp4');
  const u = fs.readFileSync(tmp + '/s.mp4'), d = new DataView(u.buffer, u.byteOffset, u.length), out = []; let head = 0, moof = -1;
  for (let p = 0; p < u.length; p += d.getUint32(p)) { const t = u.toString('latin1', p + 4, p + 8); if (t === 'moov') { head = p + d.getUint32(p); out.push(u.subarray(0, head)); } else if (t === 'moof') moof = p; else if (t === 'mdat') out.push(u.subarray(moof, p + d.getUint32(p))); }
  return out.map(x => x.buffer.slice(x.byteOffset, x.byteOffset + x.length)); };
const play = parts => { fs.writeFileSync(tmp + '/p.mp4', Buffer.concat(parts.map(x => Buffer.from(x)))); const r = ff('-loglevel', 'warning', '-i', tmp + '/p.mp4', '-map', '0:v', '-f', 'framemd5', '-'); return { md5: r.stdout.toString().split('\n').filter(x => x && x[0] !== '#').map(x => x.split(',').pop().trim()).join(), err: r.stderr.toString().trim() }; };
{ const parts = mp4(['-bf', '0', '-g', '10', '-refs', '1'], true), fx = new FccNoDelay(), out = parts.map(x => fx.run(x)); ok(out.every(Boolean) && fx.on, 'fMP4 is rewritten');
  const grown = out.filter((x, i) => x.byteLength !== parts[i].byteLength).length; ok(grown === 1 + 3, `header + 3 key frames changed, got ${grown}`);
  const p0 = play(parts), p1 = play(out); ok(p0.md5 && p0.md5 === p1.md5, 'fMP4: the same picture'); ok(!p1.err, 'fMP4: ' + p1.err.slice(0, 300));
  const back = spawnSync('ffmpeg', ['-hide_banner', '-i', tmp + '/p.mp4', '-c', 'copy', '-bsf:v', 'trace_headers', '-f', 'null', '-'], { maxBuffer: 1 << 28 }).stderr.toString(); const r = [...back.matchAll(/max_num_reorder_frames\s+[01]+ = (\d+)/g)].map(x => x[1]); ok(r.length >= 4 && r.every(x => x === '0'), 'every SPS says 0: ' + r);
  ok([...back.matchAll(/bitstream_restriction_flag\s+[01]+ = (\d+)/g)].every(x => x[1] === '1'), 'no SPS left as it was'); }
{ const parts = mp4(['-bf', '0', '-g', '10'], false), fx = new FccNoDelay(); ok(parts.every(x => fx.run(x) === x) && !fx.on, 'a camera that says it: every piece is passed on as it is'); }
{ const parts = mp4(['-bf', '2', '-g', '20'], true), fx = new FccNoDelay(); const i = parts.findIndex(x => fx.run(x) === null); ok(i > 0 && i < 20, 'B-frames are found within the first frames (sound pieces in between): ' + i); }
{ const fx = new FccNoDelay(), junk = Uint8Array.from({ length: 300 }, (_, i) => i * 37 & 255).buffer; ok(fx.run(junk) === junk && fx.run(junk) === junk, 'not MP4: passed on'); }
fs.rmSync(tmp, { recursive: true }); console.log(`${n - bad} of ${n} checks`, bad ? 'FAIL' : 'OK'); process.exit(bad ? 1 : 0);
