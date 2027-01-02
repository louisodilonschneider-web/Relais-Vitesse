'use strict';
/* RELAIS VITESSE — noyau : utilitaires, stockage, règles de l'article, calculs.
   Aucune donnée d'élève dans ce dossier : tout vit dans le navigateur de l'appareil. */
const VERSION = 'V29 · 2 janvier 2027';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clone = v => v == null ? v : JSON.parse(JSON.stringify(v));
const sum = a => a.reduce((x, y) => x + y, 0), avg = a => a.length ? sum(a) / a.length : null;
const fr = (x, d = 1) => x == null || !isFinite(x) ? '–' : Number(x).toLocaleString('fr-FR', { maximumFractionDigits: d });
const sg = x => x == null ? '–' : (x > 0 ? '+' : x < 0 ? '−' : '') + fr(Math.abs(x), 0);
const pl = (n, s, p = s + 's') => `${fr(n, 0)} ${Math.abs(n) > 1 ? p : s}`;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dateFr = iso => iso ? new Date(iso + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
const LS = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } };

/* ---------- Stockage : un arbre JSON, une clé par saisie (rien ne s'écrase entre appareils) ---------- */
const KEY = 'relaisV.v1';
const Remote = { push() { } };
function writeTree(root, path, val) {
  const ks = path.split('/'); let o = root; const st = [];
  for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') { if (val == null) return; o[ks[i]] = {}; } st.push([o, ks[i]]); o = o[ks[i]]; }
  const l = ks[ks.length - 1];
  if (val == null) { delete o[l]; for (let i = st.length - 1; i >= 0; i--) { const [p, k] = st[i]; if (!Object.keys(p[k]).length) delete p[k]; else break; } } else o[l] = clone(val);
}
/* Chaque saisie a sa date, pour réunir deux appareils (sauve.js). Une saisie = une feuille de l'arbre, sauf ces objets qui forment un tout. */
const TS = 'relaisV.ts', BLOC = { students: 4, lessons: 4, perfs: 4, pass: 4, groups: 4, force: 5, gam: 4, races: 4, tour: 4, inv: 5 };
const atomPath = p => { const k = p.split('/'), n = k[0] === 'classes' && BLOC[k[2]]; return n && k.length > n ? k.slice(0, n).join('/') : p; };
function atoms(v, p = '', out = {}) {
  const k = p ? p.split('/') : [], n = k[0] === 'classes' && BLOC[k[2]];
  if (v && typeof v === 'object' && !(n && k.length >= n)) for (const [x, y] of Object.entries(v)) atoms(y, p ? p + '/' + x : x, out); else if (v != null) out[p] = v;
  return out;
}
/** Calculs gardés jusqu'au prochain changement de données */
let MEMO = {};
const memo = (k, f) => k in MEMO ? MEMO[k] : (MEMO[k] = f());
const DB = {
  data: LS.get(KEY) || {}, ts: LS.get(TS) || {}, subs: new Set(), failed: false,
  persist() { if (LS.set(TS, this.ts) && LS.set(KEY, this.data)) this.failed = false; else if (!this.failed) { this.failed = true; toast('Sauvegarde impossible sur cet appareil (navigation privée ou mémoire pleine). Faites une sauvegarde depuis l\'accueil.', { cls: 'bad', ms: 8000 }); } },
  get(p) { return p.split('/').reduce((o, k) => o == null ? undefined : o[k], this.data); },
  set(p, v) { this.update('', { [p]: v }); },
  update(base, obj) { const full = {}, dates = []; for (const [k, v] of Object.entries(obj)) { const p = base ? base + '/' + k : k; dates.push(...this.stamp(p, v)); full[p] = v ?? null; } Remote.push(full, dates); this.changed(); },
  /** Écrit et date seulement ce qui change ; une suppression laisse sa date au chemin supprimé. Rend les chemins datés */
  stamp(p, v) {
    const t = []; if (p.startsWith('classes/demo')) { writeTree(this.data, p, v); return t; }
    const q = atomPath(p), now = Date.now(), a = atoms(clone(this.get(q)), q); writeTree(this.data, p, v); const b = atoms(this.get(q), q);
    if (!Object.keys(b).length) { if (Object.keys(a).length) { for (const k of Object.keys(this.ts)) if (k.startsWith(q + '/')) { delete this.ts[k]; t.push(k); } this.ts[q] = now; t.push(q); } return t; }
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) { this.ts[k] = now; t.push(k); }
    return t;
  },
  /** Changements déjà datés, venus d'un autre appareil */
  apply(u, ts) { for (const [p, v] of Object.entries(u)) writeTree(this.data, p, v); const old = this.ts; this.ts = ts; const d = [...new Set([...Object.keys(old), ...Object.keys(ts)])].filter(k => old[k] !== ts[k]); if (Object.keys(u).length || d.length) Remote.push(u, d); this.changed(); },
  push(p, v) { const id = uid(); this.set(p + '/' + id, v); return id; },
  /** loin : le changement vient d'un autre appareil */
  changed(loin) { MEMO = {}; this.persist(); this.subs.forEach(f => f(!!loin)); },
};
addEventListener('storage', e => { if (e.key === KEY) { DB.data = LS.get(KEY) || {}; DB.ts = LS.get(TS) || {}; MEMO = {}; DB.subs.forEach(f => f()); } });

/* ---------- Réglages ---------- */
/* Barème fixé par Louis le 1er janvier 2027 : 8 / 4 / 4 / 4. Les anciens réglages wMot, wMeth et wSoc (10/5/5) ne sont plus lus. */
const DEF = { pinH: 'mr0qbzcuc1pz', pinL: 4, pMot: 8, pMeth: 4, pSoc: 4, pInv: 4 };
const PW = [['pMot', 'Performance'], ['pMeth', 'Méthode'], ['pSoc', 'Rôles'], ['pInv', 'Investissement']];
const settings = () => Object.assign({}, DEF, DB.get('settings'));

/* ---------- Règles de l'article (version du 29 octobre 2026) ---------- */
const CT = [
  { n: 'Zone libre', m: null, ap: '' },
  { n: 'ROUGE', m: 10, ap: '6-7 appuis' }, { n: 'JAUNE', m: 8, ap: '5-6 appuis' }, { n: 'VERT', m: 6, ap: '4-5 appuis' }, { n: 'BLEU', m: 4, ap: '3-4 appuis' },
];
const WHY = {
  tot: ['Échange après les lattes', 'Le receveur est parti trop tôt. Attends que ton partenaire « grossisse » un peu plus avant de partir.'],
  tard: ['Échange avant les lattes, bouchon', 'Le receveur est parti trop tard. Pars à fond un peu plus tôt.'],
  chute: ['Témoin tombé', 'Un seul geste franc : main ouverte, pouce écarté, bras tendu au « Hop ! ».'],
  choc: ['Choc entre les deux', 'Le receveur part plus tôt et à fond. Chacun garde son côté du couloir.'],
  arret: ['Quelqu\'un a ralenti ou s\'est arrêté', 'Le donneur ne ralentit pas. Le receveur part à fond et ne se retourne plus.'],
};
const LV = ['', 'Maîtrise insuffisante', 'Maîtrise fragile', 'Maîtrise satisfaisante', 'Très bonne maîtrise'];
const spacing = dur => dur / 3.6;                 // 10 s → 2,78 m ; 12 s → 3,33 m : 1 plot = 1 km/h de moyenne sur le relais
const NIV = ['6e', '5e', '4e', '3e'];
const COLS = [['Rouge', '#C8281E'], ['Bleu', '#1D5FBF'], ['Jaune', '#F2C230'], ['Vert', '#2E8B3A'], ['Orange', '#EE7B19'], ['Violet', '#7B3FA0'], ['Rose', '#E85FA4'], ['Turquoise', '#1AA6A6'], ['Blanc', '#FFFFFF'], ['Noir', '#1A1712']];
const hex = c => (COLS.find(x => x[0] === c) || COLS[0])[1];
const inkOn = c => ['Jaune', 'Blanc', 'Orange', 'Rose', 'Turquoise'].includes(c) ? '#1A1712' : '#fff';

/* ---------- Lectures ---------- */
const CL = cid => DB.get('classes/' + cid) || {};
const P = (cid, r) => `classes/${cid}${r ? '/' + r : ''}`;
const ents = o => Object.entries(o || {}).map(([id, v]) => ({ ...v, id }));
const classesList = () => ents(DB.get('classes')).filter(c => c.info).map(c => ({ id: c.id, ...c.info })).sort((a, b) => NIV.indexOf(a.level) - NIV.indexOf(b.level) || a.name.localeCompare(b.name, 'fr', { numeric: true }));
const studentsOf = cid => ents(CL(cid).students).sort((a, b) => (a.first || '').localeCompare(b.first || '', 'fr', { sensitivity: 'base' }) || (a.last || '').localeCompare(b.last || ''));
const ini = x => (String(x || '').match(/[A-Za-zÀ-ÿ]/) || [''])[0].toUpperCase();
/** Prénom seul. L'initiale du nom ne s'ajoute que si deux élèves de la classe ont le même prénom (demande de Louis) */
const norme = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const homonymes = cid => memo('homo/' + cid, () => { const n = {}; Object.values(CL(cid).students || {}).forEach(s => { const k = norme(s.first); n[k] = (n[k] || 0) + 1; }); return n; });
const sname = (s, cid = ctx().cid) => s ? `${s.first || ''}${s.last && homonymes(cid)[norme(s.first)] > 1 ? ' ' + ini(s.last) + '.' : ''}`.trim() : 'Élève retiré';
const deN = t => (/^[aeiouh]/.test(norme(t)) ? 'd\'' : 'de ') + t;
const nm = (cid, sid) => esc(sname(CL(cid).students?.[sid], cid)).replace(/ (?=\S{1,2}$)/, '\u00a0'); // l'initiale ne part pas seule à la ligne
const lessonsOf = cid => ents(CL(cid).lessons).sort((a, b) => a.num - b.num || (a.createdAt || 0) - (b.createdAt || 0));
const att = (cid, lid, sid) => CL(cid).att?.[lid]?.[sid] || 'P';
const presents = (cid, lid) => studentsOf(cid).filter(s => att(cid, lid, s.id) === 'P');
const durOf = cid => CL(cid).info?.dur || 10;
const memb = p => Object.entries(p || {}).sort((a, b) => a[1] - b[1]).map(x => x[0]);
/** Groupes d'une leçon : binômes (ou trio) ordonnés + juges */
function groupsOf(cid, lid) {
  return ents(CL(cid).groups?.[lid]).sort((a, b) => (a.order || 0) - (b.order || 0)).map(g => ({ ...g, judges: Object.keys(g.judges || {}), pairs: ents(g.pairs).map(p => ({ id: p.id, o: p.o || 0, m: memb(p.m) })).filter(p => p.m.length).sort((a, b) => a.o - b.o) }));
}
const gMembers = g => [...g.pairs.flatMap(p => p.m), ...g.judges];

/* ---------- Performances individuelles ---------- */
const perfsOf = (cid, sid) => ents(CL(cid).perfs).filter(p => p.sid === sid).sort((a, b) => a.at - b.at);
function best(cid, sid, type) { const h = durOf(cid) / 2; const v = perfsOf(cid, sid).filter(p => p.type === type && p.half === h).map(p => p.n); return v.length ? Math.max(...v) : null; }
/** CIBLE du binôme, en plots : donneur départ arrêté + receveur départ lancé */
function cible(cid, d, r) { const a = best(cid, d, 'arrete'), b = best(cid, r, 'lance'); return a == null || b == null ? null : a + b; }

/* ---------- Passages et contrats ---------- */
const pk = (a, b) => [a, b].sort().join('_');
const passesOf = cid => ents(CL(cid).pass).sort((a, b) => a.at - b.at);
const pCible = (cid, p) => p.cible ?? (p.dur === durOf(cid) ? cible(cid, p.d, p.r) : null);
/** État d'un binôme : 2 réussites d'affilée → contrat suivant ; 1 échec → contrat précédent (jamais sous ROUGE une fois entré dans les contrats) */
function pairState(cid, key, all) {
  const ev = [...(all || passesOf(cid)).filter(p => pk(p.d, p.r) === key), ...ents(CL(cid).force?.[key]).map(f => ({ ...f, force: true }))].sort((a, b) => a.at - b.at);
  let stage = 0, streak = 0, val = 0; const after = {}, list = [];
  for (const e of ev) {
    if (e.lb) { after[e.id] = val; list.push(e); continue; } // zone libre refaite par un binôme déjà sous contrat : ne change pas le contrat
    if (e.force) { stage = e.stage; streak = 0; continue; }
    if (e.stage !== stage) { stage = e.stage; streak = 0; }
    if (e.ok) { streak++; if (streak >= 2) { val = Math.max(val, stage); if (stage < 4) { stage++; streak = 0; } } }
    else { streak = 0; stage = stage > 1 ? stage - 1 : stage; }
    after[e.id] = val; list.push(e);
  }
  return { stage, streak: Math.min(streak, 2), val, after, list };
}
/** Espace perturbateur du binôme : 1 zone libre, 2 rétrécie, 3 signalée, 4 régulée */
const epOf = (cid, lid, key, stage) => stage === 0 ? 1 : CL(cid).ep?.[key] || CL(cid).lessons?.[lid]?.ep || 2;

/* ---------- Évaluation : tableau 4 de l'article ----------
   contrat (ROUGE 0 … BLEU 3) + écart à la cible (−2 ou moins 0, −1 1, cible 2, +1 ou plus 3) = 0 à 6.
   Cette somme redonne exactement les couleurs du tableau : 0 rouge, 1-2 jaune, 3-4 vert, 5-6 vert foncé.
   La conversion en points (1 à 10) est une proposition, pas un barème de l'article. */
const gapIdx = e => e <= -2 ? 0 : e === -1 ? 1 : e === 0 ? 2 : 3;
const cellLv = s => s === 0 ? 1 : s <= 2 ? 2 : s <= 4 ? 3 : 4;
const cellPts = s => [1, 2, 3, 4.5, 5.5, 7, 8][s] * 1.25; // sur 10 ; points ronds quand la performance compte 8
/* ---------- Passages évalués : trois tentatives en relais classique (record, projet de groupe, note). Les courses inversées donnent des victoires, jamais un record ---------- */
const racesOf = cid => ents(CL(cid).races).sort((a, b) => a.at - b.at);
/** Binômes prévus dont les deux élèves sont là. Deux élèves sans partenaire dans un groupe courent ensemble ; s'il en reste un seul, son binôme est celui avec qui il a couru ses passages évalués */
const teams = (cid, lid) => memo(`teams/${cid}/${lid}`, () => { const all = passesOf(cid); return groupsOf(cid, lid).flatMap(g => { const { duos, seul } = duosOf(cid, lid, g); if (seul) { const n = {}; all.forEach(p => { if (p.lid === lid && evalue(p) && (p.d === seul || p.r === seul)) { const o = p.d === seul ? p.r : p.d; if (gMembers(g).includes(o) && att(cid, lid, o) === 'P') n[o] = (n[o] || 0) + 1; } }); const o = Object.entries(n).sort((a, b) => b[1] - a[1])[0]; if (o) duos.push([seul, o[0]]); } return duos.map(m => ({ g, m })); }); });
/** Ceux qui peuvent courir aujourd'hui : binômes complets, puis élèves dont le partenaire manque, réunis deux par deux */
function duosOf(cid, lid, g) {
  const here = g.pairs.map(p => p.m.filter(s => att(cid, lid, s) === 'P')), duos = here.filter(m => m.length > 1), seuls = here.filter(m => m.length === 1).map(m => m[0]);
  while (seuls.length > 1) duos.push(seuls.splice(0, 2)); return { duos, seul: seuls[0] || null };
}
/** Passage noté dans le kiosque « Passage évalué » ou par le professeur ; ceux des autres situations sont de l'entraînement. Avant la V18, la situation n'était pas notée */
const evalue = p => !p.sit || p.sit === 'eval';
/** Les trois tentatives du binôme dans une leçon évaluée */
const triesOf = (cid, lid, m, all = passesOf(cid)) => all.filter(p => p.lid === lid && evalue(p) && p.dur === durOf(cid) && m.includes(p.d) && m.includes(p.r)).slice(0, 3);
const topPlot = l => { const v = l.filter(p => p.ok && p.n != null).map(p => p.n); return v.length ? Math.max(...v) : null; };
/** Record du binôme avant la leçon : son meilleur relais réussi des leçons précédentes */
function recAv(cid, lid, m, all = passesOf(cid)) { const L = lessonsOf(cid), av = new Set(L.slice(0, L.findIndex(l => l.id === lid)).map(l => l.id)); return topPlot(all.filter(p => av.has(p.lid) && p.dur === durOf(cid) && m.includes(p.d) && m.includes(p.r))); }
/** Cible d'une équipe : ordre de la liste, sinon l'ordre inverse ; un trio a la moyenne de ses rotations */
function cibG(cid, m) {
  const c = (a, b) => cible(cid, a, b) ?? cible(cid, b, a), v = (m.length === 2 ? [c(m[0], m[1])] : m.map((s, i) => c(s, m[(i + 1) % m.length]))).filter(x => x != null);
  return v.length ? Math.round(avg(v)) : null;
}
/** Projet de groupe = somme des records de ses binômes (leur cible s'ils n'ont pas encore de record). On constate l'écart : battu de +3, manqué de 2 */
const projOf = (cid, lid) => memo(`proj/${cid}/${lid}`, () => {
  const all = passesOf(cid), U = teams(cid, lid);
  return groupsOf(cid, lid).map(g => {
    const us = U.filter(u => u.g.id === g.id).map(u => { const T = triesOf(cid, lid, u.m, all), rec = recAv(cid, lid, u.m, all); return { m: u.m, rec, c: rec ?? cibG(cid, u.m), T, best: topPlot(T) }; }), l = us.filter(x => x.c != null), fa = l.filter(x => x.best != null);
    const tous = l.length > 0 && fa.length === l.length, ec = fa.length ? sum(fa.map(x => x.best - x.c)) : null;
    return { g, l, sans: us.length - l.length, n: us.length, proj: l.length ? sum(l.map(x => x.c)) : null, fait: fa.length ? sum(fa.map(x => x.best)) : null, nf: fa.length, tous, ec, ok: tous && ec > 0, rate: l.some(x => x.best == null && x.T.length >= 3), fini: l.length > 0 && l.every(x => x.T.length >= 3) };
  }).filter(t => t.n);
});
/** Leçons évaluées, jusqu'à celle-ci, où le groupe de l'élève a battu son projet */
const PROJ_N = 3;
function projN(cid, sid, lid) { const L = lessonsOf(cid); return L.slice(0, L.findIndex(l => l.id === lid) + 1).filter(l => l.eval && projOf(cid, l.id).some(t => t.ok && t.l.some(x => x.m.includes(sid)))).length; }
/** Rencontres entre binômes sur toute la séquence, jusqu'à la leçon donnée. bat = adversaires contre qui l'on compte plus de victoires que de défaites */
function duels(cid, lid) {
  const L = lessonsOf(cid), i = L.findIndex(l => l.id === lid), ok = new Set(L.slice(0, i + 1).map(l => l.id)), D = {}, e = x => { const k = pk(x.d, x.r); return [k, D[k] = D[k] || { k, d: x.d, r: x.r, adv: {}, bat: 0, per: 0 }]; };
  for (const r of racesOf(cid)) { if (!ok.has(r.lid)) continue; const l = Object.values(r.l || {}).filter(x => CL(cid).students?.[x.d] && CL(cid).students?.[x.r]);
    l.forEach((x, a) => l.forEach((y, b) => { if (b <= a || (!x.p && !y.p)) return; const [kx, X] = e(x), [ky, Y] = e(y), w = (x.p || 99) < (y.p || 99) ? 0 : 1; (X.adv[ky] = X.adv[ky] || [0, 0])[w]++; (Y.adv[kx] = Y.adv[kx] || [0, 0])[1 - w]++; })); }
  for (const x of Object.values(D)) for (const [w, p] of Object.values(x.adv)) if (w > p) x.bat++; else if (w < p) x.per++;
  return D;
}
const tetes = D => { const m = Math.max(0, ...Object.values(D).map(x => x.bat)); return m ? Object.values(D).filter(x => x.bat === m) : []; };
/** Bonus d'une leçon évaluée : 1 point si le projet de groupe a été battu dans 3 leçons, 1 point au binôme (ou aux ex æquo) qui a battu le plus de binômes */
function bonusOf(cid, sid, lid) {
  if (!CL(cid).lessons?.[lid]?.eval) return { proj: false, race: false, n: 0, pn: 0 };
  const pn = projN(cid, sid, lid), proj = pn >= PROJ_N, race = memo(`tetes/${cid}/${lid}`, () => tetes(duels(cid, lid))).some(x => x.d === sid || x.r === sid);
  return { proj, race, pn, n: +proj + +race };
}

function moteur(cid, sid, lid, all = passesOf(cid), states = {}) {
  let bestS = null, tried = false, L = all.filter(p => p.lid === lid && (p.d === sid || p.r === sid));
  if (CL(cid).lessons?.[lid]?.eval) L = L.filter(evalue).slice(0, 3); // leçon évaluée : trois tentatives
  for (const p of L) {
    if (p.stage < 1) continue;
    const c = pCible(cid, p); if (p.n == null || c == null) continue;
    tried = true; if (!p.ok) continue;
    const k = pk(p.d, p.r), st = states[k] = states[k] || pairState(cid, k, all);
    const ci = Math.max(1, Math.min(p.stage, st.after[p.id] || 0)) - 1, e = p.n - c, s = ci + gapIdx(e);
    if (!bestS || s > bestS.s) bestS = { s, ci, e, p };
  }
  if (!bestS && tried) bestS = { s: 0, ci: 0, e: null, p: null };
  return bestS && { ...bestS, pts: cellPts(bestS.s), lv: cellLv(bestS.s) };
}
const METH = [['look', 'Receveur : regard devant après le départ'], ['mark', 'Receveur : départ à la marque humaine'], ['once', 'Donneur et receveur : transmission en un geste']];
const SOC = [['juge', 'Juge de zone exact'], ['chrono', 'Chronométrage et relevé du plot'], ['obs', 'Observateur : régule et conseille'], ['orga', 'Organisateur : départs et rotations']];
const INV = [['warm', 'Échauffement', 1], ['auto', 'Autonomie', 1], ['reps', 'Nombre de tentatives', 2]]; // le dernier nombre est le poids, sur 4
/** Tentatives : tranches de la classe (en %) et points sur 2, fixés par Louis le 2 janvier 2027 */
const TRANCHES = [[10, 2], [15, 1.75], [15, 1.5], [20, 1], [20, .5], [10, .25], [10, .25]];
/** Tentatives de chaque élève dans une leçon : relais notés et courses comptées par le professeur. Dans une même zone on garde le plus grand des deux, sinon la même course compterait deux fois */
const essaisL = (cid, lid) => memo(`essais/${cid}/${lid}`, () => {
  const Z = {}, n = {}, add = (k, s, x) => { const z = Z[k] = Z[k] || {}, e = z[s] = z[s] || [0, 0]; e[x]++; };
  for (const p of passesOf(cid)) if (p.lid === lid) for (const s of [p.d, p.r]) add(p.sit || 'z' + (p.ep || 1), s, 0);
  for (const [k, o] of Object.entries(CL(cid).runs?.[lid] || {})) for (const [s, v] of Object.entries(o)) Object.keys(v).forEach(() => add(k, s, 1));
  for (const o of Object.values(Z)) for (const [s, e] of Object.entries(o)) n[s] = (n[s] || 0) + Math.max(...e); return n;
});
/** Classement de la classe, du début de la séquence jusqu'à la leçon : { élève: { n, ici, rang, sur, pts } }. À égalité, même rang et mêmes points */
const essaisOf = (cid, lid) => memo(`rang/${cid}/${lid}`, () => {
  const L = lessonsOf(cid), T = L.slice(0, L.findIndex(l => l.id === lid) + 1), R = studentsOf(cid).filter(s => T.some(l => att(cid, l.id, s.id) === 'P')).map(s => ({ id: s.id, n: sum(T.map(l => essaisL(cid, l.id)[s.id] || 0)), ici: essaisL(cid, lid)[s.id] || 0 })), N = R.length;
  if (!R.some(x => x.n)) return {}; let c = 0; const B = TRANCHES.map(([p]) => Math.max(1, Math.round((c += p) * N / 100)));
  return Object.fromEntries(R.map(x => { const rang = 1 + R.filter(y => y.n > x.n).length, i = x.n ? B.findIndex(b => rang <= b) : TRANCHES.length - 1; return [x.id, { n: x.n, ici: x.ici, rang, sur: N, pts: TRANCHES[i][1] }]; }));
});
/** Dernière observation de l'enseignant jusqu'à cette leçon */
function obsTeacher(cid, sid, lid, crit, grp) {
  const ls = lessonsOf(cid), i = ls.findIndex(l => l.id === lid);
  for (let j = i; j >= 0; j--) { const o = CL(cid).obs?.[ls[j].id]?.[sid]?.[grp]; if (o) { const v = crit.map(c => o[c[0]]).filter(x => x != null); if (v.length) return { r: sum(v) / (2 * v.length), from: ls[j], n: v.length }; } }
  return null;
}
/** Échauffement observé dans la leçon (0 à 1) : moyenne des couleurs et des gammes. Chaque arrêt coûte un quart. */
function warmAuto(cid, lid, sid) {
  const c = CL(cid), v = Object.entries(c.tap?.[lid] || {}).filter(([k]) => !/^z\d/.test(k)).map(([, o]) => o[sid]).filter(Boolean).map(x => (x - 1) / 4);
  if (c.gam?.[lid] && att(cid, lid, sid) === 'P') v.push(Math.max(0, 1 - Object.keys(c.stops?.[lid]?.[sid] || {}).length / 4));
  return v.length ? avg(v) : null;
}
/** Investissement : pour chaque critère, la dernière valeur connue ; la saisie du professeur passe avant l'échauffement observé. Les tentatives viennent du classement */
function obsInv(cid, sid, lid) {
  const ls = lessonsOf(cid), i = ls.findIndex(l => l.id === lid), v = [], e = essaisOf(cid, lid)[sid];
  for (const [k, , po] of INV) if (k === 'reps') { if (e) v.push([e.pts, po]); } else for (let j = i; j >= 0; j--) { const a = CL(cid).obs?.[ls[j].id]?.[sid]?.inv?.[k] ?? (k === 'warm' && (x => x == null ? null : x * 2)(warmAuto(cid, ls[j].id, sid))); if (a != null && a !== false) { v.push([a, po]); break; } }
  return v.length ? { r: sum(v.map(([a, po]) => a * po)) / (2 * sum(v.map(x => x[1]))), from: ls[i], n: v.length } : null;
}
function obsJudges(cid, sid, lid, all) {
  const v = []; for (const p of all) { if (p.lid !== lid) continue; if (p.r === sid && p.look != null) v.push(p.look); if ((p.r === sid || p.d === sid) && p.once != null) v.push(p.once); }
  return v.length ? { r: sum(v) / v.length, judges: true, n: v.length } : null;
}
function noteOf(cid, sid, lid, all = passesOf(cid), states = {}) {
  const w = settings(), mot = moteur(cid, sid, lid, all, states);
  const tm = obsTeacher(cid, sid, lid, METH, 'meth'), here = tm && tm.from.id === lid;
  const meth = here ? tm : obsJudges(cid, sid, lid, all) || tm, soc = obsTeacher(cid, sid, lid, SOC, 'soc'), inv = obsInv(cid, sid, lid);
  if (!mot) return { mot, meth, soc, inv, bon: bonusOf(cid, sid, lid), note: null };
  const parts = [[mot.pts / 10, w.pMot], [meth?.r, w.pMeth], [soc?.r, w.pSoc], [inv?.r, w.pInv]].filter(x => x[0] != null && x[1] > 0);
  const tot = sum(parts.map(x => x[1])), bon = bonusOf(cid, sid, lid);
  return { mot, meth, soc, inv, bon, note: tot ? Math.min(20, Math.round(sum(parts.map(x => x[0] * x[1])) / tot * 40) / 2 + bon.n) : null, partial: (!meth && w.pMeth > 0) || (!soc && w.pSoc > 0) || ((!inv || inv.n < INV.length) && w.pInv > 0) };
}
/** Notes leçon par leçon ; la note courante est celle de la leçon d'évaluation si elle existe, sinon la dernière */
function notesOf(cid, sid, all = passesOf(cid), states = {}) {
  const L = lessonsOf(cid).filter(l => att(cid, l.id, sid) === 'P').map(l => ({ l, ...noteOf(cid, sid, l.id, all, states) })).filter(x => x.note != null);
  const ev = L.filter(x => x.l.eval); return { list: L, cur: ev[ev.length - 1] || L[L.length - 1] || null };
}

/* ---------- Composition des binômes et groupes ---------- */
function force(cid, sid) { const a = best(cid, sid, 'arrete'), b = best(cid, sid, 'lance'); return a == null && b == null ? null : avg([a, b == null ? null : b - 3].filter(x => x != null)); }
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; };
function makePairs(cid, sids, mode) {
  let a = shuffle(sids);
  if (mode !== 'hasard') { const f = Object.fromEntries(a.map(s => [s, force(cid, s)])); const m = avg(Object.values(f).filter(x => x != null)) || 0; a.sort((x, y) => (f[y] ?? m) - (f[x] ?? m)); }
  const out = []; let odd = null; if (a.length % 2 && a.length > 1) odd = a.splice(Math.floor(a.length / 2), 1)[0];
  if (mode === 'equilibre') while (a.length) out.push(a.length > 1 ? [a.shift(), a.pop()] : [a.shift()]); else while (a.length) out.push(a.splice(0, 2));
  if (odd) out[mode === 'hasard' ? out.length - 1 : Math.floor(out.length / 2)].push(odd);
  return out;
}
function makeGroups(pairs, judges) {
  const n = Math.max(1, Math.floor(pairs.length / 2)), G = {}, ids = [];
  for (let i = 0; i < n; i++) { const id = 'g' + uid() + i, [c] = COLS[i % COLS.length]; ids.push(id); G[id] = { name: 'Groupe ' + (i + 1), color: c, order: i, pairs: {} }; }
  pairs.forEach((m, i) => { const g = G[ids[Math.min(n - 1, Math.floor(i / 2))]]; g.pairs['p' + uid() + i] = { o: Object.keys(g.pairs).length, m: Object.fromEntries(m.map((s, j) => [s, j + 1])) }; });
  judges.forEach((s, i) => { const g = G[ids[i % n]]; (g.judges = g.judges || {})[s] = 1; });
  return G;
}
/** Retire les absents d'une composition reprise et replace les élèves restés seuls */
function repairGroups(cid, lid, G) {
  G = clone(G) || {}; const ok = new Set(presents(cid, lid).map(s => s.id)), ina = new Set(studentsOf(cid).filter(s => att(cid, lid, s.id) === 'I').map(s => s.id)); const seen = new Set(), solo = [];
  for (const [gid, g] of Object.entries(G)) {
    for (const s of Object.keys(g.judges || {})) { if (ina.has(s)) seen.add(s); else { delete g.judges[s]; } }
    for (const [pid, p] of Object.entries(g.pairs || {})) { for (const s of Object.keys(p.m || {})) if (ok.has(s) && !seen.has(s)) seen.add(s); else delete p.m[s]; const m = Object.keys(p.m || {}); if (m.length < 2) { m.forEach(s => solo.push({ s, gid })); m.forEach(s => seen.delete(s)); delete g.pairs[pid]; } }
  }
  ok.forEach(s => { if (!seen.has(s) && !solo.some(x => x.s === s)) solo.push({ s, gid: null }); });
  const addPair = (gid, m) => { const g = G[gid]; g.pairs = g.pairs || {}; g.pairs['p' + uid()] = { o: 1 + Math.max(-1, ...Object.values(g.pairs).map(p => p.o || 0)), m: Object.fromEntries(m.map((s, j) => [s, j + 1])) }; };
  const room = () => Object.entries(G).sort((a, b) => Object.keys(a[1].pairs || {}).length - Object.keys(b[1].pairs || {}).length || a[1].order - b[1].order)[0]?.[0];
  while (solo.length > 1) { const a = solo.shift(); let j = solo.findIndex(x => x.gid && x.gid === a.gid); if (j < 0) j = 0; const b = solo.splice(j, 1)[0]; addPair((Object.keys(G[a.gid]?.pairs || {}).length < 2 && a.gid) || (Object.keys(G[b.gid]?.pairs || {}).length < 2 && b.gid) || room(), [a.s, b.s]); }
  if (solo.length) { const all = Object.entries(G).flatMap(([gid, g]) => Object.entries(g.pairs || {}).map(([pid, p]) => [gid, pid, p])).filter(x => Object.keys(x[2].m).length === 2); const t = all.find(x => x[0] === solo[0].gid) || all[all.length - 1]; if (t) t[2].m[solo[0].s] = 3; }
  ina.forEach(s => { if (!seen.has(s)) { const g = Object.values(G).sort((a, b) => Object.keys(a.judges || {}).length - Object.keys(b.judges || {}).length)[0]; if (g) (g.judges = g.judges || {})[s] = 1; } });
  for (const [gid, g] of Object.entries(G)) if (!Object.keys(g.pairs || {}).length && !Object.keys(g.judges || {}).length) delete G[gid];
  return G;
}

/* ---------- Classe d'exemple (prénoms fictifs) ---------- */
function demoClass() {
  const cid = 'demo' + uid(), now = Date.now(), D = 864e5;
  const names = ['Adam B', 'Aïcha T', 'Camille R', 'Diego M', 'Elsa P', 'Fatou S', 'Gabin L', 'Inès K', 'Jules D', 'Kenza A', 'Léo V', 'Maëlys C', 'Noé F', 'Rayan H', 'Salomé G', 'Tom N'];
  const c = { info: { name: '5e Exemple', level: '5e', dur: 10, createdAt: now, demo: true }, students: {}, lessons: {}, att: {}, groups: {}, perfs: {}, pass: {}, obs: {} };
  const ids = names.map((n, i) => { const id = 's' + i; const [f, l] = n.split(' '); c.students[id] = { first: f, last: l }; return id; });
  const g0 = makeGroups([...Array(8)].map((_, i) => [ids[2 * i], ids[2 * i + 1]]), []);
  let t = now - 15 * D, k = 0; const A = {}, B = {};
  ids.forEach((s, i) => { A[s] = 7 + (i * 5) % 3; B[s] = 10 + (i * 7) % 4; });
  const day = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  [1, 2, 3].forEach((num, li) => {
    const lid = 'l' + num, at = now - (14 - 7 * li) * D - 36e5; t = at;
    c.lessons[lid] = { num, date: day(at), createdAt: at, ep: num === 3 ? 3 : 2 }; c.groups[lid] = clone(g0);
    if (num === 1) ids.forEach(s => { c.perfs['f' + k++] = { lid, sid: s, type: 'arrete', n: A[s], half: 5, at: t += 1e3 }; c.perfs['f' + k++] = { lid, sid: s, type: 'lance', n: B[s], half: 5, at: t += 1e3 }; });
    if (num === 2) c.att[lid] = { s5: 'A', s10: 'I' };
    for (let i = 0; i < 8; i++) {
      const d = ids[2 * i], r = ids[2 * i + 1]; if (num === 2 && (i === 2 || i === 5)) continue;
      const plan = [[1, 1, i % 4 === 3 ? 0 : 1], [1, i % 3 === 0 ? 1 : 0, 1, 1], [1, i % 2 ? 0 : 1, 1, 1]][li];
      plan.forEach((ok, j) => { const fake = { ...c }; DB.data.classes = DB.data.classes || {}; DB.data.classes[cid] = fake; const st = pairState(cid, pk(d, r)).stage; const ci = A[d] + B[r]; c.pass['x' + k++] = { lid, d, r, stage: st, ep: st ? (num === 3 ? 3 : 2) : 1, ok: !!ok, why: ok ? null : ['tard', 'tot', 'arret'][(i + j) % 3], n: ci - 2 + li + (ok ? (i + j) % 2 : -1), cible: ci, dur: 10, look: j % 3 ? 1 : 0, once: ok, at: t += 6e4 }; });
    }
    if (num > 1) ids.forEach((s, i) => { if (!c.att[lid]?.[s]) (c.obs[lid] = c.obs[lid] || {})[s] = { soc: { juge: 1 + (i + num) % 2, chrono: i % 3 ? 2 : 1, obs: i % 4 ? 2 : 1, orga: (i + num) % 3 ? 2 : 1 }, inv: { warm: 2, auto: i % 4 ? 2 : 1 } }; });
  });
  c.lessons.l1.c = { warm: true, solo: true, z1: true }; c.lessons.l2.c = { warm: true, z2: true }; c.lessons.l3.c = { warm: true, z2: true, z3: true }; c.lessons.l3.eval = true;
  c.tap = { l2: { mir: {} }, l3: { rel: {}, z3: {} } }; c.gam = { l3: { at: now - 36e5, dur: 300, end: now - 36e5 + 3e5 } }; c.stops = { l3: { s3: { a: 190 }, s8: { a: 95, b: 210 } } };
  ids.forEach((s, i) => { if (!c.att.l2[s]) c.tap.l2.mir[s] = [5, 5, 4, 3, 5, 4, 5, 2][i % 8]; if (i < 12) c.tap.l3.rel[s] = [5, 4, 5, 5, 3, 5, 4, 1][i % 8]; if (i % 3) c.tap.l3.z3[s] = [5, 4, 3, 4, 2][i % 5]; });
  c.races = {}; [[[0, 1, 2, 3], 0], [[4, 5, 6, 7], 1], [[1, 0, 4, 5], 2]].forEach(([o, j]) => { c.races['r' + j] = { lid: 'l3', at: now - 18e5 + j * 6e4, dur: 10, base: 24, l: Object.fromEntries(o.map((x, i) => { const d = ids[2 * x], r = ids[2 * x + 1]; return [pk(d, r), { d, r, b: A[d] + B[r] + 1, z: 1, c: A[d] + B[r], p: i + 1, ...(i < 2 && { s: 1 }) }]; })) }; });
  DB.data.classes[cid] = c; DB.changed(); return cid;
}
