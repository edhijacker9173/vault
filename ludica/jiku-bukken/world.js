// Room 203 expansion: five zones, carry items, and a ghost that moves around the flat.
// Loaded after game.js. New scenes use text panels and placeholder drawings until their art is made.

/* ---------- Map of the flat ---------- */
const ZONES = {main:'Main room', toilet:'Toilet', kitchen:'Kitchen', genkan:'Genkan', balcony:'Balcony'};
const PLAYER_ZONES = ['main','kitchen','genkan','balcony'];
const ADJ = {main:['toilet','kitchen','balcony'], toilet:['main'], kitchen:['main','genkan'], genkan:['kitchen'], balcony:['main']};
const GO_LABEL = {main:'Go back to the main room', kitchen:'Go to the kitchen', genkan:'Go to the genkan', balcony:'Step out onto the balcony'};

/* ---------- Items ---------- */
const ITEMS = {
  torch:{name:'torch', jp:'懐中電灯', src:'drawer'},
  incense:{name:'incense and lighter', jp:'線香', src:'drawer'},
  salt:{name:'salt', jp:'塩', src:'cupboard'},
  key:{name:'mailbox key', jp:'鍵', src:'shoes'},
  mletter:{name:"Michiko's letter", jp:'手紙', src:'mailbox'},
};
const MAX_CARRY = 3;
const has = it => S.inv.includes(it);
function take(it){
  if (has(it)) return;
  if (S.inv.length >= MAX_CARRY){ tp(['Your hands are full.', 'You can carry three things. Drop something first: tap an item in your bag.'], '', 'dim'); return; }
  S.inv.push(it); S.loc[it] = 'inv'; play('slide_door',0.25);
  log(`You take the ${ITEMS[it].name}.`, 'dim'); inv();
}
function drop(it){
  S.inv = S.inv.filter(x=>x!==it); S.loc[it] = S.zone;
  log(`You put the ${ITEMS[it].name} down in the ${ZONES[S.zone].toLowerCase()}.`, 'dim'); inv(); render();
}
function useUp(it){ S.inv = S.inv.filter(x=>x!==it); S.loc[it] = 'gone'; inv(); }
function inv(){
  const box = $('inv'); if (!box) return;
  if (!S || S.over){ box.innerHTML=''; return; }
  const slots = [];
  for (let i=0;i<MAX_CARRY;i++){
    const it = S.inv[i];
    if (!it){ slots.push(`<span class="slot empty">empty</span>`); continue; }
    const n = it==='torch' ? ` (${S.torch})` : it==='salt' ? ` (${S.salt.left})` : it==='incense' ? ` (${S.incenseLeft})` : '';
    slots.push(`<button class="slot" data-it="${it}">${icon({torch:"torch",incense:"incense",salt:"salt",key:"key",mletter:"read"}[it])}<b>${ITEMS[it].jp}</b> ${ITEMS[it].name}${n}</button>`);
  }
  box.innerHTML = `<span class="bag">Carrying ${S.inv.length}/${MAX_CARRY}</span>${slots.join('')}${S.inv.length?'<span class="invtip">Tap an item to use or drop it.</span>':'<span class="invtip">Things you can carry are in the kitchen and the genkan.</span>'}`;
  box.querySelectorAll('button.slot').forEach(b => b.onclick = () => itemMenu(b.dataset.it));
}
function itemMenu(it){
  if (!S || S.over) return;
  const o = [];
  if (it==='mletter') o.push(["Read Michiko's letter", ()=>{ readLetter(); render(); }]);
  o.push([`Put the ${ITEMS[it].name} down here`, ()=>drop(it)]);
  o.push(['Back', ()=>render()]);
  choices(o);
}
function readLetter(){
  S.clues.add('mletter_read');
  tp(['The envelope is addressed to Kanda Shigeru. It was forwarded from an old address and stamped twice.',
      'Postmarked two weeks after the police notice says he died. Never opened.',
      '"Father. It has been too long, and I was angry for too long. I want to come for New Year. Is that all right? Please write back. Michiko."'], '', 'ghost');
}

/* ---------- Text-only panels ---------- */
// Each story beat that has its own manga strip, matched by its opening words.
const TP_ART = [
  ['The fridge is empty','fridge_milk'],['The same carton of milk','fridge_fresh'],['The kitchen tap drips in time','sink_warm'],['The kitchen tap drips slowly','sink_cold'],
  ['The drawer sticks','drawer_open'],['Under the sink: a bag','cupboard_salt'],["A pair of old man's slippers",'shoes_slippers'],['Inside the left slipper','shoes_key'],
  ['Someone is standing in the corridor','peep_kanda'],['A young woman stands in the corridor','peep_rei'],['The peephole shows','peep_empty'],
  ['Under the junk mail','slot_flyer'],['Years of junk mail','slot_junk'],['A small locked mailbox','mailbox_locked'],['The key turns','mailbox_letter'],
  ['The envelope is addressed','letter_read'],['One old shirt','laundry'],['The air-con unit rattles on its own','aircon_pack'],['A thin board separates','partition_n1'],
  ['You put your shoulder','partition_push'],['You pour salt along the foot','salt_wall'],['You pour a line of salt','salt_line'],['You light a stick of incense','incense_light'],
  ['In the torch beam, the brown tape','torch_hole_wet'],['In the torch beam, the inside of the closet','torch_closet'],['You shine the torch under the toilet door','torch_tiles'],
  ['In the torch beam, the partition board','torch_partition'],['You boil water','tea'],['You open the door. The light is on.','toilet_empty'],['"Kanda-san?"','toilet_call'],
  ['In the frame, the closet door is open','cam_rei_closet'],['The bulb dims','here_main'],['A chair scrapes','here_kitchen'],['The old slippers on the shoe rack','here_genkan'],['The shirt on the laundry pole','here_balcony'],
];
function tpArt(caps){
  if (caps[0]==='You pour a line of salt across the toilet door.' && /^From inside/.test(caps[1]||'')) return 'salt_trap';
  const m = TP_ART.find(([p])=>caps[0].startsWith(p));
  // The salt-line art is drawn in the main room, so use text panels elsewhere.
  if (m && m[1]==='salt_line' && S.zone!=='main') return '';
  return m ? m[1] : '';
}
function tp(caps, k='', c='ghost'){
  log(caps.join(' '), c);
  const id = tpArt(caps);
  if (id){ [0,1,2].forEach(i=>RD.q.push({img:`art/strips/${id}_${i+1}.jpg`, cap:caps[i]||'', k:i===0?k:'', id, grp:RD.grp})); return flushSoon(); }
  caps.forEach((cap,i)=>RD.q.push({txt:true, plain:!(k && i===0), cap, k:i===0?k:'', dim:c==='dim', grp:RD.grp}));
  flushSoon();
}

/* ---------- The moving ghost ---------- */
const kandaActive = () => S.night===1 || !S.kandaFree;
const saltOn = z => (S.salt.zones[z]||-1) > S.t;
function path(from, to){
  // Breadth-first search that will not cross into or out of a salted zone.
  if (from===to) return [from];
  const prev = {[from]:null}, q=[from];
  while (q.length){
    const z=q.shift();
    if (saltOn(z) && z!==from) continue;
    for (const n of ADJ[z]){
      if (n in prev) continue;
      if (saltOn(n) || saltOn(z)) continue;
      prev[n]=z; q.push(n);
      if (n===to){ const p=[n]; let c=z; while(c!==null){ p.unshift(c); c=prev[c]; } return p; }
    }
  }
  return null;
}
function kandaTarget(){
  if (S.incense && S.incense.until > S.t) return S.incense.zone;
  if (S.flags.named) return 'toilet';
  return S.dread >= 65 ? S.zone : 'toilet';
}
const HERE = {
  main:['The bulb dims.','Someone is standing behind the kotatsu, where the light does not reach.',''],
  kitchen:['A chair scrapes back from the little table.','Nobody pulled it.','The room smells of camphor.'],
  genkan:['The old slippers on the shoe rack have turned around.','They are pointing at you now.',''],
  balcony:['The shirt on the laundry pole is moving against the wind.','Someone is wearing it.',''],
};
const HINT = {
  toilet:'Behind the toilet door, something shifts on the tiles. A dry cough.',
  main:'Footsteps on the tatami in the next room. Slow, shuffling.',
  kitchen:'A cupboard door clicks shut in the kitchen.',
  genkan:'The mail slot flaps once, though nothing comes through.',
  balcony:'Something taps the window glass from the balcony side.',
};
function moveKanda(){
  if (!kandaActive() || !S.kz) return;
  const tgt = kandaTarget();
  const chasing = tgt===S.zone && !(S.incense && S.incense.until > S.t);
  if (S.kz!==tgt && Math.random() < (chasing ? .4 : .65)){
    const p = path(S.kz, tgt);
    if (p && p.length>1){ S.kz = p[1]; if (S.kz!==S.zone && ADJ[S.zone].includes(S.kz)) play('scrape',0.35); }
  }
}
function presence(){
  if (!kandaActive() || !S.kz) return;
  RD.grp = S.kz===S.zone && !S.kHere ? 'He is here' : 'Meanwhile…';
  try { presenceInner(); } finally { RD.grp = ''; }
}
function presenceInner(){
  if (S.kz===S.zone){
    if (!S.kHere){ S.kHere=1; tp(HERE[S.zone], 'ゾク'); play('cough',0.8); S.dread += S.kSeen ? 2 : 4; S.kSeen=1; }
  } else {
    S.kHere=0;
    if (ADJ[S.zone].includes(S.kz) && Math.random()<.25){ tp([HINT[S.kz]], '', 'dim'); }
  }
}
function moveRei(){
  if (S.night!==2) return;
  S.rz = S.zone==='balcony' ? 'partition' : (Math.random()<.5 ? 'wall' : 'closet');
}
function worldTick(){
  if (S.incense && S.incense.until <= S.t){ log('The incense has burned down.', 'dim'); S.incense = null; }
  moveKanda(); moveRei(); presence();
  if (kandaActive() && S.kz && S.kz!==S.zone && !ADJ[S.zone].includes(S.kz)) S.dread = Math.max(0, S.dread-1);
}
function seeKanda(){
  // Called whenever the camera is raised in the main room.
  if (!kandaActive() || !S.kz) return '';
  const vis = {main:1, toilet:1, kitchen:1, balcony:1};
  if (!vis[S.kz]) return 'genkan';
  S.seen = {zone:S.kz, t:S.t};
  return S.kz;
}
const SEEN_TEXT = {
  kitchen:'On the monitor, a thin shape passes the kitchen doorway, very slowly.',
  balcony:'Through the window, on the balcony, an old man stands with his back to the glass.',
  genkan:'Nothing in frame. The genkan is out of shot. Somewhere off-screen, the slippers scuff.',
};

/* ---------- Moving between zones ---------- */
function moveTo(z){
  if (S.over || z===S.zone || !PLAYER_ZONES.includes(z)) return render();
  if (S.cam){ S.cam=false; $('cam').classList.remove('on'); $('stage').classList.remove('camfx'); ['orb','figure','figure2'].forEach(id=>fade(id,0)); }
  S.zone = z; play('creak',0.3); if (z==='balcony') play('wind',0.45,0.3); log(`You go to the ${ZONES[z].toLowerCase()}.`, 'dim');
  showReader(false); scene(); moveRei(); presence(); hud(); render();
}

/* ---------- Scenes for the new zones (painted backgrounds, tap areas match the art) ---------- */
const SCENES = {
  kitchen:{objs:[['fridge','Fridge',50,140,320,560],['sink','Sink',440,330,300,140],['tea','Kettle',770,320,230,150],['drawer','Drawer',340,475,230,75],['cupboard','Cupboard',570,480,370,300]], doors:[['main','Main room',1010,60,300,340],['genkan','Genkan',1060,410,200,380]]},
  genkan:{objs:[['shoes','Shoe rack',130,450,320,320],['peep','Peephole',560,70,300,640],['slot','Mail slot',990,255,190,80],['mailbox','Mailbox',1000,370,190,170]], doors:[['kitchen','Kitchen',300,855,800,75]]},
  balcony:{objs:[['partition','Partition',0,30,200,860],['view','View',220,140,480,280],['laundry','Laundry pole',720,100,250,340],['aircon','Air-con',830,600,340,260]], doors:[['main','Inside',1210,30,190,860]]},
};
function scene(){
  const z = S.zone, box = $('zone');
  if (z==='main'){ box.classList.add('hidden'); box.innerHTML=''; return; }
  const sc = SCENES[z], red = '#b3121b';
  const rect = ([k,l,x,y,w,h], door) => `<g class="hot zhot" data-${door?'go':'k'}="${k}" tabindex="0" role="button" aria-label="${l}">
    <rect class="zr${door?' door':''}${k==='partition'&&S.night===2?' hot204':''}" x="${x}" y="${y}" width="${w}" height="${h}"/>
    <text class="zl" x="${x+w/2}" y="${Math.min(y+h-14, 920)}" text-anchor="middle">${door?'→ ':''}${l}</text></g>`;
  box.innerHTML = `<svg viewBox="0 0 1402 935" xmlns="http://www.w3.org/2000/svg" aria-label="${ZONES[z]}">
    <image href="art/${z}.jpg" x="0" y="0" width="1402" height="935" preserveAspectRatio="xMidYMid slice"/>
    ${S.night===2?'<rect width="1402" height="935" fill="#000" opacity=".18"/>':''}
    ${sc.objs.map(o=>rect(o,false)).join('')}${sc.doors.map(o=>rect(o,true)).join('')}
    ${S.salt.zones[z]>S.t?`<text x="701" y="60" text-anchor="middle" class="zsmall">A line of salt across the doorway</text>`:''}
    ${S.incense && S.incense.zone===z && S.incense.until>S.t?`<text x="701" y="${S.salt.zones[z]>S.t?100:60}" text-anchor="middle" class="zsmall" fill="${red}">Incense is burning here</text>`:''}
  </svg>`;
  box.classList.remove('hidden');
}
$('zone').addEventListener('click', e => {
  const g = e.target.closest('.zhot'); if (!g || !S || S.over || !$('overlay').classList.contains('hidden')) return;
  if (g.dataset.go) moveTo(g.dataset.go); else doAct(g.dataset.k);
});
$('zone').addEventListener('keydown', e => { if (e.key==='Enter'){ const g=e.target.closest('.zhot'); if (g) g.dispatchEvent(new MouseEvent('click',{bubbles:true})); } });

/* ---------- New objects ---------- */
const W = {
  window(){ moveTo('balcony'); return 'hold'; },
  view(){ return acts().window(); },
  fridge(){
    play('fridge',0.8);
    if (S.night===1){ S.clues.add('milk'); tp(['The fridge is empty except for one carton of milk.', 'The expiry date is two years ago, the same month as the police notice.']); return tick(1,4); }
    tp(['The same carton of milk.', 'It is fresh. The date is next week. You did not buy it.'], 'ヒッ'); play('sting',0.6); tick(1,9);
  },
  sink(){
    play('tap_water',0.5);
    const near = kandaActive() && (S.kz==='kitchen' || ADJ.kitchen.includes(S.kz));
    if (near){ tp(['The kitchen tap drips in time with the tap in the toilet.', 'You hold your hand under it. The water is warm, like a hand.'], 'ポタ'); return tick(1,7); }
    tp(['The kitchen tap drips slowly.', 'The water is cold. Somewhere far off, the other tap has gone quiet.'], '', 'dim'); tick(1,1);
  },
  drawer(){
    play('drawer',0.8);
    const left = ['torch','incense'].filter(i=>S.loc[i]==='drawer');
    if (!left.length){ tp(['The drawer is empty now. Rubber bands, a dead battery, a receipt for one bento.'], '', 'dim'); return tick(1,0); }
    tp(['The drawer sticks, then opens.', left.length===2 ? 'Inside: a heavy old torch, and a box of incense with a cheap lighter.' : `Inside: the ${ITEMS[left[0]].name}.`], '', 'dim');
    const o = left.map(i=>[`Carry the ${ITEMS[i].name}`, ()=>{ take(i); W.drawerAgain(); }, 'use']);
    o.push(['Close the drawer', ()=>{ tick(1,0); render(); }]);
    choices(o); return 'hold';
  },
  drawerAgain(){
    const left = ['torch','incense'].filter(i=>S.loc[i]==='drawer');
    const o = left.map(i=>[`Carry the ${ITEMS[i].name}`, ()=>{ take(i); W.drawerAgain(); }, 'use']);
    o.push(['Close the drawer', ()=>{ tick(1,0); render(); }]); choices(o);
  },
  cupboard(){
    const fresh = !S.clues.has('calendar'); S.clues.add('calendar');
    tp(fresh ? ['Under the sink: a bag of coarse salt, and a calendar folded in half.', 'It stopped at a December. The 31st is circled, with one word: "Michiko?"']
             : ['The calendar again. "Michiko?" on the 31st. The question mark has been gone over many times.'], fresh?'ゾク':'', fresh?'ghost':'dim');
    const o = [];
    if (S.loc.salt==='cupboard') o.push(['Carry the salt', ()=>{ take('salt'); W.cupAgain(); }, 'use']);
    o.push(['Close the cupboard', ()=>{ tick(1, fresh?5:0); render(); }]);
    choices(o); return 'hold';
  },
  cupAgain(){ const o=[]; if (S.loc.salt==='cupboard') o.push(['Carry the salt', ()=>{ take('salt'); W.cupAgain(); }, 'use']); o.push(['Close the cupboard', ()=>{ tick(1,5); render(); }]); choices(o); },
  shoes(){
    const first = !S.clues.has('slippers'); S.clues.add('slippers');
    tp(first ? ["A pair of old man's slippers sits on the rack, set neatly side by side, facing the door.", 'As if he meant to go out. As if he was expecting someone.']
             : ['The slippers. Still facing the door.'], '', first?'ghost':'dim');
    const o = [];
    if (S.loc.key==='shoes') o.push(['Feel inside the slippers', ()=>{ tp(['Inside the left slipper, your fingers find a small key on a paper tag: 203 POST.'], '', 'dim'); const p=[['Carry the mailbox key', ()=>{ take('key'); tick(1,2); render(); }, 'use'],['Leave it', ()=>{ tick(1,2); render(); }]]; choices(p); }]);
    o.push(['Step back', ()=>{ tick(1, first?4:0); render(); }]);
    choices(o); return 'hold';
  },
  peep(){
    if (S.t>=15 && !S.flags.peep){ S.flags.peep=1; play('sting');
      if (S.night===1) tp(['Someone is standing in the corridor, very close to the door.', 'An old man, barefoot, holding something flat against his chest. A postcard.', 'When you blink, the corridor is empty.'], 'ヒッ');
      else tp(['A young woman stands in the corridor with her back to you.', 'She is facing the door of 204, waiting to be let in.', 'Her hair moves, though there is no wind.'], 'ヒッ');
      return tick(1,12);
    }
    tp(['The peephole shows the corridor, bent like a fish eye.', 'Empty. The strip light buzzes.'], '', 'dim'); tick(1,2);
  },
  slot(){
    play('flap',0.6);
    if (S.night===2 && !S.clues.has('poster')){ S.clues.add('poster');
      tp(['Under the junk mail, a faded flyer from 2019.', 'MISSING. ISHIDA REI, 24. Last seen in this building.', 'Someone has written on the back in neat, rounded handwriting: "I am still here."'], 'ゾク'); play('sting',0.6); return tick(1,10); }
    if (!S.clues.has('junk')){ S.clues.add('junk'); tp(['Years of junk mail, all addressed to Kanda-sama.', 'Someone kept pushing it through long after he died. Nobody ever came to collect it.']); return tick(1,4); }
    tp(['Pizza menus. A rent demand. Nothing new.'], '', 'dim'); tick(1,0);
  },
  mailbox(){
    if (S.loc.mletter!=='mailbox'){ tp(['The mailbox is empty now.'], '', 'dim'); return tick(1,0); }
    if (!has('key')){ tp(['A small locked mailbox by the door, labelled 203 in faded marker.', 'Something inside slides when you tap it.'], '', 'dim'); return tick(1,1); }
    play('key',0.8); useUp('key');
    tp(['The key turns. Inside is a single envelope, soft with damp.', 'The handwriting is a woman\'s. The return address says: Michiko.'], 'カチ');
    S.clues.add('mletter');
    const o = [['Carry the letter', ()=>{ take('mletter'); tick(1,3); render(); }, 'use'], ['Leave it', ()=>{ tick(1,3); render(); }]];
    choices(o); return 'hold';
  },
  laundry(){
    play('wind',0.6);
    S.clues.add('shirt');
    tp(['One old shirt still hangs on the laundry pole, stiff with years of weather.', 'It is an old man\'s size. The pegs have rusted into the cloth.'], '', 'dim'); tick(1,3);
  },
  aircon(){
    play('static',0.3);
    if (!S.clues.has('numbers')){ S.clues.add('numbers');
      tp(['The air-con unit rattles on its own.', 'Behind it: a crushed cigarette pack with phone numbers on the back, every one crossed out.', 'The last one is labelled "Michiko". It is crossed out too, but more gently.']); return tick(1,6); }
    tp(['The air-con rattles, then stops when you look at it.'], '', 'dim'); tick(1,2);
  },
  partition(){
    if (S.night===1){ tp(['A thin board separates this balcony from 204\'s. A faded sticker says:', '"In an emergency, break this board to escape."', 'On the other side, a dead potted plant. Nothing else.'], '', 'dim'); return tick(1,2); }
    return knockMenu('partition');
  },
};

/* ---------- Knocking (wall in the main room, or the balcony partition) ---------- */
function knockMenu(place){
  const knock = n => {
    $('actions').innerHTML='';
    for (let i=0;i<n;i++) play('knock',1,i*0.32);
    const kw=`You knock ${['','once','twice','three times'][n]}.`;
    setTimeout(()=>{
      if (S.over) return;
      if (S.flags.saltedWall){ tp([kw, 'Nothing. Not tonight. Under the salt, the plaster is cold and dead.'], '', 'dim'); tick(1,3); return render(); }
      if (S.t<12){ strip('knock_none',[kw, S.clues.has('notebook') ? 'Nothing. The notebook said one o\'clock.' : 'Nothing answers.']); tick(1,3); return render(); }
      if (S.rz!==place){ tp([kw, 'Silence on the other side.', place==='wall' ? 'Then, behind you, a soft scrape from inside the closet. She is somewhere else along the wall.' : 'She is not by the balcony. You hear her, faintly, through the wall inside.'], '', 'dim'); tick(1,3); return render(); }
      if (n===2 && S.clues.has('notebook')){ S.flags.answered=1; play('knock_reply'); strip('knock_yes',[kw]); sfx('コン コン'); tick(1,-15); return render(); }
      play('pound'); play('sting',0.8,0.3); strip('knock_wrong',[kw]); sfx('ドン'); tick(1,16); render();
    }, n*320+300);
  };
  const o = [['Knock once',()=>knock(1)],['Knock twice',()=>knock(2)],['Knock three times',()=>knock(3)]];
  if (place==='wall') o.push(['Press your ear to it',()=>{ play('whisper'); strip(S.t>=12 ? 'ear_late' : 'ear_early'); tick(1,6); render(); }]);
  if (place==='partition'){
    o.push(['Break the partition board', ()=>{
      if (S.flags.answered && !S.flags.saltedWall) return end('nextdoor');
      play('pound',0.6); tp(['You put your shoulder to the board.', 'It does not give. Something on the other side is leaning on it, waiting for the right knock first.'], 'ドン'); tick(1,8); render(); }]);
  }
  if (place==='wall' && S.flags.answered && S.clues.has('note') && !S.flags.saltedWall) o.unshift(['Tell her the truth about Kanda',()=>end(S.kandaFree?'n2_good':'n2_reunion')]);
  o.push(['Step back',()=>render()]);
  choices(o); return 'hold';
}
night2.wall = () => knockMenu('wall');

/* ---------- Item uses offered as buttons in each zone ---------- */
function itemUses(){
  const z=S.zone, o=[];
  if (has('salt')){
    if (z==='main') o.push(['Pour salt across the toilet door', ()=>pourSalt('toilet')]);
    o.push([`Pour salt across the ${ZONES[z].toLowerCase()} doorway`, ()=>pourSalt(z)]);
    if (z==='main' && S.night===2 && !S.flags.saltedWall) o.push(['Pour salt along the wall to 204', saltWall]);
  }
  if (has('incense')){
    if (z==='main') o.push(['Light incense in the toilet', ()=>light('toilet')]);
    o.push([`Light incense in the ${ZONES[z].toLowerCase()}`, ()=>light(z)]);
  }
  if (has('torch')){
    if (z==='main') o.push(['Shine the torch into the closet', torchCloset]);
    if (z==='main' && S.clues.has('notice')) o.push(['Shine the torch on the toilet tiles', torchTiles]);
    if (z==='balcony' && S.night===2) o.push(['Shine the torch on the partition board', torchPartition]);
  }
  return o;
}
function spend(kind){
  if (kind==='salt'){ S.salt.left--; if (S.salt.left<=0){ useUp('salt'); log('The salt bag is empty.', 'dim'); } }
  if (kind==='incense'){ S.incenseLeft--; if (S.incenseLeft<=0){ useUp('incense'); log('That was the last stick of incense.', 'dim'); } }
  if (kind==='torch'){ S.torch--; if (S.torch<=0){ useUp('torch'); log('The torch flickers and dies.', 'dim'); } }
  inv();
}
function pourSalt(z){
  spend('salt'); play('salt',0.8);
  if (z==='toilet' && S.night===1 && S.kz==='toilet'){
    if (S.flags.trapped && saltOn('toilet')) return end('sealed');
    S.flags.trapped=1; S.salt.zones.toilet = S.t+3;
    tp(['You pour a line of salt across the toilet door.', 'From inside, very close to the door, someone breathes in sharply.', 'He is in there. He cannot come out now. A second line would make it permanent.'], 'シャッ');
    tick(1,6); return render();
  }
  S.salt.zones[z] = S.t+3;
  tp([`You pour a line of salt across the ${z==='toilet'?'toilet door':ZONES[z].toLowerCase()+' doorway'}.`, 'For half an hour, nothing should cross it.'], 'シャッ', 'dim');
  scene(); tick(1,-3); render();
}
function saltWall(){
  spend('salt'); S.flags.saltedWall=1; play('salt',0.7); play('whisper',0.8); play('sting',0.6,0.4);
  tp(['You pour salt along the foot of the wall to 204.', 'Where it touches the plaster, it hisses.', 'From the other side comes a sound like someone crying with a hand over her mouth. Then nothing at all.'], 'ジュッ');
  tick(1,12); render();
}
function light(z){
  spend('incense'); play('lighter',0.8); play('release',0.3,0.5);
  S.incense = {zone:z, until:S.t+5};
  tp([`You light a stick of incense in the ${ZONES[z].toLowerCase()}.`, 'The smoke goes straight up, then leans, very slightly, as if someone has come to stand near it.'], '', 'dim');
  scene(); tick(1,-8); render();
}
function torchCloset(){
  spend('torch'); play('slide_door');
  if (S.night===2 && !S.clues.has('hole')){ S.clues.add('hole'); strip('closet_hole'); tick(1,4); return render(); }
  if (S.night===2){ tp(['In the torch beam, the brown tape over the hole is wet.', 'Wet from the other side.'], 'ゾク'); tick(1,6); return render(); }
  S.clues.add('scratches');
  tp(['In the torch beam, the inside of the closet door is covered in small marks.', 'Pairs of scratches, low down, at the height of someone sitting. Hundreds of them, always in twos.'], 'ゾク');
  tick(1,6); render();
}
function torchTiles(){
  spend('torch'); play('creak',0.5); S.clues.add('outline');
  tp(['You shine the torch under the toilet door, across the tiles.', 'In the beam, the pale outline has fingers. They are pointing toward the genkan.'], 'ゾク');
  tick(1,6); render();
}
function torchPartition(){
  spend('torch'); S.clues.add('tally');
  tp(['In the torch beam, the partition board is scratched all over on 204\'s side.', 'Small tally marks in pairs. Two, two, two. Hundreds of nights of them.'], 'ゾク');
  tick(1,6); render();
}

/* ---------- Calming down ---------- */
W.tea = () => {
  if (S.teaAt!=null && S.t - S.teaAt < 6){ tp(['The kettle is still warm. You have only just had a cup.', 'You stand by the stove anyway, listening to the flat.'], '', 'dim'); return tick(1,0); }
  S.teaAt = S.t; play('kettle',0.7); play('release',0.25,2.2);
  const near = kandaActive() && (S.kz==='kitchen' || ADJ.kitchen.includes(S.kz));
  tp(['You boil water in the dented kettle and make a cup of green tea.', near ? 'You drink it fast. Someone is close by, but the warmth helps.' : 'You drink it slowly. For ten minutes, the flat is just a cheap flat.'], 'ホッ', 'dim');
  tick(1, near ? -6 : -12);
};

/* ---------- Hints (hidden until you tap the Hint button) ---------- */
function currentHint(){
  const H = [];
  if (S.dread>=70) H.push('Your fear is high. At 100 you run. Make a cup of tea in the kitchen, and stay away from wherever Kanda is.');
  if (S.night===1){
    if (S.flags.named) H.push('He heard you. Open the toilet door again and read him the postcard. That ends the night and opens Night 2.');
    else if (S.flags.called) H.push('You called him back. Open the toilet door again.');
    else if (S.clues.has('notice')) H.push('The police notice says he died in the toilet. Open the toilet door and say his name. If he is not there, call him anyway, or use the camera to see where he is.');
    else if (S.clues.has('letter')) H.push('There is more in the tin box. Search it again.');
    else H.push('Survive until 05:00, or find out who lived here. Start with the tin box under the kotatsu.');
  } else {
    H.push(S.t<12 ? 'Rei is next door. After one o\'clock, knock on the wall to 204 and listen for an answer.' : 'It is after one o\'clock. Knock on the wall to 204. If she is not by the wall, try the partition on the balcony.');
  }
  if (!S.inv.length) H.push('You can carry up to three things. Look in the kitchen drawer and cupboard, and on the shoe rack in the genkan. Carried items add brown action buttons.');
  else if (S.flags.named && S.night===1 && !has('mletter')) H.push('For a better ending, find Michiko\'s letter in the genkan mailbox (the key is in a slipper), light incense in the toilet, then read him both.');
  return H.join('<br><br>');
}
function checkHints(){
  if (S.over) return;
  const t = currentHint();
  if (t !== S.hintText){ S.hintText = t; $('hint').innerHTML = '<b>Hint</b> '+t; if ($('hint').hidden){ $('hintBtn').classList.add('new'); $('dHint').classList.add('new'); } }
}
function toggleHint(){
  const box = $('hint'); box.hidden = !box.hidden;
  ['hintBtn','dHint'].forEach(id=>{ const b=$(id); b.classList.remove('new'); b.setAttribute('aria-pressed', String(!box.hidden)); b.classList.toggle('on', !box.hidden); });
  if (!box.hidden && box.getBoundingClientRect().top > window.innerHeight-120) box.scrollIntoView({behavior:'smooth', block:'center'});
}
$('hintBtn').onclick = toggleHint;
$('dHint').onclick = toggleHint;
$('dMap').onclick = () => $('map').click();
/* ---------- Toilet (Night 1), now depends on where Kanda is ---------- */
night1.toilet = () => {
  if (!S.clues.has('notice')){ strip('toilet_cold'); return tick(1,4); }
  play('creak'); sfx('ギィ');
  const here = S.kz==='toilet';
  if (here) strip('toilet_open');
  else tp(['You open the door. The light is on.', 'The tiles are bare. The outline is gone.', 'He is somewhere else in the flat.'], '', 'dim');
  const opts = [
    ['Say his name: "Kanda-san."',()=>{
      if (!here){ tp(['"Kanda-san?"', 'Nothing. Your voice sounds very small in the tiled room.', 'Then, somewhere in the flat, a slow shuffle. Coming back.'], '', 'dim'); S.kz='toilet'; S.flags.called=1; tick(1,2); return render(); }
      S.flags.named=1; play('release',0.5); strip('toilet_name'); tick(1,-25); render(); }],
    ['Film it for the show',()=>{
      if (!here){ tp(['You film an empty toilet for two minutes.', 'The producer will not be pleased.'], '', 'dim'); tick(1,1); return render(); }
      play('static'); play('reveal',1,0.3); strip('toilet_film'); sfx('ギャア'); tick(1,30); render(); }],
    ['Shut the door and back away',()=>{ play('knock',0.8,0.4); if (here) strip('toilet_shut'); tick(1, here?10:0); render(); }],
  ];
  if (here && S.flags.named) opts.unshift(['Read him the postcard',()=>end('good')]);
  const lit = S.incense && S.incense.zone==='toilet' && S.incense.until>S.t;
  if (here && lit && has('mletter') && S.clues.has('letter')) opts.unshift(["Read him the postcard, then Michiko's letter",()=>end('delivered')]);
  choices(opts); return 'hold';
};

/* ---------- Camera now tracks Kanda ---------- */
night1.camera = () => { toggleCam(()=>{
  const where = seeKanda();
  if (S.clues.has('letter') && (where==='main' || where==='toilet')){ fade('orb',.7); fade('figure',.9); strip('cam_figure'); play('static'); play('reveal',0.9,0.2); sfx('……'); S.clues.add('orb'); S.clues.add('figure'); return 8; }
  if (S.clues.size>=1){ fade('orb',.7); strip('cam_orb'); S.clues.add('orb'); }
  else strip('cam_plain');
  if (SEEN_TEXT[where]) tp([SEEN_TEXT[where], where==='genkan' ? '' : 'You mark it on the floor plan.'].filter(Boolean), '', 'dim');
  return 4; }); };
night2.camera = () => { toggleCam(()=>{
  const where = seeKanda();
  if (S.clues.has('notebook') && S.rz==='wall'){ fade('figure2',.9); strip('cam_rei'); play('static'); play('reveal',0.8,0.2); sfx('……'); S.clues.add('rei_seen'); return 8; }
  if (S.clues.has('notebook') && S.rz==='closet'){ tp(['In the frame, the closet door is open a hand\'s width.', 'Long black hair spills out of the gap and along the tatami.', 'Off-camera, the door is shut.'], '……'); play('static'); S.clues.add('rei_seen'); return 8; }
  if (kandaActive() && (where==='main' || where==='toilet')){ fade('figure',.6); strip('cam_kanda2'); play('static',0.6); return 6; }
  if (SEEN_TEXT[where] && kandaActive()) tp([SEEN_TEXT[where]], '', 'dim');
  strip('cam_hand'); S.clues.add('hand'); return 4; }); };

/* ---------- Buttons for the current zone ---------- */
const MAIN_KEYS = ['camera','closet','kotatsu','toilet','futon','wall'];
function doAct(k){
  if (!S || S.over) return;
  S.tried.add(S.zone+':'+k);
  const fn = MAIN_KEYS.includes(k) ? acts()[k] : W[k];
  if (fn && fn()!=='hold') render();
}
function render(){
  if (S.over) return;
  checkHints();
  const z = S.zone, L = [];
  // [key, short label, full label, icon]. The short label shows on the tile; the full one is for screen readers.
  if (z==='main'){ L.push(['camera',S.cam?'Lower camera':'Camera',S.cam?'Lower camera':'Look through camera','camera'],['closet','Closet','Open closet','closet'],['kotatsu','Tin box','Search tin box','box'],['toilet','Toilet','Toilet door','toilet'],['futon','Futon','Lie on futon','moon']); if (S.night===2) L.splice(1,0,['wall','Wall to 204','Wall to 204','wall']); }
  if (z==='kitchen') L.push(['fridge','Fridge','Open the fridge','fridge'],['sink','Sink','Check the sink','water'],['drawer','Drawer','Open the drawer','drawer'],['cupboard','Cupboard','Cupboard under the sink','drawer'],['tea','Tea','Make a cup of tea','cup']);
  if (z==='genkan') L.push(['shoes','Shoe rack','Shoe rack','shoes'],['peep','Peephole','Look through the peephole','eye'],['slot','Mail slot','Check the mail slot','mail'],['mailbox','Mailbox','Mailbox','mail']);
  if (z==='balcony') L.push(['view','Osaka view','Look out over Osaka','city'],['laundry','Laundry','Laundry pole','shirt'],['aircon','Air-con','Air-con unit','wind'],['partition','Partition','Partition board to 204','wall']);
  const a=$('actions'); a.innerHTML='';
  const grp=(title, cls)=>{ const g=document.createElement('div'); g.className='grp'; g.innerHTML=`<h4>${title}</h4>`; const box=document.createElement('div'); box.className=cls; g.appendChild(box); a.appendChild(g); return box; };
  const look=grp('Look around','tiles');
  L.forEach(([k,t,full,ic])=>{ const b=mkBtn('tile', icon(ic), t, ()=>doAct(k), full); b.dataset.k=k; if (!S.tried.has(z+':'+k)) b.insertAdjacentHTML('beforeend','<i class="new" title="Not tried yet"></i>'); look.appendChild(b); });
  const use=[...itemUses().map(([t,f])=>[t,f]), ...Object.keys(ITEMS).filter(i=>S.loc[i]===z).map(i=>[`Carry the ${ITEMS[i].name}`, ()=>{ take(i); render(); }])];
  if (use.length){ const u=grp('Use','rows'); use.forEach(([t,f])=>u.appendChild(mkBtn('row use', icon(iconFor(t)), t, f))); }
  const m=$('moves'); m.innerHTML='';
  ADJ[z].filter(n=>PLAYER_ZONES.includes(n)).forEach(n=>{ const b=mkBtn('chip', icon('go'), ZONES[n], ()=>moveTo(n), GO_LABEL[n]); b.dataset.go=n; m.appendChild(b); });
  if (z==='genkan') m.appendChild(mkBtn('chip red', icon('leave'), 'Leave', ()=>end('fled'), 'Open the front door and leave'));
  inv();
}
intro(1);
