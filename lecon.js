'use strict';
/* CONTENU D'UNE LEÇON — pastilles à toucher : échauffement, zones travaillées, passage évalué.
   Données (par classe) :
   tap/<leçon>/<situation>/<élève> = 5 (vert foncé) … 1 (rouge)     gam/<leçon> = { at, dur, end }
   runs/<leçon>/<zone>/<élève>/<id> = heure d'une course vue
   stops/<leçon>/<élève>/<id> = secondes
   races/<id> = { lid, at, base, dur, t, m, l: { <binôme>: { d, r, b, p, z, c, g } } }  (b = plot de départ, p = place, z = contrat, c = cible, g = groupe, t et m = match de tournoi) */
const ELTS = [['warm', 'Échauffement'], ['solo', 'Courses seul'], ['z1', 'Libre'], ['z2', 'Rétrécie'], ['z3', 'Signalée'], ['z4', 'Régulée']];
/** Éléments de la leçon. Les leçons créées avant la V12 n'ont pas de liste : on la déduit de la zone travaillée.
    Les courses seul sont une situation depuis la V17 : sans choix enregistré, elles ne sont que dans la leçon 1. */
const eltsOf = l => [...ELTS.filter(([k]) => k === 'solo' ? l.c?.solo ?? l.num === 1 : l.c ? l.c[k] : ['warm', 'z1', 'z' + (l.ep || 2)].includes(k)), ...(l.eval ? [['eval', 'Passage évalué']] : [])];
/** Zones travaillées dans la leçon (1 à 4), pour les illustrations du kiosque */
const zonesOf = l => { const z = eltsOf(l).filter(([k]) => /^z\d/.test(k)).map(([k]) => +k[1]); return z.length ? z : [l.ep || 2]; };
const ELTI = { warm: '#B4530A', solo: 'var(--don)', z1: 'var(--rec)', z2: 'var(--rec)', z3: 'var(--rec)', z4: 'var(--rec)', eval: 'var(--c3)' };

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

/** Courses vues par le professeur : runs/<leçon>/<zone>/<élève>/<id> = heure. Un appui = une course */
const runsOf = (cid, lid, k, sid) => Object.entries(CL(cid).runs?.[lid]?.[k]?.[sid] || {}).map(([id, at]) => ({ id, at, s: sid }));
/** Qui en est où : une carte par binôme, avec son contrat en cours, son avancée et ses tentatives. Demande de Louis, 2 janvier 2027 */
function ouEn(cid, lid, k) {
  const all = passesOf(cid), vus = new Set(), L = [], seuls = [], add = (m, g) => { const key = pk(m[0], m[1]); if (vus.has(key)) return; vus.add(key); const st = pairState(cid, key, all), ici = etatIci(cid, key, k, all), ps = st.list.filter(p => p.lid === lid), d0 = ps.find(p => !p.lb); L.push({ key, m, g, st, ici, now: ici.acquis || ici.stage, pas: d0 && st.stage - d0.stage, last: st.list.at(-1), n: ps.filter(p => (p.sit || 'z' + (p.ep || 1)) === k).length }); };
  for (const g of groupsOf(cid, lid)) { const { duos: D2, seul } = duosOf(cid, lid, g), here = gMembers(g).filter(s => att(cid, lid, s) === 'P'); D2.forEach(m => duos(m).forEach(x => add(x, g))); all.forEach(p => { if (p.lid === lid && here.includes(p.d) && here.includes(p.r)) add([p.d, p.r], g); }); if (seul && !L.some(x => x.m.includes(seul))) seuls.push(seul); }
  return { L, seuls };
}
const marche = x => `<span class="etp" role="img" aria-label="Étape : ${CT[x.now].n}">${CT.map((c, i) => `<i class="${i <= x.now ? 'f k' + i : ''} ${i === x.now ? 'ici' : ''}">${c.m ? c.m + ' m' : 'Libre'}</i>`).join('')}</span>`;
function ouG(k) {
  const { cid, lid } = S, { L, seuls } = ouEn(cid, lid, k), E = essaisL(cid, lid); if (!L.length) return empty('Formez d\'abord les groupes : le suivi se fait par binôme.');
  const N = CT.map((c, i) => L.filter(x => x.now === i).length);
  return `<div class="stack"><div class="row">${N.map((n, i) => n ? `<span class="ouk">${ctP(i)} <b class="num">${n}</b></span>` : '').join('')}</div>
  <div class="oug">${L.map(x => `<div class="ou" style="${gStyle(x.g)}"><div class="row nw"><b class="grow">${x.m.map(s => nm(cid, s)).join(' et ')}</b>${ctP(x.now)}</div>${marche(x)}
  <p class="small">${x.ici.acquis ? 'La zone libre ne change pas le contrat.' : x.now === 4 && x.ici.streak > 1 ? '<b>Contrat BLEU validé.</b>' : `${streakH(x.ici.streak)} ${x.ici.streak ? 'Encore une réussite' : '2 réussites'} pour ${x.now === 4 ? 'le valider' : `passer en ${CT[x.now + 1].n}`}.`}${x.pas ? ` <span class="pill ${x.pas > 0 ? 'ok' : 'warn'}">${sg(x.pas)} ${Math.abs(x.pas) > 1 ? 'contrats' : 'contrat'} aujourd'hui</span>` : ''}</p>
  <p class="small"><b>Tentatives :</b> ${x.m.map(s => `${nm(cid, s)} <b class="num">${E[s] || 0}</b>`).join(' · ')}</p>
  <div class="row nw"><button class="btn sm grow oui" data-a="ouP" data-k="${k}" data-m="${x.m.join()}" data-ok="1">Réussi</button><button class="btn sm grow non" data-a="ouP" data-k="${k}" data-m="${x.m.join()}" data-ok="0">Manqué</button></div></div>`).join('')}</div>
  ${seuls.length ? `<p class="small">${seuls.map(s => nm(cid, s)).join(', ')} : pas de partenaire pour l'instant.</p>` : ''}
  <p class="small muted">« Réussi » ou « Manqué » compte une tentative pour les deux élèves et fait avancer leur contrat. Si les élèves notent déjà leurs passages dans le kiosque, regardez seulement, sinon la course compterait deux fois.</p></div>`;
}
A.ouP = d => {
  const { cid, lid } = S, m = d.m.split(','), key = pk(m[0], m[1]), ici = etatIci(cid, key, d.k), last = passesOf(cid).filter(p => pk(p.d, p.r) === key).at(-1), [a, b] = last ? [last.d, last.r] : m, g = groupsOf(cid, lid).find(x => gMembers(x).includes(a)), ok = d.ok === '1';
  const id = DB.push(P(cid, 'pass'), { lid, ...(g && { gid: g.id }), d: a, r: b, stage: ici.stage, ep: +d.k[1], ok, at: Date.now(), dur: durOf(cid), sit: d.k, prof: 1, ...(ici.acquis && { lb: 1 }) });
  const n = pairState(cid, key).stage, qui = m.map(s => sname(CL(cid).students[s])).join(' et '); $('#toast').textContent = ''; toast(`${qui} : ${ok ? 'réussi' : 'manqué'}${!ici.acquis && n !== ici.stage ? `, contrat ${CT[n].n}` : ''}.`, { cls: ok ? 'ok' : '', undo: () => DB.set(P(cid, 'pass/' + id), null) });
};
function runG(k) {
  const { cid, lid } = S, st = presents(cid, lid); if (!st.length) return empty('Aucun élève présent. Faites l\'appel d\'abord.');
  const C = {}; for (const x of ouEn(cid, lid, k).L) for (const s of x.m) if (!C[s] || (x.last?.at || 0) > (C[s].last?.at || 0)) C[s] = x;
  const R = st.map(s => ({ s, v: runsOf(cid, lid, k, s.id) })), x = R.flatMap(r => r.v).sort((a, b) => b.at - a.at)[0], no = R.filter(r => !r.v.length).length, tot = sum(R.map(r => r.v.length)), K = {};
  for (const p of passesOf(cid)) if (p.lid === lid && (p.sit || 'z' + (p.ep || 1)) === k) for (const s of [p.d, p.r]) K[s] = (K[s] || 0) + 1;
  return `<div class="stack"><p class="small der"><span class="grow">${x ? `Dernière course : ${nm(cid, x.s)}` : 'Touchez un prénom à chaque course que vous voyez.'}</span>${x ? `<button class="btn sm" data-a="runNo" data-k="${k}" data-sid="${x.s}" data-id="${x.id}">Retirer</button>` : ''}</p>
  <div class="tapg rung">${R.map(({ s, v }) => `<button class="${v.length ? 'on' : ''}" data-a="runN" data-k="${k}" data-sid="${s.id}"><b>${esc(sname(s))}</b>${C[s.id] ? `<span class="ctl"><span class="k k${C[s.id].now}">${C[s.id].now ? CT[C[s.id].now].n : 'Libre'}</span>${streakH(C[s.id].ici.streak)}</span>` : ''}<span>${K[s.id] ? pl(K[s.id], 'noté') : v.length ? 'vue' + (v.length > 1 ? 's' : '') : 'Pas encore'}</span><em class="num">${v.length}</em></button>`).join('')}</div>
  <p class="small muted">${tot ? `${pl(tot, 'course')} en tout, ${fr(tot / st.length)} par élève${no ? `, ${pl(no, 'élève')} sans course` : ''}. ` : ''}« Notés » : relais enregistrés au kiosque ou par binôme. Le contrat est celui du dernier partenaire.</p></div>`;
}
A.runN = d => { DB.push(P(S.cid, `runs/${S.lid}/${d.k}/${d.sid}`), Date.now()); }; // sans son : choix de Louis, 2 janvier 2027
A.runNo = d => DB.set(P(S.cid, `runs/${S.lid}/${d.k}/${d.sid}/${d.id}`), null);
const tmNow = () => ['c', 'n'].includes(S.tm) ? S.tm : 'o';
A.tmode = d => { S.tm = d.val; keepS(); render(); };
/** Échauffement côté élèves : la consigne en grand, le chrono des gammes, aucune saisie */
function kioWarm(cid, lid, k) {
  const L = WARM.filter(w => k === 'warm' || 'w-' + w[0] === k), un = L.length === 1, g = gamOf(cid, lid);
  return `${un ? '' : '<h1>Échauffement</h1>'}<div class="${un ? 'stack' : 'grid g2'}">${L.map(([id, t, sub, how, mat]) => `<section class="card ${un ? 'kw' : ''}"><h2>${t}</h2><p class="muted">${sub}</p>${id === 'gam' && gamRun(g) ? `<b class="clkb num" data-clk>${mmss(gamEl(g))}</b>` : ''}<p class="${un ? 'lead' : ''}">${how}</p><p><b>Matériel :</b> ${mat}</p></section>`).join('')}</div>`;
}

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
setInterval(() => { const e = $('[data-clk]'); if (!e) { gamWas = false; return; } const { cid, lid } = ctx(), g = gamOf(cid, lid); if (gamRun(g)) { gamWas = true; e.textContent = mmss(gamEl(g)); } else if (gamWas) { gamWas = false; whistle(); awake(false); render(); } }, 250);

/** Volet qui s'ouvre au toucher ; il reste ouvert quand l'écran se met à jour */
const vol = (k, t, sub, body, tag = '') => { const o = S.vo === k; return `<section class="card vol ${o ? 'open' : ''}"><button class="vsum" data-a="vol" data-k="${k}" aria-expanded="${o}"><span class="grow"><b>${t}</b><span class="small muted">${sub}</span></span>${tag}<i class="chev" aria-hidden="true"></i></button>${o ? `<div class="volb">${body()}</div>` : ''}</section>`; };
A.vol = (d, el) => { const y = el.getBoundingClientRect().top; S.vo = S.vo === d.k ? null : d.k; keepS(); render(); const e = $(`[data-a="vol"][data-k="${d.k}"]`); if (e) { e.focus({ preventScroll: true }); scrollBy(0, e.getBoundingClientRect().top - y); } };
const pct5 = (cid, lid, k) => { const v = presents(cid, lid).map(s => tapOf(cid, lid, k, s.id)).filter(Boolean); return v.length ? `<span class="pill ${v.filter(x => x > 3).length / v.length >= .75 ? 'ok' : 'warn'}">${v.filter(x => x > 3).length} sur ${v.length} en vert</span>` : ''; };
function warmTab() {
  const { cid, lid } = S, g = gamOf(cid, lid), P0 = presents(cid, lid);
  return `<section class="sec"><p>Choisissez une situation, puis touchez les prénoms.</p>${WARM.map(([k, t, sub, how, mat]) => vol('w-' + k, t, sub, () => `<div class="two cons"><p><b>Consigne :</b> ${how}</p><p><b>Matériel :</b> ${mat}</p></div>${kioBar('w-' + k)}${k === 'gam' ? gamH() : tapG(k, WT)}`, k === 'gam' ? (g ? `<span class="pill ${gamRun(g) ? 'warn' : 'ok'}">${gamRun(g) ? 'En cours' : `${P0.filter(s => !stopsOf(cid, lid, s.id).length).length} sur ${P0.length} sans arrêt`}</span>` : '') : pct5(cid, lid, k))).join('')}</section>
  <p class="small muted">Ces observations remplissent le critère « Échauffement » de l'investissement (1 point). Dans Évaluation, ce que vous saisissez avec « Observer » passe toujours avant.</p>`;
}

/* ---------- Apprentissages ---------- */
const ORGA = [
  { s: 'Plots 15 à 28, un cône, pas de latte', m: ['1 témoin par binôme', 'Plots 15 à 28, tous les ' , 'Ligne de départ du donneur à 0 m', '1 cône pour le juge', 'Aucune latte, aucun repère de départ au sol'] },
  { s: 'Deux lattes autour du cône, 10 m puis 8, 6 et 4', m: ['1 témoin par binôme', 'Plots 15 à 28, tous les ', 'Ligne de départ du donneur à 0 m', '2 lattes par couloir, posées autour du cône de la zone libre', 'La latte avant ne bouge plus. Seule la latte arrière avance de 2 m à chaque contrat'] },
  { s: 'Les mêmes lattes, le « Hop ! » en plus', m: ['1 témoin par binôme', 'Plots 15 à 28, tous les ', 'Ligne de départ du donneur à 0 m', 'Les 2 lattes du contrat de chaque binôme', 'Le juge se place à hauteur des lattes pour entendre le « Hop ! »'] },
  { s: 'Les mêmes lattes, une tablette de profil', m: ['1 témoin par binôme', 'Plots 15 à 28, tous les ', 'Ligne de départ du donneur à 0 m', 'Les 2 lattes du contrat de chaque binôme', '1 tablette de profil, à hauteur des lattes, à 8 ou 10 m du couloir'] }];
const QUI = ['<b>Donneur :</b> sur la ligne, départ arrêté', '<b>Receveur :</b> de profil, là où il choisit de partir', '<b>Chronomètre et organisateur :</b> après les plots, donne le départ et siffle la fin', '<b>Juge et observateur :</b> de profil, au milieu de la zone', '<b>Binôme suivant :</b> prêt derrière la ligne. Retour en marchant, hors des couloirs'];
function zoneTab(i) {
  const { cid, lid } = S, z = EPS4[i], o = ORGA[i], k = 'z' + (i + 1), G = groupsOf(cid, lid), sp = fr(spacing(durOf(cid)), 2);
  return `${G.length ? kioBar(k) : ''}${vol('t-' + k, 'Qui en est où', 'Tentatives, progrès et contrat en cours', () => `${seg(tmNow(), [['o', 'Par binôme'], ['c', 'Par élève'], ['n', 'Couleurs']], 'tmode')}${tmNow() === 'o' ? ouG(k) : S.tm === 'n' ? tapG(k, ZT, '<p class="small muted">Pour votre suivi : ces couleurs ne comptent pas dans la note.</p>') : runG(k)}`, (n => n ? `<span class="pill">${pl(n, 'course')}</span>` : '')(sum(presents(cid, lid).map(s => runsOf(cid, lid, k, s.id).length))) + pct5(cid, lid, k))}
  <section class="card"><h2>${z.n}</h2><p class="lead">${z.cue}</p><div class="pas"><p><b>But :</b> ${z.but}</p><p><b>Réussite :</b> ${z.crit}</p><p><b>Juge :</b> ${z.juge}</p><p><b>Pour aider :</b> ${z.zoom}</p></div>
  ${G.length ? '' : '<div class="row"><button class="btn" data-a="lt" data-t="app">Former les groupes</button></div>'}</section>
  ${vol('o-' + k, 'Organisation matérielle', o.s, () => `${illu(i + 1)}<div class="two"><div><h3>Le matériel</h3><ul>${o.m.map(t => `<li>${t.startsWith('Plots') ? t + sp + ' m' : t}</li>`).join('')}</ul></div><div><h3>Qui est où</h3><ul>${QUI.map(t => `<li>${t}</li>`).join('')}</ul></div></div><div class="row"><button class="btn sm" data-a="nav" data-v="class" data-tab="inst">Voir toute l'installation</button></div>`)}`;
}

/* ---------- Passage évalué : trois tentatives, trois dimensions ---------- */
/** Binômes courus ensemble ; un trio donne ses trois rotations */
const duos = m => m.length < 2 ? [] : m.length === 2 ? [[m[0], m[1]]] : [[m[0], m[1]], [m[1], m[2]], [m[2], m[0]]];
const duoN = (cid, x) => `${nm(cid, x.d)} et ${nm(cid, x.r)}`, teamN = (cid, m) => m.length > 2 ? `${m.slice(0, -1).map(s => nm(cid, s)).join(', ')} et ${nm(cid, m.at(-1))}` : m.map(s => nm(cid, s)).join(' et ');
const ieme = n => n + (n === 1 ? 'er' : 'e');
/** Une ligne par binôme ou trio : ses tentatives, son record d'avant la leçon, son meilleur plot du jour */
function teamsOf(cid, lid) {
  const all = passesOf(cid);
  return teams(cid, lid).map(u => { const T = triesOf(cid, lid, u.m, all), rec = recAv(cid, lid, u.m, all), jour = topPlot(T); return { ...u, T, rec, jour, gain: rec != null && jour != null ? jour - rec : null, sup: T.length >= 3 }; });
}
/** Couples pour la course inversée : plot de départ = record, aujourd'hui compris, sinon cible */
function rowsOf(cid, lid) {
  const all = passesOf(cid), dur = durOf(cid);
  return teams(cid, lid).flatMap(u => duos(u.m).map(([a, b]) => {
    const k = pk(a, b), E = all.filter(p => p.dur === dur && pk(p.d, p.r) === k), last = E.at(-1), [d, r] = last ? [last.d, last.r] : [a, b], v = E.filter(p => p.ok && p.n != null).map(p => p.n), cb = cible(cid, d, r);
    return { k, d, r, g: u.g, m: u.m, cb, base: v.length ? Math.max(...v) : cb };
  }));
}
const gainP = u => u.gain != null ? u.gain > 0 ? `<span class="pill ok">Record battu, ${sg(u.gain)}</span>` : u.gain === 0 ? '<span class="pill ok">Record égalé</span>' : `<span class="pill">À ${pl(-u.gain, 'plot')} du record</span>` : u.jour != null ? '<span class="pill ok">Premier record</span>' : '';
const tryT = p => !p ? '' : p.ok ? p.n != null ? `Plot ${p.n}` : 'Réussi' : 'Manqué';
function triesH(cid, lid, U) {
  return `<p>Chaque binôme a trois tentatives, notées au plot, ici ou dans le kiosque. Elles nourrissent toutes seules son record et le projet de son groupe.</p><div class="lrow">${U.map((u, i) => `<div><div class="grow"><b>${teamN(cid, u.m)}</b><p class="small">${u.rec != null ? `Record : plot ${u.rec}` : cibG(cid, u.m) != null ? `Pas encore de record. Cible : plot ${cibG(cid, u.m)}` : 'Pas encore de record'}</p></div>${gainP(u)}<div class="tr3">${[0, 1, 2].map(j => { const p = u.T[j]; return `<button class="${p ? p.ok ? 'o' : 'm' : j === u.T.length ? 'nx' : ''}" data-a="${p ? 'tryS' : 'evP'}" data-i="${i}" data-j="${j}" ${!p && j !== u.T.length ? 'disabled' : ''} aria-label="Tentative ${j + 1} : ${p ? tryT(p) : 'à noter'}"><small>Essai ${j + 1}</small><b>${p ? tryT(p) : j === u.T.length ? 'Noter' : '–'}</b></button>`; }).join('')}</div></div>`).join('')}</div>`;
}
const ecP = t => t.ec == null ? '<span class="pill">À courir</span>' : !t.tous ? t.rate ? '<span class="pill warn">Un binôme sans plot réussi</span>' : `<span class="pill">En cours, ${sg(t.ec)}</span>` : t.ec > 0 ? `<span class="pill ok">Battu de ${sg(t.ec)}</span>` : t.ec === 0 ? '<span class="pill">Égalé</span>' : `<span class="pill warn">Manqué de ${-t.ec}</span>`;
const jetons = n => `<span class="streak" role="img" aria-label="${Math.min(n, PROJ_N)} leçon sur ${PROJ_N}">${Array.from({ length: PROJ_N }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</span>`;
function projH(cid, lid, G) {
  const O = G.slice().sort((a, b) => (b.ec ?? -99) - (a.ec ?? -99));
  return `<p>Le projet du groupe est la somme des records de ses binômes. Leurs meilleurs plots du jour s'additionnent et le site constate l'écart. Battu dans <b>${PROJ_N} leçons évaluées</b>, il rapporte <b>1 point bonus</b>.</p>
  <div class="grid">${O.map(t => { const N = t.l.flatMap(x => x.m).map(s => [s, projN(cid, s, lid)]), un = new Set(N.map(x => x[1])).size === 1; return `<div class="card gc" style="${gStyle(t.g)}"><div class="row nw"><h3 class="grow">${esc(t.g.name)}</h3>${ecP(t)}</div>
    <div class="row nw"><span class="grow">Projet : ${t.proj ?? '–'}</span><span>Réalisé : <b class="num big2">${t.fait ?? '–'}</b></span></div>
    <p class="small">${t.l.map(x => `${teamN(cid, x.m)} : ${x.best == null ? 'à courir' : `plot ${x.best}`}, ${x.rec != null ? 'record' : 'cible'} ${x.c}${x.best == null ? '' : ` (${x.best === x.c ? 'égalé' : sg(x.best - x.c)})`}`).join('<br>')}</p>${t.sans ? `<p class="small muted">${pl(t.sans, 'binôme')} sans record ni cible, non compté : il manque une course seul.</p>` : ''}
    <p class="small">${un && N.length ? `${jetons(N[0][1])} ${N[0][1] >= PROJ_N ? 'Bonus gagné' : `Battu dans ${pl(N[0][1], 'leçon')} sur ${PROJ_N}`}` : N.length ? `Leçons battues : ${N.map(([s, n]) => `${nm(cid, s)} ${n}`).join(', ')}` : ''}</p></div>`; }).join('')}</div>
  <p class="small muted">Un binôme sans record prend sa cible. Égaler le projet ne suffit pas, il faut le battre. Le compteur suit chaque élève, même si les groupes changent. Seules comptent les leçons où « Passage évalué » est coché.</p>`;
}
function rencH(cid, D) {
  const L = Object.values(D).sort((a, b) => b.bat - a.bat || a.per - b.per); if (!L.length) return ''; const top = L[0].bat;
  return `<div class="stack"><h2>Binômes</h2><div class="lrow">${L.map(x => `<div><div class="grow"><b>${duoN(cid, x)}</b><details class="small"><summary>Voir ses rencontres (${Object.keys(x.adv).length})</summary><p>${Object.entries(x.adv).map(([k, [w, l]]) => `${w > l ? 'Bat' : w < l ? 'Battu par' : 'À égalité avec'} ${duoN(cid, D[k])}, ${w} à ${l}`).join('<br>')}</p></details></div><span class="pill ${top && x.bat === top ? 'ok' : ''}">${pl(x.bat, 'binôme battu', 'binômes battus')}${top && x.bat === top ? ', +1 point' : ''}</span></div>`).join('')}</div><p class="small muted">Toutes les courses inversées de la séquence comptent, jusqu'à cette leçon. Entre deux binômes, celui qui a le plus de victoires remporte la rencontre. En cas d'égalité en tête, chacun a le bonus.</p></div>`;
}
function invH(cid, lid, U) {
  const R = rowsOf(cid, lid), ok = R.filter(x => x.base != null), sel = (S.rc || []).map(k => ok.find(x => x.k === k)).filter(Boolean), ord = (S.ro || []).filter(k => sel.some(x => x.k === k)), mx = Math.max(0, ...sel.map(x => x.base)), sp = spacing(durOf(cid)), D = racesOf(cid).filter(r => r.lid === lid), no = R.length - ok.length;
  const busy = sel.some((x, i) => sel.some((y, j) => j > i && [x.d, x.r].some(s => s === y.d || s === y.r))), mt = matchTxt(cid, S.rm);
  return `<p>Plusieurs équipes, même arrivée, départs décalés : le binôme le moins rapide part plus près. La course donne des victoires au binôme et à son groupe. Elle ne change ni les records ni le projet.</p>${mt ? `<div class="note row"><span class="grow"><b>${mt}.</b> Le vainqueur avancera tout seul dans le tableau.</span><button class="btn sm" data-a="rmNo">Quitter ce match</button></div>` : ''}
  <div class="stack"><div class="sec-h"><h3>1. Qui court ?</h3><button class="btn sm" data-a="rcAuto">Proposer une course</button></div><div class="chips">${ok.map(x => `<button class="chip ${sel.includes(x) ? 'sel' : ''}" aria-pressed="${sel.includes(x)}" data-a="rcSel" data-k="${x.k}">${duoN(cid, x)}</button>`).join('')}</div>${no ? `<p class="small muted">${pl(no, 'binôme')} sans record ni cible : il manque une course seul.</p>` : ''}${busy ? '<div class="note warn">Un élève est dans deux binômes de cette course. Gardez-en un seul.</div>' : ''}</div>
  ${sel.length > 1 ? `<div class="stack"><h3>2. Placer les départs</h3><div class="inv">${sel.map((x, i) => { const a = (mx - x.base) * sp; return `<div><div class="row nw"><b class="grow">Couloir ${i + 1} : ${duoN(cid, x)}</b><span class="num">${a ? `+ ${fr(a)} m` : 'À la ligne 0'}</span></div><div class="trk"><i style="left:${a / (mx * sp) * 100}%"></i></div></div>`; }).join('')}<p class="row small"><span class="grow">Ligne 0</span><b>Arrivée à ${fr(mx * sp)} m (plot ${mx})</b></p></div><p class="small">Mesurez le décalage depuis la ligne 0. Décalez aussi les lattes du binôme de la même distance. Un seul coup de sifflet pour tous.</p></div>
  <div class="stack"><div class="sec-h"><h3>3. Ordre d'arrivée</h3>${ord.length ? '<button class="lnk" data-a="roNo">Effacer l\'ordre</button>' : ''}</div><div class="arr">${sel.map(x => { const r = ord.indexOf(x.k); return `<div><button class="${r >= 0 ? 'on' : ''}" data-a="roTap" data-k="${x.k}"><b>${r >= 0 ? ieme(r + 1) : '–'}</b><span>${duoN(cid, x)}</span></button></div>`; }).join('')}</div><p class="small muted">Touchez les binômes dans l'ordre d'arrivée, jamais ceux qui ont manqué l'échange.</p><button class="btn pri big" data-a="rcSave" ${ord.length && !busy ? '' : 'disabled'}>Enregistrer la course</button></div>` : '<p class="muted">Choisissez au moins deux binômes.</p>'}
  ${D.length ? `<div class="stack"><div class="sec-h"><h3>Courses de la leçon</h3>${rencBtn('sm')}</div><div class="lrow">${D.slice().reverse().map(r => courseH(cid, r, true)).join('')}</div></div>` : ''}`;
}
function statH(cid, lid, U, D) {
  const mo = j => { const v = U.map(u => u.T[j]).filter(p => p?.ok && p.n != null).map(p => p.n); return v.length ? fr(avg(v)) : '–'; }, duo = u => duos(u.m).map(([a, b]) => D[pk(a, b)]).filter(Boolean), T = U.flatMap(u => u.T), g = U.map(u => u.gain).filter(x => x != null);
  return `<div class="kpis">${kpi(T.length ? fr(T.filter(p => p.ok).length / T.length * 100, 0) + ' %' : '–', `de réussite sur ${pl(T.length, 'tentative')}`)}${kpi(g.length ? (avg(g) > 0 ? '+' : avg(g) < 0 ? '−' : '') + fr(Math.abs(avg(g))) : '–', 'plot en moyenne par rapport au record')}${[0, 1, 2].map(j => kpi(mo(j), `plot moyen, tentative ${j + 1}`)).join('')}</div>
  <div class="scroll stt"><table><thead><tr><th class="name">Binôme</th><th class="n">Record</th><th class="n">1</th><th class="n">2</th><th class="n">3</th><th class="n">Meilleur</th><th class="n">Progrès</th><th class="n">Binômes battus</th></tr></thead><tbody>${U.slice().sort((a, b) => (b.gain ?? -99) - (a.gain ?? -99)).map(u => { const b = duo(u); return `<tr><td class="name"><b>${teamN(cid, u.m)}</b></td><td class="n">${u.rec ?? '–'}</td>${[0, 1, 2].map(j => `<td class="n">${u.T[j] ? tryT(u.T[j]).replace('Plot ', '') : '–'}</td>`).join('')}<td class="n"><b>${u.jour ?? '–'}</b></td><td class="n">${u.gain == null ? '–' : sg(u.gain)}</td><td class="n">${b.length ? Math.max(...b.map(x => x.bat)) : '–'}</td></tr>`; }).join('')}</tbody></table></div>`;
}
function evalTab() {
  const { cid, lid } = S, U = teamsOf(cid, lid), n = racesOf(cid).filter(r => r.lid === lid).length;
  if (!U.length) return `${empty('Formez d\'abord les groupes : les passages évalués se font par binôme.')}<div class="row"><button class="btn pri" data-a="lt" data-t="app">Former les groupes</button></div>`;
  const G = projOf(cid, lid), D = duels(cid, lid), tete = tetes(D), GV = groupesV(cid, lid), bat = U.filter(u => u.gain > 0).length, faits = sum(U.map(u => u.T.length)), inv = S.em === 'inv';
  return `${kioBar('eval')}<section class="emode" role="group" aria-label="Type de relais"><button class="${inv ? '' : 'on'}" aria-pressed="${!inv}" data-a="emode" data-k="rel"><b>Relais classique</b><span>Trois tentatives pour battre son record</span></button><button class="${inv ? 'on' : ''}" aria-pressed="${inv}" data-a="emode" data-k="inv"><b>Course inversée</b><span>Contre d'autres équipes, pour gagner</span></button></section>
  ${inv ? `<section class="kpis">${kpi(n, 'courses dans la leçon')}<div class="kpi kn"><b>${GV.length && GV[0].v ? GV.filter(x => x.v === GV[0].v && x.d === GV[0].d).map(x => esc(x.g.name)).join('<br>') : '–'}</b><span>groupe le plus victorieux</span></div><div class="kpi kn"><b>${tete.length ? tete.length > 2 ? `${tete.length} binômes à égalité` : tete.map(x => duoN(cid, x)).join('<br>') : '–'}</b><span>${tete.length ? `${pl(tete[0].bat, 'binôme battu', 'binômes battus')}, 1 point bonus` : 'binôme en tête, 1 point bonus'}</span></div></section>
  <section class="row">${rencBtn('dark')}</section><section class="card">${invH(cid, lid, U)}</section>`
    : `<section class="kpis">${kpi(`${faits} sur ${3 * U.length}`, 'tentatives notées')}${kpi(`${bat} sur ${U.length}`, 'records battus')}${kpi(`${G.filter(g => g.ok).length} sur ${G.length}`, 'projets de groupe battus')}</section>
  <section class="sec">${vol('e-rec', 'Trois tentatives', 'Battre son record', () => triesH(cid, lid, U))}
  ${vol('e-proj', 'Projet de groupe', 'La somme des records, et l\'écart constaté', () => projH(cid, lid, G))}
  ${vol('e-stat', 'Statistiques', 'Réussite et progrès', () => statH(cid, lid, U, D))}</section><section class="row">${rencBtn()}</section>
  <p class="small muted">La performance sur ${settings().pMot} prend la meilleure des trois tentatives. Les deux bonus s'ajoutent à la note, sans dépasser 20.</p>`}`;
}
A.emode = d => { S.em = d.k; keepS(); render(); };
A.rmNo = () => { S.rm = null; S.rc = []; S.ro = []; keepS(); render(); };
/** Détail d'une tentative déjà notée */
A.tryS = a => {
  const { cid, lid } = S, p = teamsOf(cid, lid)[a.i]?.T[a.j]; if (!p) return;
  modal(`<h2>Tentative ${+a.j + 1}</h2><p><b>${nm(cid, p.d)}</b> donne à <b>${nm(cid, p.r)}</b></p><p>${tryT(p)}${p.ok || p.n == null ? '' : `, plot ${p.n}`}.${p.n != null && p.cible != null ? ` Écart à la cible : ${sg(p.n - p.cible)}.` : ''}</p><div class="row end"><button class="btn danger" id="ts-no">Retirer cette tentative</button><button class="btn" data-close>Fermer</button></div>`, (x, close) => { $('#ts-no', x).onclick = () => { close(); A.undoPass({ id: p.id }); }; });
};
A.evP = a => {
  const { cid, lid } = S, u = teamsOf(cid, lid)[a.i]; if (!u || u.sup) return; const R = duos(u.m), L0 = passesOf(cid).filter(p => u.m.includes(p.d) && u.m.includes(p.r)).at(-1); let [d, r] = u.m.length > 2 ? R[u.T.length % 3] : L0 ? [L0.d, L0.r] : R[0], n = null, ok = null;
  const html = () => { const cb = cible(cid, d, r), m = u.rec ?? cb ?? 20; return `<h2>Tentative ${u.T.length + 1} sur 3</h2><div class="row"><p class="grow"><b>${nm(cid, d)}</b> donne à <b>${nm(cid, r)}</b></p>${u.m.length > 2 ? '<button class="btn sm" id="ev-t">Changer les coureurs</button>' : ''}<button class="btn sm" id="ev-s">Inverser</button></div><p class="small">${[u.rec != null && `Record : plot ${u.rec}`, cb != null && `Cible : plot ${cb}`].filter(Boolean).join(' · ')}</p><div class="res"><button class="y ${ok === true ? 'on' : ''}" data-ok="1" aria-pressed="${ok === true}">Réussi</button><button class="x ${ok === false ? 'on' : ''}" data-ok="0" aria-pressed="${ok === false}">Manqué</button></div><h3>Dernier plot atteint</h3>${plotGrid(Math.max(1, m - 6), m + 7, n, 'rien', cb)}<div class="row end"><button class="btn" data-close>Annuler</button><button class="btn pri" id="ev-ok" ${ok == null || (ok && n == null) ? 'disabled' : ''}>Enregistrer la tentative</button></div>`; };
  modal(`<div id="ev" class="stack">${html()}</div>`, (m, close) => { const b = $('#ev', m); b.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t || 'close' in t.dataset) return; if (t.id === 'ev-s') [d, r] = [r, d]; else if (t.id === 'ev-t') [d, r] = R[(R.findIndex(x => pk(x[0], x[1]) === pk(d, r)) + 1) % R.length]; else if (t.dataset.ok) ok = t.dataset.ok === '1'; else if (t.dataset.n) n = n === +t.dataset.n ? null : +t.dataset.n;
    else if (t.id === 'ev-ok') { const k = pk(d, r), st = etatIci(cid, k, 'eval').stage, cb = cible(cid, d, r), p = { lid, gid: u.g.id, d, r, stage: st, ep: epOf(cid, lid, k, st), ok, at: Date.now(), dur: durOf(cid) }; if (n != null) p.n = n; if (cb != null) p.cible = cb; const id = DB.push(P(cid, 'pass'), p); close(); const top = Math.max(u.rec ?? 0, u.jour ?? 0); return toast(ok && top && n > top ? `Record battu : plot ${n} !` : 'Tentative enregistrée.', { cls: 'ok', undo: () => DB.set(P(cid, 'pass/' + id), null) }); }
    b.innerHTML = typo(html());
  }); });
};
A.rcSel = d => { S.rc = S.rc || []; S.rc = S.rc.includes(d.k) ? S.rc.filter(k => k !== d.k) : [...S.rc, d.k]; S.ro = (S.ro || []).filter(k => S.rc.includes(k)); keepS(); render(); };
/** D'abord ceux qui ont le moins couru, puis les plus proches en niveau ; un élève n'y figure qu'une fois */
A.rcAuto = () => { const { cid, lid } = S, D = racesOf(cid).filter(r => r.lid === lid), n = k => D.filter(r => r.l[k]).length, L = rowsOf(cid, lid).filter(x => x.base != null).sort((a, b) => n(a.k) - n(b.k) || b.base - a.base), pris = new Set(); S.rc = []; S.rm = null; for (const x of L) if (S.rc.length < 4 && !pris.has(x.d) && !pris.has(x.r)) { S.rc.push(x.k); pris.add(x.d); pris.add(x.r); } S.ro = []; if (S.rc.length < 2) toast('Il faut au moins deux binômes avec un record ou une cible.'); keepS(); render(); };
A.roTap = d => { S.ro = S.ro || []; S.ro = S.ro.includes(d.k) ? S.ro.filter(k => k !== d.k) : [...S.ro, d.k]; keepS(); render(); };
A.roNo = () => { S.ro = []; keepS(); render(); };
A.rcSave = () => {
  const { cid, lid } = S, R = rowsOf(cid, lid).filter(x => S.rc.includes(x.k) && x.base != null), o = S.ro.filter(k => R.some(x => x.k === k)), all = passesOf(cid); if (!o.length) return;
  const l = Object.fromEntries(R.map(x => { const st = pairState(cid, x.k, all), y = { d: x.d, r: x.r, b: x.base, z: st.stage ? Math.max(1, st.val) : 0 }; if (x.cb != null) y.c = x.cb; if (o.includes(x.k)) y.p = o.indexOf(x.k) + 1; y.g = x.g.id; return [x.k, y]; })), rm = S.rm && toursOf(cid).some(t => t.id === S.rm.t) ? S.rm : null;
  const id = DB.push(P(cid, 'races'), { lid, at: Date.now(), dur: durOf(cid), base: Math.max(...R.map(x => x.base)), l, ...(rm && { t: rm.t, m: rm.m }) }), w = R.find(x => x.k === o[0]), avant = { rc: S.rc, ro: o, rm }; Object.assign(S, { rc: [], ro: [], rm: null }); keepS(); if (rm) { S.rt = 'tour'; go('renc'); } else render(); toast(`Course enregistrée. Victoire de ${[w.d, w.r].map(i => sname(CL(cid).students[i])).join(' et ')}`, { cls: 'ok', undo: () => { Object.assign(S, avant); keepS(); DB.set(P(cid, 'races/' + id), null); } });
};
A.rcDel = d => { const { cid } = S, r = clone(CL(cid).races?.[d.id]); DB.set(P(cid, 'races/' + d.id), null); toast('Course retirée.', { undo: () => DB.set(P(cid, 'races/' + d.id), r) }); };
/** Passages évalués d'un élève, pour sa fiche */
function evalStu(cid, sid) {
  const L = lessonsOf(cid).filter(l => l.eval).map(l => { const u = teamsOf(cid, l.id).find(u => u.m.includes(sid)); return u && u.T.length ? { l, u, b: bonusOf(cid, sid, l.id) } : null; }).filter(Boolean); if (!L.length) return '';
  return `<section class="card"><h2>Passages évalués</h2><div class="lrow">${L.map(({ l, u, b }) => `<div><div class="grow"><b>${lessonT(l)}, avec ${u.m.filter(s => s !== sid).map(s => nm(cid, s)).join(' et ')}</b><p class="small">${u.T.map((p, i) => `${i + 1} : ${tryT(p)}`).join(' · ')}${u.rec != null ? `. Record précédent : plot ${u.rec}` : ''}</p></div>${gainP(u)}${bonP(b)}</div>`).join('')}</div></section>`;
}
const bonP = b => `${b.proj ? `<span class="pill ok">Projet battu dans ${PROJ_N} leçons, +1</span>` : b.pn ? `<span class="pill">Projet battu : ${b.pn} sur ${PROJ_N}</span>` : ''}${b.race ? '<span class="pill ok">En tête des courses, +1</span>' : ''}`;

/* ---------- Courses seul : une situation de la leçon. Les élèves ne notent que si son kiosque est affiché ---------- */
const soloMiss = (cid, lid) => presents(cid, lid).filter(s => best(cid, s.id, 'arrete') == null || best(cid, s.id, 'lance') == null);
const missT = m => `${pl(m.length, 'élève')} sans cible complète : ${m.slice(0, 12).map(s => esc(sname(s))).join(', ')}${m.length > 12 ? '…' : ''}`;
function soloTab() {
  const { cid, lid } = S, l = CL(cid).lessons[lid], st = presents(cid, lid), m = soloMiss(cid, lid); if (!st.length) return empty('Aucun élève présent. Faites l\'appel d\'abord.');
  return `${kioBar('solo')}<section class="sec"><h2>Courses seul</h2><p>${durOf(cid) / 2} secondes à fond, départ arrêté puis départ lancé. On note le dernier plot atteint, et le meilleur essai compte.</p>
  ${chronoBtns(cid)}<p class="small">${m.length ? missT(m) : 'Tous les présents ont leurs deux courses.'}</p>${perfList(cid, st.map(s => s.id))}</section>
  ${durOf(cid) === L1.dur ? `<section class="stack">${['arrete', 'lance'].map(k => vol('s-' + k, DEP[k].t, DEP[k].s, () => l1Body(k, `<div class="row"><button class="btn sm vbt" data-a="videoL1" data-k="${k}"><i aria-hidden="true"></i>Vidéo</button></div>`))).join('')}</section>` : ''}`;
}

/* ---------- Pastilles et création ---------- */
const elt = (l, t) => t !== 'app' && eltsOf(l).some(([k]) => k === t) ? t : 'app';
function eltNav(l) { const t = elt(l, S.lt); return `<nav class="chips elts" aria-label="Contenu de la leçon">${[['app', 'Appel et groupes'], ...eltsOf(l)].map(([k, n]) => `<button class="chip ${t === k ? 'sel' : ''}" aria-pressed="${t === k}" data-a="lt" data-t="${k}">${ELTI[k] ? `<i style="background:${ELTI[k]}"></i>` : ''}${n}</button>`).join('')}<button class="btn sm" data-a="eltEd">Modifier le contenu</button></nav>`; }
A.lt = d => go('lesson', { lt: d.t });
const eltBox = on => `<fieldset class="cks"><legend class="small">Contenu de la leçon</legend>${[...ELTS, ['eval', 'Passage évalué']].map(([k, n]) => `<label><input type="checkbox" name="${k}" ${on.includes(k) ? 'checked' : ''}><i style="background:${ELTI[k]}"></i>${n}</label>`).join('')}</fieldset>`;
const eltRd = (f, ep) => { const c = {}; ELTS.forEach(([k]) => { if (f[k]) c[k] = true; }); if (!Object.keys(c).length) c.vide = true; c.solo = !!f.solo; const z = [2, 3, 4].filter(i => c['z' + i]); return { c, ep: z.includes(ep) ? ep : z.length ? z.at(-1) : ep || 2, eval: f.eval ? true : null }; };
A.eltEd = () => { const { cid, lid } = S, l = CL(cid).lessons[lid]; modal(`<h2>Contenu de la leçon ${l.num}</h2><form id="elf" class="stack"><div class="fg"><label class="f"><span>Numéro</span><input name="num" type="number" min="1" value="${l.num}"></label><label class="f"><span>Date</span><input name="date" type="date" value="${l.date}"></label></div>${eltBox(eltsOf(l).map(x => x[0]))}<p class="small muted">Décocher une case cache le volet, sans effacer ce que vous avez noté. Avec « Passage évalué », la note de cette leçon devient la note de l'élève.</p><div class="row end"><button type="button" class="btn" data-close>Annuler</button><button class="btn pri">Enregistrer</button></div></form>`, (x, close) => { $('#elf', x).addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); const f = Object.fromEntries(new FormData(e.target)), { num, date, createdAt } = l, v = eltRd(f, l.ep); DB.set(P(cid, 'lessons/' + lid), { num: +f.num || num, date: f.date || date, createdAt, ep: v.ep, c: v.c, ...(v.eval && { eval: true }) }); close(); }); }, true); };
/** Résumé d'une leçon sur sa carte */
function sumL(cid, l, all) {
  const st = presents(cid, l.id), ps = all.filter(p => p.lid === l.id), w = st.map(s => warmAuto(cid, l.id, s.id)).filter(x => x != null), R = l.eval ? teamsOf(cid, l.id).filter(u => u.gain > 0).length : 0;
  return [`${st.length}/${studentsOf(cid).length} présents`, w.length && `échauffement : ${fr(w.filter(x => x >= .75).length / w.length * 100, 0)} % en vert`, ps.length ? `${pl(ps.length, 'passage')}, ${fr(ps.filter(p => p.ok).length / ps.length * 100, 0)} % réussis` : groupsOf(cid, l.id).length ? 'groupes prêts' : 'groupes à former', R && pl(R, 'record battu', 'records battus')].filter(Boolean).join(' · ');
}
const lCard = (cid, l, all) => `<div class="card lc"><button class="ccard" data-a="nav" data-v="lesson" data-lid="${l.id}" data-lt="app"><span class="nm">${lessonT(l)}</span><span class="muted">${dateFr(l.date)}</span><i class="chev" aria-hidden="true"></i></button><div class="chips elts">${eltsOf(l).map(([k, n]) => `<button class="chip" data-a="nav" data-v="lesson" data-lid="${l.id}" data-lt="${k}"><i style="background:${ELTI[k]}"></i>${n}</button>`).join('')}</div><p class="small">${sumL(cid, l, all)}</p></div>`;
