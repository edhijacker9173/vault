// Jiku Bukken (Room 203): two nights in a stigmatized flat. Fiction inspired by Matsubara Tanishi's real experiences.
const $ = id => document.getElementById(id);
const END = 36; // 23:00 + 36 x 10 min = 05:00

/* ---------- Audio ---------- */
const VARIANTS = {tap_water:3,scrape:3,cough:3,creak:3,knock:4,knock_reply:2,pound:2,sting:3,heartbeat:2,cam_on:1,cam_off:1,static:2,whisper:3,reveal:2,slide_door:3,train:1,phone_buzz:1,release:1,bad_end:1,fridge:2,drawer:2,kettle:1,salt:2,lighter:2,key:2,flap:2,wind:2};
const A = {ctx:null,master:null,buf:{},last:{},drone:null,droneGain:null,muted:false,beat:null};
function unlockAudio(){
  // Must run synchronously inside a tap. iOS: route Web Audio as media so the Silent switch does not mute it.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch(e) {}
  if (!A.tag) { A.tag = new Audio('sfx/unlock.mp3'); A.tag.loop = true; A.tag.setAttribute('playsinline',''); }
  A.tag.play().catch(()=>{});
  if (!A.ctx) {
    try {
      A.ctx = new (window.AudioContext||window.webkitAudioContext)();
      A.master = A.ctx.createGain(); A.master.gain.value = A.muted?0:1; A.master.connect(A.ctx.destination);
      // A one-sample buffer played inside the gesture fully unlocks older Safari and Android WebViews.
      const b = A.ctx.createBuffer(1,1,22050), s = A.ctx.createBufferSource(); s.buffer = b; s.connect(A.ctx.destination); s.start(0);
      loadAll();
    } catch(e) { A.ctx = null; }
  }
  if (A.ctx && A.ctx.state !== 'running') A.ctx.resume().catch(()=>{});
}
const initAudio = unlockAudio;
function loadAll(){
  const load = async (key,url) => { try { const r = await fetch(url); const ab = await r.arrayBuffer();
    A.buf[key] = await new Promise((ok,no)=>{ const p = A.ctx.decodeAudioData(ab, ok, no); if (p && p.catch) p.catch(no); }); } catch(e) {} };
  // Drone and the opening creak first, so sound starts at once even on slow mobile data.
  load('drone','sfx/drone.wav').then(startDrone);
  load('creak_1','sfx/creak_01.mp3').then(()=>{ if (A.wantCreak) { A.wantCreak=false; play('creak',0.9); } });
  for (const [id,n] of Object.entries(VARIANTS)) for (let v=1; v<=n; v++) if (id+'_'+v!=='creak_1') load(id+'_'+v,`sfx/${id}_${String(v).padStart(2,'0')}.mp3`);
}
['pointerdown','touchend','keydown'].forEach(ev=>document.addEventListener(ev,()=>{ if (A.ctx && A.ctx.state!=='running') A.ctx.resume().catch(()=>{}); if (A.tag && A.tag.paused && !A.muted) A.tag.play().catch(()=>{}); },{passive:true}));
document.addEventListener('visibilitychange',()=>{ if (!document.hidden && A.ctx) A.ctx.resume().catch(()=>{}); });
function startDrone(){
  if (!A.buf.drone || A.drone) return;
  A.droneGain = A.ctx.createGain(); A.droneGain.gain.value = 0.6; A.droneGain.connect(A.master);
  if (A.ctx.state!=='running') A.ctx.resume().catch(()=>{});
  A.drone = A.ctx.createBufferSource(); A.drone.buffer = A.buf.drone; A.drone.loop = true; A.drone.connect(A.droneGain); A.drone.start();
}
function play(id, vol=1, delay=0){
  if (!A.ctx) return;
  const n = VARIANTS[id]||1; let v = 1 + Math.floor(Math.random()*n);
  if (n>1 && v===A.last[id]) v = v % n + 1; A.last[id] = v;
  let b = A.buf[id+'_'+v];
  if (!b) { for (let k=1;k<=n && !b;k++) b = A.buf[id+'_'+k]; } if (!b) return;
  const src = A.ctx.createBufferSource(), g = A.ctx.createGain();
  src.buffer = b; g.gain.value = vol; src.connect(g); g.connect(A.master);
  src.start(A.ctx.currentTime + delay);
}
function setMute(m){
  A.muted = m;
  if (A.master) A.master.gain.setTargetAtTime(m?0:1, A.ctx.currentTime, 0.05);
  const b = $('mute'); b.innerHTML = icon(m?'muted':'sound'); b.title = m?'Sound off':'Sound on'; b.setAttribute('aria-label', m?'Turn sound on':'Mute sound'); b.setAttribute('aria-pressed', m);
}
function audioMood(){
  if (A.droneGain) A.droneGain.gain.setTargetAtTime(0.5 + S.dread/120, A.ctx.currentTime, 1.5);
  clearTimeout(A.beat);
  if (S.dread > 60 && !S.over) {
    const loop = () => { if (S.over || S.dread <= 60) return; play('heartbeat', 0.5 + (S.dread-60)/80); A.beat = setTimeout(loop, Math.max(550, 1300 - (S.dread-60)*15)); };
    A.beat = setTimeout(loop, 400);
  }
}

/* ---------- State ---------- */
let S;
let PROG = {};
const saved = () => PROG;
function fresh(night){
  const kandaFree = !!saved().kandaFree;
  return {night,t:0,dread:night===2?18:10,cam:false,clues:new Set(),flags:{},over:false,kandaFree,
    zone:'main', kz:(night===1||!kandaFree)?'toilet':null, kHere:0, kSeen:0, rz:'wall', seen:null,
    inv:[], loc:{torch:'drawer',incense:'drawer',salt:'cupboard',key:'shoes',mletter:'mailbox'},
    torch:3, incenseLeft:2, salt:{left:3, zones:{}}, incense:null, tried:new Set()};
}

const log = (t,c='') => { const p=document.createElement('p'); p.className=c; p.innerHTML=t; $('log').prepend(p); };
/* ---------- Manga strip reader ---------- */
// Every action queues a 3-panel strip. Haunt events queue a lettered text panel. The queue is shown together once the action finishes.
const RD = {q:[], t:null, after:null, open:false, grp:'', next:[]};
// Panels pushed while RD.grp is set (Kanda arriving, hauntings) are shown on their own page after the action's strip.
function strip(id, over=[]){
  const caps = CAP[id].map((c,i)=> over[i]!==undefined ? over[i] : c);
  log(caps.filter(Boolean).join(' '), 'strip');
  caps.forEach((c,i)=>RD.q.push({img:`art/strips/${id}_${i+1}.jpg`, cap:c, id, grp:RD.grp}));
  flushSoon();
}
function hl(t, c='ghost', k='', img=''){
  log(t, c);
  RD.q.push(img ? {img:`art/${img}.jpg`, cap:t, k, wide:true, grp:RD.grp} : {txt:true, cap:t, k, dim:c==='dim', grp:RD.grp});
  flushSoon();
}
function flushSoon(){ clearTimeout(RD.t); RD.t = setTimeout(flush, 0); }
function flush(){
  if (!RD.q.length) return;
  const items = RD.q.splice(0);
  // Split into pages: the action first, then each interruption under its own heading.
  const pages = [];
  items.forEach(it=>{ const last = pages[pages.length-1]; if (last && last.grp===(it.grp||'')) last.items.push(it); else pages.push({grp:it.grp||'', items:[it]}); });
  RD.next = pages.slice(1);
  page(pages[0]);
}
function page(p){
  const box = $('rpanels');
  box.innerHTML = ''; box.classList.remove('all');
  if (p.grp){ const h=document.createElement('div'); h.className='rhead'; h.textContent=p.grp; box.appendChild(h); }
  p.items.forEach((it,i)=>{
    const f = document.createElement('figure');
    f.className = 'mp' + (it.txt ? ' tp' : '') + (it.plain ? ' plain' : '') + (it.dim ? ' dimp' : '');
    f.style.animationDelay = (i*0.7)+'s';
    f.innerHTML = (it.plain ? '' : it.txt
        ? `<div class="tbox"><span class="k">${it.k || (it.dim ? 'ブーッ' : '……')}</span></div>`
        : `<div class="pim"><img src="${it.img}" alt="">${it.k?`<span class="k ov">${it.k}</span>`:''}</div>`)
      + (it.cap ? `<figcaption>${it.cap}</figcaption>` : '');
    box.appendChild(f);
  });
  showReader(true);
  $('rview').textContent = RD.next.length ? 'Next' : RD.after ? 'Continue' : 'View room';
  const top = $('reader').getBoundingClientRect().top + window.scrollY - 8;
  if (Math.abs(window.scrollY - top) > 40) window.scrollTo({top, behavior:'smooth'});
}
function showReader(on){
  RD.open = on;
  document.body.classList.toggle('reading', on);
  $('reader').classList.toggle('hidden', !on);
  $('stage').classList.toggle('hidden', on);
}
$('rpanels').onclick = () => $('rpanels').classList.add('all');
$('rview').onclick = () => {
  if (RD.next.length){ page(RD.next.shift()); return; }
  showReader(false);
  if (RD.after){ const f = RD.after; RD.after = null; f(); }
};

/* ---------- Floor plan ---------- */
function floorPlan(n, live){
  const hi = n===2;
  const ink = '#e9e4d8', red = '#b3121b';
  const spot = (x,y,num,label,anchor='middle',dx=0,dy=34) => `<g><circle cx="${x}" cy="${y}" r="15" fill="#0b0b0b" stroke="${ink}" stroke-width="2.5"/><text x="${x}" y="${y+6}" text-anchor="middle" font-size="17" fill="${ink}" font-family="Special Elite">${num}</text><text x="${x+dx}" y="${y+dy}" text-anchor="${anchor}" font-size="15" fill="${ink}" font-family="Special Elite">${label}</text></g>`;
  return `<svg id="plan" viewBox="0 0 640 560" role="img" aria-label="Top-down floor plan of Room 203, a 1DK flat">
  <defs>
    <pattern id="tat" width="80" height="40" patternUnits="userSpaceOnUse"><rect width="80" height="40" fill="#151412"/><path d="M0 0H80M0 0V40" stroke="#2c2a26" stroke-width="2"/><path d="M0 10H80M0 20H80M0 30H80" stroke="#1d1c19" stroke-width="1"/></pattern>
    <pattern id="tone" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.1" fill="#3a3732"/></pattern>
    <pattern id="tile" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#121212"/><path d="M0 0H14M0 0V14" stroke="#2a2a2a" stroke-width="1"/></pattern>
  </defs>
  <rect width="640" height="560" fill="#0b0b0b"/>
  <!-- Room 204 next door (west) -->
  <rect x="14" y="40" width="96" height="420" fill="${hi?'#2a0608':'url(#tone)'}" stroke="${hi?red:'#555'}" stroke-width="2" stroke-dasharray="7 6"/>
  <text x="62" y="236" text-anchor="middle" font-size="26" fill="${hi?red:'#77736b'}" font-family="Zen Antique">204</text>
  <text x="62" y="262" text-anchor="middle" font-size="13" fill="${hi?red:'#77736b'}" font-family="Special Elite">next door</text>
  ${hi?`<text x="62" y="282" text-anchor="middle" font-size="12" fill="${red}" font-family="Special Elite">empty</text><text x="62" y="298" text-anchor="middle" font-size="12" fill="${red}" font-family="Special Elite">since 2019</text>`:''}
  <!-- tatami main room -->
  <rect x="120" y="120" width="400" height="260" fill="url(#tat)"/>
  <!-- toilet NE behind back wall -->
  <rect x="430" y="40" width="90" height="80" fill="url(#tile)"/>
  <ellipse cx="475" cy="78" rx="16" ry="22" fill="none" stroke="${ink}" stroke-width="2.5"/><rect x="461" y="48" width="28" height="10" fill="none" stroke="${ink}" stroke-width="2"/>
  <text x="475" y="34" text-anchor="middle" font-size="16" fill="${ink}" font-family="Zen Antique">便所</text>
  <!-- closet (oshiire) centre north -->
  <rect x="250" y="70" width="150" height="50" fill="url(#tone)" stroke="${ink}" stroke-width="2"/>
  <path d="M250 120H325M325 116H400" stroke="${ink}" stroke-width="4"/>
  <text x="325" y="62" text-anchor="middle" font-size="15" fill="${ink}" font-family="Zen Antique">押入</text>
  <!-- balcony outside the window, partition to 204 at the west end -->
  <rect x="124" y="46" width="122" height="66" fill="url(#tone)"/>
  <path d="M124 46H246" stroke="${ink}" stroke-width="2" stroke-dasharray="3 5"/>
  <path d="M120 44V116" stroke="${hi?red:ink}" stroke-width="5"/>
  <text x="196" y="72" text-anchor="middle" font-size="13" fill="${ink}" font-family="Zen Antique">ベランダ</text>
  <text x="196" y="90" text-anchor="middle" font-size="12" fill="#8a857b" font-family="Special Elite">Balcony</text>
  <!-- kitchen + genkan south -->
  <rect x="120" y="390" width="400" height="130" fill="#121212"/>
  <rect x="150" y="410" width="150" height="42" fill="none" stroke="${ink}" stroke-width="2"/><circle cx="185" cy="431" r="11" fill="none" stroke="${ink}" stroke-width="2"/><circle cx="220" cy="431" r="11" fill="none" stroke="${ink}" stroke-width="2"/><rect x="250" y="418" width="40" height="26" fill="none" stroke="${ink}" stroke-width="1.5"/>
  <text x="225" y="478" text-anchor="middle" font-size="15" fill="${ink}" font-family="Special Elite">Kitchen</text>
  <rect x="410" y="440" width="110" height="80" fill="url(#tone)"/>
  <text x="465" y="428" text-anchor="middle" font-size="15" fill="${ink}" font-family="Zen Antique">玄関</text>
  <!-- walls -->
  <g stroke="${ink}" stroke-width="9" stroke-linecap="square" fill="none">
    <path d="M120 120V520H410"/><path d="M520 520V40H430V120"/><path d="M430 120H400"/><path d="M250 120H160"/>
    <path d="M120 120H160"/><path d="M250 70V120"/><path d="M250 70H400V120"/>
    <path d="M120 385H320"/><path d="M400 385H520"/>
  </g>
  <path d="M120 120V385" stroke="${hi?red:ink}" stroke-width="${hi?11:9}"/>
  <!-- window on north wall, left -->
  <path d="M160 120H250" stroke="${ink}" stroke-width="9"/><path d="M162 120H248" stroke="#0b0b0b" stroke-width="4"/>
  <path d="M164 104H246" stroke="${ink}" stroke-width="2"/>
  <!-- toilet door swing -->
  <path d="M430 120A30 30 0 0 0 400 90" stroke="${ink}" stroke-width="1.5" fill="none" stroke-dasharray="4 4"/>
  <!-- entrance door + swing -->
  <path d="M410 520H520" stroke="#0b0b0b" stroke-width="10"/><path d="M410 520A70 70 0 0 1 480 450" stroke="${ink}" stroke-width="1.5" fill="none" stroke-dasharray="4 4"/>
  <path d="M410 520L480 450" stroke="${ink}" stroke-width="3"/>
  <text x="465" y="548" text-anchor="middle" font-size="14" fill="${ink}" font-family="Special Elite">Entrance</text>
  <!-- furniture -->
  <rect x="285" y="220" width="70" height="60" fill="#1b1916" stroke="${ink}" stroke-width="2.5"/><rect x="309" y="238" width="22" height="16" fill="${red}" opacity=".85"/>
  <rect x="140" y="270" width="90" height="100" rx="8" fill="#22201c" stroke="${ink}" stroke-width="2"/><rect x="150" y="278" width="70" height="22" rx="6" fill="none" stroke="${ink}" stroke-width="1.5"/>
  <path d="M470 330l-18 36M470 330l18 36M470 330v38" stroke="${ink}" stroke-width="2"/><rect x="458" y="316" width="24" height="16" fill="${ink}"/><circle cx="476" cy="324" r="3" fill="${red}"/>
  <!-- tatami label -->
  <text x="330" y="372" text-anchor="middle" font-size="14" fill="#8a857b" font-family="Special Elite">6 tatami</text>
  <!-- numbered spots -->
  ${spot(205,140,1,'Window','middle',0,40)}
  ${spot(325,95,2,'Closet','start',22,6)}
  ${spot(452,140,3,'Toilet','middle',0,40)}
  ${spot(320,198,4,'Tin box','end',-22,6)}
  ${spot(185,320,5,'Futon','middle',0,-58)}
  ${spot(440,300,6,'Camera','middle',0,-24)}
  ${hi?spot(120,200,7,'Wall','start',20,6):''}
  ${live ? planLive(live) : `<g><path d="M478 512l12-24 12 24z" fill="${red}"/><text x="490" y="480" text-anchor="middle" font-size="14" fill="${red}" font-family="Special Elite">You</text></g>`}
  <text x="600" y="545" text-anchor="end" font-size="12" fill="#8a857b" font-family="Special Elite">N ↑</text>
  <text x="320" y="24" text-anchor="middle" font-size="13" fill="#8a857b" font-family="Special Elite">ROOM 203 · 1DK</text>
</svg>`;
}
const PLAN_AT = {main:[395,335], kitchen:[360,470], genkan:[470,500], balcony:[160,104], toilet:[500,104]};
const PLAN_HIT = {main:[124,124,392,258], kitchen:[124,389,284,128], genkan:[412,442,106,76], balcony:[124,46,122,66]};
function planLive(s){
  const red = '#b3121b', ink = '#e9e4d8', out = [];
  for (const [z,[x,y,w,h]] of Object.entries(PLAN_HIT)){
    out.push(`<rect class="pz${z===s.zone?' here':''}" data-z="${z}" x="${x}" y="${y}" width="${w}" height="${h}"/>`);
    if (s.salt.zones[z] > s.t) out.push(`<rect x="${x+3}" y="${y+3}" width="${w-6}" height="${h-6}" fill="none" stroke="${ink}" stroke-width="2" stroke-dasharray="2 4" pointer-events="none"/>`);
  }
  if (s.salt.zones.toilet > s.t) out.push(`<path d="M402 116H428" stroke="${ink}" stroke-width="3" stroke-dasharray="2 3"/><text x="415" y="134" text-anchor="middle" font-size="11" fill="${ink}" font-family="Special Elite">salt</text>`);
  if (s.incense && s.incense.until > s.t){ const [x,y]=PLAN_AT[s.incense.zone]; out.push(`<g pointer-events="none"><path d="M${x-30} ${y}v-18" stroke="${ink}" stroke-width="2"/><path d="M${x-30} ${y-18}q6 -8 0 -16" stroke="#8a857b" fill="none" stroke-width="1.5"/><text x="${x-30}" y="${y+14}" text-anchor="middle" font-size="11" fill="${ink}" font-family="Special Elite">incense</text></g>`); }
  if (s.seen && s.t - s.seen.t <= 2){
    const [x,y] = PLAN_AT[s.seen.zone], m = 23*60 + s.seen.t*10, hh = String(Math.floor(m/60)%24).padStart(2,'0'), mm = String(m%60).padStart(2,'0');
    out.push(`<g pointer-events="none"><circle cx="${x+34}" cy="${y-6}" r="13" fill="#2a0608" stroke="${red}" stroke-width="2.5"/><text x="${x+34}" y="${y}" text-anchor="middle" font-size="15" fill="${red}" font-family="Zen Antique">神</text><text x="${x+34}" y="${y+24}" text-anchor="middle" font-size="11" fill="${red}" font-family="Special Elite">seen ${hh}:${mm}</text></g>`);
  }
  const [x,y] = PLAN_AT[s.zone];
  out.push(`<g pointer-events="none"><path d="M${x-12} ${y+10}l12-24 12 24z" fill="${red}"/><text x="${x}" y="${y-20}" text-anchor="middle" font-size="14" fill="${red}" font-family="Special Elite">You</text></g>`);
  return out.join('');
}
function showPlan(n, onBegin){
  const leg = n===1
    ? `<p class="dim">A 1DK: a 6-mat tatami room, a kitchen strip, the genkan and a small balcony outside the window. The toilet sits behind the back wall. The left wall is shared with Room 204. Kanda does not stay in one place.</p>`
    : `<p class="dim">Same flat. Tonight the left wall matters, and so does the thin board between the two balconies. Room 204 has been empty since 2019.</p>`;
  const live = onBegin ? null : S;
  const tip = live ? `<p class="dim">Tap a room on the plan to walk there. The red 神 mark shows where the camera last caught Kanda.</p>` : leg;
  $('card').innerHTML = `<h2>ROOM 203 <b>間取り</b></h2>${floorPlan(n, live)}${tip}<button id="planGo" class="red">${onBegin?'Begin':'Back to the room'}</button>`;
  $('overlay').classList.remove('hidden');
  if (live) $('card').querySelectorAll('.pz').forEach(r => r.onclick = () => { $('overlay').classList.add('hidden'); moveTo(r.dataset.z); });
  $('planGo').onclick = () => { $('overlay').classList.add('hidden'); if (onBegin) onBegin(); };
}
function clock(){ const m=23*60+S.t*10, h=Math.floor(m/60)%24, mm=m%60; return String(h).padStart(2,'0')+':'+String(mm).padStart(2,'0'); }
function hud(){ $('clock').textContent=clock(); $('night').textContent='Night '+S.night; $('g').style.width=Math.min(100,S.dread)+'%'; $('bulb').setAttribute('opacity',S.dread>60?(.3+Math.random()*.4):.8); audioMood(); }
$('panel').onclick=()=>$('panel').classList.remove('show');
function sfx(txt){ const e=$('sfx'); e.textContent=txt; e.style.left=(10+Math.random()*50)+'%'; e.style.top=(10+Math.random()*40)+'%'; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); $('view').classList.remove('shake'); void $('view').offsetWidth; $('view').classList.add('shake'); }
const ART = ['room','hall','toilet','closet','face','rei'];
ART.forEach(n=>{ const i=new Image(); i.src='art/'+n+'.jpg'; });
let panelT;
function panel(name, ms=2600){
  const p=$('panel'), img=p.querySelector('img');
  img.src='art/'+name+'.jpg'; p.classList.remove('show'); void p.offsetWidth; p.classList.add('show');
  $('stage').classList.remove('shake'); void $('stage').offsetWidth; $('stage').classList.add('shake');
  clearTimeout(panelT); panelT=setTimeout(()=>p.classList.remove('show'), ms);
}
function fade(id,v){ $(id).style.transition='opacity 1s'; $(id).setAttribute('opacity',v); }
function tick(n=1,d=0){
  S.t+=n; S.dread=Math.max(0,S.dread+d); worldTick(); hud(); haunt();
  if (S.over) return;
  if (S.dread>=100) return end('fled');
  if (S.t>=END) return end(S.night===1 ? (S.flags.named?'dawn_good':'dawn') : 'n2_dawn');
}

/* ---------- Haunting events ---------- */
const kandaEvents = [
  ()=>{hl('The tap in the toilet runs by itself, then stops.','ghost','ジャー'); fade('tlight',.9); play('tap_water'); sfx('ジャー'); setTimeout(()=>fade('tlight',0),2500);},
  ()=>{hl('Something shifts inside the closet. A slow scrape, like knees on wood.','ghost','ズズ…'); play('scrape'); sfx('ズズ…');},
  ()=>{hl('The bulb flickers. For one frame, the room has two shadows.','ghost'); play('static',0.4);},
  ()=>{hl('Your phone buzzes. A text from the producer: <i>"Anything yet? We need an orb by Monday lol"</i>','dim'); play('phone_buzz');},
  ()=>{hl('A dry cough, right behind your ear. Nobody is there.','ghost','ゴホ'); play('cough'); sfx('ゴホ');},
  ()=>{hl('The kotatsu heater clicks on. It is not plugged in.','ghost'); play('knock',0.35);},
];
const reiEvents = [
  ()=>{hl('Two soft knocks from the wall to Room 204. Then nothing.','ghost','コン コン'); play('knock_reply',0.7); sfx('コン コン');},
  ()=>{hl('Someone is breathing on the other side of the wall. Slowly. Waiting.','ghost'); play('whisper',0.7);},
  ()=>{hl('Your phone buzzes: <i>"Agent says 204 has been empty since 2019. Knock on the walls, it\'ll look great."</i>','dim'); play('phone_buzz');},
  ()=>{hl('Long hair is caught in the tatami weave. Yours is short.','ghost'); play('scrape',0.5);},
  ()=>{hl('A woman\'s voice through the wall, too quiet to make out. It sounds like a question.','ghost','…？'); play('whisper'); sfx('…？');},
];
function haunt(){
  if (S.over) return;
  RD.grp = 'Meanwhile…'; try { hauntInner(); } finally { RD.grp = ''; }
}
function hauntInner(){
  const chance = .14 + S.dread/300;
  if (Math.random() < chance) {
    let pool = S.night===1 ? kandaEvents : reiEvents;
    if (S.night===2 && !S.kandaFree && Math.random()<.4) pool = kandaEvents;
    // Kanda's hauntings are weaker when he is far away in the flat
    const far = pool===kandaEvents && S.kz && S.kz!==S.zone && !(ADJ[S.zone]||[]).includes(S.kz);
    pool[Math.floor(Math.random()*pool.length)](); S.dread += far ? 1 : 3; hud();
  }
  if (S.night===1 && S.dread>55 && !S.flags.eye) { S.flags.eye=1; fade('eye',1); if (S.zone==='main') hl('There is an eye in the gap between the closet doors.','ghost','ジッ','closet'); else hl('From the main room, the closet doors slide open a finger\'s width. You can feel something looking out.','ghost','ジッ'); play('sting'); sfx('ジッ'); }
  if (S.night===2 && S.t>=12 && !S.flags.one) { S.flags.one=1; hl('01:00. Two knocks from 204, exactly on the hour. Then a long, expectant silence.','ghost','コン コン'); play('knock_reply'); sfx('コン コン'); }
}

/* ---------- Night 1 actions ---------- */
const night1 = {
  camera(){ toggleCam(()=>{
    if (S.clues.has('letter')){ fade('orb',.7); fade('figure',.9); strip('cam_figure'); play('static'); play('reveal',0.9,0.2); sfx('……'); S.clues.add('orb'); S.clues.add('figure'); return 8; }
    if (S.clues.size>=1){ fade('orb',.7); strip('cam_orb'); S.clues.add('orb'); return 4; }
    strip('cam_plain'); return 4; }); },
  window(){
    if (S.dread>40 && !S.flags.face){ S.flags.face=1; fade('winface',1); strip('win_face'); play('sting'); sfx('ヒッ'); setTimeout(()=>fade('winface',0),1800); return tick(1,10); }
    strip('win_plain'); play('train'); tick(1,-3);
  },
  closet(){
    play('slide_door');
    if (!S.clues.has('futon_old')){ S.clues.add('futon_old'); strip('closet_futon'); return tick(1,6); }
    if (S.flags.eye){ strip('closet_dent'); play('sting',1,0.5); sfx('バン'); return tick(1,12); }
    strip('closet_fresh'); tick(1,5);
  },
  kotatsu(){
    if (!S.clues.has('letter')){ S.clues.add('letter'); strip('kot_letter'); return tick(1,5); }
    if (!S.clues.has('notice')){ S.clues.add('notice'); strip('kot_notice'); play('sting',0.6); sfx('ゾク'); return tick(1,10); }
    strip('kot_reread'); tick(1,-2);
  },
  toilet(){
    if (!S.clues.has('notice')){ strip('toilet_cold'); return tick(1,4); }
    play('creak'); strip('toilet_open'); sfx('ギィ');
    const opts = [
      ['Say his name: "Kanda-san."',()=>{ S.flags.named=1; play('release',0.5); strip('toilet_name'); tick(1,-25); render(); }],
      ['Film it for the show',()=>{ play('static'); play('reveal',1,0.3); strip('toilet_film'); sfx('ギャア'); tick(1,30); render(); }],
      ['Shut the door and back away',()=>{ play('knock',0.8,0.4); strip('toilet_shut'); tick(1,10); render(); }],
    ];
    if (S.flags.named) opts.unshift(['Read him the postcard',()=>end('good')]);
    choices(opts); return 'hold';
  },
  futon(){ sleep('sleepwalk'); }
};

/* ---------- Night 2 actions ---------- */
const night2 = {
  camera(){ toggleCam(()=>{
    if (S.clues.has('notebook')){ fade('figure2',.9); strip('cam_rei'); play('static'); play('reveal',0.8,0.2); sfx('……'); S.clues.add('rei_seen'); return 8; }
    if (!S.kandaFree){ fade('figure',.6); strip('cam_kanda2'); play('static',0.6); return 6; }
    strip('cam_hand'); S.clues.add('hand'); return 4; }); },
  window(){
    if (S.dread>40 && !S.flags.lean){ S.flags.lean=1; strip('win_lean'); play('sting'); sfx('ヒッ'); return tick(1,10); }
    strip('win_glow'); play('train'); S.clues.add('light'); tick(1,-2);
  },
  closet(){
    play('slide_door');
    if (!S.clues.has('hole')){ S.clues.add('hole'); strip('closet_hole'); return tick(1,6); }
    if (S.clues.has('notebook') && !S.clues.has('note')){ S.clues.add('note'); strip('closet_note'); play('whisper',0.6); sfx('ゾク'); return tick(1,8); }
    if (S.dread>55 || (S.t>=12 && S.rz==='closet')){ strip('closet_eye2'); play('sting'); play('pound',0.7,0.4); sfx('ジッ'); return tick(1,14); }
    strip('closet_breath'); tick(1,5);
  },
  kotatsu(){
    if (!S.clues.has('notebook')){ S.clues.add('notebook'); strip('kot_notebook'); return tick(1,5); }
    if (!S.clues.has('ledger')){ S.clues.add('ledger'); strip('kot_ledger'); play('sting',0.5); return tick(1,8); }
    strip('kot_reflect'); tick(1,-2);
  },
  toilet(){
    if (S.kandaFree){ strip('toilet_free'); return tick(1,-4); }
    play('tap_water'); strip('toilet_tap'); sfx('ジャー'); tick(1,6);
  },
  futon(){ sleep('sleepwalk2'); },
  wall(){
    const knock = n => {
      $('actions').innerHTML='';
      for (let i=0;i<n;i++) play('knock',1,i*0.32);
      const kw=`You knock ${['','once','twice','three times'][n]}.`;
      setTimeout(()=>{
        if (S.over) return;
        if (S.t<12){ strip('knock_none',[kw, S.clues.has('notebook') ? 'Nothing. The notebook said one o\'clock.' : 'Nothing answers.']); tick(1,3); return render(); }
        if (n===2 && S.clues.has('notebook')){ S.flags.answered=1; play('knock_reply'); strip('knock_yes',[kw]); sfx('コン コン'); tick(1,-15); return render(); }
        play('pound'); play('sting',0.8,0.3); strip('knock_wrong',[kw]); sfx('ドン'); tick(1,16); render();
      }, n*320+300);
    };
    const opts = [['Knock once',()=>knock(1)],['Knock twice',()=>knock(2)],['Knock three times',()=>knock(3)],
      ['Press your ear to it',()=>{ play('whisper'); strip(S.t>=12 ? 'ear_late' : 'ear_early'); tick(1,6); render(); }]];
    if (S.flags.answered && S.clues.has('note')) opts.unshift(['Tell her the truth about Kanda',()=>end(S.kandaFree?'n2_good':'n2_reunion')]);
    opts.push(['Step back',()=>render()]);
    choices(opts); return 'hold';
  }
};

/* ---------- Shared helpers ---------- */
function toggleCam(onReveal){
  S.cam = !S.cam; $('cam').classList.toggle('on',S.cam); $('stage').classList.toggle('camfx',S.cam);
  if (S.cam){ play('cam_on'); tick(1, onReveal()); }
  else { play('cam_off'); ['orb','figure','figure2'].forEach(id=>fade(id,0)); strip('cam_off'); tick(1,0); }
}
function sleep(ending){
  if (S.dread>50){ log('You lie down. You close your eyes for a second.'); setTimeout(()=>end(ending),900); return; }
  strip('futon_rest'); play('slide_door',0.5); tick(3,-8);
}
// Scene choices (inside a drawer, at the toilet door...) are full-width rows with their full wording.
function choices(opts){
  const a=$('actions'); a.innerHTML=''; $('moves').innerHTML='';
  const g=document.createElement('div'); g.className='grp'; const r=document.createElement('div'); r.className='rows'; g.appendChild(r); a.appendChild(g);
  opts.forEach(([t,f,c])=>r.appendChild(mkBtn('row'+(c?' '+c:''), icon(c==='go'?'go':iconFor(t)), t, f)));
}
function mkBtn(cls, ic, t, f, full){
  const b=document.createElement('button'); b.className=cls; b.innerHTML=ic+`<span>${esc(t)}</span>`; b.onclick=f;
  if (full){ b.dataset.full=full; b.setAttribute('aria-label', full); b.title=full; }
  return b;
}
const acts = () => S.night===1 ? night1 : night2;
// render() lives in world.js, which knows about zones and items.

/* ---------- Endings ---------- */
const endings = {
  good:['<b>成仏</b> Released','You kneel on the tiles and read the postcard out loud, all of it, twice. Somewhere a kettle clicks off. When dawn comes the bathroom is just a bathroom.<br><br>On Monday the footage shows nothing at all. The producer is furious, and books you for one more night.','release',true],
  dawn_good:['<b>夜明け</b> Dawn','You said his name, and the night got quieter. But you never read him the postcard. At 05:00 the tap runs once, very softly, like a sigh. The producer wants a second night.','train',true],
  dawn:['<b>夜明け</b> Survived','The sky goes grey over Osaka. You made it. You have twenty minutes of footage, mostly of a closet door. When you play it back, someone is coughing in every clip. The producer wants a second night.','train',true],
  fled:['<b>逃走</b> Fled','You grab your shoes and run down the stairs in your socks. The agent keeps the deposit. Weeks later the listing goes back up, ¥8,000 cheaper. <i>Disclosure: none.</i>','bad_end',false],
  sleepwalk:['<b>夢遊</b> Sleepwalk','You wake up standing. Cold tiles under your feet. The toilet light is on. In the mirror, over your shoulder, an old man is smiling with relief, because finally, someone has come to find him.<br><br>The camera keeps recording until the battery dies.','bad_end',false],
  n2_good:['<b>二回</b> Two Knocks','You press your palm to the plaster and tell her: Kanda-san did not stop. He died, and he kept knocking for you until he could not. You read her his last line. <i>"I will keep knocking so she is not alone."</i><br><br>A long silence. Then two knocks, very gently, not from the wall but from the empty room around you, as if two people were standing side by side. At dawn, 204\'s window is dark for the first time in years.','release',false],
  n2_reunion:['<b>再会</b> Reunion','You tell her Kanda-san died alone in the toilet, still waiting for her answer. The knocking stops. Then the tap in the toilet starts to run, and under it you hear an old man laugh, and a young woman say his name.<br><br>They have found each other. They do not seem to need you any more. You still never said his name, and at dawn the tap is running, softly, for two.','release',false],
  n2_dawn:['<b>夜明け</b> Still Here','05:00. You never gave her the answer. As the sky goes grey, two knocks come from 204, patient, exactly the way they have come every night since 2019. They will come again tomorrow.','train',false],
  delivered:['<b>届いた</b> Delivered','The incense burns straight up in the little tiled room. You read him the postcard, then Michiko\'s letter, the one that arrived two weeks too late. <i>\"I want to come for New Year. Is that all right? Please write back.\"</i><br><br>For a long moment nothing happens. Then the tap gives one long sigh and stops. At dawn you find the slippers in the genkan turned around, facing into the flat, as if someone had finally come home. The producer is furious, and books you for one more night.','release',true],
  sealed:['<b>封印</b> Sealed','You pour the second line of salt. The breathing behind the toilet door turns into knocking, slow at first, then it does not stop. The footage is incredible. The show airs it twice.<br><br>The agent re-lists Room 203 at full price. Every tenant since has moved out within a month, and none of them will say why they never use the toilet.','bad_end',false],
  nextdoor:['<b>隣</b> Next Door','The board cracks like thin ice. Cold air pours through from 204\'s balcony, smelling of the same camphor. Her window is lit. Behind the glass, a young woman bows, and slides it open for you.<br><br><i>\"Please come in. I have been knocking for so long.\"</i><br><br>To be continued in Night 3.','release',false],
  sleepwalk2:['<b>夢遊</b> One O\'Clock','You wake up with your knuckles bleeding, knocking on the wall to 204. Two knocks. Two knocks. Two knocks. Something knocks back, but not from the wall. From inside the closet, behind you.<br><br>The camera keeps recording until the battery dies.','bad_end',false],
};
function end(k){
  if (S.over) return; S.over=true; clearTimeout(A.beat);
  const [h,b,snd,next] = endings[k]; play(snd);
  const art = {delivered:'room',sealed:'toilet',nextdoor:'rei',fled:'hall',sleepwalk:'face',sleepwalk2:'face',n2_good:'rei',n2_reunion:'rei',n2_dawn:'rei',good:'room',dawn_good:'room',dawn:'room'}[k];
  if (k==='good' || k==='delivered') PROG = {...PROG,kandaFree:true,night2:true};
  else if (next) PROG = {...PROG,kandaFree:false,night2:true};
  const btns = next
    ? `<button id="toN2" class="red">Continue to Night 2</button> <button id="again">Replay Night 1</button>`
    : `<button id="again">${S.night===2?'Replay Night 2':'Play again'}</button>${S.night===2?' <button id="toN1">Back to Night 1</button>':''}`;
  const show = () => {
  $('card').innerHTML = `${art?`<img class="cardart" src="art/${art}.jpg" alt="">`:''}<h2>${h}</h2><p>${b}</p><p class="dim">Night ${S.night} · Clues found: ${S.clues.size} · Time: ${clock()}</p>${btns}`;
  $('overlay').classList.remove('hidden');
  if ($('toN2')) $('toN2').onclick=()=>intro(2);
  if ($('toN1')) $('toN1').onclick=()=>intro(1);
  $('again').onclick=()=>intro(S.night);
  };
  $('actions').innerHTML=''; inv();
  if (RD.q.length){ RD.after = show; flushSoon(); } else show();
}

/* ---------- Intro and start ---------- */
const NOTE = `<p class="notes">Fictional story. Inspired by the real experiences of comedian Matsubara Tanishi, who lived in stigmatized properties for a TV segment, caught an "orb" on camera, and lived in an Osaka flat where a former tenant died in the toilet. Names and events here are invented. Sound on: turn your volume up, or use headphones. On iPhone, sound plays even in Silent mode.</p>`;
function intro(n){
  const card = n===1
    ? `<img class="cardart" src="art/hall.jpg" alt="An apartment corridor at dusk"><h2>JIKU BUKKEN <b>事故物件</b></h2><p class="sub">Room 203, Osaka</p><p>You are a struggling comedian in Osaka. A late-night variety show will pay you to spend one night alone in a stigmatized flat, with a camera running. Rent here is half the market rate. The listing says only: <i>"Disclosure: previous tenant deceased."</i></p><p>Survive until 05:00. Every action takes 10 minutes. Watch your dread. The camera sees what you do not.</p><button id="start">Enter the flat</button>${saved().night2?' <button id="skip">Go to Night 2</button>':''}${NOTE}`
    : `<img class="cardart" src="art/rei.jpg" alt="A woman kneels at the wall, seen through a hole"><h2>NIGHT 2 <b>隣室</b></h2><p>Saturday. The producer wants more. <i>"Same flat, one more night. This time, knock on the walls."</i></p><p>The agent mentions, too casually, that Room 204 next door has been vacant since 2019. ${saved().kandaFree?'Room 203 feels lighter since you read Kanda-san his postcard. Lighter, but not empty.':'Kanda-san is still here. You can hear the tap before you open the door.'}</p><p>Survive until 05:00. Listen to the wall.</p><button id="start">Enter the flat</button>${NOTE}`;
  $('card').innerHTML = card; $('overlay').classList.remove('hidden');
  $('start').onclick = () => showPlan(n, () => begin(n));
  if ($('skip')) $('skip').onclick = () => intro(2);
}
function begin(n){
  unlockAudio();
  try { if (window.parent !== window) window.parent.postMessage({vaultAudioAction:'close'}, '*'); } catch(e){}
  if (A.buf.creak_1) play('creak',0.9); else A.wantCreak = true;
  S = fresh(n);
  ['orb','figure','figure2','eye','winface','tlight'].forEach(id=>$(id).setAttribute('opacity',0));
  $('cam').classList.remove('on'); $('stage').classList.remove('camfx');
  $('wall').style.display = n===2 ? '' : 'none';
  $('dim').setAttribute('opacity', n===2 ? .18 : 0); $('panel').classList.remove('show');
  $('log').innerHTML=''; $('hint').hidden=true; S.hintText=''; ['hintBtn','dHint'].forEach(id=>{ $(id).classList.remove('new','on'); $(id).setAttribute('aria-pressed','false'); }); $('moves').innerHTML=''; $('overlay').classList.add('hidden');
  clearTimeout(RD.t); RD.q=[]; RD.after=null; showReader(false);
  log(n===1 ? '23:00. The producer leaves. The door clicks shut. The room smells of camphor and bleach.'
            : '23:00. The door clicks shut. The wall to 204 is thinner than you remembered. You can hear it settling, like something leaning on it.');
  scene(); render(); hud();
}
$('map').onclick = () => { if (S && !S.over && $('overlay').classList.contains('hidden')) showPlan(S.night, null); };
$('mute').onclick = () => { initAudio(); setMute(!A.muted); };
setMute(A.muted);
document.querySelectorAll('.hot').forEach(g => {
  const f = () => { if (S && !S.over && $('overlay').classList.contains('hidden')) doAct(g.dataset.k); };
  g.addEventListener('click', f); g.addEventListener('keydown', e => { if (e.key==='Enter') f(); });
});
