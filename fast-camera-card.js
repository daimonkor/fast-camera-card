const FCC_VERSION = '1.3.2';
/* fast-camera-card — snapshot → sub (MSE, direct Frigate go2rtc) → HD on fullscreen.
   config: camera: front | frigate: 192.168.1.7:5000 | entity: camera.front | title */
const CODECS = () => ['avc1.640029','avc1.64002A','avc1.640033','hvc1.1.6.L153.B0','mp4a.40.2','mp4a.40.5','flac','opus']
  .filter(c => window.MediaSource && MediaSource.isTypeSupported(`video/mp4; codecs="${c}"`)).join(',');

class MseStream {
  constructor(video, frigate, onStall) { this.v = video; this.frigate = frigate; this.onStall = onStall; }
  start(src, onFirst) {
    this.stop(); const v = this.v; this.src = src; this.live = false;
    const ms = new MediaSource(); v.src = URL.createObjectURL(ms);
    ms.addEventListener('sourceopen', () => {
      const ws = this.ws = new WebSocket(`ws://${this.frigate}/live/mse/api/ws?src=${src}`); ws.binaryType = 'arraybuffer';
      let sb = null; const q = [];
      ws.onopen = () => ws.send(JSON.stringify({ type: 'mse', value: CODECS() }));
      ws.onmessage = e => {
        if (typeof e.data === 'string') {
          const m = JSON.parse(e.data);
          if (m.type === 'mse') {
            sb = ms.addSourceBuffer(m.value); sb.mode = 'segments';
            sb.addEventListener('updateend', () => {
              if (q.length && !sb.updating) sb.appendBuffer(q.shift());
              if (v.buffered.length) {
                const end = v.buffered.end(v.buffered.length - 1);
                if (end - v.currentTime > 1.5) v.currentTime = end - 0.3;          // держим живой край
                if (!sb.updating && v.currentTime - v.buffered.start(0) > 10) try { sb.remove(v.buffered.start(0), v.currentTime - 5); } catch (_) {}
              }
            });
          }
          return;
        }
        if (sb) { if (sb.updating || q.length) q.push(e.data); else try { sb.appendBuffer(e.data); } catch (_) { q.push(e.data); } }
      };
      ws.onclose = () => { if (this.ws === ws) this._stalled(); };
    }, { once: true });
    const first = () => { this.live = true; v.classList.add('live'); onFirst && onFirst(); };
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(first); else v.addEventListener('playing', first, { once: true });
    v.play().catch(() => {});
    clearInterval(this.wd); let last = -1, stall = 0;
    this.wd = setInterval(() => {
      if (!this.live) return;
      if (v.currentTime === last) { if (++stall >= 4) this._stalled(); } else stall = 0;
      last = v.currentTime;
    }, 1000);
  }
  _stalled() { const s = this.src; this.stop(); this.onStall && this.onStall(s); }
  stop() {
    clearInterval(this.wd); this.live = false;
    if (this.ws) { const w = this.ws; this.ws = null; w.onclose = null; try { w.close(); } catch (_) {} }
    this.v.classList.remove('live'); this.v.removeAttribute('src'); this.v.load();
  }
}

class FastCameraCard extends HTMLElement {
  setConfig(c) {
    if (!c.camera) throw new Error('camera required');
    this.c = { frigate: '192.168.1.7:5000', entity: `camera.${c.camera}`, ...c };
    if (!this.shadowRoot) this._build();
  }
  set hass(h) { this._hass = h; }
  getCardSize() { return 5; }
  getGridOptions() { return { columns: 12, rows: 'auto', min_columns: 6 }; }

  _build() {
    const r = this.attachShadow({ mode: 'open' });
    r.innerHTML = `<style>
      :host{display:block}
      ha-card{overflow:hidden;background:#000}
      .box{position:relative;aspect-ratio:4/3;background:#000;touch-action:none;user-select:none;-webkit-user-select:none}
      .box.full{position:fixed;inset:0;z-index:9999;aspect-ratio:auto}
      .box.exp{position:fixed;z-index:9999;left:50%;top:50%;transform:translate(-50%,-50%);width:min(96vw,calc(92vh*4/3));aspect-ratio:4/3;border-radius:12px;overflow:hidden;box-shadow:0 10px 40px #000}
      .back{display:none;position:fixed;inset:0;z-index:9998;background:#000c}.back.on{display:block}
      .stage{position:absolute;inset:0;transform-origin:0 0;pointer-events:none}
      img,video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
      .full img,.full video{object-fit:contain}
      video{opacity:0}video.live{opacity:1}video.hd{z-index:1}
      .ui{position:absolute;inset:0;z-index:3;pointer-events:none;opacity:0;transition:opacity .2s}
      .ui.on{opacity:1}.ui.on .bar,.ui.on .pad{pointer-events:auto}
      .bar{position:absolute;left:6px;right:6px;top:6px;display:flex;gap:6px;flex-wrap:wrap}
      .bar .sp{flex:1}
      button{background:#000a;color:#fff;border:0;border-radius:18px;min-width:36px;height:36px;padding:0 10px;font:600 13px Roboto,sans-serif;display:flex;align-items:center;justify-content:center}
      button.on{background:#03a9f4cc}
      ha-icon{--mdc-icon-size:20px}
      .pad{position:absolute;right:8px;bottom:8px;display:grid;grid-template-columns:repeat(3,38px);grid-template-rows:repeat(3,38px);gap:4px}
      .pad button{min-width:38px;height:38px;padding:0;border-radius:50%}
      .zoomv{position:absolute;left:8px;bottom:8px;display:flex;flex-direction:column;gap:6px}
      .zoomv button{pointer-events:auto}
      .name{position:absolute;left:8px;bottom:8px;z-index:2;color:#fff;background:#0008;padding:2px 8px;border-radius:10px;font:500 12px Roboto,sans-serif}
      .ui.on ~ .name{display:none}
      .st{position:absolute;right:8px;top:8px;z-index:2;color:#fff;font:11px Roboto,sans-serif;background:#0008;padding:1px 6px;border-radius:8px;opacity:.8}
      .hdtag{display:none}.full .hdtag{display:block}
      .gal,.view{position:absolute;inset:0;z-index:5;background:#000;display:none;flex-direction:column}
      .gal.on,.view.on{display:flex}
      .ghead{display:flex;align-items:center;gap:6px;padding:6px;background:#111}
      .ghead .t{flex:1;color:#fff;font:500 13px Roboto,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .grid{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:3px;padding:3px;align-content:start;grid-auto-rows:max-content;min-height:0;-webkit-overflow-scrolling:touch;touch-action:pan-y}
      .it{position:relative;height:0;padding-bottom:75%;background:#222;border-radius:4px;overflow:hidden;cursor:pointer;border:2px solid transparent}
      .it img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
      .it .cap{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-between;padding:1px 4px;background:#000a;color:#fff;font:500 11px Roboto,sans-serif}
      .it.person{border-color:#e53935}.it.car{border-color:#fb8c00}
      .msg{color:#aaa;font:13px Roboto,sans-serif;padding:16px;text-align:center}
      .view video,.view img{position:relative;flex:1;width:100%;min-height:0;object-fit:contain;pointer-events:auto;background:#000;opacity:1}
    </style>
    <div class="back"></div><ha-card><div class="box">
      <div class="stage"><img><video class="sub" muted playsinline></video><video class="hd" muted playsinline></video></div>
      <div class="ui">
        <div class="bar">
          <button data-a="mute" title="Звук"><ha-icon icon="mdi:volume-off"></ha-icon></button>
          <button data-a="media" title="События (медиа)"><ha-icon icon="mdi:filmstrip-box-multiple"></ha-icon></button>
          <button data-a="z1">1×</button><button data-a="z2">2×</button><button data-a="z4">4×</button>
          <span class="sp"></span>
          <button data-a="exp" title="Развернуть (HD)"><ha-icon icon="mdi:arrow-expand"></ha-icon></button>
          <button data-a="full" title="На весь экран (HD)"><ha-icon icon="mdi:fullscreen"></ha-icon></button>
        </div>
        <div class="pad">
          <span></span><button data-ptz="move:up"><ha-icon icon="mdi:chevron-up"></ha-icon></button><span></span>
          <button data-ptz="move:left"><ha-icon icon="mdi:chevron-left"></ha-icon></button>
          <span></span>
          <button data-ptz="move:right"><ha-icon icon="mdi:chevron-right"></ha-icon></button>
          <button data-ptz="zoom:out"><ha-icon icon="mdi:magnify-minus"></ha-icon></button>
          <button data-ptz="move:down"><ha-icon icon="mdi:chevron-down"></ha-icon></button>
          <button data-ptz="zoom:in"><ha-icon icon="mdi:magnify-plus"></ha-icon></button>
        </div>
      </div>
      <div class="gal"><div class="ghead"><button data-g="close" title="Назад к live"><ha-icon icon="mdi:cctv"></ha-icon></button><span class="t">События</span><button data-g="reload" title="Обновить"><ha-icon icon="mdi:refresh"></ha-icon></button></div><div class="grid"></div></div>
      <div class="view"><div class="ghead"><button data-g="back" title="К событиям"><ha-icon icon="mdi:arrow-left"></ha-icon></button><span class="t"></span><button data-g="close" title="Live"><ha-icon icon="mdi:cctv"></ha-icon></button></div><video controls playsinline></video><img></div>
      <div class="name"></div><div class="st"></div>
    </div></ha-card>`;
    const $ = s => r.querySelector(s);
    this.box = $('.box'); this.backEl = $('.back'); this.backEl.addEventListener('click', () => { if (Date.now() - (this._openedAt || 0) > 500) this._setMode('tile'); });  /* Android досылает click после двойного тапа — не закрываем сразу */
    this.stage = $('.stage'); this.img = $('img'); this.ui = $('.ui'); this.st = $('.st');
    $('.name').textContent = this.c.title || this.c.camera;
    this.sub = new MseStream($('video.sub'), this.c.frigate, () => setTimeout(() => this._startSub(), 500));
    this.hd = new MseStream($('video.hd'), this.c.frigate, () => this.isFull && setTimeout(() => this.hd.start(this.c.camera), 500));
    this.muted = true; this.z = { s: 1, x: 0, y: 0 };
    r.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); this._act(b.dataset.a); this._showUi(); }));
    r.querySelectorAll('[data-ptz]').forEach(b => {
      const [action, argument] = b.dataset.ptz.split(':');
      const go = e => { e.preventDefault(); e.stopPropagation(); this._ptz(action, argument); this._showUi(); };
      const stop = e => { e.stopPropagation(); this._ptz('stop'); };
      b.addEventListener('pointerdown', go); b.addEventListener('pointerup', stop); b.addEventListener('pointerleave', stop); b.addEventListener('pointercancel', stop);
    });
    this.gal = $('.gal'); this.grid = $('.grid'); this.view = $('.view'); this.vv = $('.view video'); this.vi = $('.view img');
    r.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const g = b.dataset.g;
      if (g === 'close') this._closeMedia(); else if (g === 'back') this._closeView(); else if (g === 'reload') this._loadEvents(); }));
    [this.gal, this.view].forEach(el => ['pointerdown','pointerup','pointermove','dblclick','wheel'].forEach(t => el.addEventListener(t, e => e.stopPropagation())));
    this._gestures();
    this._vis = () => document.visibilityState === 'visible' ? this._start() : this._stopAll();
  }

  connectedCallback() { document.addEventListener('visibilitychange', this._vis); this._start(); }
  disconnectedCallback() { document.removeEventListener('visibilitychange', this._vis); if (this.mode && this.mode !== 'tile') this._setMode('tile'); this._stopAll(); }

  _start() { if (!this.c || document.visibilityState !== 'visible') return; this._snapshot(false); this._startSub(); if (this.isFull) this.hd.start(this.c.camera, () => this._st('HD')); }
  _startSub() { this._st(''); this.sub.start(`${this.c.camera}_sub`, () => this._st('')); }
  _stopAll() { this.sub.stop(); this.hd.stop(); }
  _st(t) { this.st.textContent = t; this.st.style.display = t ? '' : 'none'; }
  _snapshot(full) {
    const i = new Image(); i.onload = () => { this.img.src = i.src; };
    i.src = `http://${this.c.frigate}/api/${this.c.camera}/latest.jpg?${full ? '' : 'height=360&'}quality=${full ? 85 : 70}&t=${Date.now()}`;
  }

  _act(a) {
    if (a === 'mute') { this.muted = !this.muted; [this.sub.v, this.hd.v].forEach(v => { v.muted = this.muted; if (!this.muted) v.play().catch(() => {}); });
      const b = this.shadowRoot.querySelector('[data-a=mute]'); b.classList.toggle('on', !this.muted);
      b.querySelector('ha-icon').setAttribute('icon', this.muted ? 'mdi:volume-off' : 'mdi:volume-high'); }
    else if (a === 'full') this._setMode(this.mode === 'full' ? 'tile' : 'full');
    else if (a === 'exp') this._setMode(this.mode === 'exp' ? 'tile' : 'exp');
    else if (a === 'media') this._openMedia();
    else if (a[0] === 'z') this._zoomTo(+a.slice(1));
  }
  get isFull() { return this.mode === 'full' || this.mode === 'exp'; }
  _setMode(m) {
    const prev = this.mode || 'tile'; if (m === prev) return; this.mode = m; this._openedAt = Date.now();
    this.box.classList.toggle('full', m === 'full'); this.box.classList.toggle('exp', m === 'exp'); this.backEl.classList.toggle('on', m === 'exp');
    const r = this.shadowRoot;
    r.querySelector('[data-a=full] ha-icon').setAttribute('icon', m === 'full' ? 'mdi:fullscreen-exit' : 'mdi:fullscreen');
    r.querySelector('[data-a=exp] ha-icon').setAttribute('icon', m === 'exp' ? 'mdi:arrow-collapse' : 'mdi:arrow-expand');
    if (prev === 'full' && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (m === 'full') { try { this.box.requestFullscreen && this.box.requestFullscreen().catch(() => {}); } catch (_) {}
      this._fsx = this._fsx || (() => { if (!document.fullscreenElement && this.mode === 'full') this._setMode('tile'); });
      document.addEventListener('fullscreenchange', this._fsx); }
    else if (this._fsx) document.removeEventListener('fullscreenchange', this._fsx);
    this._zoomTo(1);
    if (m === 'tile') { this.hd.stop(); this._st(''); document.removeEventListener('keydown', this._esc || (() => {})); return; }
    this._esc = this._esc || (e => { if (e.key !== 'Escape') return; if (this.view.classList.contains('on')) this._closeView(); else if (this.gal.classList.contains('on')) this._closeMedia(); else this._setMode('tile'); }); document.addEventListener('keydown', this._esc);
    if (prev === 'tile') { this._snapshot(true); this._st('HD…'); this.hd.v.muted = this.muted;
      this.hd.start(this.c.camera, () => this._st('HD')); }               // sub играет, пока HD не дал кадр
  }
  async _openMedia() { this.gal.classList.add('on'); this.ui.classList.remove('on'); await this._loadEvents(); }
  _closeMedia() { this._closeView(); this.gal.classList.remove('on'); }
  _closeView() { this.vv.pause(); this.vv.removeAttribute('src'); this.vv.load(); this.vi.removeAttribute('src'); this.view.classList.remove('on');
    if (this._pausedLive) { this._pausedLive = false; this._start(); } }
  async _loadEvents() {
    const g = this.grid; g.innerHTML = '<div class="msg">Загрузка…</div>';
    if (!this._hass) { g.innerHTML = '<div class="msg">Нет связи с HA</div>'; return; }
    try {
      let ev = await this._hass.callWS({ type: 'frigate/events/get', instance_id: this.c.instance || 'frigate', cameras: [this.c.camera], limit: this.c.media_limit || 60 });
      if (typeof ev === 'string') ev = JSON.parse(ev);
      if (!ev.length) { g.innerHTML = '<div class="msg">Событий нет</div>'; return; }
      g.innerHTML = '';
      const f = `http://${this.c.frigate}/api/events`;
      for (const e of ev) {
        const d = new Date(e.start_time * 1000), today = new Date().toDateString() === d.toDateString();
        const tm = (today ? '' : d.toLocaleDateString([], { day: '2-digit', month: '2-digit' }) + ' ') + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const lab = (e.sub_label ? (Array.isArray(e.sub_label) ? e.sub_label[0] : e.sub_label) : e.label) || '';
        const it = document.createElement('div'); it.className = 'it ' + (e.label || '');
        it.innerHTML = `<img loading="lazy" src="${f}/${e.id}/thumbnail.webp"><div class="cap"><span>${lab.charAt(0).toUpperCase() + lab.slice(1)}</span><span>${tm}</span></div>`;
        it.addEventListener('click', ev2 => { ev2.stopPropagation(); this._play(e, `${lab} · ${tm}`); });
        g.appendChild(it);
      }
    } catch (err) { g.innerHTML = `<div class="msg">Ошибка: ${err.message || err.code || err}</div>`; }
  }
  _play(e, title) {
    const f = `http://${this.c.frigate}/api/events/${e.id}`;
    this.view.querySelector('.t').textContent = title; this.view.classList.add('on');
    this.sub.stop(); this.hd.stop(); this._pausedLive = true;           // не тратим канал на live, пока смотрим клип
    if (e.has_clip) { this.vi.style.display = 'none'; this.vv.style.display = ''; this.vv.muted = this.muted; this.vv.src = `${f}/clip.mp4`; this.vv.play().catch(() => {}); }
    else { this.vv.style.display = 'none'; this.vi.style.display = ''; this.vi.src = `${f}/snapshot.jpg`; }
  }
  _ptz(action, argument) {
    if (!this._hass) return;
    const data = { entity_id: this.c.entity, action }; if (argument) data.argument = argument;
    this._hass.callService('frigate', 'ptz', data).catch(e => console.warn('ptz', e));
  }

  _apply() { const z = this.z; this.stage.style.transform = `translate(${z.x}px,${z.y}px) scale(${z.s})`; }
  _clamp() { const w = this.box.clientWidth, h = this.box.clientHeight, z = this.z;
    z.x = Math.min(0, Math.max(w - w * z.s, z.x)); z.y = Math.min(0, Math.max(h - h * z.s, z.y)); }
  _zoomTo(s, cx, cy) { const w = this.box.clientWidth, h = this.box.clientHeight, z = this.z;
    cx ??= w / 2; cy ??= h / 2; const k = s / z.s; z.x = cx - (cx - z.x) * k; z.y = cy - (cy - z.y) * k; z.s = s; this._clamp(); this._apply(); }
  _toggleUi() { if (this.ui.classList.contains('on')) { clearTimeout(this._uit); this.ui.classList.remove('on'); } else this._showUi(); }
  _showUi() { this.ui.classList.add('on'); clearTimeout(this._uit); this._uit = setTimeout(() => this.ui.classList.remove('on'), 5000); }
  _gestures() {
    const pts = new Map(); let start = null, lastTap = 0, moved = false;
    const box = this.box;
    const P = e => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    box.addEventListener('pointerdown', e => { this._ptype = e.pointerType; if (e.target.closest && e.target.closest('button')) return;
      box.setPointerCapture(e.pointerId); pts.set(e.pointerId, P(e)); moved = false;
      start = { z: { ...this.z }, pts: new Map([...pts].map(([k, v]) => [k, { ...v }])) }; });
    box.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, P(e));
      const a = [...start.pts.values()], b = [...pts.values()];
      if (b.length >= 2 && a.length >= 2) { moved = true;
        const d0 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), d1 = Math.hypot(b[0].x - b[1].x, b[0].y - b[1].y);
        const s = Math.min(8, Math.max(1, start.z.s * d1 / d0)); const cx = (b[0].x + b[1].x) / 2, cy = (b[0].y + b[1].y) / 2;
        this.z = { ...start.z }; this._zoomTo(s, cx, cy);
      } else if (b.length === 1 && this.z.s > 1) { const dx = b[0].x - a[0].x, dy = b[0].y - a[0].y;
        if (Math.abs(dx) + Math.abs(dy) > 4) moved = true; this.z.x = start.z.x + dx; this.z.y = start.z.y + dy; this._clamp(); this._apply(); } });
    const up = e => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
      start = { z: { ...this.z }, pts: new Map([...pts].map(([k, v]) => [k, { ...v }])) };
      if (pts.size === 0 && !moved && e.pointerType === 'mouse') { this._toggleUi(); return; }
      if (pts.size === 0 && !moved) { const now = Date.now();
        if (now - lastTap < 350) { this._setMode(this.mode === 'tile' || !this.mode ? 'exp' : 'tile');; lastTap = 0; } else { lastTap = now; this._toggleUi(); } } };
    box.addEventListener('dblclick', e => { if (this._ptype && this._ptype !== 'mouse') return; if (e.target.closest && e.target.closest('button')) return; this._setMode(this.mode === 'tile' || !this.mode ? 'exp' : 'tile'); });
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    box.addEventListener('wheel', e => { e.preventDefault(); { const p = P(e); this._zoomTo(Math.min(8, Math.max(1, this.z.s * (e.deltaY < 0 ? 1.2 : 1 / 1.2))), p.x, p.y); }; }, { passive: false });
  }
}
customElements.define('fast-camera-card', FastCameraCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'fast-camera-card', name: 'Fast Camera Card', description: 'Snapshot → sub → HD, напрямую из Frigate go2rtc' });
console.info(`%c fast-camera-card ${FCC_VERSION} `, 'background:#03a9f4;color:#fff');
