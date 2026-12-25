/* Real cameras in a real browser, without Home Assistant: logs the FPS badge and the browser's frame counters every second (for browsers the stub tests can't run).
   Run: node tests/fps-probe.cjs fast-camera-card.js http://<frigate>:5000 cam1_sub,cam2_sub log.jsonl   → open http://127.0.0.1:8799/ in the browser under test */
const http=require('http'),fs=require('fs');const [, , CARD, FRIGATE, SRC, LOG = 'log.jsonl'] = process.argv;
http.createServer((q,r)=>{if(q.method==='POST'){let b='';q.on('data',d=>b+=d);q.on('end',()=>{fs.appendFileSync(LOG,b+'\n');r.end()});return}
if(q.url.startsWith('/card.js')){r.setHeader('content-type','text/javascript');return r.end(fs.readFileSync(CARD))}
r.setHeader('content-type','text/html');r.end(`<!doctype html><title>FPS probe</title><body style="margin:0;background:#111"><div id=w style="display:grid;grid-template-columns:354px 354px 354px;gap:8px"></div><script type=module>
customElements.define('ha-card',class extends HTMLElement{constructor(){super();this.style.display='block'}});customElements.define('ha-icon',class extends HTMLElement{});
await import('/card.js');const hass={states:{},entities:{},devices:{},config:{components:['frigate'],state:'RUNNING'},language:'ru',locale:{language:'ru'},user:{is_admin:true},hassUrl:x=>x,callWS:async()=>{throw new Error('stub')},callService:async()=>{},connection:{subscribeEvents:async()=>()=>{},subscribeMessage:async()=>()=>{},addEventListener(){},removeEventListener(){}}};
const T0=performance.now(),t=()=>Math.round(performance.now()-T0),log=o=>navigator.sendBeacon('/log',JSON.stringify(o));log({ua:navigator.userAgent});addEventListener('error',e=>log({err:e.message}));
const cs=${JSON.stringify(SRC.split(','))}.map(n=>{const k=document.createElement('fast-camera-card');k.setConfig({url:${JSON.stringify(FRIGATE)},sd:n,title:n,snapshot:false});k.hass=hass;w.appendChild(k);
for(const e of ['seeking','waiting','stalled','emptied','pause','playing'])k.subV.addEventListener(e,()=>log({t:t(),c:n,ev:e,ct:k.subV.currentTime}));return [n,k]});
document.addEventListener('visibilitychange',()=>log({t:t(),vis:document.visibilityState}));
setInterval(()=>{for(const [n,k] of cs){const v=k.subV,q=v.getVideoPlaybackQuality();log({t:t(),c:n,badge:k.st&&k.st.textContent,total:q.totalVideoFrames,drop:q.droppedVideoFrames,ct:+v.currentTime.toFixed(2),lag:v.buffered.length?+(v.buffered.end(v.buffered.length-1)-v.currentTime).toFixed(2):-1,rate:v.playbackRate,fps:k._fps,seeking:v.seeking,live:!!(k.sub&&k.sub.live)})}},1000);
window.cs=cs;</script>`)}).listen(8799,'127.0.0.1');
