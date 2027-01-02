'use strict';
/* RENCONTRES ENTRE ÉQUIPES : historique des courses inversées, classements, tournoi.
   Une course inversée ne nourrit jamais un record : elle donne des victoires aux binômes et à leurs groupes.
   tour/<id> = { at, lid, kind: 'b' (binômes) ou 'g' (groupes), p: { p0: { k } | { n, c, m: { <binôme>: 1 } }, p1: … } } dans l'ordre du tirage.
   Les résultats ne sont pas recopiés : ils sont lus dans les courses qui portent t (tournoi) et m (match). */
/** Leçon de référence : celle ouverte, sinon la dernière avec un passage évalué, sinon la dernière */
const lidRenc = cid => { const L = lessonsOf(cid), o = ctx().lid; return (L.find(l => l.id === o) || L.filter(l => l.eval).at(-1) || L.at(-1))?.id; };
const toursOf = cid => ents(CL(cid).tour).sort((a, b) => a.at - b.at);
const equipeN = (cid, x) => x.k ? x.k.split('_').map(s => nm(cid, s)).join(' et ') : `<i class="dot" style="background:${hex(x.c)}"></i>${esc(x.n)}`;
const clesDe = x => x.k ? [x.k] : Object.keys(x.m || {});

/** Victoires des groupes : chaque binôme d'un autre groupe battu dans une course compte pour une. Les groupes sont ceux de la leçon */
function groupesV(cid, lid) {
  const L = lessonsOf(cid), ok = new Set(L.slice(0, L.findIndex(l => l.id === lid) + 1).map(l => l.id)), G = groupsOf(cid, lid).map(g => ({ g, v: 0, d: 0 })), de = {};
  G.forEach(x => x.g.pairs.forEach(p => duos(p.m).forEach(([a, b]) => { de[pk(a, b)] = x; })));
  for (const r of racesOf(cid)) { if (!ok.has(r.lid)) continue; const l = Object.entries(r.l || {});
    l.forEach(([k, x], i) => l.forEach(([q, y], j) => { if (j <= i || de[k] === de[q] || (!x.p && !y.p)) return; const a = (x.p || 99) < (y.p || 99), X = de[k], Y = de[q]; if (X) X[a ? 'v' : 'd']++; if (Y) Y[a ? 'd' : 'v']++; })); }
  return G.filter(x => x.v + x.d).sort((a, b) => b.v - a.v || a.d - b.d);
}

/* ---------- Tournoi ---------- */
/** Ordre des places d'un tableau : les exemptés sont répartis */
const places = n => { let o = [0]; while (o.length < n) { const s = o.length * 2; o = o.flatMap(x => [x, s - 1 - x]); } return o; };
function vainqueur(r, A, B) {
  const a = clesDe(A).map(k => r.l?.[k]).filter(Boolean), b = clesDe(B).map(k => r.l?.[k]).filter(Boolean); if (!a.length || !b.length || ![...a, ...b].some(x => x.p)) return;
  let s = 0; a.forEach(x => b.forEach(y => { if (x.p || y.p) s += (x.p || 99) < (y.p || 99) ? 1 : -1; })); if (!s) { const m = v => Math.min(...v.map(x => x.p || 99)); s = m(a) < m(b) ? 1 : -1; } return s > 0 ? A : B;
}
function tableau(cid, t) {
  const E = Object.entries(t.p || {}).sort((a, b) => a[0].slice(1) - b[0].slice(1)).map(([id, x]) => ({ ...x, id })), n = Math.max(2, 2 ** Math.ceil(Math.log2(E.length || 1))), C = racesOf(cid).filter(r => r.t === t.id), R = [];
  let cur = places(n).map(i => E[i] || null);
  for (let r = 0; cur.length > 1; r++) { const M = []; for (let i = 0; i < cur.length; i += 2) { const A = cur[i], B = cur[i + 1], id = `${r}-${i / 2}`; let w, c; if (r === 0 && (!A || !B)) w = A || B; else if (A && B) for (const x of C) if (x.m === id) { const v = vainqueur(x, A, B); if (v) { w = v; c = x; } } M.push({ id, A, B, w, c, bye: r === 0 && (!A || !B) }); } R.push(M); cur = M.map(m => m.w); }
  return { R, E, champion: cur[0] };
}
const tourNom = (i, n) => ['Finale', 'Demi-finales', 'Quarts de finale', 'Huitièmes de finale'][n - 1 - i] || `Tour ${i + 1}`;
const matchNom = (i, n) => ['Finale', 'Demi-finale', 'Quart de finale', 'Huitième de finale'][n - 1 - i] || `Tour ${i + 1}`;
function tourH(cid, t, prof) {
  const { R, champion } = tableau(cid, t), eq = (x, m, autre) => `<span class="${m.w && x && m.w.id === x.id ? 'w' : m.w && x ? 'l' : ''}">${x ? equipeN(cid, x) : autre}</span>`;
  return `${champion ? `<div class="note okn"><b>${t.kind === 'g' ? 'Groupe vainqueur' : 'Binôme vainqueur'} : ${equipeN(cid, champion)}</b></div>` : ''}<div class="bk" tabindex="0" role="group" aria-label="Tableau du tournoi">${R.map((M, i) => `<div class="bkr"><h3>${tourNom(i, R.length)}</h3><div class="bkm">${M.map(m => m.bye ? `<div class="mt bye">${eq(m.A || m.B, m, '')}<small>Qualifié d'office</small></div>` : `<div class="mt">${eq(m.A, m, 'À venir')}${eq(m.B, m, 'À venir')}${prof && m.A && m.B ? m.c ? `<button class="lnk" data-a="rcDel" data-id="${m.c.id}">Annuler ce résultat</button>` : `<button class="btn sm pri" data-a="tRun" data-id="${t.id}" data-m="${m.id}">Courir ce match</button>` : ''}</div>`).join('')}</div></div>`).join('')}</div>`;
}
function tournoiH(cid, lid, prof) {
  const T = toursOf(cid), t = T.at(-1), ev = CL(cid).lessons?.[lid]?.eval, nb = ev ? teams(cid, lid).length : 0, ng = ev ? new Set(teams(cid, lid).map(u => u.g.id)).size : 0;
  const neuf = prof ? ev ? `<section class="card"><h2>${t ? 'Nouveau tournoi' : 'Lancer un tournoi'}</h2><p>Le tirage au sort forme le tableau. Chaque match est une course inversée, et son résultat rejoint l'historique.</p><div class="row"><button class="btn ${t ? '' : 'pri'}" data-a="tNew" data-k="b" ${nb < 2 ? 'disabled' : ''}>Entre binômes (${nb})</button><button class="btn" data-a="tNew" data-k="g" ${ng < 2 ? 'disabled' : ''}>Entre groupes (${ng})</button></div><p class="small muted">Entre groupes, tous les binômes des deux groupes courent ensemble. Le groupe qui gagne le plus de duels passe au tour suivant. À égalité, c'est celui du premier arrivé.</p></section>` : `<div class="note">Pour lancer un tournoi, ouvrez une leçon où « Passage évalué » est coché.</div>` : '';
  const vieux = T.slice(0, -1).reverse().map(x => [x, tableau(cid, x).champion]).filter(x => x[1]);
  return `${t ? `<section class="sec"><div class="sec-h"><h2>Tournoi ${t.kind === 'g' ? 'des groupes' : 'des binômes'}</h2>${prof ? `<button class="lnk" data-a="tDel" data-id="${t.id}">Supprimer ce tournoi</button>` : ''}</div>${tourH(cid, t, prof)}</section>` : prof ? '' : empty('Aucun tournoi pour l\'instant.')}${neuf}${vieux.length ? `<section class="card"><h2>Tournois précédents</h2><ul>${vieux.map(([x, c]) => `<li>${new Date(x.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} : ${equipeN(cid, c)}</li>`).join('')}</ul></section>` : ''}`;
}
A.tNew = d => {
  const cid = S.cid, lid = lidRenc(cid), R = rowsOf(cid, lid).filter(x => x.base != null), U = teams(cid, lid), L = d.k === 'g'
    ? groupsOf(cid, lid).map(g => ({ n: g.name, c: g.color, m: Object.fromEntries(U.filter(u => u.g.id === g.id).map(u => R.find(x => x.g.id === g.id && u.m.includes(x.d) && u.m.includes(x.r))).filter(Boolean).map(x => [x.k, 1])) })).filter(g => Object.keys(g.m).length)
    : U.map(u => R.find(x => u.m.includes(x.d) && u.m.includes(x.r))).filter(Boolean).map(x => ({ k: x.k }));
  if (L.length < 2) return toast('Il faut au moins deux équipes avec un record ou une cible.'); DB.push(P(cid, 'tour'), { at: Date.now(), lid, kind: d.k, p: Object.fromEntries(shuffle(L).map((x, i) => ['p' + i, x])) }); toast('Tirage au sort fait.', { cls: 'ok' });
};
A.tDel = async d => { const cid = S.cid, t = clone(CL(cid).tour?.[d.id]); if (!await ask('Supprimer ce tournoi ?', 'Le tableau est effacé. Les courses déjà courues restent dans l\'historique.', 'Supprimer', true)) return; DB.set(P(cid, 'tour/' + d.id), null); toast('Tournoi supprimé.', { undo: () => DB.set(P(cid, 'tour/' + d.id), t) }); };
A.tRun = d => {
  const cid = S.cid, lid = lidRenc(cid), t = toursOf(cid).find(x => x.id === d.id), m = t && tableau(cid, t).R.flat().find(x => x.id === d.m); if (!m?.A || !m.B) return; if (!CL(cid).lessons[lid].eval) return toast('Ouvrez une leçon où « Passage évalué » est coché.');
  const ok = new Set(rowsOf(cid, lid).filter(x => x.base != null).map(x => x.k)), k = [m.A, m.B].map(x => clesDe(x).filter(y => ok.has(y))), manque = [m.A, m.B].find((x, i) => !k[i].length);
  if (manque) return toast(`${$txt(equipeN(cid, manque))} ne peut pas courir aujourd'hui : absent, ou binôme changé dans cette leçon.`, { ms: 6000 });
  videI(); Object.assign(S, { rc: k.flat(), rm: { t: t.id, m: m.id } }); go('lesson', { lid, lt: 'eval', em: 'inv' });
};
const $txt = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
/** Nom du match en cours de saisie, pour le rappeler sur l'écran de la course */
function matchTxt(cid, rm) { const t = rm && toursOf(cid).find(x => x.id === rm.t); if (!t) return ''; return `Tournoi ${t.kind === 'g' ? 'des groupes' : 'des binômes'}, ${matchNom(+rm.m.split('-')[0], tableau(cid, t).R.length).toLowerCase()}`; }

/* ---------- Historique et classements ---------- */
function courseH(cid, r, prof) {
  const a = Object.values(r.l || {}).sort((x, y) => (x.p || 99) - (y.p || 99)), mt = matchTxt(cid, r.t && { t: r.t, m: r.m }); if (!a.length) return '';
  return `<div><div class="grow"><b>Victoire ${victoireT(cid, r)}</b><p class="small">${a.length === 2 && r.e !== 'g' ? `contre ${duoN(cid, a[1])}` : a.slice(r.e === 'g' ? 0 : 1).map(x => x.p ? `${ieme(x.p)} : ${duoN(cid, x)}` : `${duoN(cid, x)} : non classé`).join(' · ')}</p></div>${mt ? `<span class="pill">${mt}</span>` : ''}${prof ? `<button class="lnk" data-a="rcDel" data-id="${r.id}">Retirer</button>` : ''}</div>`;
}
function histH(cid, prof) {
  const C = racesOf(cid).reverse(), K = {}; C.forEach(r => Object.entries(r.l || {}).forEach(([k, x]) => { K[k] = x; })); if (!C.length) return empty('Aucune course inversée pour l\'instant. L\'historique se remplit à chaque course enregistrée.');
  const f = K[S.rf] ? S.rf : '', L = lessonsOf(cid).reverse(), Lc = L.filter(l => C.some(r => r.lid === l.id)), fl = Lc.some(l => l.id === S.rl) ? S.rl : '', D = f && duels(cid, lessonsOf(cid).at(-1).id)[f], n = D ? Object.values(D.adv) : [];
  return `<div class="row rff"><label class="f"><span>Afficher</span><select data-c="rf" aria-label="Binôme à afficher"><option value="">Toutes les équipes</option>${Object.entries(K).map(([k, x]) => [k, duoN(cid, x)]).sort((a, b) => a[1].localeCompare(b[1], 'fr')).map(([k, n]) => `<option value="${k}" ${k === f ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="f"><span>Leçon</span><select data-c="rl"><option value="">Toutes</option>${Lc.map(l => `<option value="${l.id}" ${l.id === fl ? 'selected' : ''}>${l.num}</option>`).join('')}</select></label></div>${D ? `<p><b>${pl(sum(n.map(x => x[0])), 'duel gagné', 'duels gagnés')}, ${pl(sum(n.map(x => x[1])), 'perdu', 'perdus')}.</b> ${pl(D.bat, 'binôme battu', 'binômes battus')} sur la séquence.</p>` : ''}
  ${Lc.filter(l => !fl || l.id === fl).map(l => { const c = C.filter(r => r.lid === l.id && (!f || r.l?.[f])); return c.length ? `<section class="sec"><h3>${lessonT(l)}, ${dateFr(l.date)} <span class="pill">${pl(c.length, 'course')}</span></h3><div class="lrow">${c.map(r => courseH(cid, r, prof)).join('')}</div></section>` : ''; }).join('') || empty('Aucune course avec ces filtres.')}`;
}
for (const k of ['rf', 'rl']) CH[k] = el => { S[k] = el.value; keepS(); render(); };
/** Un tableau des victoires : lignes { n: nom, c: courses, v, d, plus } déjà triées */
const rgT = (L, x) => ieme(L.filter(y => y.v > x.v || (y.v === x.v && y.d < x.d)).length + 1), pct = x => x.v + x.d ? fr(x.v / (x.v + x.d) * 100, 0) + ' %' : '–', triV = (a, b) => b.v - a.v || a.d - b.d || b.c - a.c;
const tabV = (qui, L, cols = []) => `<div class="scroll tv"><table><thead><tr><th class="n">Rang</th><th class="name">${qui}</th><th class="n">Victoires</th><th class="n">Défaites</th><th class="n">Courses</th><th class="n">Réussite</th>${cols.map(c => `<th class="n">${c[0]}</th>`).join('')}</tr></thead><tbody>${L.map(x => `<tr class="${x.v && rgT(L, x) === '1er' ? 'un' : ''}"><td class="n">${x.c ? rgT(L, x) : '–'}</td><td class="name">${x.n}</td><td class="n"><b class="vv">${x.v}</b></td><td class="n">${x.d}</td><td class="n">${x.c}</td><td class="n">${pct(x)}</td>${cols.map(c => `<td class="n">${c[1](x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function victB(cid, lid) { const D = duels(cid, lid), ok = new Set(lessonsOf(cid).slice(0, lessonsOf(cid).findIndex(l => l.id === lid) + 1).map(l => l.id)), C = racesOf(cid).filter(r => ok.has(r.lid)), top = tetes(D); return Object.values(D).map(x => ({ x, n: `<button class="lnk" data-a="rfVoir" data-k="${x.k}">${duoN(cid, x)}</button>`, c: C.filter(r => r.l?.[x.k]).length, v: sum(Object.values(x.adv).map(a => a[0])), d: sum(Object.values(x.adv).map(a => a[1])), bat: x.bat, plus: top.includes(x) })).sort(triV); }
function victG(cid, lid) { const C = racesOf(cid), de = g => new Set(g.pairs.flatMap(p => duos(p.m).map(([a, b]) => pk(a, b)))); return groupesV(cid, lid).map(x => { const k = de(x.g); return { ...x, n: `<b><i class="dot" style="background:${hex(x.g.color)}"></i>${esc(x.g.name)}</b><br><small class="muted">${x.g.pairs.map(p => teamN(cid, p.m)).join(' · ')}</small>`, c: C.filter(r => Object.keys(r.l || {}).some(q => k.has(q))).length }; }).sort(triV); }
function victE(cid, lid) { const D = Object.values(duels(cid, lid)), C = racesOf(cid); return studentsOf(cid).map(s => { const m = D.filter(x => x.d === s.id || x.r === s.id); return { n: `<button class="lnk" data-a="stu" data-sid="${s.id}">${esc(sname(s, cid))}</button>`, c: C.filter(r => Object.values(r.l || {}).some(x => x.d === s.id || x.r === s.id)).length, v: sum(m.flatMap(x => Object.values(x.adv).map(a => a[0]))), d: sum(m.flatMap(x => Object.values(x.adv).map(a => a[1]))), pt: m.length }; }).sort(triV); }
const tabB = (cid, lid) => `${tabV('Binôme', victB(cid, lid), [['Binômes battus', x => x.bat], ['Bonus', x => x.plus ? '<span class="pill ok">+1 point</span>' : '–']])}<p class="small muted">Une victoire : un adversaire battu dans une course. Binôme battu : plus de victoires que de défaites contre lui, sur toute la séquence. Celui qui en bat le plus gagne 1 point bonus. Touchez un binôme pour voir ses rencontres.</p>`;
const tabG = (cid, lid) => { const L = victG(cid, lid); return L.length ? `${tabV('Groupe', L)}<p class="small muted">Une victoire : un binôme d'un autre groupe battu dans une course. Les groupes sont ceux de la leçon ${CL(cid).lessons[lid].num}, avec toutes les courses de leurs binômes.</p>` : empty('Pas encore de course entre deux groupes.'); };
/** Classements : deux tableaux des victoires, un bouton pour passer de l'un à l'autre (Louis, V29) */
function classH(cid, lid) {
  if (!racesOf(cid).length) return empty('Les classements apparaissent après la première course inversée.'); const g = S.cv === 'g';
  return `<div class="row">${seg(g ? 'g' : 'b', [['b', 'Binômes'], ['g', 'Groupes']], 'cvTab')}</div><section class="sec"><h2>Victoires des ${g ? 'groupes' : 'binômes'}</h2>${g ? tabG(cid, lid) : tabB(cid, lid)}</section>`;
}
A.cvTab = d => { S.cv = d.val; keepS(); render(); };
A.rfVoir = d => { S.rf = d.k; S.rl = ''; if (S.v === 'class') S.hv = 'r'; else S.rt = 'hist'; keepS(); render(); scrollTo(0, 0); };
/** Onglet Historique de la classe : toutes les rencontres et leurs statistiques, sur la séquence */
function tHist(cid) {
  const L = lessonsOf(cid), C = racesOf(cid), lid = L.at(-1)?.id; if (!C.length || !lid) return empty('Aucune rencontre pour l\'instant. L\'historique se remplit à chaque course inversée enregistrée, dans « Passage évalué ».');
  const lg = L.filter(l => groupsOf(cid, l.id).length).at(-1)?.id || lid, B = victB(cid, lid), G = victG(cid, lg), E = victE(cid, lid), v = ['r', 'b', 'g', 'e'].includes(S.hv) ? S.hv : 'r', un = X => { const M = X.filter(x => x.v && x.v === X[0].v && x.d === X[0].d); return M.length; }, jam = E.filter(x => !x.c).length;
  return `<section class="kpis">${kpi(C.length, C.length > 1 ? 'courses' : 'course')}${(n => kpi(n, n > 1 ? 'leçons avec des rencontres' : 'leçon avec des rencontres'))(new Set(C.map(r => r.lid)).size)}${kpi(fr(avg(E.map(x => x.c)), 1), 'courses par élève en moyenne')}${kpi(jam, jam > 1 ? 'élèves n\'ont pas encore couru' : 'élève n\'a pas encore couru')}<div class="kpi kn"><b>${!un(B) ? '–' : un(B) > 1 ? `${un(B)} à égalité` : duoN(cid, B[0].x)}</b><span>binôme le plus victorieux${un(B) ? `, ${pl(B[0].v, 'victoire')}` : ''}</span></div><div class="kpi kn"><b>${!un(G) ? '–' : un(G) > 1 ? `${un(G)} à égalité` : esc(G[0].g.name)}</b><span>groupe le plus victorieux${un(G) ? `, ${pl(G[0].v, 'victoire')}` : ''}</span></div></section>
  <div class="row hvs">${seg(v, [['r', 'Rencontres'], ['b', 'Binômes'], ['g', 'Groupes'], ['e', 'Élèves']], 'hvTab')}</div>
  ${v === 'b' ? tabB(cid, lid) : v === 'g' ? tabG(cid, lg) : v === 'e' ? `${tabV('Élève', E, [['Partenaires', x => x.pt]])}<p class="small muted">Les victoires d'un élève sont celles de tous ses binômes.</p>` : histH(cid, true)}`;
}
A.hvTab = d => { S.hv = d.val; keepS(); render(); };
V.renc = () => {
  const { cid } = ctx(), lid = lidRenc(cid), prof = !S.k, t = S.rt || 'hist'; if (!CL(cid).info || !lid) return null;
  return { t: 'Rencontres', s: `${esc(CL(cid).info.name)} · courses inversées`, b: tabsH(t, [['hist', 'Historique'], ['clas', 'Classements'], ['tour', 'Tournoi']], 'rtab', 'fit') + (t === 'clas' ? classH(cid, lid) : t === 'tour' ? tournoiH(cid, lid, prof) : histH(cid, prof)) };
};
A.rtab = d => { S.rt = d.t; go('renc'); };
const rencBtn = (cls = '') => `<button class="btn ${cls}" data-a="nav" data-v="renc" data-rd="lesson">Rencontres et tournoi</button>`;
