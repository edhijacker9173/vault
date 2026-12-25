// Manga page layouts. Each strip gets a page template that suits its beat, plus the focus point (percent across) of each panel's art.
// A fourth value moves the last caption to another corner.
// Reading order is left to right, top to bottom, because the text is English.
const MANGA = {
aircon_pack:['splash',30,60,45], cam_figure:['slash',68,60,22], cam_hand:['big2',50,30,30], cam_kanda2:['big2',72,58,40],
cam_off:['splash',48,50,40], cam_orb:['tall',32,51,78], cam_plain:['tall',34,50,66], cam_rei:['big2',23,48,60],
cam_rei_closet:['slash',54,55,20], closet_breath:['reveal',38,40,35], closet_dent:['splash',48,50,47], closet_eye2:['splash',44,47,60],
closet_fresh:['open',50,51,40], closet_futon:['open',38,51,60], closet_hole:['reveal',58,57,56], closet_note:['splash',46,32,56],
cupboard_salt:['splash',42,45,60,'bl'], drawer_open:['tall',37,49,36], ear_early:['reveal',30,50,54], ear_late:['slash',17,64,46],
fridge_fresh:['reveal',60,52,37], fridge_milk:['tall',27,49,48], futon_rest:['reveal',35,47,60], here_balcony:['splash',62,56,45],
here_genkan:['splash',35,28,45], here_kitchen:['reveal',48,50,50], here_main:['inset',50,52,62], incense_light:['slash',47,50,50],
knock_none:['tall',24,34,45], knock_wrong:['reveal',30,25,30], knock_yes:['inset',45,28,63], kot_ledger:['open',52,45,60],
kot_letter:['big2',50,53,45], kot_notebook:['reveal',48,52,38], kot_notice:['open',45,55,40], kot_reflect:['splash',38,43,50],
kot_reread:['open',40,50,45], laundry:['reveal',45,50,68], letter_read:['splash',48,51,60], mailbox_letter:['splash',48,50,56],
mailbox_locked:['open',50,43,50], partition_n1:['open',40,43,42], partition_push:['splash',30,35,50], peep_empty:['big2',38,49,40],
peep_kanda:['big2',45,50,50], peep_rei:['splash',43,50,50], salt_line:['open',42,50,55], salt_trap:['big2',34,49,40],
salt_wall:['reveal',30,52,37], shoes_key:['splash',38,58,56], shoes_slippers:['open',40,49,38], sink_cold:['tall',42,54,42],
sink_warm:['reveal',50,42,56], slot_flyer:['big2',50,50,50], slot_junk:['open',58,51,42], tea:['tall',58,55,40],
toilet_call:['reveal',42,51,49], toilet_cold:['open',52,40,56], toilet_empty:['open',60,50,40], toilet_film:['inset',45,53,54],
toilet_free:['tall',51,45,68], toilet_name:['reveal',42,42,57], toilet_open:['splash',50,57,50], toilet_shut:['reveal',62,55,48],
toilet_tap:['reveal',58,53,22], torch_closet:['reveal',50,50,50], torch_hole_wet:['splash',40,54,50], torch_partition:['tall',24,50,50],
torch_tiles:['big2',40,50,40], win_face:['splash',36,55,48], win_glow:['open',55,48,42], win_lean:['tall',60,47,50], win_plain:['open',50,55,42]
};
// Panel corners in percent of the page. L = landscape page (desktop), P = portrait page (phone). Letters give the caption corner.
const PAGES = {
 reveal:{L:[['tl',0,0,57,0,54,41,0,47],['bl',0,50,53.8,44,50,100,0,100],['br',58.6,0,100,0,100,100,51.6,100]],
         P:[['tl',0,0,56,0,48,37,0,37],['tr',58.5,0,100,0,100,33,51,37],['br',0,39.2,48,39.2,100,35.2,100,100,0,100]]},
 tall:  {L:[['bl',0,0,40,0,47,100,0,100],['tr',41.6,0,100,0,100,50,44.9,44],['br',45.1,47,100,53,100,100,48.6,100]],
         P:[['bl',0,0,46,0,52,64,0,60],['tr',48.5,0,100,0,100,30,51,34],['br',51.2,36.2,100,32.2,100,67.2,54.4,64.2],]},
 splash:{L:[['tl',0,0,60,0,54,37,0,37],['tr',61.6,0,100,0,100,37,55.6,37],['br',0,39.6,100,39.6,100,100,0,100]],
         P:[['tl',0,0,52,0,46,35,0,38],['tr',54.5,0,100,0,100,32,48.6,34.9],['br',0,40.2,100,34.2,100,100,0,100]]},
 open:  {L:[['tl',0,0,100,0,100,50,0,56],['bl',0,59,41,56.6,47,100,0,100],['br',42.6,56.4,100,53,100,100,48.6,100]],
         P:[['tl',0,0,100,0,100,34,0,40],['bl',0,42.2,58,38.7,50,70,0,70],['br',0,72.2,52,72.2,60.4,38.6,100,36.2,100,100,0,100]]},
 slash: {L:[['tl',0,0,33,0,27,100,0,100],['bl',34.6,0,75,0,69,100,28.6,100],['br',76.6,0,100,0,100,100,70.6,100]],
         P:[['tl',0,0,100,0,100,24,0,32],['bl',0,34.2,100,26.2,100,69,0,62],['br',0,64.2,100,71.2,100,100,0,100]]},
 inset: {L:[['bl',3,5,42,3,40,37,3,40],['bl',3,56,38,60,35,95,3,95],['br',0,0,100,0,100,100,0,100]],
         P:[['bl',0,0,54,0,50,30,0,33],['br',56.5,0,100,0,100,30,53,33],['br',0,27,100,24,100,100,0,100]]},
 big2:  {L:[['tl',0,0,29,0,33,60,0,60],['br',30.6,0,100,0,100,54,34.4,60],['br',0,63,33,63,100,56.8,100,100,0,100]],
         P:[['tl',0,0,100,0,100,22,0,28],['br',0,30.2,100,24.2,100,68,0,64],['br',0,66.2,100,70.2,100,100,0,100]]},
 one:   {L:[['br',0,0,100,0,100,100,0,100]],P:[['br',0,0,100,0,100,100,0,100]]},
 two:   {L:[['tl',0,0,52,0,46,100,0,100],['br',53.6,0,100,0,100,100,47.6,100]],P:[['tl',0,0,100,0,100,46,0,52],['br',0,54.4,100,48.4,100,100,0,100]]},
 text3: {L:[['mid',0,0,100,0,100,26,0,36],['mid',0,39,100,29,100,68,0,62],['mid',0,65,100,71,100,100,0,100]],
         P:[['mid',0,0,100,0,100,26,0,36],['mid',0,39,100,29,100,68,0,62],['mid',0,65,100,71,100,100,0,100]]}
};
// On phones the tall page also needs its bottom filled: the last panel wraps under the tall one.
PAGES.tall.P[2] = ['br',0,62.2,52.2,65.8,51.6,36.2,100,32.2,100,100,0,100];

const landscapePage = () => window.matchMedia('(min-width:900px)').matches;

// Split one reader page into blocks: an illustrated strip, or a run of up to three lettered panels.
function mangaBlocks(items){
  const out = [];
  for (let i=0;i<items.length;){
    const it = items[i];
    if (it.id && items[i+2] && items[i+2].id===it.id){ out.push({id:it.id, items:items.slice(i,i+3)}); i+=3; continue; }
    if (it.img){ out.push({items:[it]}); i++; continue; }
    const run=[]; while (i<items.length && !items[i].img && run.length<3) run.push(items[i++]);
    out.push({text:true, items:run});
  }
  return out;
}
function blockSpec(b, land){
  const n = b.items.length;
  if (b.id){ const m = MANGA[b.id] || ['splash',50,50,50], len = i => (b.items[i].cap||'').length; let t = m[0];
    // Long captions need a full-width band, not a small corner panel.
    if (land ? (t==='splash' && len(1)>85) : (t!=='slash' && t!=='big2' && (len(1)>55 || (len(0)>70 && t!=='open')))) t = 'big2';
    return {t, f:m.slice(1), r: land ? 1.5 : b.items.some((it,i)=>(it.cap||'').length > (i===2?110:62)) ? .6 : .72}; }
  if (b.text) return {t: n===3?'text3':n===2?'two':'one', f:[50,50,50], r: n===3 ? (land?1.9:.95) : n===2 ? (land?3.4:1.3) : (land?4.2:2.1)};
  return {t:'one', f:[50], r: land ? 1.6 : 1.1};
}
function mangaPage(b, land, W, start){
  const sp = blockSpec(b, land), H = W/sp.r, el = document.createElement('div');
  el.className = 'mpage'; el.dataset.t = sp.t; el.style.width = W+'px'; el.style.height = H+'px';
  PAGES[sp.t][land?'L':'P'].forEach((c,i)=>{
    const it = b.items[i]; if (!it) return;
    const at = !it.img && !it.k && (it.plain || b.items.length===1) ? 'mid' : (i===2 && b.id && sp.f[3]) || c[0];
    const pts=[]; for (let k=1;k<c.length;k+=2) pts.push([c[k]*W/100, c[k+1]*H/100]);
    const xs=pts.map(p=>p[0]), ys=pts.map(p=>p[1]), x0=Math.min(...xs), y0=Math.min(...ys), w=Math.max(...xs)-x0, h=Math.max(...ys)-y0;
    const loc = pts.map(([x,y])=>[(x-x0).toFixed(1),(y-y0).toFixed(1)]);
    const f = document.createElement('figure');
    const inset = sp.t==='inset' && i<2;
    f.className = 'mp' + (it.img?'':' tp') + (it.dim?' dimp':'') + (inset?' ins':'');
    f.style.cssText = `left:${x0}px;top:${y0}px;width:${w}px;height:${h}px;animation-delay:${(start+i)*0.7}s`;
    const poly = loc.map(p=>p.join(',')).join(' ');
    f.innerHTML = `<div class="pim" style="clip-path:polygon(${loc.map(p=>p[0]+'px '+p[1]+'px').join(',')})">${it.img?`<img src="${it.img}" alt="">`:''}</div>`
      + `<svg class="pol" aria-hidden="true">${inset?`<polygon class="w" points="${poly}"/>`:''}<polygon points="${poly}"/></svg>`
      + (it.k || (it.txt && !it.plain) ? `<span class="k at-${at}">${it.k || (it.dim?'ブーッ':'……')}</span>` : '')
      + (it.cap ? `<figcaption class="cap at-${at}">${it.cap}</figcaption>` : '');
    const im = f.querySelector('img');
    if (im){
      const big = sp.t==='inset' && i===2;
      // Keep the subject in the part of the panel that is actually visible.
      const a = big && land ? .7 : (Math.min(...xs)+Math.max(...xs))/2 === 0 ? .5 : (xs.reduce((s,x)=>s+x,0)/xs.length - x0)/w;
      const aim = () => { const v = (w/h)/((im.naturalWidth/im.naturalHeight)||2.3); if (v>=1){ im.style.objectPosition='50% 40%'; return; } const l=Math.max(0,Math.min(1-v, sp.f[i]/100 - a*v)); im.style.objectPosition=(l/(1-v)*100).toFixed(1)+'% 50%'; };
      aim(); im.addEventListener('load', aim);
    }
    el.appendChild(f);
  });
  return el;
}
// Lay the current reader page out so that it fits beside the controls on desktop, or fills the width on a phone.
function drawManga(p, instant){
  const box = $('rpanels'), land = landscapePage(), blocks = mangaBlocks(p.items);
  box.innerHTML = ''; box.classList.toggle('all', !!instant);
  if (p.grp){ const h=document.createElement('div'); h.className='rhead'; h.textContent=p.grp; box.appendChild(h); }
  const view = $('view'); let W = view.clientWidth - 26;
  if (land){
    const free = view.clientHeight - 26 - 52 - (p.grp?42:0) - (blocks.length-1)*10;
    W = Math.min(W, free / blocks.reduce((s,b)=>s + 1/blockSpec(b,true).r, 0));
  }
  W = Math.max(260, Math.floor(W));
  $('reader').style.width = (W+26)+'px';
  let n = 0;
  blocks.forEach(b=>{ box.appendChild(mangaPage(b, land, W, n)); n += b.items.length; });
}
