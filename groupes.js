'use strict';
/* COMPOSER LES GROUPES : à la main, prénom après prénom, ou par groupes de 4 ou de 5 (demande de Louis, 2 janvier 2027).
   Un groupe de 5 = un binôme et un trio ; dans le trio, les élèves tournent et chacun peut courir avec tous les membres du groupe.
   Brouillon, sur cet appareil seulement : S.cp = { lid, k: 4 ou 5, G: [{ n: [2, 3], m: [[élèves], [élèves]] }], a: [groupe, binôme] } */
/** Effectif de chaque groupe pour p élèves, en groupes de 4 (un 5e s'il le faut) ou de 5 (des groupes de 4 s'il le faut) */
function tailles(p, k) {
  if (p < 1) return []; const g = k === 5 ? Math.ceil(p / 5) : Math.floor(p / 4) || 1, r = p - 4 * g;
  return r >= 0 && r <= g ? Array.from({ length: g }, (_, i) => i < r ? 5 : 4) : Array(Math.ceil(p / 4)).fill(4);
}
/** Binômes et trios pour des groupes de 5, deux équipes par groupe */
function pairs5(cid, sids, mode) {
  const T = tailles(sids.length, 5); if (sum(T) !== sids.length) return makePairs(cid, sids, mode);
  const a = makePairs(cid, sids, mode === 'hasard' ? 'hasard' : 'proche').flat(), trio = T.filter(x => x === 5).length, mid = mode === 'equilibre' ? a.splice(Math.floor((a.length - trio) / 2), trio) : [];
  return T.flatMap(n => mode === 'equilibre' ? [[a.shift(), a.pop()], [a.shift(), a.pop(), ...(n === 5 ? [mid.shift()] : [])]] : [a.splice(0, 2), a.splice(0, n - 2)]);
}
const cpG = n => ({ n: [2, n - 2], m: [[], []] });
const cpPris = cp => new Set(cp.G.flatMap(g => g.m.flat()));
/** Le brouillon de la leçon, sans les élèves notés absents depuis */
function cpNow() { const cp = S.cp; if (cp?.lid !== S.lid || cp.cid !== S.cid) return null; const ici = new Set(presents(S.cid, S.lid).map(s => s.id)); cp.G.forEach(g => { g.m = g.m.map(m => m.filter(s => ici.has(s))); }); return cp; }
/** Place suivante : dans le binôme touché, sinon la première libre après lui, puis depuis le début */
function cpPlace(cp) {
  const L = cp.G.flatMap((g, i) => g.n.map((n, b) => ({ i, b, ok: g.m[b].length < n }))), d = cp.a ? L.findIndex(x => x.i === cp.a[0] && x.b === cp.a[1]) : 0, o = [...L.slice(Math.max(0, d)), ...L.slice(0, Math.max(0, d))];
  return o.find(x => x.ok) || null;
}
function composeH(cid, lid, cp) {
  const pris = cpPris(cp), P1 = presents(cid, lid), reste = P1.filter(s => !pris.has(s.id)), pl0 = cpPlace(cp), seuls = cp.G.flatMap(g => g.m).filter(m => m.length === 1).map(m => m[0]), vit = s => { const a = best(cid, s, 'arrete'), b = best(cid, s, 'lance'); return a == null && b == null ? '' : `${a ?? '–'} · ${b ?? '–'}`; }, nv = reste.some(s => vit(s.id)), eq = (g, b) => g.n[b] === 3 ? 'Trio' : `Binôme ${b + 1}`;
  return `<div class="cpt"><div class="row">${seg(cp.k, [[4, 'Groupes de 4'], [5, 'Groupes de 5']], 'cpK')}<span class="grow"></span><span class="pill ${reste.length ? 'warn' : 'ok'}">${reste.length ? `${pl(reste.length, 'élève')} à placer` : 'Tout le monde est placé'}</span></div>
  ${reste.length ? `<p>Touchez les prénoms l'un après l'autre. Place suivante : <b>${pl0 ? `Groupe ${pl0.i + 1}, ${eq(cp.G[pl0.i], pl0.b).toLowerCase()}` : 'un nouveau groupe'}</b></p><div class="cpn">${P1.map(s => { const g = cp.G.findIndex(x => x.m.flat().includes(s.id)); return g >= 0 ? `<button class="chip mis" data-a="cpOff" data-sid="${s.id}" aria-label="Retirer ${nm(cid, s.id)} du groupe ${g + 1}">${nm(cid, s.id)}<small>G${g + 1}</small></button>` : `<button class="chip" data-a="cpPut" data-sid="${s.id}">${nm(cid, s.id)}${vit(s.id) ? `<small>${vit(s.id)}</small>` : ''}</button>`; }).join('')}</div>${nv ? '<p class="small muted">À côté du prénom, les meilleurs plots en course seul : départ arrêté · départ lancé.</p>' : ''}` : ''}</div>
  <div class="grid cpg">${cp.G.map((g, i) => `<div class="card gc" style="--g:${COLS[i % COLS.length][1]}"><div class="row nw"><h3 class="grow">Groupe ${i + 1}</h3><button class="btn sm" data-a="cpT" data-g="${i}">${g.n[1] === 3 ? 'Passer à 4' : 'Passer à 5'}</button></div>${g.n.map((n, b) => `<div class="pr"><span class="small muted">${eq(g, b)}</span><div class="chips">${g.m[b].map(s => `<button class="chip sel" data-a="cpOff" data-sid="${s}" aria-label="Retirer ${nm(cid, s)}">${nm(cid, s)}</button>`).join('')}${Array.from({ length: n - g.m[b].length }, (_, j) => { const on = pl0 && pl0.i === i && pl0.b === b && j === 0 && reste.length; return `<button class="chip drop ${on ? 'ici' : ''}" data-a="cpIci" data-g="${i}" data-b="${b}" aria-label="Place libre, groupe ${i + 1}">${on ? 'Ici' : 'Libre'}</button>`; }).join('')}</div></div>`).join('')}</div>`).join('')}</div>
  <p class="small muted">Touchez une place libre pour la remplir en premier, ou un prénom placé pour le retirer. Dans un trio, les trois élèves courent à tour de rôle.</p>
  ${seuls.length ? `<div class="note">${seuls.map(s => nm(cid, s)).join(', ')} : sans partenaire pour l'instant.</div>` : ''}
  <div class="row"><button class="btn pri big" data-a="cpOk" ${pris.size ? '' : 'disabled'}>Enregistrer les groupes</button>${reste.length ? '<button class="btn" data-a="cpRest">Placer les autres au hasard</button>' : ''}<button class="btn" data-a="cpPlus">Ajouter un groupe</button><span class="grow"></span>${pris.size ? '<button class="btn" data-a="cpVide">Tout vider</button>' : ''}<button class="btn" data-a="cpNon">Annuler</button></div>`;
}
const cpFait = () => { keepS(); render(); };
A.cpNew = d => { const { cid, lid } = S, k = +d.k || 4, n = presents(cid, lid).length; if (n < 2) return toast('Il faut au moins deux présents.'); S.edit = false; S.sel = null; S.cp = { cid, lid, k, G: tailles(n, k).map(cpG), a: null }; cpFait(); $('.cpt')?.scrollIntoView({ block: 'start' }); };
const cpMet = (cp, s) => { let p = cpPlace(cp); if (!p) { cp.G.push(cpG(cp.k)); p = { i: cp.G.length - 1, b: 0 }; } cp.G[p.i].m[p.b].push(s); cp.a = [p.i, p.b]; };
A.cpPut = d => { const cp = cpNow(); if (!cp || cpPris(cp).has(d.sid)) return; cpMet(cp, d.sid); cpFait(); };
A.cpOff = d => { const cp = cpNow(); if (!cp) return; cp.G.forEach((g, i) => g.m.forEach((m, b) => { const j = m.indexOf(d.sid); if (j >= 0) { m.splice(j, 1); cp.a = [i, b]; } })); cpFait(); };
A.cpIci = d => { const cp = cpNow(); if (!cp) return; cp.a = [+d.g, +d.b]; cpFait(); };
A.cpT = d => { const cp = cpNow(), g = cp?.G[d.g]; if (!g) return; if (g.n[1] === 3) { g.n[1] = 2; g.m[1].splice(2); } else { g.n[1] = 3; if (g.m[1].length < 3) cp.a = [+d.g, g.m[0].length < 2 ? 0 : 1]; } cpFait(); };
A.cpPlus = () => { const cp = cpNow(); if (!cp) return; cp.G.push(cpG(cp.k)); cp.a = [cp.G.length - 1, 0]; cpFait(); };
A.cpVide = () => { const cp = cpNow(); if (cp) A.cpNew({ k: cp.k }); };
A.cpNon = () => { S.cp = null; cpFait(); };
/** Change la taille : les groupes commencés restent, les places encore vides sont recalculées */
A.cpK = d => { const cp = cpNow(); if (!cp) return; cp.k = +d.val; const G = cp.G.filter(g => g.m.flat().length), libre = sum(G.map(g => sum(g.n) - g.m.flat().length)), r = presents(S.cid, S.lid).length - cpPris(cp).size - libre; cp.G = [...G, ...tailles(r, cp.k).map(cpG)]; cp.a = null; cpFait(); };
A.cpRest = () => { const cp = cpNow(); if (!cp) return; const pris = cpPris(cp); shuffle(presents(S.cid, S.lid).map(s => s.id).filter(s => !pris.has(s))).forEach(s => cpMet(cp, s)); cpFait(); };
A.cpOk = async () => {
  const cp = cpNow(); if (!cp) return; const { cid, lid } = S, pris = cpPris(cp), r = presents(cid, lid).filter(s => !pris.has(s.id)).length, L = cp.G.filter(g => g.m.flat().length); if (!L.length) return;
  if (r && !await ask('Enregistrer quand même ?', `${pl(r, 'élève')} ${r > 1 ? 'ne sont dans aucun groupe' : 'n\'est dans aucun groupe'}.`, 'Enregistrer les groupes')) return;
  const ids = L.map((_, i) => 'g' + uid() + i), G = Object.fromEntries(L.map((g, i) => [ids[i], { name: 'Groupe ' + (i + 1), color: COLS[i % COLS.length][0], order: i, pairs: Object.fromEntries(g.m.filter(m => m.length).map((m, b) => ['p' + uid() + b, { o: b, m: Object.fromEntries(m.map((s, j) => [s, j + 1])) }])) }]));
  studentsOf(cid).filter(s => att(cid, lid, s.id) === 'I').forEach((s, i) => { const g = G[ids[i % ids.length]]; (g.judges = g.judges || {})[s.id] = 1; });
  S.cp = null; S.edit = false; keepS(); gSet(G, 'Groupes enregistrés.'); render();
};
