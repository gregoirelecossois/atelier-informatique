/* Extracteur de textes lus pour la-messagerie.html :
 * LEVELS (intro de niveau / popup de mission / astuces des rounds et des objectifs) + tts-static.
 * Les clés doivent reproduire EXACTEMENT ce que le runtime pose dans modal.dataset.ttsText :
 *  - intro de niveau : title + '. ' + lead + ' ' + teach
 *  - popup de round  : title + '. ' + intro + ' ' + objectifs (t) joints par espace
 *  - astuce 💡       : title + '. ' + (hint du round « game » | goal.hint | stripTags(o.t))
 *  - boss « Ne mords pas ! » : Gazette, Cui-Cui, verdicts, lettres (voir extractNmp)
 * HORS PÉRIMÈTRE (assumé) : contenu des messages simulés, toasts, bulles du PHISHER. Voir tts/README.md. */
import vm from 'node:vm';
import { extractBalanced, extractTutoTexts, tutoKeys, objFollowText } from '../engine.mjs';

function autoStubContext(){
  const target = {};
  const proxy = new Proxy(target, {
    get(t, prop){
      if (prop in t) return t[prop];
      if (typeof prop === 'symbol') return undefined;
      const stub = function(){ return stub; };
      t[prop] = stub;
      return stub;
    },
    has(){ return true; },
  });
  vm.createContext(proxy);
  return proxy;
}

function extractCore(html){
  const kbdM = html.match(/function\s+kbd\s*\([^)]*\)\s*\{/);
  const kbdSrc = html.slice(kbdM.index, kbdM.index + kbdM[0].length - 1) + extractBalanced(html, kbdM.index + kbdM[0].length - 1);
  const gStart = html.indexOf('{', html.indexOf('const G='));
  const gSrc = 'const G=' + extractBalanced(html, gStart) + ';';
  const lb = html.indexOf('[', html.indexOf('const LEVELS='));
  const levelsSrc = 'var __LEVELS=' + extractBalanced(html, lb) + ';';

  const ctx = autoStubContext();
  vm.runInContext([kbdSrc, gSrc, levelsSrc].join('\n'), ctx);
  return ctx.__LEVELS;
}

const strip = s => String(s).replace(/<[^>]+>/g, '');
const GAME_HINT_FALLBACK = 'Suis la consigne affichée sur l\'écran !';

// Boss « Ne mords pas ! » : tous ses textes lus passent par NMP_SAY et les fonctions
// nmpSay*() de la page (section 14.5 ter). On relit ces constantes et ces fonctions,
// puis on fabrique EXACTEMENT les textes que le jeu passe à nmpTts().
function extractNmp(html){
  const grab = (re) => { const m = html.match(re); if (!m) return null; return m.index + m[0].length - 1; };
  const parts = [];
  for (const name of ['NMP_FISH','NMP_LURES','NMP_DAYS','NMP_TUTO','NF_TRAIN','NMP_SAY']){
    const i = grab(new RegExp('const\\s+' + name + '\\s*=\\s*[\\[{]'));
    if (i == null) return [];
    parts.push('var ' + name + '=' + extractBalanced(html, i) + ';');
  }
  for (const fn of ['nmpSayGazette','nmpThanks','nmpSayLetter','nmpSayVerdict']){
    const m = html.match(new RegExp('function\\s+' + fn + '\\s*\\([^)]*\\)\\s*\\{'));
    if (!m) return [];
    const ob = m.index + m[0].length - 1;
    parts.push(html.slice(m.index, ob) + extractBalanced(html, ob));
  }
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(parts.join('\n') + `
    var __out = [];
    var S = NMP_SAY;
    for (var k in S) { if (Array.isArray(S[k])) S[k].forEach(function(t){ __out.push(t); }); else __out.push(S[k]); }
    NMP_DAYS.forEach(function(D){ __out.push(nmpSayGazette(D)); });
    NMP_TUTO.forEach(function(T){ T.ph.forEach(function(P){ __out.push(P.t); }); __out.push(T.done); });
    NF_TRAIN.forEach(function(T){ __out.push(T.t); });
    var all = NMP_TUTO.map(function(T){ return T.m; });
    // chaque message existe en 3 versions : Moyen (de base), Facile (ez) et Difficile (hd)
    function variant(m, v){ var r = {}; for (var k in m) r[k] = m[k]; for (var j in (v||{})) r[j] = v[j]; return r; }
    NMP_DAYS.forEach(function(D){ D.pool.forEach(function(m){
      all.push(m);
      if (m.ez) all.push(variant(m, m.ez));
      if (m.hd) all.push(variant(m, m.hd));
    }); });
    all.forEach(function(m){
      var F = NMP_FISH[m.f].n;
      if (m.scam){
        __out.push(nmpSayVerdict(m, m.app==='call' ? 'hang' : 'cut'));
        __out.push(nmpSayVerdict(m, 'caught'));
        (m.why||[]).forEach(function(w){ if (!w[1]) __out.push(nmpSayVerdict(m, 'mid', w[0].replace(/^\\S+\\s/, ''))); });
        if (m.ko) __out.push(nmpSayLetter(F, m.ko));
        if (m.lure) __out.push(nmpSayLetter(F, nmpThanks(m)));
      } else {
        __out.push(nmpSayVerdict(m, 'eat'));
        if (m.ko){ __out.push(nmpSayVerdict(m, 'lost')); __out.push(nmpSayLetter(F, m.ko)); }
      }
    });`, ctx);
  return ctx.__out || [];
}

export function extractWanted(html, { ttsKey, ttsNormalize, extractStatic }){
  const LEVELS = extractCore(html);
  const STATIC = extractStatic(html);

  const wanted = new Map();
  const add = (raw)=>{ if(!raw) return; const k=ttsKey(raw); if(!wanted.has(k)) wanted.set(k, ttsNormalize(raw)); };

  const TUTO_LV = tutoKeys(html);
  for (const txt of extractTutoTexts(html)) add(txt);   // diapos des tutos animés de niveau
  for (const lvl of LEVELS){
    const it = lvl.intro;
    // un niveau qui a un tuto animé n'affiche plus sa popup d'intro (sauf repli)
    if (!TUTO_LV.has(String(lvl.n)) && it && (it.lead || it.teach)) add(lvl.title + '. ' + (it.lead||'') + (it.teach ? ' ' + it.teach : ''));
    for (const r of (lvl.rounds||[])){
      const n = (r.objectives||[]).length;   // formule de openRoundPopup : intro + « N objectifs : suis-les un par un »
      add((r.title||'') + '. ' + (r.intro||'') + (n ? ' ' + objFollowText(n) : ''));
      const title = r.title || 'Astuce';
      if (r.kind==='game') add(title + '. ' + (r.hint || GAME_HINT_FALLBACK));
      for (const o of (r.objectives||[])){
        const hint = (o.goal && o.goal.hint) ? o.goal.hint : strip(o.t||'');
        if (hint) add(title + '. ' + hint);
      }
    }
  }
  for (const t of extractNmp(html)) add(t);
  for (const v of Object.values(STATIC)) add(v);

  return wanted;
}
