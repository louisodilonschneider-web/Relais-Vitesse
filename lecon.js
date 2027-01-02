'use strict';
/* CONTENU D'UNE LEÇON — pastilles à toucher : échauffement, zones travaillées, passage évalué.
   Données (par classe) :
   tap/<leçon>/<situation>/<élève> = 5 (vert foncé) … 1 (rouge)     gam/<leçon> = { at, dur, end }
   stops/<leçon>/<élève>/<id> = secondes     projet/<leçon>/<binôme> = plot annoncé
   races/<id> = { lid, at, base, l: { <binôme>: { d, r, b, p } } }  (b = plot de référence, p = place) */
const ELTS = [['warm', 'Échauffement'], ['z1', 'Libre'], ['z2', 'Rétrécie'], ['z3', 'Signalée'], ['z4', 'Régulée']];
/** Éléments de la leçon. Les leçons créées avant la V12 n'ont pas de liste : on la déduit de la zone travaillée. */
const eltsOf = l => [...ELTS.filter(([k]) => l.c ? l.c[k] : ['warm', 'z1', 'z' + (l.ep || 2)].includes(k)), ...(l.eval ? [['eval', 'Passage évalué']] : [])];
const ELTI = { warm: '#B4530A', z1: 'var(--rec)', z2: 'var(--rec)', z3: 'var(--rec)', z4: 'var(--rec)', eval: 'var(--c3)' };

/* ---------- Échauffement ---------- */
const WT = ['', 'Pas échauffé', 'Un peu juste', 'Moyen', 'Bien', 'Parfait'], ZT = ['', 'Pas encore', 'Fragile', 'En progrès', 'Réussi', 'Très réussi'];
const WARM = [
  ['gam', 'Gammes athlétiques', 'Touchez un prénom quand l\'élève s\'arrête', 'En vagues sur 20 m : montées de genoux, talons-fesses, pas chassés, foulées bondissantes, puis accélération. Retour en trottinant, sur le côté.', 'Deux lignes de plots à 20 m, une vague par couloir.'],
  ['mir', 'Jeu du miroir', 'Par deux, face à face', 'L\'un mène, l\'autre reproduit : petits pas, changements d\'appui, départs brefs. On change de meneur toutes les 30 secondes, en allant de plus en plus vite.', 'Un carré de 5 m pour chaque duo.'],
  ['rel', 'Course de relais par équipe', 'Équipes de 4, navettes courtes', 'Chacun court jusqu\'au plot, revient et transmet le témoin. Première manche en trottinant, les suivantes plus vite.', 'Un témoin par équipe, un plot à 15 m.'],
  ['dem', 'Déménageur', 'Vider son camp, remplir l\'autre', 'Un objet à la fois, en courant. L\'équipe qui a déménagé la première gagne. On rejoue dans l\'autre sens.', 'Deux camps à 15 m, une dizaine d\'objets par équipe (témoins, plots, lattes).'],
  ['fil', 'Transmission en trottinant', 'En file indienne', 'Le dernier a le témoin : il le transmet à la personne devant lui, puis double toute la file pour en prendre la tête. Le nouveau porteur fait de même.', 'Un témoin par file de 4 à 6, un couloir par file.']];
const gamOf = (cid, lid) => CL(cid).gam?.[lid] || null;
const gamEl = g => !g ? 0 : Math.max(0, Math.min(g.dur, ((g.end || Date.now()) - g.at) / 1000));
const gamRun = g => !!g && !g.end && Date.now() - g.at < g.dur * 1000;
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const tapOf = (cid, lid, k, sid) => CL(cid).tap?.[lid]?.[k]?.[sid] || 0;
const stopsOf = (cid, lid, sid) => ents(Object.fromEntries(Object.entries(CL(cid).stops?.[lid]?.[sid] || {}).map(([id, t]) => [id, { t }]))).sort((a, b) => a.t - b.t);

/** Prénoms à toucher, un passage de couleur à chaque appui */
function tapG(k, T, x = '') {
  const { cid, lid } = S, st = presents(cid, lid), n = st.filter(s => tapOf(cid, lid, k, s.id)).length; if (!st.length) return empty('Aucun élève présent. Faites l\'appel d\'abord.');
  return `<div class="stack"><div class="lgd" aria-hidden="true">${[5, 4, 3, 2, 1].map(v => `<span><i class="t${v}"></i>${T[v]}</span>`).join('')}</div>
  <div class="tapg">${st.map(s => { const v = tapOf(cid, lid, k, s.id); return `<button class="t${v}" data-a="tapN" data-k="${k}" data-sid="${s.id}"><b>${esc(sname(s))}</b><span>${v ? T[v] : 'À observer'}</span></button>`; }).join('')}</div>
  <div class="row">${n < st.length ? `<button class="btn sm" data-a="tapAll" data-k="${k}">${n ? 'Mettre les autres' : 'Mettre tout le monde'} en vert foncé</button>` : ''}${n ? `<button class="btn sm" data-a="tapNo" data-k="${k}">Tout effacer</button>` : ''}</div>${x}</div>`;
}
A.tapN = d => { const v = tapOf(S.cid, S.lid, d.k, d.sid); DB.set(P(S.cid, `tap/${S.lid}/${d.k}/${d.sid}`), v === 0 ? 5 : v === 1 ? null : v - 1); };
A.tapAll = d => { const { cid, lid } = S, u = {}; presents(cid, lid).forEach(s => { if (!tapOf(cid, lid, d.k, s.id)) u[`tap/${lid}/${d.k}/${s.id}`] = 5; }); DB.update(P(cid), u); toast('Touchez maintenant ceux qui ne sont pas au vert foncé.'); };
A.tapNo = d => { const { cid, lid } = S, o = clone(CL(cid).tap?.[lid]?.[d.k] || {}), f = v => DB.update(P(cid), Object.fromEntries(Object.keys(o).map(s => [`tap/${lid}/${d.k}/${s}`, v ? o[s] : null]))); f(0); toast('Couleurs effacées.', { undo: () => f(1) }); };

/** Dernier arrêt noté : celui qu'on vient de toucher, sinon le plus tardif */
function gamLast(cid, lid) { const L = Object.entries(CL(cid).stops?.[lid] || {}).flatMap(([s, o]) => Object.entries(o).map(([i, t]) => ({ s, i, t }))); return L.find(x => x.i === S.gl) || L.sort((a, b) => b.t - a.t)[0]; }
function gamH() {
  const { cid, lid } = S, g = gamOf(cid, lid), run = gamRun(g), st = presents(cid, lid), no = st.filter(s => !stopsOf(cid, lid, s.id).length).length, x = gamLast(cid, lid);
  return `<div class="gamt"><b class="clkb num" ${run ? 'data-clk' : ''}>${mmss(g ? gamEl(g) : 0)}</b><div class="grow"><b>${!g ? 'Prêt à lancer' : run ? `Sur ${mmss(g.dur)}` : 'Terminé'}</b><p class="small muted">${g ? `${no} sur ${st.length} sans arrêt` : 'Le chrono note le moment de chaque arrêt.'}</p></div>
  ${!g ? `<label class="row small">Durée <select style="width:auto" data-c="gdur" aria-label="Durée des gammes">${[3, 4, 5, 6, 8, 10].map(m => `<option value="${m}" ${m === (S.gd || 5) ? 'selected' : ''}>${m} min</option>`).join('')}</select></label><button class="btn pri" data-a="gamGo">Lancer le chrono</button>` : run ? '<button class="btn dark" data-a="gamEnd">Terminer</button>' : '<button class="btn sm" data-a="gamNo">Recommencer</button>'}${x ? `<p class="small der"><span class="grow">Dernier : ${nm(cid, x.s)}, arrêt à ${mmss(x.t)}</span><button class="btn sm" data-a="gamBack">Retirer cet arrêt</button></p>` : ''}</div>
  ${st.length ? `<div class="tapg">${st.map(s => { const q = stopsOf(cid, lid, s.id), n = q.length; return `<button class="${n ? 't' + Math.max(1, 5 - n) : g ? 't5' : 't0'}" data-a="gamStop" data-sid="${s.id}"><b>${esc(sname(s))}</b><span>${n ? `${pl(n, 'arrêt')}${q[0].t ? `, dès ${mmss(q[0].t)}` : ''}` : g ? 'Sans arrêt' : 'Prêt'}</span></button>`; }).join('')}</div>` : empty('Aucun élève présent. Faites l\'appel d\'abord.')}
  <p class="small muted">Un appui par arrêt : chacun retire un quart du critère.</p>`;
}
CH.gdur = el => { S.gd = +el.value; keepS(); };
A.gamGo = () => { audioOn(); whistle(.35); awake(true); DB.set(P(S.cid, 'gam/' + S.lid), { at: Date.now(), dur: (S.gd || 5) * 60 }); };
A.gamEnd = () => { awake(false); DB.set(P(S.cid, `gam/${S.lid}/end`), Date.now()); };
A.gamNo = async () => { const { cid, lid } = S, b = clone(CL(cid).stops?.[lid] || {}), g = clone(gamOf(cid, lid)), ids = Object.entries(b).flatMap(([s, o]) => Object.keys(o).map(i => `stops/${lid}/${s}/${i}`)); if (!await ask('Recommencer les gammes ?', 'Les arrêts notés pour cette leçon seront effacés.', 'Recommencer', true)) return; DB.update(P(cid), { ['gam/' + lid]: null, ...Object.fromEntries(ids.map(p => [p, null])) }); toast('Gammes effacées.', { undo: () => DB.update(P(cid), { ['gam/' + lid]: g, ...Object.fromEntries(ids.map(p => { const [, , s, i] = p.split('/'); return [p, b[s][i]]; })) }) }); };
A.gamStop = d => { const { cid, lid } = S, g = gamOf(cid, lid); if (!g) return toast('Lancez d\'abord le chrono.'); S.gl = DB.push(P(cid, `stops/${lid}/${d.sid}`), Math.max(1, Math.round(gamEl(g)))); keepS(); beep(520, .07); };
A.gamBack = () => { const { cid, lid } = S, L = gamLast(cid, lid); if (!L) return; S.gl = null; DB.set(P(cid, `stops/${lid}/${L.s}/${L.i}`), null); };
let gamWas = false;
setInterval(() => { const e = $('[data-clk]'); if (!e) { gamWas = false; return; } const g = gamOf(S.cid, S.lid); if (gamRun(g)) { gamWas = true; e.textContent = mmss(gamEl(g)); } else if (gamWas) { gamWas = false; whistle(); awake(false); render(); } }, 250);

/** Volet qui s'ouvre au toucher ; il reste ouvert quand l'écran se met à jour */
const vol = (k, t, sub, body, tag = '') => { const o = S.vo === k; return `<section class="card vol ${o ? 'open' : ''}"><button class="vsum" data-a="vol" data-k="${k}" aria-expanded="${o}"><span class="grow"><b>${t}</b><span class="small muted">${sub}</span></span>${tag}<i class="chev" aria-hidden="true"></i></button>${o ? `<div class="volb">${body()}</div>` : ''}</section>`; };
A.vol = (d, el) => { const y = el.getBoundingClientRect().top; S.vo = S.vo === d.k ? null : d.k; keepS(); render(); const e = $(`[data-a="vol"][data-k="${d.k}"]`); if (e) { e.focus({ preventScroll: true }); scrollBy(0, e.getBoundingClientRect().top - y); } };
const pct5 = (cid, lid, k) => { const v = presents(cid, lid).map(s => tapOf(cid, lid, k, s.id)).filter(Boolean); return v.length ? `<span class="pill ${v.filter(x => x > 3).length / v.length >= .75 ? 'ok' : 'warn'}">${v.filter(x => x > 3).length} sur ${v.length} en vert</span>` : ''; };
function warmTab() {
  const { cid, lid } = S, g = gamOf(cid, lid), P0 = presents(cid, lid);
  return `<section class="sec"><p>Choisissez une situation, puis touchez les prénoms.</p>${WARM.map(([k, t, sub, how, mat]) => vol('w-' + k, t, sub, () => `<div class="two cons"><p><b>Consigne :</b> ${how}</p><p><b>Matériel :</b> ${mat}</p></div>${k === 'gam' ? gamH() : tapG(k, WT)}`, k === 'gam' ? (g ? `<span class="pill ${gamRun(g) ? 'warn' : 'ok'}">${gamRun(g) ? 'En cours' : `${P0.filter(s => !stopsOf(cid, lid, s.id).length).length} sur ${P0.length} sans arrêt`}</span>` : '') : pct5(cid, lid, k))).join('')}</section>
  <p class="small muted">Ces observations remplissent le critère « Échauffement » de l'investissement (1 point). Dans Évaluation, ce que vous saisissez avec « Observer » passe toujours avant.</p>`;
}

/* ---------- Apprentissages ---------- */
const ORGA = [
  { s: 'Plots 15 à 28, un cône, pas de latte', m: ['1 témoin par binôme', 'Plots 15 à 28, tous les ' , 'Ligne de départ du donneur à 0 m', '1 cône pour le juge', 'Aucune latte, aucun repère de départ au sol'], c: 0 },
  { s: 'Deux lattes autour du cône, 10 m puis 8, 6 et 4', m: ['1 témoin par binôme', 'Plots 15 à 28, tous les ', 'Ligne de départ du donneur à 0 m', '2 lattes par couloir, posées autour du cône de la zone libre', 'La latte avant ne bouge plus. Seule la latte arrière avance de 2 m à chaque contrat'], c: 1 },
  { s: 'Les mêmes lattes, le « Hop ! » en plus', m: ['1 témoin par binôme', 'Plots 15 à 28, tous les ', 'Ligne de départ du donneur à 0 m', 'Les 2 lattes du contrat de chaque binôme', 'Le juge se place à hauteur des lattes pour entendre le « Hop ! »'], c: 2 },
  { s: 'Les mêmes lattes, une tablette de profil', m: ['1 témoin par binôme', 'Plots 15 à 28, tous les ', 'Ligne de départ du donneur à 0 m', 'Les 2 lattes du contrat de chaque binôme', '1 tablette de profil, à hauteur des lattes, à 8 ou 10 m du couloir'], c: 4 }];
const QUI = ['<b>Donneur :</b> sur la ligne, départ arrêté', '<b>Receveur :</b> de profil, là où il choisit de partir', '<b>Chronomètre et organisateur :</b> après les plots, donne le départ et siffle la fin', '<b>Juge et observateur :</b> de profil, au milieu de la zone', '<b>Binôme suivant :</b> prêt derrière la ligne. Retour en marchant, hors des couloirs'];
function zoneTab(i) {
  const { cid, lid } = S, z = EPS4[i], o = ORGA[i], k = 'z' + (i + 1), l = CL(cid).lessons[lid], cur = i === 0 || (l.ep || 2) === i + 1, G = groupsOf(cid, lid), sp = fr(spacing(durOf(cid)), 2);
  return `<section class="card"><h2>${z.n}</h2><p class="lead">${z.cue}</p><div class="pas"><p><b>But :</b> ${z.but}</p><p><b>Réussite :</b> ${z.crit}</p><p><b>Juge :</b> ${z.juge}</p><p><b>Pour aider :</b> ${z.zoom}</p></div>
  <div class="row">${i ? cur ? '<span class="pill ok">Zone affichée dans le kiosque</span>' : `<button class="btn" data-a="lessonEp" data-val="${i + 1}">Afficher cette zone dans le kiosque</button>` : ''}<button class="btn ${G.length ? 'pri' : ''}" data-a="${G.length ? 'lock' : 'lt'}" data-t="app">${G.length ? 'Passer en kiosque élève' : 'Former les groupes'}</button></div></section>
  ${vol('o-' + k, 'Organisation matérielle', o.s, () => `${trackSVG(o.c, durOf(cid))}<div class="two"><div><h3>Le matériel</h3><ul>${o.m.map(t => `<li>${t.startsWith('Plots') ? t + sp + ' m' : t}</li>`).join('')}</ul></div><div><h3>Qui est où</h3><ul>${QUI.map(t => `<li>${t}</li>`).join('')}</ul></div></div><div class="row"><button class="btn sm" data-a="nav" data-v="class" data-tab="inst">Voir toute l'installation</button><button class="btn sm" data-a="zimg" data-i="${i}">Voir l'illustration</button></div>`)}
  ${vol('t-' + k, 'Observer les élèves', 'Touchez les prénoms, du vert foncé au rouge', () => tapG(k, ZT, '<p class="small muted">Pour votre suivi : ces couleurs ne comptent pas dans la note.</p>'), pct5(cid, lid, k))}`;
}

/* ---------- Passage évalué ---------- */
/** Binômes courus ensemble ; un trio donne ses trois rotations */
const duos = m => m.length < 2 ? [] : m.length === 2 ? [[m[0], m[1]]] : [[m[0], m[1]], [m[1], m[2]], [m[2], m[0]]];
function rowsOf(cid, lid) {
  const all = passesOf(cid), dur = durOf(cid), L = lessonsOf(cid), i = L.findIndex(l => l.id === lid), av = new Set(L.slice(0, i).map(l => l.id)), pr = CL(cid).projet?.[lid] || {};
  return groupsOf(cid, lid).flatMap(g => g.pairs.flatMap(p => duos(p.m.filter(s => att(cid, lid, s) === 'P'))).map(([a, b]) => {
    const k = pk(a, b), E = all.filter(p => p.dur === dur && pk(p.d, p.r) === k), now = E.filter(p => p.lid === lid), last = E.at(-1), [d, r] = last ? [last.d, last.r] : [a, b], top = l => { const v = l.filter(p => p.ok && p.n != null).map(p => p.n); return v.length ? Math.max(...v) : null; };
    const cb = cible(cid, d, r), rec = top(E.filter(p => av.has(p.lid))), jour = top(now), proj = pr[k] ?? cb; return { k, d, r, g, now, cb, rec, jour, proj, gap: jour != null && proj != null ? jour - proj : null, base: rec != null || jour != null ? Math.max(rec ?? 0, jour ?? 0) : proj };
  }));
}
const duoN = (cid, x) => `${nm(cid, x.d)} et ${nm(cid, x.r)}`;
const gapP = e => `<span class="k n${e >= 1 ? 4 : e === 0 ? 3 : e === -1 ? 2 : 1}">${sg(e)}</span>`;
const essais = x => x.now.length ? `<span class="ess">${x.now.slice(-5).map(p => `<i class="${p.ok ? 'o' : 'm'}">${p.ok ? p.n ?? 'Réussi' : 'Manqué'}</i>`).join('')}</span>` : '<span class="small muted">Pas encore couru</span>';
function recH(cid, lid, R) {
  return `<p>Chaque binôme essaie de battre son propre record. Trois essais chacun : à vous de noter le plot, ou aux élèves dans le kiosque.</p><div class="lrow">${R.map(x => { const e = x.jour != null && x.rec != null ? x.jour - x.rec : null; return `<div><div class="grow"><b>${duoN(cid, x)}</b><p class="small">${x.rec != null ? `Record : plot ${x.rec}` : x.cb != null ? `Pas encore de record. Cible : plot ${x.cb}` : 'Pas encore de record'}</p>${essais(x)}</div>${e != null ? e > 0 ? `<span class="pill ok">Record battu, ${sg(e)}</span>` : e === 0 ? '<span class="pill">Record égalé</span>' : `<span class="pill">À ${pl(-e, 'plot')}</span>` : x.jour != null ? '<span class="pill ok">Premier record</span>' : ''}<button class="btn sm" data-a="evP" data-k="${x.k}">Noter un essai</button></div>`; }).join('')}</div>`;
}
function projH(cid, lid, R) {
  const T = groupsOf(cid, lid).map(g => { const r = R.filter(x => x.g.id === g.id), v = r.map(x => x.gap).filter(x => x != null); return { g, r, v, m: v.length ? avg(v) : null }; }).filter(t => t.r.length), cl = T.filter(t => t.m != null).sort((a, b) => b.m - a.m), rang = t => cl.filter(x => x.m > t.m + 1e-9).length + 1;
  return `<p>Avant de courir, chaque binôme annonce son projet : le plot qu'il veut atteindre. Le groupe marque l'écart moyen entre ses meilleurs passages réussis et ses projets.</p>
  <div class="grid">${[...cl, ...T.filter(t => t.m == null)].map(t => `<div class="card gc" style="${gStyle(t.g)}"><div class="row"><b class="rg">${t.m == null ? '–' : rang(t) + (rang(t) === 1 ? 'er' : 'e')}</b><h3 class="grow">${esc(t.g.name)}</h3>${t.m == null ? '' : `<b class="num">${t.m > 0 ? '+' : t.m < 0 ? '−' : ''}${fr(Math.abs(t.m))}</b>`}</div>${t.r.map(x => `<div class="pr"><div class="row nw"><b class="grow">${duoN(cid, x)}</b>${x.gap != null ? gapP(x.gap) : ''}</div><div class="row"><span class="small grow">Projet</span><div class="stp"><button data-a="proj" data-k="${x.k}" data-d="-1" aria-label="Baisser le projet" ${x.proj == null ? 'disabled' : ''}>−</button><b class="num">${x.proj ?? '–'}</b><button data-a="proj" data-k="${x.k}" data-d="1" aria-label="Monter le projet" ${x.proj == null ? 'disabled' : ''}>+</button></div><button class="btn sm" data-a="evP" data-k="${x.k}">${x.jour != null ? `Plot ${x.jour}` : 'Noter'}</button></div>${x.proj == null ? '<p class="small muted">Il manque une course seul pour proposer un projet.</p>' : ''}</div>`).join('')}<p class="small muted">${t.v.length} sur ${pl(t.r.length, 'binôme')} avec un passage réussi${t.v.length && t.v.length < t.r.length ? ', classement provisoire' : ''}</p></div>`).join('')}</div>
  <p class="small muted">Le projet proposé est la cible du binôme (course du donneur + course du receveur).</p>`;
}
const racesOf = cid => ents(CL(cid).races).sort((a, b) => a.at - b.at);
function invH(cid, lid, R) {
  const ok = R.filter(x => x.base != null), sel = (S.rc || []).map(k => ok.find(x => x.k === k)).filter(Boolean), ord = (S.ro || []).filter(k => sel.some(x => x.k === k)), mx = Math.max(0, ...sel.map(x => x.base)), sp = spacing(durOf(cid)), D = racesOf(cid).filter(r => r.lid === lid), no = R.length - ok.length;
  const busy = new Set(); sel.forEach(x => sel.forEach(y => { if (x !== y && [x.d, x.r].some(s => s === y.d || s === y.r)) busy.add(x); }));
  return `<p>Tout le monde vise la même arrivée, mais le départ est décalé : le binôme le moins rapide part plus près. Si chacun refait son record, tous arrivent ensemble. Le premier à la ligne gagne.</p>
  <div class="stack"><div class="sec-h"><h3>1. Qui court ?</h3><button class="btn sm" data-a="rcAuto">Proposer une course</button></div><div class="chips">${ok.map(x => `<button class="chip ${sel.includes(x) ? 'sel' : ''}" aria-pressed="${sel.includes(x)}" data-a="rcSel" data-k="${x.k}">${duoN(cid, x)}</button>`).join('')}</div>${no ? `<p class="small muted">${pl(no, 'binôme')} sans record ni cible : il manque une course seul.</p>` : ''}${busy.size ? '<div class="note warn">Un élève est dans deux binômes de cette course. Gardez-en un seul.</div>' : ''}</div>
  ${sel.length > 1 ? `<div class="stack"><h3>2. Placer les départs</h3><div class="inv">${sel.map((x, i) => { const a = (mx - x.base) * sp; return `<div><div class="row nw"><b class="grow">Couloir ${i + 1} : ${duoN(cid, x)}</b><span class="num">${a ? `+ ${fr(a)} m` : 'À la ligne 0'}</span></div><div class="trk"><i style="left:${a / (mx * sp) * 100}%"></i></div></div>`; }).join('')}<p class="row small"><span class="grow">Ligne 0</span><b>Arrivée à ${fr(mx * sp)} m (plot ${mx})</b></p></div><p class="small">Mesurez le décalage depuis la ligne 0. Décalez aussi les lattes du binôme de la même distance. Un seul coup de sifflet pour tous.</p></div>
  <div class="stack"><div class="sec-h"><h3>3. Ordre d'arrivée</h3>${ord.length ? '<button class="lnk" data-a="roNo">Effacer l\'ordre</button>' : ''}</div><div class="arr">${sel.map(x => { const r = ord.indexOf(x.k); return `<button class="${r >= 0 ? 'on' : ''}" data-a="roTap" data-k="${x.k}"><b>${r >= 0 ? r + 1 + (r ? 'e' : 'er') : '–'}</b><span>${duoN(cid, x)}</span></button>`; }).join('')}</div><p class="small muted">Touchez les binômes dans l'ordre où ils franchissent la ligne. Sans échange réussi, ne les touchez pas.</p><button class="btn pri big" data-a="rcSave" ${ord.length && !busy.size ? '' : 'disabled'}>Enregistrer la course</button></div>` : '<p class="muted">Choisissez au moins deux binômes.</p>'}
  ${D.length ? `<div class="stack"><h3>Courses de la leçon</h3><div class="lrow">${D.map((r, i) => { const a = Object.values(r.l || {}).sort((x, y) => (x.p || 99) - (y.p || 99)); return `<div><div class="grow"><b>Course ${i + 1} : victoire de ${duoN(cid, a[0])}</b><p class="small">${a.slice(1).map(x => x.p ? `${x.p}e : ${duoN(cid, x)}` : `${duoN(cid, x)} : non classé`).join(' · ')}</p></div><button class="lnk" data-a="rcDel" data-id="${r.id}">Retirer</button></div>`; }).join('')}</div></div>` : ''}`;
}
function evalTab() {
  const { cid, lid } = S, R = rowsOf(cid, lid), D = racesOf(cid).filter(r => r.lid === lid).length, bat = R.filter(x => x.rec != null && x.jour != null && x.jour > x.rec).length, co = R.filter(x => x.gap != null).length;
  if (!R.length) return `${empty('Formez d\'abord les groupes : les passages évalués se font par binôme.')}<div class="row"><button class="btn pri" data-a="lt" data-t="app">Former les groupes</button></div>`;
  return `<section class="sec"><p>Trois façons de réussir le même relais. Touchez celle que vous mettez en place.</p>
  ${vol('e-rec', 'Battre son record', 'Performance autorégulée, chaque binôme contre lui-même', () => recH(cid, lid, R), bat ? `<span class="pill ok">${pl(bat, 'record battu', 'records battus')}</span>` : '')}
  ${vol('e-proj', 'Tenir le projet du groupe', 'Performance collective, classement selon l\'écart au projet', () => projH(cid, lid, R), co ? `<span class="pill">${co} sur ${R.length} réussis</span>` : '')}
  ${vol('e-inv', 'Gagner sa course', 'Course inversée, départs décalés et même arrivée', () => invH(cid, lid, R), D ? `<span class="pill">${pl(D, 'course')}</span>` : '')}</section>
  <p class="small muted">La performance sur ${settings().pMot} vient des passages notés (contrat et écart à la cible). Le classement et la course inversée servent à motiver, ils ne changent pas la note.</p>`;
}
A.proj = d => { const { cid, lid } = S, x = rowsOf(cid, lid).find(x => x.k === d.k); if (x?.proj == null) return; DB.set(P(cid, `projet/${lid}/${d.k}`), Math.max(5, Math.min(40, x.proj + +d.d))); };
A.evP = a => {
  const { cid, lid } = S, x = rowsOf(cid, lid).find(x => x.k === a.k); if (!x) return; let d = x.d, r = x.r, n = null, ok = null;
  const html = () => { const cb = cible(cid, d, r), m = x.rec ?? cb ?? 20; return `<h2>Noter un essai</h2><div class="row"><p class="grow"><b>${nm(cid, d)}</b> donne à <b>${nm(cid, r)}</b></p><button class="btn sm" id="ev-s">Inverser</button></div><p class="small">${[x.rec != null && `Record : plot ${x.rec}`, x.proj != null && `Projet : plot ${x.proj}`, cb != null && `Cible : plot ${cb}`].filter(Boolean).join(' · ')}</p><div class="res"><button class="y ${ok === true ? 'on' : ''}" data-ok="1" aria-pressed="${ok === true}">Réussi</button><button class="x ${ok === false ? 'on' : ''}" data-ok="0" aria-pressed="${ok === false}">Manqué</button></div><h3>Dernier plot atteint</h3>${plotGrid(Math.max(1, m - 6), m + 7, n, 'rien', cb)}<div class="row end"><button class="btn" data-close>Annuler</button><button class="btn pri" id="ev-ok" ${ok == null || (ok && n == null) ? 'disabled' : ''}>Enregistrer l'essai</button></div>`; };
  modal(`<div id="ev" class="stack">${html()}</div>`, (m, close) => { const b = $('#ev', m); b.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t || 'close' in t.dataset) return; if (t.id === 'ev-s') [d, r] = [r, d]; else if (t.dataset.ok) ok = t.dataset.ok === '1'; else if (t.dataset.n) n = n === +t.dataset.n ? null : +t.dataset.n;
    else if (t.id === 'ev-ok') { const st = pairState(cid, x.k).stage, cb = cible(cid, d, r), p = { lid, gid: x.g.id, d, r, stage: st, ep: epOf(cid, lid, x.k, st), ok, at: Date.now(), dur: durOf(cid) }; if (n != null) p.n = n; if (cb != null) p.cible = cb; const id = DB.push(P(cid, 'pass'), p); close(); const bat = ok && n != null && Math.max(x.rec ?? 0, x.jour ?? 0); return toast(bat && n > bat ? `Record battu : plot ${n} !` : 'Essai enregistré.', { cls: 'ok', undo: () => DB.set(P(cid, 'pass/' + id), null) }); }
    b.innerHTML = typo(html());
  }); });
};
A.rcSel = d => { S.rc = S.rc || []; S.rc = S.rc.includes(d.k) ? S.rc.filter(k => k !== d.k) : [...S.rc, d.k]; S.ro = (S.ro || []).filter(k => S.rc.includes(k)); keepS(); render(); };
/** Les binômes qui ont le moins couru, puis les plus proches en niveau ; un élève n'y figure qu'une fois */
A.rcAuto = () => { const { cid, lid } = S, R = rowsOf(cid, lid).filter(x => x.base != null), D = racesOf(cid).filter(r => r.lid === lid), n = k => D.filter(r => r.l[k]).length, L = R.sort((a, b) => n(a.k) - n(b.k) || b.base - a.base), pris = new Set(); S.rc = []; for (const x of L) if (S.rc.length < 4 && !pris.has(x.d) && !pris.has(x.r)) { S.rc.push(x.k); pris.add(x.d); pris.add(x.r); } S.ro = []; if (S.rc.length < 2) toast('Il faut au moins deux binômes avec un record ou une cible.'); keepS(); render(); };
A.roTap = d => { S.ro = S.ro || []; S.ro = S.ro.includes(d.k) ? S.ro.filter(k => k !== d.k) : [...S.ro, d.k]; keepS(); render(); };
A.roNo = () => { S.ro = []; keepS(); render(); };
A.rcSave = () => { const { cid, lid } = S, R = rowsOf(cid, lid).filter(x => S.rc.includes(x.k) && x.base != null), o = S.ro.filter(k => R.some(x => x.k === k)); if (!o.length) return; const id = DB.push(P(cid, 'races'), { lid, at: Date.now(), base: Math.max(...R.map(x => x.base)), l: Object.fromEntries(R.map(x => [x.k, { d: x.d, r: x.r, b: x.base, ...(o.includes(x.k) && { p: o.indexOf(x.k) + 1 }) }])) }), w = R.find(x => x.k === o[0]), rc = S.rc; S.rc = []; S.ro = []; keepS(); render(); toast(`Course enregistrée. Victoire de ${[w.d, w.r].map(i => sname(CL(cid).students[i])).join(' et ')}`, { cls: 'ok', undo: () => { S.rc = rc; S.ro = o; keepS(); DB.set(P(cid, 'races/' + id), null); } }); };
A.rcDel = d => { const { cid } = S, r = clone(CL(cid).races?.[d.id]); DB.set(P(cid, 'races/' + d.id), null); toast('Course retirée.', { undo: () => DB.set(P(cid, 'races/' + d.id), r) }); };

/* ---------- Pastilles et création ---------- */
const elt = (l, t) => t !== 'app' && eltsOf(l).some(([k]) => k === t) ? t : 'app';
function eltNav(l) { const t = elt(l, S.lt); return `<nav class="chips elts" aria-label="Contenu de la leçon">${[['app', 'Appel et groupes'], ...eltsOf(l)].map(([k, n]) => `<button class="chip ${t === k ? 'sel' : ''}" aria-pressed="${t === k}" data-a="lt" data-t="${k}">${ELTI[k] ? `<i style="background:${ELTI[k]}"></i>` : ''}${n}</button>`).join('')}<button class="btn sm" data-a="eltEd">Modifier le contenu</button></nav>`; }
A.lt = d => go('lesson', { lt: d.t });
const eltBox = on => `<fieldset class="cks"><legend class="small">Contenu de la leçon</legend>${[...ELTS, ['eval', 'Passage évalué']].map(([k, n]) => `<label><input type="checkbox" name="${k}" ${on.includes(k) ? 'checked' : ''}><i style="background:${ELTI[k]}"></i>${n}</label>`).join('')}</fieldset>`;
const eltRd = (f, ep) => { const c = {}; ELTS.forEach(([k]) => { if (f[k]) c[k] = true; }); const z = [2, 3, 4].filter(i => c['z' + i]); return { c: Object.keys(c).length ? c : { vide: true }, ep: z.includes(ep) ? ep : z.length ? z.at(-1) : ep || 2, eval: f.eval ? true : null }; };
A.eltEd = () => { const { cid, lid } = S, l = CL(cid).lessons[lid]; modal(`<h2>Contenu de la leçon ${l.num}</h2><form id="elf" class="stack"><div class="fg"><label class="f"><span>Numéro</span><input name="num" type="number" min="1" value="${l.num}"></label><label class="f"><span>Date</span><input name="date" type="date" value="${l.date}"></label></div>${eltBox(eltsOf(l).map(x => x[0]))}<p class="small muted">Décocher une case cache le volet, sans effacer ce que vous avez noté. Avec « Passage évalué », la note de cette leçon devient la note de l'élève.</p><div class="row end"><button type="button" class="btn" data-close>Annuler</button><button class="btn pri">Enregistrer</button></div></form>`, (x, close) => { $('#elf', x).addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); const f = Object.fromEntries(new FormData(e.target)), { num, date, createdAt } = l, v = eltRd(f, l.ep); DB.set(P(cid, 'lessons/' + lid), { num: +f.num || num, date: f.date || date, createdAt, ep: v.ep, c: v.c, ...(v.eval && { eval: true }) }); close(); }); }, true); };
/** Résumé d'une leçon sur sa carte */
function sumL(cid, l, all) {
  const st = presents(cid, l.id), ps = all.filter(p => p.lid === l.id), w = st.map(s => warmAuto(cid, l.id, s.id)).filter(x => x != null), R = l.eval ? rowsOf(cid, l.id).filter(x => x.rec != null && x.jour > x.rec).length : 0;
  return [`${st.length}/${studentsOf(cid).length} présents`, w.length && `échauffement : ${fr(w.filter(x => x >= .75).length / w.length * 100, 0)} % en vert`, ps.length ? `${pl(ps.length, 'passage')}, ${fr(ps.filter(p => p.ok).length / ps.length * 100, 0)} % réussis` : groupsOf(cid, l.id).length ? 'groupes prêts' : 'groupes à former', R && pl(R, 'record battu', 'records battus')].filter(Boolean).join(' · ');
}
const lCard = (cid, l, all) => `<div class="card lc"><button class="ccard" data-a="nav" data-v="lesson" data-lid="${l.id}" data-lt="app"><span class="nm">${lessonT(l)}</span><span class="muted">${dateFr(l.date)}</span><i class="chev" aria-hidden="true"></i></button><div class="chips elts">${eltsOf(l).map(([k, n]) => `<button class="chip" data-a="nav" data-v="lesson" data-lid="${l.id}" data-lt="${k}"><i style="background:${ELTI[k]}"></i>${n}</button>`).join('')}</div><p class="small">${sumL(cid, l, all)}</p></div>`;
