'use strict';
/* COURSES INVERSÉES : chacun part du plot de son projet, arrivée commune à la ligne 0. Quatre façons de choisir les adversaires (demande de Louis, 2 janvier 2027) :
   binômes ou groupes, libres ou tirés au sort. Le même écran sert au professeur et au kiosque « Course inversée ».
   inv/<leçon>/<id> = { at, k: 'b' (binômes) ou 'g' (groupes), l: { m0: { a, b }, … } dans l'ordre des courses, x: { <équipe>: courses en moins } }
   a et b : élèves du binôme (ou trio) réunis par _, ou groupe. Le résultat est lu dans la course qui porte w (tirage) et wm (rencontre) ; e: 'g' = course entre groupes. */
const IM = { bl: ['Binôme contre binôme', 'Adversaires au choix'], ba: ['Binôme contre binôme', 'Tirage au sort'], gl: ['Groupe contre groupe', 'Adversaires au choix'], ga: ['Groupe contre groupe', 'Tirage au sort'] };
const IMK = Object.keys(IM);
const coursesL = (cid, lid) => racesOf(cid).filter(r => r.lid === lid);
/** Binômes et trios qui peuvent courir : un couple chacun, celui qui a le moins couru dans la leçon */
function equipesI(cid, lid) {
  const C = coursesL(cid, lid), n = k => C.filter(r => r.l?.[k]).length, R = rowsOf(cid, lid).filter(x => x.base != null);
  return teams(cid, lid).map(u => { const c = R.filter(x => x.g.id === u.g.id && u.m.includes(x.d) && u.m.includes(x.r)).sort((a, b) => n(a.k) - n(b.k))[0]; return c && { id: u.m.slice().sort().join('_'), m: u.m, g: u.g, k: c.k, n: C.filter(r => Object.values(r.l || {}).some(x => u.m.includes(x.d) && u.m.includes(x.r))).length }; }).filter(Boolean);
}
const coteK = (E, kind, id) => E.filter(e => kind === 'g' ? e.g.id === id : e.id === id).map(e => e.k);
const coteN = (cid, lid, kind, id) => { if (kind === 'b') return teamN(cid, id.split('_')); const g = groupsOf(cid, lid).find(x => x.id === id); return g ? `<i class="dot" style="background:${hex(g.color)}"></i>${esc(g.name)}` : 'Groupe retiré'; };
/** Se sont-ils déjà affrontés dans la leçon ? 2 = face à face, 1 = dans une course entre groupes, 0 = jamais */
function dejaVus(cid, lid, kind) {
  const C = coursesL(cid, lid).map(r => ({ e: r.e, x: Object.values(r.l || {}) })), la = (x, id) => kind === 'g' ? x.some(y => y.g === id) : x.some(y => id.split('_').includes(y.d) && id.split('_').includes(y.r));
  return (a, b) => Math.max(0, ...C.map(c => la(c.x, a) && la(c.x, b) ? kind === 'g' ? c.e === 'g' ? 2 : 0 : c.e === 'g' ? 1 : 2 : 0));
}
/** Tire des rencontres en évitant les paires interdites ; le moins possible d'équipes sans adversaire. ex = nombre de fois déjà restées sans adversaire */
function tirer(ids, interdits, ex = {}) {
  const O = shuffle(ids).sort((a, b) => (ex[b] || 0) - (ex[a] || 0));
  for (let e = ids.length % 2; e <= ids.length - 2; e += 2) for (const non of interdits) {
    let pas = 0; const f = (q, e) => { if (!q.length) return { m: [], x: [] }; if (++pas > 20000) return null; const [a, ...r] = q; for (const b of r) if (!non(a, b)) { const s = f(r.filter(y => y !== b), e); if (s) return { m: [[a, b], ...s.m], x: s.x }; } if (e > 0) { const s = f(r, e - 1); if (s) return { m: s.m, x: [a, ...s.x] }; } return null; };
    const s = f(O, e); if (s) return s;
  }
  return null;
}
const tiragesI = (cid, lid, kind) => ents(CL(cid).inv?.[lid]).filter(t => t.k === kind).sort((a, b) => a.at - b.at);
/** Rencontres d'un tirage, avec leur course si elle est courue, et si elles peuvent l'être aujourd'hui */
function rencontresI(cid, lid, t) {
  const C = racesOf(cid), E = equipesI(cid, lid);
  return Object.entries(t.l || {}).sort((a, b) => a[0].slice(1) - b[0].slice(1)).map(([id, { a, b }]) => { const ka = coteK(E, t.k, a), kb = coteK(E, t.k, b); return { id, a, b, ks: [...ka, ...kb], ok: ka.length > 0 && kb.length > 0, c: C.filter(r => r.w === t.id && r.wm === id).at(-1) }; });
}
/** Gagnant d'une course entre deux groupes : le plus de duels gagnés, puis le premier arrivé */
function gagneG(r) { const G = [...new Set(Object.values(r.l || {}).map(x => x.g))]; if (G.length < 2) return null; const c = g => ({ g, m: Object.fromEntries(Object.entries(r.l).filter(([, x]) => x.g === g).map(([k]) => [k, 1])) }); return vainqueur(r, c(G[0]), c(G[1]))?.g || null; }
const victoireT = (cid, r) => { const g = r.e === 'g' && gagneG(r), w = Object.values(r.l || {}).sort((x, y) => (x.p || 99) - (y.p || 99))[0]; if (g) return 'de ' + esc(groupsOf(cid, r.lid).find(x => x.id === g)?.name || 'Groupe retiré'); return deN(duoN(cid, w)); };

/** Façons proposées : toutes au professeur, celles qu'il a cochées au kiosque */
const modesI = () => { const L = (S.k ? S.k.im : null) || IMK; return IMK.filter(k => L.includes(k)); };
const modeI = () => { const M = modesI(); return M.includes(S.iv) ? S.iv : M[0]; };
const imCoches = () => { const L = IMK.filter(k => (S.im || IMK).includes(k)); return L.length ? L : IMK; };
const videI = () => Object.assign(S, { rc: [], ro: [], rg: [], rm: null, rw: null, rb: null });
A.imode = d => { videI(); S.iv = d.k; keepS(); render(); };
A.imCk = d => { const L = imCoches(); S.im = L.includes(d.k) ? L.length > 1 ? L.filter(k => k !== d.k) : L : [...L, d.k]; if (L.length === 1 && L[0] === d.k) toast('Gardez au moins une façon de courir.'); keepS(); render(); };
/** Bandeau du kiosque, avec ce que les élèves pourront choisir */
const kioInv = () => `${kioBar('inv')}<section class="imck" role="group" aria-label="Ce que le kiosque propose"><p class="small"><b>Le kiosque propose :</b></p>${IMK.map(k => { const on = imCoches().includes(k); return `<button class="chip ${on ? 'sel' : ''}" aria-pressed="${on}" data-a="imCk" data-k="${k}">${k[0] === 'b' ? 'Binômes' : 'Groupes'}, ${k[1] === 'l' ? 'au choix' : 'tirage au sort'}</button>`; }).join('')}</section>`;

/** Où part chaque couple : au plot de son projet (son record, sinon sa cible). Tous courent vers la ligne 0, l'arrivée commune (Louis, V28) */
const departs = (cid, sel) => sel.map(x => ({ p: x.base, a: x.base * spacing(durOf(cid)) }));
/** Piste vue de dessus, à l'échelle : arrivée à gauche, à la ligne 0, et le plot de départ de chaque couloir */
function departsH(cid, sel) {
  const D = departs(cid, sel), mx = Math.max(...D.map(d => d.p)), mn = Math.min(...D.map(d => d.p)), F = mx + 1.5, pc = p => `${p / F * 100}%`, pas = mx > 12 ? 5 : 2, T = Array.from({ length: Math.floor(mx / pas) }, (_, i) => (i + 1) * pas), tot = D.length > 1 && mx > mn;
  return `<div class="stack"><h3>2. Placer les départs</h3><div class="inv"><div class="ech" aria-hidden="true"><span style="left:0">Arrivée</span>${T.map(p => `<span class="m" style="left:${pc(p)}">${p}</span>`).join('')}</div>${sel.map((x, i) => { const { p, a } = D[i]; return `<div><div class="row nw"><b class="grow">Couloir ${i + 1} : ${duoN(cid, x)}</b>${(x.lib || !S.k) ? `<span class="stp"><button data-a="rbSet" data-k="${x.k}" data-n="${p - 1}" aria-label="Un plot de moins">−</button><span class="num">Départ plot ${p}</span><button data-a="rbSet" data-k="${x.k}" data-n="${p + 1}" aria-label="Un plot de plus">+</button></span>` : `<span class="num">Départ plot ${p}</span>`}</div>${x.lib ? '<p class="small">Pas encore de record ni de cible : réglez le plot de départ.</p>' : ''}<div class="trk" role="img" aria-label="Départ au plot ${p}, ${fr(a)} mètres à courir jusqu'à la ligne 0">${T.map(t => `<s style="left:${pc(t)}"></s>`).join('')}<u style="left:${pc(p)}"></u><i style="left:${pc(p)}"></i><em style="right:calc(${pc(F - p)} + 30px)">Plot ${p} · ${fr(a)} m</em></div></div>`; }).join('')}</div><p class="small">Chaque binôme part du plot de son projet et court vers la ligne 0.${tot ? ` Le plus loin part ${fr((mx - mn) * spacing(durOf(cid)))} m ${sel.length > 2 ? 'derrière le plus près' : 'derrière l\'autre'}.` : ''} Posez les lattes à la même distance du départ que d'habitude. Un seul coup de sifflet pour tous, et de la place pour freiner derrière la ligne.</p></div>`;
}
A.rbSet = d => { const n = Math.max(4, Math.min(40, +d.n)); S.rb = { ...(S.rb || {}), [d.k]: n }; keepS(); render(); };
function invH(cid, lid, prof) {
  const R = rowsOf(cid, lid), ok = R.filter(x => x.base != null), sel = (S.rc || []).map(k => ok.find(x => x.k === k)).filter(Boolean), ord = (S.ro || []).filter(k => sel.some(x => x.k === k)), D = coursesL(cid, lid), no = R.filter(x => x.lib).length, E = equipesI(cid, lid);
  const mode = modeI(), kind = mode[0], hasard = mode[1] === 'a', mt = matchTxt(cid, S.rm), rw = S.rw && CL(cid).inv?.[lid]?.[S.rw.w]?.l?.[S.rw.m], fixe = !!mt || !!rw, grp = rw ? CL(cid).inv[lid][S.rw.w].k === 'g' : !mt && mode === 'gl';
  const busy = sel.some((x, i) => sel.some((y, j) => j > i && [x.d, x.r].some(s => s === y.d || s === y.r))), M = modesI(), vus = !fixe && !hasard && sel.length > 1 ? dejaVus(cid, lid, kind) : null;
  const revanche = vus && (kind === 'g' ? (S.rg || []).length === 2 && vus(...S.rg) === 2 : sel.some((x, i) => sel.some((y, j) => j > i && vus(x.k, y.k) === 2)));
  const choix = fixe ? '' : M.length > 1 ? `<div class="emode im4" role="group" aria-label="Qui affronte qui ?">${M.map(k => `<button class="${k === mode ? 'on' : ''}" aria-pressed="${k === mode}" data-a="imode" data-k="${k}"><b>${IM[k][0]}</b><span>${IM[k][1]}</span></button>`).join('')}</div>` : `<h2>${IM[mode][0]}, ${IM[mode][1].toLowerCase()}</h2>`;
  const rang = rw ? (L => `Rencontre ${L.findIndex(x => x.id === S.rw.m) + 1} sur ${L.length}<br>`)(rencontresI(cid, lid, { ...CL(cid).inv[lid][S.rw.w], id: S.rw.w })) : '';
  const qui = mt ? `<div class="note row"><span class="grow"><b>${mt}.</b> Le vainqueur avancera tout seul dans le tableau.</span><button class="btn sm" data-a="rmNo">Quitter ce match</button></div>`
    : rw ? `<div class="note row"><span class="grow">${rang}<b>${coteN(cid, lid, grp ? 'g' : 'b', rw.a)} contre ${coteN(cid, lid, grp ? 'g' : 'b', rw.b)}</b></span><button class="btn sm" data-a="rmNo">Revenir aux rencontres</button></div>`
    : hasard ? tirageH(cid, lid, kind)
    : kind === 'g' ? `<div class="stack"><h3>1. Quels groupes s'affrontent ?</h3><div class="chips">${groupsOf(cid, lid).map(g => [g, coteK(E, 'g', g.id)]).filter(x => x[1].length).map(([g]) => { const on = (S.rg || []).includes(g.id); return `<button class="chip ${on ? 'sel' : ''}" aria-pressed="${on}" data-a="rgSel" data-k="${g.id}"><i class="dot" style="background:${hex(g.color)}"></i>${esc(g.name)}<small>${pl(D.filter(r => r.e === 'g' && Object.values(r.l).some(x => x.g === g.id)).length, 'course')}</small></button>`; }).join('')}</div><p class="small muted">Tous les binômes des deux groupes courent ensemble.</p></div>`
    : `<div class="stack"><div class="sec-h"><h3>1. Quels binômes s'affrontent ?</h3><button class="chip ${S.rp ? 'sel' : ''}" aria-pressed="${!!S.rp}" data-a="rcPlus">Plus de deux binômes</button>${prof ? '<button class="btn sm" data-a="rcAuto">Proposer une course</button>' : ''}</div><div class="chips">${ok.map(x => `<button class="chip ${sel.includes(x) ? 'sel' : ''}" aria-pressed="${sel.includes(x)}" data-a="rcSel" data-k="${x.k}">${duoN(cid, x)}<small>${pl(D.filter(r => r.l?.[x.k]).length, 'course')}</small></button>`).join('')}</div></div>`;
  const course = (!hasard || fixe) && sel.length > 1, duel = sel.length === 2;
  return `${fixe || S.k ? '' : '<p>Chaque binôme part du plot de son projet et court vers la ligne 0 : le premier arrivé gagne. La course donne des victoires au binôme et à son groupe. Elle ne change ni les records ni le projet.</p>'}${choix}${qui}
  ${no && !fixe ? `<p class="small muted">${pl(no, 'binôme')} sans record ni cible : le plot de départ se règle au moment de courir.</p>` : ''}${busy ? '<div class="note warn">Un élève est dans deux binômes de cette course. Gardez-en un seul.</div>' : ''}${revanche ? '<div class="note">Ces adversaires se sont déjà affrontés dans cette leçon.</div>' : ''}
  ${course ? `${departsH(cid, sel)}
  <div class="stack"><div class="sec-h"><h3>${duel ? '3. Qui arrive premier ?' : '3. Ordre d\'arrivée'}</h3>${ord.length ? '<button class="lnk" data-a="roNo">Effacer l\'ordre</button>' : ''}</div><div class="arr">${sel.map(x => { const r = ord.indexOf(x.k); return `<div><button class="${r >= 0 ? 'on' : ''}" data-a="roTap" data-k="${x.k}"><b>${r >= 0 ? ieme(r + 1) : '–'}</b><span>${duoN(cid, x)}${grp ? `<br><small>${esc(x.g.name)}</small>` : ''}</span></button></div>`; }).join('')}</div><p class="small muted">${duel ? 'Touchez le binôme qui passe la ligne en premier, témoin en main.' : 'Touchez les binômes dans l\'ordre d\'arrivée, jamais ceux qui ont manqué l\'échange.'}${grp ? ' Le groupe qui gagne le plus de duels l\'emporte. À égalité, c\'est celui du premier arrivé.' : ''}</p><button class="btn pri big" data-a="rcSave" ${ord.length && !busy ? '' : 'disabled'}>Enregistrer la course</button></div>` : fixe ? '<div class="note warn">Cette rencontre ne peut pas se courir : un coureur est absent, ou son binôme a changé.</div>' : hasard ? '' : `<p class="muted">${kind === 'g' ? 'Choisissez deux groupes.' : S.rp ? 'Choisissez au moins deux binômes.' : 'Choisissez deux binômes.'}</p>`}
  ${D.length && !(S.k && course) ? `<div class="stack"><div class="sec-h"><h3>Courses de la leçon</h3>${prof ? rencBtn('sm') : ''}</div><div class="lrow">${D.slice().reverse().map(r => courseH(cid, r, prof)).join('')}</div></div>` : ''}`;
}
/** Où part chaque binôme d'une rencontre, sous son nom */
function departM(cid, lid, kind, m, R) { if (kind !== 'b' || !m.ok || m.c) return ['', '']; const s = m.ks.map(k => R.find(x => x.k === k)); return s.every(Boolean) ? s.map(x => x.lib ? '<em>Plot à régler</em>' : `<em>Plot ${x.base} · ${fr(x.base * spacing(durOf(cid)))} m</em>`) : ['', '']; }
/** La liste des rencontres, dans l'ordre : il n'y a plus qu'à toucher « Courir » */
function progH(cid, lid, kind, t, M, grand) {
  const nx = M.find(m => !m.c && m.ok), N = x => coteN(cid, lid, kind, x), R = kind === 'b' ? rowsOf(cid, lid) : [];
  return `<ol class="prog ${grand ? 'gd' : ''}">${M.map((m, i) => { const d = departM(cid, lid, kind, m, R); return `<li class="${m.c ? 'fait' : m === nx ? 'nx' : ''}"><b class="no">${i + 1}</b><div class="eq"><b>${N(m.a)}</b>${d[0]}</div><span class="vs">contre</span><div class="eq"><b>${N(m.b)}</b>${d[1]}</div><div class="ac">${m.c ? `<span class="pill ok">Victoire ${victoireT(cid, m.c)}</span>` : !m.ok ? '<span class="pill warn">Coureur absent</span>' : grand ? m === nx ? '<span class="pill">À suivre</span>' : '' : `<button class="btn ${m === nx ? 'pri' : ''}" data-a="invGo" data-k="${t.id}" data-m="${m.id}">Courir</button>`}</div></li>`; }).join('')}</ol>`;
}
const nbT = () => Math.max(1, Math.min(4, S.nt || 3));
function tirageH(cid, lid, kind) {
  const t = tiragesI(cid, lid, kind).at(-1), M = t ? rencontresI(cid, lid, t) : [], reste = M.filter(m => !m.c && m.ok).length, N = x => coteN(cid, lid, kind, x), q = kind === 'g' ? 'groupe' : 'binôme';
  const nb = `<div class="row"><span>Courses par ${q} :</span>${seg(nbT(), [1, 2, 3, 4].map(n => [n, n]), 'invN')}</div>`, moins = t?.x ? Object.keys(t.x).map(N).join(', ').replace(/\.$/, '') : '';
  if (!t) return `<div class="tir0"><p>Le tirage donne la liste de toutes les rencontres, dans l'ordre des courses. Dans la leçon, personne ne retombe sur le même adversaire.</p>${nb}<button class="btn pri big" data-a="invT" data-k="${kind}">Tirer les rencontres au sort</button></div>`;
  return `<div class="stack"><div class="sec-h"><h3>Rencontres : ${M.filter(m => m.c).length} sur ${M.length} ${M.length > 1 ? 'courues' : 'courue'}</h3><button class="btn sm" data-a="invA" data-k="${kind}">Afficher en grand</button></div>${progH(cid, lid, kind, t, M)}
  ${moins ? `<p class="small"><b>Une course de moins :</b> ${moins}. ${kind === 'g' ? 'Ce groupe juge' : 'Ils jugent'} l'arrivée quand les autres courent.</p>` : ''}
  ${reste ? `<div class="row"><button class="btn sm" data-a="invT" data-k="${kind}">Refaire le tirage</button></div>` : `<div class="tir0"><p><b>Toutes les rencontres sont courues.</b></p>${nb}<button class="btn" data-a="invT" data-k="${kind}">Tirer de nouvelles rencontres</button></div>`}</div>`;
}
A.invN = d => { S.nt = +d.val; keepS(); render(); };
/** La même liste, en plein écran, lisible de loin */
A.invA = d => {
  const { cid, lid } = ctx(), t = tiragesI(cid, lid, d.k).at(-1); if (!t) return;
  const m = full('Les rencontres, dans l\'ordre', progH(cid, lid, d.k, t, rencontresI(cid, lid, t), true)); $('[data-x]', m).onclick = () => m.remove(); $('[data-x]', m).focus(); $('.nx', m)?.scrollIntoView({ block: 'center' });
};
/** Plusieurs tours de rencontres sans revanche, puis un ordre qui laisse récupérer. ex = courses en moins déjà subies */
function programme(ids, n, regles, ex0 = {}) {
  let top = null;
  for (let e = 0; e < 20; e++) {
    const vu = new Set(), K = (a, b) => [a, b].sort().join('|'), ex = { ...ex0 }, T = [], x = {};
    for (let i = 0; i < n; i++) { const R = tirer(ids, regles.map(f => (a, b) => vu.has(K(a, b)) || f(a, b)), ex); if (!R) break; R.m.forEach(([a, b]) => vu.add(K(a, b))); R.x.forEach(k => { ex[k] = (ex[k] || 0) + 1; x[k] = (x[k] || 0) + 1; }); T.push(R.m); }
    const nb = sum(T.map(m => m.length)); if (!top || nb > top.nb) top = { nb, T, x }; if (T.length === n && nb === n * Math.floor(ids.length / 2)) break;
  }
  const der = {}, L = []; for (const m of top.T) { const q = m.slice(); while (q.length) { const w = ([a, b]) => Math.min(...[a, b].map(k => L.length - (der[k] ?? -99))); q.sort((a, b) => w(b) - w(a)); const [a, b] = q.shift(); der[a] = der[b] = L.length; L.push([a, b]); } }
  const nc = {}; L.flat().forEach(k => { nc[k] = (nc[k] || 0) + 1; }); const mx = Math.max(0, ...Object.values(nc));
  return { L, x: Object.fromEntries(ids.filter(k => (nc[k] || 0) < mx).map(k => [k, mx - (nc[k] || 0)])), tours: top.T.length };
}
A.invT = async d => {
  const { cid, lid } = ctx(), kind = d.k, T = tiragesI(cid, lid, kind), t = T.at(-1), reste = t ? rencontresI(cid, lid, t).filter(m => !m.c && m.ok).length : 0;
  const E = equipesI(cid, lid), ids = [...new Set(E.map(e => kind === 'g' ? e.g.id : e.id))]; if (ids.length < 2) return toast(`Il faut au moins deux ${kind === 'g' ? 'groupes' : 'binômes'} présents.`);
  if (reste && !await (S.k ? askPin(`Il reste ${pl(reste, 'rencontre')} à courir. Le code du professeur permet de refaire le tirage.`) : ask('Refaire le tirage ?', `Il reste ${pl(reste, 'rencontre')} à courir. ${reste > 1 ? 'Elles seront remplacées' : 'Elle sera remplacée'} par le nouveau tirage. Les courses déjà courues restent dans l'historique.`, 'Refaire le tirage'))) return;
  const vu = dejaVus(cid, lid, kind), gr = Object.fromEntries(E.map(e => [e.id, e.g.id])), ex = {}; T.forEach(x => Object.entries(x.x || {}).forEach(([k, n]) => { ex[k] = (ex[k] || 0) + n; }));
  // d'abord jamais vus et d'un autre groupe, puis jamais vus, puis croisés seulement dans une course entre groupes. Une revanche n'est jamais tirée
  const R = programme(ids, nbT(), kind === 'g' ? [(a, b) => vu(a, b) === 2] : [(a, b) => vu(a, b) || gr[a] === gr[b], (a, b) => vu(a, b), (a, b) => vu(a, b) === 2 || gr[a] === gr[b], (a, b) => vu(a, b) === 2], ex);
  if (!R.L.length) return toast('Dans cette leçon, tous les adversaires possibles se sont déjà affrontés.', { ms: 6000 });
  const v = { at: Date.now(), k: kind, l: Object.fromEntries(R.L.map(([a, b], i) => ['m' + i, { a, b }])), ...(Object.keys(R.x).length && { x: R.x }) };
  videI(); if (t && reste && !rencontresI(cid, lid, t).some(m => m.c)) DB.update(P(cid, `inv/${lid}`), { [t.id]: null, [uid()]: v }); else DB.push(P(cid, 'inv/' + lid), v);
  toast(R.tours < nbT() ? `${pl(R.L.length, 'rencontre tirée', 'rencontres tirées')}. Pas assez d'adversaires différents pour en faire plus.` : `${pl(R.L.length, 'rencontre tirée', 'rencontres tirées')} au sort.`, { cls: 'ok' });
};
A.invGo = d => { const { cid, lid } = ctx(), t = ents(CL(cid).inv?.[lid]).find(x => x.id === d.k), m = t && rencontresI(cid, lid, t).find(x => x.id === d.m); if (!m?.ok || m.c) return; videI(); Object.assign(S, { rc: m.ks, rw: { w: t.id, m: m.id } }); keepS(); render(); scrollTo(0, 0); };
A.rgSel = d => { const { cid, lid } = ctx(), E = equipesI(cid, lid), g = S.rg || []; S.rg = g.includes(d.k) ? g.filter(x => x !== d.k) : [...g, d.k].slice(-2); S.rc = S.rg.length === 2 ? S.rg.flatMap(x => coteK(E, 'g', x)) : []; S.ro = []; keepS(); render(); };
A.rmNo = () => { videI(); keepS(); render(); };
/** Accueil du kiosque : les courses inversées, et rien d'autre */
const kioInvH = (cid, lid) => teams(cid, lid).length > 1 ? `<h1>Courses inversées</h1><p class="lead">Partez du plot de votre projet et courez vers la ligne 0. Le premier arrivé gagne.</p><section class="card">${invH(cid, lid, false)}</section>${racesOf(cid).length ? `<section class="row">${rencBtn('big')}</section>` : ''}` : empty('Il faut au moins deux binômes présents. Demandez à votre professeur.');
