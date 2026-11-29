/* =========================================================
   TUTOS ANIMÉS + OBJECTIF EN COURS — partagé par tous les ateliers
   (styles : scripts/tuto.css)

   1) Tuto animé : une suite de diapos, chacune = une phrase très courte + une
      mini-scène qui tourne en boucle, où une souris fantôme fait le geste à
      apprendre. Chaque clic se voit : la flèche s'enfonce, une onde colorée part
      de la pointe et une bulle « Clic ! », « Double-clic ! »… sort de la souris.
      Diapo = {t, say?, scene, steps}. Les étapes ['go',cible], ['click'], ['dbl'],
      ['drag',a,b], ['type',k,'texte'], ['press',touches]… sont jouées par ttStep().
      Une scène est soit le bureau Windows (desk/wins/bin), soit une scène propre à
      l'atelier : scene.type -> TT_SCENES[type](scene) renvoie le HTML (éléments
      repérés par data-k), ou scene.html directement. TT_OPS[nom] ajoute des étapes.
      openTuto({slides, kicker, title, seenKey, cont, go, fallback}) ouvre la popup.

   2) Objectif en cours : halo qui respire (CSS), « pop » à l'apparition et après
      chaque popup (objAttn / objAfterClose), secousse après 9 s sans rien faire.

   Utilise les globales de la page : overlay, modal, openOverlay(), closeOverlay(), store.
   ========================================================= */
const TT_SCENES={};   // scènes propres à un atelier : TT_SCENES.mail=function(sc){ return '<div>…</div>'; }
const TT_OPS={};      // étapes propres à un atelier : TT_OPS.monEtape=async function(a,b,c){ … }
let OBJ_SEL='#bSub .jalon-obj:not(.done):not(.entering), .obj-live:not(.done)';   // ce qui « attire l'œil »

/* Mise en valeur de l'objectif en cours (le halo permanent est en CSS) :
   'attn' = pop quand l'objectif apparaît ou qu'une popup se ferme,
   'nudge' = secousse si l'élève ne clique ni ne tape rien pendant OBJ_IDLE_MS. */
const OBJ_IDLE_MS=9000;
let _objIdleT=null;
function objAttn(kind){
  const el=document.querySelector(OBJ_SEL);
  if(!el || overlay.classList.contains('open')) return;
  const c=kind||'attn';
  el.classList.remove('attn','nudge'); void el.offsetWidth; el.classList.add(c);
  setTimeout(()=>el.classList.remove(c), 1000);
}
function objIdleReset(){
  clearTimeout(_objIdleT);
  _objIdleT=setTimeout(function tick(){ objAttn('nudge'); _objIdleT=setTimeout(tick, OBJ_IDLE_MS); }, OBJ_IDLE_MS);
}
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev, objIdleReset, true));
/* au retour dans le jeu (popup fermée) : l'objectif se signale et le compteur d'inactivité repart */
function objAfterClose(){ setTimeout(()=>objAttn(), 120); objIdleReset(); }

const TT_SAY={
  click:{txt:'Clic !',               c:'#2563eb', b:'L'},
  dbl:  {txt:'Double-clic !',        c:'#ea580c', b:'L'},
  right:{txt:'Clic droit !',         c:'#7c3aed', b:'R'},
  ctrl: {txt:'Ctrl + clic !',        c:'#0d9488', b:'L'},
  hold: {txt:'Maintiens et glisse…', c:'#16a34a', b:'L'},
  drop: {txt:'Lâche !',              c:'#16a34a', b:''}
};
const TT_HOME=[['docs','📁','Documents'],['img','📁','Images'],['mus','📁','Musique']];
const TT_ARROW='<svg class="arrow" viewBox="0 0 22 30" aria-hidden="true"><path d="M2 1.5v22.8l5.6-5.3 3.7 8.6 3.9-1.7-3.7-8.4h7.8z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>';
const TT_STOP={};
let _tt=null;

function ttMouseSvg(b){
  const L=b==='L'?'#fff':'none', R=b==='R'?'#fff':'none';
  return '<svg viewBox="0 0 14 20" width="14" height="20" aria-hidden="true">'
    +'<path d="M7 1.2C3.8 1.2 1.2 3.8 1.2 7v6c0 3.2 2.6 5.8 5.8 5.8s5.8-2.6 5.8-5.8V7c0-3.2-2.6-5.8-5.8-5.8z" fill="none" stroke="#fff" stroke-width="1.6"/>'
    +'<path d="M2 7c0-2.6 2-4.8 4.4-5v5z" fill="'+L+'"/><path d="M7.6 2c2.4.2 4.4 2.4 4.4 5H7.6z" fill="'+R+'"/>'
    +'<path d="M1.4 7.6h11.2M7 1.4v6.2" stroke="#fff" stroke-width="1.3"/></svg>';
}
function ttEl(k){ return _tt && _tt.stage ? _tt.stage.querySelector('[data-k="'+k+'"]') : null; }
function ttEach(a, fn){ (Array.isArray(a)?a:[a]).forEach(k=>{ const e=ttEl(k); if(e) fn(e); }); }
/* pause annulable : rejette dès que la diapo change ou que la popup se ferme */
function ttSleep(ms){
  const tok=_tt&&_tt.tok;
  return new Promise((res,rej)=>setTimeout(()=>{
    if(!tok || tok.dead || !_tt || _tt.tok!==tok || !_tt.stage.isConnected || !overlay.classList.contains('open')) rej(TT_STOP);
    else res();
  }, ms));
}
/* position d'un élément dans le repère de la scène (insensible au zoom d'ouverture de la popup) */
function ttRect(el){
  const S=_tt.stage, r0=S.getBoundingClientRect(), k=(r0.width/S.offsetWidth)||1, r=el.getBoundingClientRect();
  return {x:(r.left-r0.left)/k-S.clientLeft, y:(r.top-r0.top)/k-S.clientTop, w:r.width/k, h:r.height/k};
}
function ttPt(t){
  const S=_tt.stage;
  if(Array.isArray(t)) return {x:t[0]/100*S.clientWidth, y:t[1]/100*S.clientHeight};
  if(t && typeof t==='object') return t;
  const el=ttEl(t); if(!el) return null;
  const tgt=el.classList.contains('tt-it') ? el.querySelector('.ti') : el;
  const r=ttRect(tgt); return {x:r.x+r.w*0.55, y:r.y+r.h*0.62};
}
function ttNameHTML(k, name){
  const i=name.lastIndexOf('.');
  return i>0 ? name.slice(0,i)+'<span class="tt-ext" data-k="'+k+'-ext">'+name.slice(i)+'</span>' : name;
}
function ttItemHTML(it){
  const k=it[0], o=it[3]||{};
  _tt.names[k]=it[2];
  return '<div class="tt-it'+(o.h?' tt-hide':'')+(o.sel?' sel':'')+(k==='bin'?' bin':'')+'" data-k="'+k+'"'
    +(o.at?' style="position:absolute;left:'+o.at[0]+'%;top:'+o.at[1]+'%"':'')+'>'
    +'<span class="ti" data-k="'+k+'-ic">'+it[1]+'</span>'
    +'<span class="tn" data-k="'+k+'-n">'+ttNameHTML(k, it[2])+'</span>'
    +(o.res?'<span class="tt-res">'+o.res+'</span>':'')+'</div>';
}
function ttWinHTML(w){
  const b=w.box||[24,5,72,76], k=w.k;
  const nav=w.nav ? '<div class="tt-nav">'+w.nav.map(r=>{ const o=r[4]||{};
      return '<div class="tt-row'+(o.h?' tt-hide':'')+(o.on?' on':'')+'" data-k="'+r[0]+'" style="padding-left:'+(3+r[3]*10)+'px">'
        +'<span class="chev'+(o.open?' open':'')+'" data-k="'+r[0]+'-chev">'+(o.chev?'▸':'')+'</span><span>'+r[1]+'</span><span>'+r[2]+'</span></div>';
    }).join('')+'</div>' : '';
  return '<div class="tt-win'+(w.h?' tt-hide':'')+(w.max?' max':'')+'" data-k="'+k+'" style="left:'+b[0]+'%;top:'+b[1]+'%;width:'+b[2]+'%;height:'+b[3]+'%">'
    +'<div class="tt-wbar"><span data-k="'+k+'-ic"></span><span class="wt" data-k="'+k+'-t"></span>'
    +'<span class="tt-wb" data-k="'+k+'-min">▁</span><span class="tt-wb" data-k="'+k+'-max">'+(w.max?'❐':'▢')+'</span><span class="tt-wb close" data-k="'+k+'-close">✕</span></div>'
    +(w.tools ? '<div class="tt-tools"><span class="tt-tool" data-k="'+k+'-back">◀</span><span class="tt-tool" data-k="'+k+'-fwd">▶</span><span class="tt-tool" data-k="'+k+'-up">⬆</span>'
      +'<span class="tt-crumbs" data-k="'+k+'-crumbs"></span>'
      +'<span class="tt-search'+(w.search?' focus':'')+'" data-k="'+k+'-search">🔍 <span class="q">'+(w.search||'Rechercher')+'</span></span></div>' : '')
    +'<div class="tt-wmain">'+nav+'<div class="tt-body" data-k="'+k+'-body"></div></div></div>';
}
function ttView(wk, vn){
  const w=_tt.wins[wk], v=w && w.views[vn]; if(!v) return;
  w.cur=vn;
  const ic=ttEl(wk+'-ic'), t=ttEl(wk+'-t'), cr=ttEl(wk+'-crumbs'), body=ttEl(wk+'-body');
  if(ic) ic.textContent=v.ic||'📁';
  if(t) t.textContent=v.t||'';
  if(cr) cr.innerHTML=(v.path||[v.t]).map((p,i)=>(i?'<span class="tt-csep">›</span>':'')+'<span class="tt-cr" data-k="'+wk+'-cr'+i+'">'+p+'</span>').join('');
  if(!body) return;
  body.classList.toggle('flat', !!(v.text||v.calc));
  if(v.text) body.innerHTML='<div class="tt-note">'+v.text+'</div>';
  else if(v.calc) body.innerHTML='<div class="tt-calc"><div class="cd">12 + 30 = 42</div>'+['7','8','9','÷','4','5','6','×','1','2','3','−','0',',','=','+'].map(c=>'<span>'+c+'</span>').join('')+'</div>';
  else body.innerHTML=(v.items||[]).map(ttItemHTML).join('');
}
function ttBuild(sc){
  const S=_tt.stage;
  _tt.names={}; _tt.wins={}; _tt.edit={}; _tt.hover=null;
  if(sc.type || sc.html){   // scène propre à un atelier (messagerie, navigateur, clavier…)
    const inner=sc.html || (TT_SCENES[sc.type] ? TT_SCENES[sc.type](sc) : '');
    S.innerHTML='<div class="tt-world'+(sc.type?' tt-sc-'+sc.type:'')+'">'+inner+'<div class="tt-cur'+(sc.noCur?' tt-hide':'')+'">'+TT_ARROW+'</div></div>';
    _tt.world=S.firstChild; _tt.cur=S.querySelector('.tt-cur');
    const p0=ttPt(sc.cur||[58,48]);
    _tt.cur.style.transitionDuration='0ms'; _tt.cur.style.left=p0.x+'px'; _tt.cur.style.top=p0.y+'px'; _tt.cx=p0.x; _tt.cy=p0.y;
    return;
  }
  const desk=sc.desk==='home' ? TT_HOME : (sc.desk||[]), wins=sc.wins||[];
  S.innerHTML='<div class="tt-world"><div class="tt-desk" data-k="desk">'
    +desk.map(ttItemHTML).join('')+(sc.bin ? ttItemHTML(['bin','🗑️','Corbeille']) : '')+'</div>'
    +wins.map(ttWinHTML).join('')
    +'<div class="tt-bar"><span class="tt-tb start" data-k="start">⊞</span>'
    +wins.map(w=>{ const v=w.views[w.view||Object.keys(w.views)[0]]||{};
        return '<span class="tt-tb'+(w.h?' tt-hide':' on')+'" data-k="tb-'+w.k+'">'+(v.ic||'📁')+' '+(v.t||'')+'</span>'; }).join('')
    +'<span class="tt-clock">10:42</span></div>'
    +'<div class="tt-cur">'+TT_ARROW+'</div></div>';
  _tt.world=S.firstChild; _tt.cur=S.querySelector('.tt-cur');
  if(sc.bin==='full') ttEl('bin').classList.add('full');
  wins.forEach(w=>{ _tt.wins[w.k]=w; ttView(w.k, w.view||Object.keys(w.views)[0]); });
  const p=ttPt(sc.cur||[58,48]);
  _tt.cur.style.transitionDuration='0ms'; _tt.cur.style.left=p.x+'px'; _tt.cur.style.top=p.y+'px';
  _tt.cx=p.x; _tt.cy=p.y;
}
function ttHot(k){
  _tt.stage.querySelectorAll('.hot').forEach(e=>e.classList.remove('hot'));
  const el=k && ttEl(k); if(el && !el.classList.contains('tt-it')) el.classList.add('hot');
}
function ttUnsel(){ _tt.stage.querySelectorAll('.tt-it.sel').forEach(e=>e.classList.remove('sel')); }
async function ttGo(t, ms){
  const p=ttPt(t); if(!p) return;
  const d=Math.hypot(p.x-_tt.cx, p.y-_tt.cy);
  ms=ms||Math.round(Math.max(420, Math.min(1100, 300+d*2.4)));
  ttHot(null);
  _tt.cur.style.transitionDuration=ms+'ms';
  _tt.cur.style.left=p.x+'px'; _tt.cur.style.top=p.y+'px'; _tt.cx=p.x; _tt.cy=p.y;
  _tt.hover=typeof t==='string' ? t : null;
  await ttSleep(ms+40);
  if(_tt.hover) ttHot(_tt.hover);
}
function ttRing(c){
  const r=document.createElement('div'); r.className='tt-ring'; r.style.setProperty('--c',c);
  r.style.left=_tt.cx+'px'; r.style.top=_tt.cy+'px';
  _tt.world.appendChild(r); setTimeout(()=>r.remove(), 600);
}
/* la bulle qui « sort » de la souris ; hold = elle reste accrochée au curseur pendant un glisser */
function ttSayBubble(kind, hold, leftSide){
  const s=TT_SAY[kind], b=document.createElement('div');
  b.className='tt-say'; b.style.setProperty('--c', s.c);
  b.innerHTML=(s.b?ttMouseSvg(s.b):'')+'<span>'+s.txt+'</span>';
  if(hold){
    _tt.cur.appendChild(b);
    b.style.top=(-b.offsetHeight-8)+'px';
    if(leftSide){ b.style.right='14px'; b.classList.add('left'); } else b.style.left='16px';
    return b;
  }
  _tt.world.appendChild(b);
  const bw=b.offsetWidth, bh=b.offsetHeight, SW=_tt.stage.clientWidth;
  let x=_tt.cx+16, y=_tt.cy-bh-8;
  if(x+bw>SW-4){ x=_tt.cx-16-bw; b.classList.add('left'); }
  if(y<4) y=_tt.cy+28;
  b.style.left=x+'px'; b.style.top=y+'px';
  setTimeout(()=>b.remove(), 1200);
  return b;
}
function ttKeysBox(keys){
  const box=document.createElement('div'); box.className='tt-keys';
  box.innerHTML=keys.map(k=>'<span class="tt-key">'+k+'</span>').join('<span class="tt-plus">+</span>');
  _tt.world.appendChild(box); return box;
}
async function ttKeys(keys){
  const box=ttKeysBox(keys); await ttSleep(220);
  const ks=[...box.querySelectorAll('.tt-key')];
  for(const k of ks){ k.classList.add('down'); await ttSleep(170); }
  await ttSleep(620); ks.forEach(k=>k.classList.remove('down'));
  await ttSleep(180); box.remove();
}
async function ttClick(kind){
  const s=TT_SAY[kind], c=_tt.cur;
  if(kind==='ctrl'){ const kb=ttKeysBox(['Ctrl']); kb.firstChild.classList.add('down'); setTimeout(()=>kb.remove(), 950); }
  ttSayBubble(kind);
  const press=async()=>{ c.classList.add('press'); ttRing(s.c); await ttSleep(120); c.classList.remove('press'); };
  await press();
  if(kind==='dbl'){ await ttSleep(90); await press(); }
  const el=_tt.hover && ttEl(_tt.hover);
  if(el && el.classList.contains('tt-it')){ if(kind!=='ctrl') ttUnsel(); el.classList.add('sel'); }
  else if(kind!=='ctrl' && (!el || el.classList.contains('tt-body') || el.classList.contains('tt-desk'))) ttUnsel();
  await ttSleep(kind==='dbl' ? 420 : 320);
}
function ttEditRender(k){
  const e=_tt.edit[k], tn=ttEl(k+'-n'); if(!e || !tn) return;
  tn.innerHTML=e.pre+(e.sel ? '<span class="tt-hl">'+e.sel+'</span>' : '<span class="tt-caret"></span>')+e.post;
}
/* mode 'base' : seul le nom est sélectionné (extension protégée) ; 'end' : curseur à la fin ; sinon tout est sélectionné */
function ttEditStart(k, mode){
  const n=_tt.names[k]||'', i=n.lastIndexOf('.'), tn=ttEl(k+'-n'); if(!tn) return;
  _tt.edit[k] = (mode==='base' && i>0) ? {pre:'', sel:n.slice(0,i), post:n.slice(i)}
              : mode==='end' ? {pre:n, sel:'', post:''} : {pre:'', sel:n, post:''};
  tn.classList.add('edit'); ttEditRender(k);
}
async function ttType(k, txt, ms){
  const e=_tt.edit[k];
  if(!e){   // barre de recherche
    const el=ttEl(k); if(!el) return;
    const q=el.querySelector('.q'), v=q || el.querySelector('.v') || el;   // .q = champ vidé avant ; .v = on écrit à la suite
    el.classList.add('focus'); let s=q ? '' : v.textContent;
    for(const ch of txt){ s+=ch; v.textContent=s; await ttSleep(ms||140); }
    return;
  }
  for(const ch of txt){ e.sel=''; e.pre+=ch; ttEditRender(k); await ttSleep(125); }
}
async function ttBs(k, n){
  const e=_tt.edit[k]; if(!e) return;
  const box=ttKeysBox(['⌫ Retour']);
  for(let j=0;j<n;j++){ box.firstChild.classList.add('down'); if(e.sel) e.sel=''; else e.pre=e.pre.slice(0,-1); ttEditRender(k); await ttSleep(140); box.firstChild.classList.remove('down'); await ttSleep(120); }
  box.remove();
}
async function ttEnter(k){
  const box=ttKeysBox(['Entrée']); await ttSleep(220);
  box.firstChild.classList.add('down');
  const e=_tt.edit[k], tn=ttEl(k+'-n');
  if(e && tn){ const n=e.pre+e.sel+e.post; _tt.names[k]=n; delete _tt.edit[k]; tn.classList.remove('edit'); tn.innerHTML=ttNameHTML(k, n); }
  await ttSleep(650); box.remove();
}
async function ttDrag(k, target, keep){
  const el=ttEl(k), p=ttPt(target), tg=ttEl(target); if(!el || !p) return;
  if(_tt.hover!==k) await ttGo(k);
  const c=_tt.cur, col=TT_SAY.hold.c;
  ttUnsel(); el.classList.add('sel');
  c.classList.add('press'); ttRing(col);
  const hold=ttSayBubble('hold', true, p.x>_tt.stage.clientWidth*0.6);
  await ttSleep(420);
  const g=el.cloneNode(true); g.removeAttribute('data-k'); g.removeAttribute('style');
  g.querySelectorAll('[data-k]').forEach(x=>x.removeAttribute('data-k'));
  g.className='tt-it tt-ghost'; c.appendChild(g); el.classList.add('cut');
  await ttGo(target, 1150);
  if(tg) tg.classList.add('drop');
  await ttSleep(300);
  c.classList.remove('press'); hold.remove(); g.remove(); ttRing(col); ttSayBubble('drop');
  if(tg) tg.classList.remove('drop');
  el.classList.remove('cut','sel'); if(!keep) el.classList.add('tt-hide');
  await ttSleep(500);
}
async function ttLasso(keys){
  const els=keys.map(ttEl).filter(Boolean); if(!els.length) return;
  let x1=1e9, y1=1e9, x2=-1e9, y2=-1e9;
  els.forEach(e=>{ const r=ttRect(e); x1=Math.min(x1,r.x); y1=Math.min(y1,r.y); x2=Math.max(x2,r.x+r.w); y2=Math.max(y2,r.y+r.h); });
  x1-=10; y1-=8; x2+=12; y2+=10;
  await ttGo({x:x1, y:y1});
  const c=_tt.cur, col=TT_SAY.hold.c;
  ttUnsel(); c.classList.add('press'); ttRing(col);
  const hold=ttSayBubble('hold', true, x2>_tt.stage.clientWidth*0.6);
  const r=document.createElement('div'); r.className='tt-lasso';
  r.style.left=x1+'px'; r.style.top=y1+'px'; r.style.width='0px'; r.style.height='0px';
  _tt.world.appendChild(r); void r.offsetWidth;   // fige la taille 0 avant d'animer
  await ttSleep(320);
  const ms=1400;
  r.style.transitionDuration=ms+'ms'; c.style.transitionDuration=ms+'ms';
  c.style.left=x2+'px'; c.style.top=y2+'px'; _tt.cx=x2; _tt.cy=y2;
  r.style.width=(x2-x1)+'px'; r.style.height=(y2-y1)+'px';
  els.forEach((e,i)=>setTimeout(()=>e.classList.add('sel'), ms*(0.3+0.65*i/Math.max(1,els.length-1))));
  await ttSleep(ms+80);
  c.classList.remove('press'); hold.remove(); r.remove(); ttRing(col); ttSayBubble('drop');
  els.forEach(e=>e.classList.add('sel'));
  await ttSleep(450);
}
async function ttFly(k, target){
  const el=ttEl(k), p=ttPt(target); if(!el || !p) return;
  const r=ttRect(el), g=el.cloneNode(true);
  g.removeAttribute('data-k'); g.querySelectorAll('[data-k]').forEach(x=>x.removeAttribute('data-k'));
  g.classList.add('tt-fly','sel'); if(!g.classList.contains('tt-row')) g.classList.add('tt-it');
  g.style.left=r.x+'px'; g.style.top=r.y+'px'; g.style.width=r.w+'px';
  _tt.world.appendChild(g); el.classList.add('tt-hide');
  void g.offsetWidth;
  g.style.transform='translate('+(p.x-(r.x+r.w/2))+'px,'+(p.y-(r.y+r.h/2))+'px) scale(.25)'; g.style.opacity='.25';
  await ttSleep(640); g.remove();
}
async function ttPoof(keys){
  ttEach(keys, e=>e.classList.add('poof')); await ttSleep(380);
  ttEach(keys, e=>{ e.classList.add('tt-hide'); e.classList.remove('poof','sel'); });
}
/* tri : les icônes glissent jusqu'à leur nouvelle place */
async function ttOrder(wk, keys){
  const body=ttEl(wk+'-body'), els=keys.map(ttEl).filter(Boolean); if(!body) return;
  const first=new Map(els.map(e=>[e, e.getBoundingClientRect()]));
  els.forEach(e=>body.appendChild(e));
  els.forEach(e=>{ const a=first.get(e), b=e.getBoundingClientRect(); e.style.transition='none'; e.style.transform='translate('+(a.left-b.left)+'px,'+(a.top-b.top)+'px)'; });
  void body.offsetWidth;
  els.forEach(e=>{ e.style.transition='transform .65s cubic-bezier(.3,.7,.3,1)'; e.style.transform=''; });
  await ttSleep(700); els.forEach(e=>{ e.style.transition=''; });
}
function ttMenu(items, anchor){
  ttMenuOff();
  const m=document.createElement('div'); m.className='tt-menu';
  m.innerHTML=items.map(it=> it[0]==='-' ? '<div class="tt-msep"></div>'
    : it[0]==='#' ? '<div class="tt-mlabel">'+it[1]+'</div>'
    : '<div class="tt-mi" data-k="'+it[0]+'">'+it[1]+(it[2]?'<span class="k">'+it[2]+'</span>':'')+'</div>').join('');
  _tt.world.appendChild(m);
  const SW=_tt.stage.clientWidth, SH=_tt.stage.clientHeight, mw=m.offsetWidth, mh=m.offsetHeight;
  let x, y;
  if(anchor==='start'){ x=4; y=SH-30-mh-4; }
  else { x=_tt.cx+4; y=_tt.cy+4; if(x+mw>SW-4) x=_tt.cx-mw-4; if(y+mh>SH-34) y=Math.max(4, SH-34-mh); }
  m.style.left=x+'px'; m.style.top=y+'px';
}
function ttMenuOff(){ _tt.world.querySelectorAll('.tt-menu').forEach(m=>m.remove()); }
function ttProps(p){
  const rows=(arr,pre)=>arr.map((r,i)=>'<div class="tt-prow" data-k="'+pre+i+'"><span>'+r[0]+'</span><span>'+r[1]+'</span></div>').join('');
  const d=document.createElement('div'); d.className='tt-panel';
  d.innerHTML='<div class="tt-ph"><span style="font-size:1.2rem">'+p.ic+'</span>Propriétés : '+p.n+'</div>'
    +'<div class="tt-ptabs"><span class="tt-ptab on" data-k="p-gen">Général</span><span class="tt-ptab" data-k="p-det">Détails</span></div>'
    +'<div data-k="pp-gen">'+rows(p.gen||[],'pg-')+'</div><div class="tt-hide" data-k="pp-det">'+rows(p.det||[],'pd-')+'</div>';
  _tt.world.appendChild(d);
}
function ttTab(t){ ['gen','det'].forEach(x=>{ const a=ttEl('p-'+x), b=ttEl('pp-'+x); if(a) a.classList.toggle('on', x===t); if(b) b.classList.toggle('tt-hide', x!==t); }); }
async function ttInstall(name){
  const d=document.createElement('div'); d.className='tt-panel';
  d.innerHTML='<div class="tt-ph"><span style="font-size:1.2rem">⚙️</span>'+name+'</div>'
    +'<div class="tt-inst"><span class="lbl">Installation en cours…</span><div class="bar"><div class="fill"></div></div></div>';
  _tt.world.appendChild(d); await ttSleep(300);
  d.querySelector('.fill').style.width='100%'; await ttSleep(1600);
  d.querySelector('.lbl').textContent='✅ Programme installé sur l\'ordinateur'; await ttSleep(700);
}
function ttWinOp(op, wk){
  const el=ttEl(wk), tb=ttEl('tb-'+wk); if(!el) return;
  if(op==='open'){ el.classList.remove('tt-hide','min'); el.classList.add('opening'); setTimeout(()=>el.classList.remove('opening'), 350);
    if(tb){ tb.classList.remove('tt-hide'); tb.classList.add('on'); } }
  else if(op==='close'){ el.classList.add('tt-hide'); if(tb) tb.classList.add('tt-hide'); }
  else if(op==='max' || op==='unmax'){ el.classList.toggle('max', op==='max'); const b=ttEl(wk+'-max'); if(b) b.textContent=(op==='max'?'❐':'▢'); }
  else if(op==='min'){ el.classList.add('min'); if(tb) tb.classList.remove('on'); }
  else if(op==='unmin'){ el.classList.remove('min'); if(tb) tb.classList.add('on'); }
}
async function ttStep(s){
  const op=s[0], a=s[1], b=s[2], c=s[3];
  switch(op){
    case 'go':      return ttGo(a, b);
    case 'wait':    return ttSleep(a);
    case 'click': case 'dbl': case 'right': case 'ctrl': return ttClick(op);
    case 'keys':    return ttKeys(a);
    case 'open':    if(b) ttView(a, b); ttWinOp('open', a); return ttSleep(380);
    case 'close': case 'max': case 'unmax': case 'min': case 'unmin': ttWinOp(op, a); return ttSleep(420);
    case 'view':    ttView(a, b); return ttSleep(250);
    case 'menu':    ttMenu(a, b); return ttSleep(420);
    case 'menuOff': ttMenuOff(); return ttSleep(120);
    case 'show':    ttEach(a, e=>e.classList.remove('tt-hide')); return;
    case 'hide':    ttEach(a, e=>e.classList.add('tt-hide')); return;
    case 'add':     ttEach(a, e=>e.classList.add(b)); return;
    case 'rm':      ttEach(a, e=>e.classList.remove(b)); return;
    case 'pop':     ttEach(a, e=>{ e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }); return ttSleep(300);
    case 'ic':      { const e=ttEl(a+'-ic'); if(e) e.textContent=b; return; }
    case 'edit':    ttEditStart(a, b); return ttSleep(200);
    case 'type':    return ttType(a, b, c);
    case 'bs':      return ttBs(a, b);
    case 'enter':   return ttEnter(a);
    case 'drag':    return ttDrag(a, b, c);
    case 'lasso':   return ttLasso(a);
    case 'fly':     return ttFly(a, b);
    case 'poof':    return ttPoof(a);
    case 'order':   return ttOrder(a, b);
    case 'props':   ttProps(a); return ttSleep(300);
    case 'tab':     ttTab(a); return ttSleep(220);
    case 'install': return ttInstall(a);
    case 'txt':     ttEach(a, e=>{ e.innerHTML=b; }); return;
    case 'press':   return ttPress(a, b);
    case 'sayAt':   return ttSayAt(a, b, c);
    case 'selText': return ttSelText(a, b);
    default:        if(TT_OPS[op]) return TT_OPS[op](a, b, c, s[4]);
  }
}
/* joue une diapo en boucle, jusqu'à ce que l'élève change de diapo ou ferme la popup */
async function ttPlay(slide){
  const S=_tt.stage;
  // la boucle précédente a pu être interrompue en plein fondu (clic sur Suivant / Précédent
  // pendant ces 380 ms) : sans ça, la scène resterait invisible (page bleue vide)
  S.classList.remove('fade');
  try{
    ttBuild(slide.scene||{});
    for(;;){
      await ttSleep(650);
      for(const s of (slide.steps||[])) await ttStep(s);
      await ttSleep(1400);
      S.classList.add('fade'); await ttSleep(380);
      ttBuild(slide.scene||{}); void S.offsetWidth; S.classList.remove('fade');
    }
  }catch(e){ if(e!==TT_STOP) console.error(e); }
}
/* ouvre un tuto : o = {slides, kicker, title, seenKey, cont, go, fallback}
   cont = suite après « C'est parti » (absent = on revoit le tuto : bouton « Fermer »)
   seenKey = clé de stockage : une fois vu, le bouton « Passer » apparaît */
function openTuto(o){
  const slides=o.slides;
  if(!slides || !slides.length){ if(o.fallback) o.fallback(); return; }
  const cont=o.cont||null, seen=!!(o.seenKey && store.get(o.seenKey)==='1');
  if(_tt && _tt.tok) _tt.tok.dead=true;
  _tt={slides:slides, i:0, cont:cont, seenKey:o.seenKey||null, go:o.go||'C\'est parti ! 🚀', tok:null};
  modal.className='modal tuto';
  modal.style.maxWidth='';
  modal.innerHTML='<div class="kicker">'+(o.kicker||'Tuto')+'</div>'
    +'<div class="tt-title">'+(o.title||'')+'</div>'
    +'<div class="tt-dots'+(slides.length<2?' tt-hide':'')+'" id="ttDots">'+slides.map(()=>'<span class="tt-dot"></span>').join('')+'</div>'
    +'<div class="tt-stage" id="ttStage"></div>'
    +'<div class="tt-text" id="ttText"></div>'
    +'<div class="tt-btns"><button class="m-btn ghost" id="ttPrev">◀ Précédent</button>'
    +(!cont ? '<button class="tt-skip" id="ttSkip">Fermer ✕</button>' : (seen && slides.length>1) ? '<button class="tt-skip" id="ttSkip">Passer ⏭</button>' : '<span></span>')
    +'<button class="m-btn primary" id="ttNext"></button></div>';
  _tt.stage=document.getElementById('ttStage');
  openOverlay();
  document.getElementById('ttPrev').onclick=()=>{ if(_tt && _tt.i>0) ttShow(_tt.i-1); };
  document.getElementById('ttNext').onclick=()=>{ if(!_tt) return; if(_tt.i<_tt.slides.length-1) ttShow(_tt.i+1); else ttFinish(); };
  const sk=document.getElementById('ttSkip'); if(sk) sk.onclick=ttFinish;
  ttShow(0);
}
function ttShow(i){
  if(!_tt) return;
  if(_tt.tok) _tt.tok.dead=true;
  _tt.i=i;
  const sl=_tt.slides[i], last=i===_tt.slides.length-1, one=_tt.slides.length===1;
  modal.querySelectorAll('#ttDots .tt-dot').forEach((d,j)=>{ d.classList.toggle('on', j===i); d.classList.toggle('seen', j<i); });
  document.getElementById('ttText').innerHTML='<span>'+sl.t+'</span>';   // span : le flex mangerait les espaces autour des <b>
  const nx=document.getElementById('ttNext');
  nx.textContent=last ? _tt.go : 'Suivant ▶';
  nx.classList.toggle('green', last);
  document.getElementById('ttPrev').disabled=(i===0 || one);
  if(window.ttsStopCurrent) ttsStopCurrent();
  modal.dataset.ttsText=sl.say||sl.t;
  if(window.ttsDecorateModal) ttsDecorateModal(modal);
  _tt.tok={dead:false};
  ttPlay(sl);
}
function ttFinish(){
  if(!_tt) return;
  const t=_tt; if(t.tok) t.tok.dead=true; _tt=null;
  if(t.seenKey) store.set(t.seenKey, '1');
  closeOverlay(); if(window.audioCtx) audioCtx();
  if(t.cont) t.cont();
}

/* appuie sur des touches dessinées dans la scène (clavier) : elles s'enfoncent l'une après
   l'autre, restent enfoncées ensemble (ex. Maj + A), puis remontent */
async function ttPress(keys, hold){
  const ks=(Array.isArray(keys)?keys:[keys]).map(ttEl).filter(Boolean);
  for(const k of ks){ k.classList.add('down'); await ttSleep(200); }
  await ttSleep(hold||380);
  ks.slice().reverse().forEach(k=>k.classList.remove('down'));
  await ttSleep(220);
}
/* bulle colorée au-dessus d'un élément de la scène (sans souris) */
async function ttSayAt(k, txt, c){
  const el=ttEl(k); if(!el) return;
  const r=ttRect(el), b=document.createElement('div');
  b.className='tt-say'; b.style.setProperty('--c', c||'#2563eb');
  b.innerHTML='<span>'+txt+'</span>';
  _tt.world.appendChild(b);
  const bw=b.offsetWidth, bh=b.offsetHeight, SW=_tt.stage.clientWidth;
  let x=r.x+r.w/2-bw/2, y=r.y-bh-6;
  x=Math.max(4, Math.min(SW-bw-4, x)); if(y<4) y=r.y+r.h+6;
  b.style.left=x+'px'; b.style.top=y+'px';
  setTimeout(()=>b.remove(), 1200);
  await ttSleep(250);
}
/* sélectionner du texte en glissant : la souris appuie au début du morceau (data-k),
   glisse jusqu'à la fin, et le surlignage bleu suit le pointeur */
async function ttSelText(k, ms){
  const el=ttEl(k); if(!el) return;
  ms=ms||900;
  const r=ttRect(el), y=r.y+r.h*0.6;
  await ttGo({x:r.x+1, y:y});
  const c=_tt.cur, col=TT_SAY.hold.c;
  c.classList.add('press'); ttRing(col);
  const hold=ttSayBubble('hold', true, r.x+r.w>_tt.stage.clientWidth*0.6);
  el.classList.add('tt-tsel-ing'); void el.offsetWidth;
  await ttSleep(250);
  el.style.transitionDuration=ms+'ms'; c.style.transitionDuration=ms+'ms';
  c.style.left=(r.x+r.w)+'px'; c.style.top=y+'px'; _tt.cx=r.x+r.w; _tt.cy=y;
  el.classList.add('tt-tsel');
  await ttSleep(ms+60);
  c.classList.remove('press'); hold.remove(); ttRing(col); ttSayBubble('drop');
  await ttSleep(400);
}
/* popup d'une mission à objectifs (sans tuto) : au lieu de lister tous les objectifs,
   une seule phrase qui dit de les suivre un par un, en haut de l'écran.
   Même texte dans tts/engine.mjs (objFollowText) pour que la voix concorde. */
function objFollowText(n){ return n>1 ? n+' objectifs : suis-les un par un, en haut de l\'écran.' : 'Suis l\'objectif affiché en haut de l\'écran.'; }
function objFollowHtml(n){ return n ? '<p class="obj-follow">🎯 '+objFollowText(n)+'</p>' : ''; }
