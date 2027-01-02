(()=>{
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SP={
one:{p:['Your card']},
three:{p:['Past','Present','Future']},
celtic:{p:['1. Present','2. Challenge','3. Foundation','4. Recent past','5. Crown / goal','6. Near future','7. Yourself','8. Environment','9. Hopes & fears','10. Outcome'],d:['The heart of the matter.','What crosses or blocks you.','The root of the situation.','What is passing away.','What you aim for.','What is coming soon.','Your stance in this.','Outside influences.','Your inner hopes and fears.','Where this is heading.']}
};
let deck,reversed=false,gallery=false;
const table=$('#table'),panel=$('#panel');
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
async function init(){
 const idx=await(await fetch('decks/index.json')).json();
 idx.decks.forEach(d=>$('#deck').add(new Option(d.name,d.path)));
 $('#deck').onchange=load;$('#spread').onchange=()=>{gallery=false;$('#gallery').classList.remove('on');deal()};
 $('#shuffle').onclick=()=>{gallery=false;$('#gallery').classList.remove('on');deal()};
 $('#rev').onclick=e=>{reversed=!reversed;e.target.textContent='Reversed: '+(reversed?'On':'Off');deal()};
 $('#all').onclick=()=>document.querySelectorAll('.card').forEach((c,i)=>setTimeout(()=>c.classList.add('flipped'),i*150));
 $('#gallery').onclick=e=>{gallery=!gallery;e.target.classList.toggle('on',gallery);deal()};
 document.addEventListener('keydown',e=>{if(e.key==='Escape')panel.classList.remove('show')});
 await load();
}
async function load(){
 const path=$('#deck').value;
 deck=await(await fetch(path)).json();
 deck.base=path.replace(/[^/]*$/,'');
 $('#deck-desc').textContent=deck.description||'';
 deal();
}
function cardEl(c,isRev,label,cls,pre,onOpen){
 const slot=document.createElement('div');slot.className='slot '+(cls||'');
 const el=document.createElement('div');el.className='card'+(pre?' flipped':'');el.tabIndex=0;el.setAttribute('role','button');
 el.setAttribute('aria-label',pre?c.name:'Face-down card, '+label);
 el.innerHTML=`<div class="inner"><div class="face back" style="background-image:url('${esc(deck.base+deck.back)}')"></div><div class="face front${isRev?' rev':''}"><div class="sym">${esc(c.symbol)}</div><img class="art" alt="" src="${esc(deck.base+c.image)}"><div class="num">${esc(c.number)}</div><div class="title">${esc(c.name)}</div></div></div>`;
 el.querySelector('img').onerror=e=>e.target.remove();
 const go=()=>{const first=!el.classList.contains('flipped');el.classList.add('flipped');setTimeout(()=>onOpen(c,isRev),first?500:0)};
 el.onclick=go;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}};
 slot.appendChild(el);
 if(label&&!pre){const l=document.createElement('div');l.className='pos';l.textContent=label;slot.appendChild(l)}
 return slot;
}
function deal(){
 panel.classList.remove('show');table.innerHTML='';
 const wrap=document.createElement('div');
 if(gallery){
  wrap.className='gal';
  deck.cards.forEach(c=>wrap.appendChild(cardEl(c,false,'',null,true,(c,r)=>show(c,r,'Gallery'))));
 }else{
  const key=$('#spread').value,sp=SP[key];
  const cards=shuffle([...deck.cards]).slice(0,sp.p.length);
  wrap.className=key==='celtic'?'celtic':'row';
  cards.forEach((c,i)=>{
   const r=reversed&&Math.random()<.5;
   wrap.appendChild(cardEl(c,r,sp.p[i],'c'+(i+1),false,(c,r)=>show(c,r,sp.p[i]+(sp.d?' \u2014 '+sp.d[i]:''))));
  });
 }
 table.appendChild(wrap);
}
function show(c,isRev,where){
 const render=r=>{
  panel.innerHTML=`<div class="where">${esc(where)}</div><h2>${esc(c.number)} \u00b7 ${esc(c.name)}${r?' (Reversed)':''}</h2><div class="kw">${esc(c.keywords)}</div><div class="tabs"><button class="${r?'':'on'}" data-r="0">Upright</button><button class="${r?'on':''}" data-r="1">Reversed</button></div><div class="box">${esc(r?c.reversed:c.upright)}</div><div class="box"><b>Love:</b> ${esc(c.love)}</div><div class="box"><b>Career:</b> ${esc(c.career)}</div><div class="box"><b>Spirit:</b> ${esc(c.spirit)}</div>`;
  panel.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>render(b.dataset.r==='1'));
 };
 render(isRev);panel.classList.add('show');panel.scrollIntoView({behavior:'smooth',block:'nearest'});
}
init().catch(()=>{table.textContent='Could not load decks. Serve this folder over http (for example GitHub Pages).'});
})();
