'use strict';
/* ACCUEIL COMMUN, VERROU DE L'ESPACE ENSEIGNANT, ESPACE ÉLÈVES — même organisation que le site de demi-fond.
   L'espace élèves ne lit jamais les classes : il n'affiche aucun prénom, aucune performance, aucune note enregistrée. */
const SITE = 'https://louisodilonschneider-web.github.io/Relais-Vitesse/#eleves';
const VIDEO_ELEVES = { src: 'video/eleves.mp4', poster: 'video/eleves.webp', vtt: 'video/eleves.vtt', duree: '3 min 19' }; // pour changer la vidéo : remplacer ces fichiers, et mettre vtt à '' s'il n'y a pas de sous-titres

/* ---------- Verrou ---------- */
const LIBRES = ['accueil', 'eleve'];
const isProf = () => LS.get('relaisV.prof') === 1;
/** Empreinte du code : il n'est écrit nulle part en clair. Simple frein, pas un chiffrement. */
function pinHash(s) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let r = 0; r < 20000; r++) for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i) + r; a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
const pinLen = () => { const w = settings(); return w.pin ? String(w.pin).length : w.pinL; };
const pinOk = v => { const w = settings(); return w.pin ? v === String(w.pin) : pinHash(v) === w.pinH; };
const WAIT = 'relaisV.essais';
/** Demande le code du professeur ; rend true s'il est bon, false si l'on ferme */
const askPin = (pourquoi = '', rester = 'Annuler') => new Promise(res => {
  let v = '', timer, bon = false; const n = pinLen();
  modal(`<h2>Code du professeur</h2>${pourquoi ? `<p>${pourquoi}</p>` : ''}<div class="pdots" aria-live="polite">${'<i></i>'.repeat(n)}</div><div class="pin">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => k === '' ? '<span></span>' : `<button data-n="${k}" ${k === '⌫' ? 'aria-label="Effacer"' : ''}>${k}</button>`).join('')}</div><p class="small" id="pmsg" role="status"></p><div class="row end"><button class="btn" data-close>${rester}</button></div>`, (x, close, m) => {
    const dots = () => $$('.pdots i', x).forEach((i, j) => i.classList.toggle('f', j < v.length)), msg = t => { $('#pmsg', x).textContent = t; };
    const left = () => Math.ceil(((LS.get(WAIT)?.until || 0) - Date.now()) / 1000);
    const tick = () => { const s = left(), off = s > 0; $$('[data-n]', x).forEach(b => { b.disabled = off; }); if (off) msg(`Trop d'essais. Réessayez dans ${s} s.`); else if (timer) { clearInterval(timer); timer = 0; msg(''); } };
    const block = () => { timer = timer || setInterval(tick, 500); tick(); };
    if (left() > 0) block(); m.onclose = () => { clearInterval(timer); res(bon); };
    const key = k => {
      if (left() > 0) return; v = k === '⌫' ? v.slice(0, -1) : v + k; dots(); if (v.length < n) return;
      if (pinOk(v)) { LS.set(WAIT, null); bon = true; close(); return; }
      const e = (LS.get(WAIT)?.n || 0) + 1; LS.set(WAIT, { n: e, until: e % 5 === 0 ? Date.now() + 30000 : 0 }); v = ''; dots(); if (e % 5 === 0) block(); else msg('Ce n\'est pas le bon code.');
    };
    x.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) key(b.dataset.n); }); x.addEventListener('keydown', e => { if (/^\d$/.test(e.key)) key(e.key); if (e.key === 'Backspace') key('⌫'); });
  });
});
A.unlock = async () => {
  if (!await askPin('', S.k ? 'Rester dans le kiosque' : 'Revenir à l\'espace élèves')) return; LS.set('relaisV.prof', 1);
  if (S.k) { const { cid, lid, k } = S.k; delete S.k; videI(); go('lesson', { cid, lid, lt: echauf(k) ? 'warm' : k === 'inv' ? 'eval' : k, ...(['eval', 'inv'].includes(k) && { em: k === 'inv' ? 'inv' : 'rel' }) }); } else if (LIBRES.includes(S.v)) go('home'); else render();
};
A.profLock = () => { LS.set('relaisV.prof', 0); go('accueil'); toast('Espace enseignant fermé. Le code sera demandé.'); };
A.copyUrl = () => copy(SITE, 'Adresse copiée.');

/* ---------- Accueil commun ---------- */
V.accueil = () => ({ t: 'Relais vitesse', s: 'EPS · collège', b: `
  <section class="hero"><div class="in"><h1>Bienvenue</h1><p>À deux, le plus loin possible en quelques secondes. Découvre la séquence et estime ta note.</p></div>${heroSVG}</section>
  <section class="two doors"><button class="card ccard door" data-a="nav" data-v="eleve" data-et="note"><span class="nm">Espace élèves</span><span>La vidéo, l'estimation de ta note, les rôles et la séquence.</span><span class="btn pri">Entrer</span></button>
  <button class="card ccard door alt" data-a="unlock"><span class="nm">Espace enseignant</span><span>Classes, appel, groupes, performances et notes. Accès avec le code du professeur.</span><span class="btn">Saisir le code</span></button></section>` });

/* ---------- Espace élèves ---------- */
const CHOSES = [['Quand partir ?', 'var(--rec)', 'Regarde ton partenaire arriver. Quand il « grossit » assez, pars à fond et regarde devant toi.'], ['Comment transmettre ?', 'var(--don)', 'Un seul geste, franc. Le donneur tient le témoin main droite, le receveur le prend main gauche.'], ['Où échanger ?', 'var(--jug)', 'Dans la zone, le plus loin possible, sans ralentir. C\'est là que vous courez le plus vite.']];
const ETAPES = [
  ['Il n\'y a pas de latte au sol. Le receveur choisit d\'où il part. Cherchez à deux l\'endroit où le témoin passe sans ralentir.', '2 transmissions réussies d\'affilée.'],
  ['Deux lattes sont posées au sol. Le témoin doit changer de main entre les deux. La zone commence à 10 m, puis elle rétrécit.', 'Le témoin passe entre les lattes, sans chute, sans choc et sans arrêt.'],
  ['Le donneur crie « Hop ! » quand il est entré dans la zone. Le receveur tend le bras à ce moment-là, sans se retourner.', 'Le « Hop ! » est dit dans la zone et l\'échange suit en 3 ou 4 appuis.'],
  ['C\'est l\'évaluation : 3 passages pour battre votre cible. Entre deux essais, regardez la vidéo et réglez votre départ.', 'Vous atteignez votre cible, ou mieux, dans la zone la plus courte possible.']];
const LECONS = [['1 et 2', 'Tu cours seul, tu trouves ta cible, puis tu découvres le relais.'], ['3 à 5', 'Tu apprends à partir à fond, dans une zone qui rétrécit.'], ['6 à 8', 'Tu échanges au « Hop ! » et tu sors vite de la zone.'], ['9 et 10', 'Vous réglez votre course et vous passez l\'évaluation.']];
const QUEST = {
  m: ['pMeth', METH, ['Après mon départ, je regarde devant moi.', 'Je pars quand le donneur arrive à ma marque humaine.', 'Le témoin passe en un seul geste.'], ['r', 'r', 'dr']],
  s: ['pSoc', SOC, ['Je dis juste si l\'échange est réussi.', 'Je siffle à temps et je note le bon plot.', 'Je donne un conseil utile à mes camarades.', 'Je donne les départs et je fais tourner les rôles.'], ['j', 'c', 'o', 'g']],
  i: ['pInv', INV, ['Je fais tout l\'échauffement sérieusement.', 'Mon groupe travaille sans attendre le professeur.', 'Je cours beaucoup de passages.']] };

const RT = { d: ['Donneur', 'var(--don)'], r: ['Receveur', 'var(--rec)'], j: ['Juge', 'var(--jug)'], c: ['Chronomètre', '#7A4A00'], o: ['Observateur', 'var(--jug)'], g: ['Organisateur', '#7A4A00'] }, rolT = k => `<span class="rts">${[...k].map(c => `<b class="rt" style="background:${RT[c][1]}">${RT[c][0]}</b>`).join('')}</span>`;
let EP = LS.get('relaisV.eleve') || {};
const eD = () => EP, eSave = () => { LS.set('relaisV.eleve', EP); render(); };
/** Mêmes règles que la note de l'enseignant : moteur() et noteOf() dans core.js */
function estPerf(d) {
  if (d.c === 0) return { s: 0, cible: d.a && d.b ? d.a + d.b : null };
  if (!d.a || !d.b) return null; const cible = d.a + d.b; if (!d.c || d.e == null) return { cible };
  return { cible, e: d.e, n: cible + d.e, s: d.c - 1 + gapIdx(d.e) };
}
function estPart(d, g) { const C = QUEST[g][1], q = C.filter(c => d[g]?.[c[0]] != null); return q.length ? { r: sum(q.map(c => d[g][c[0]] * (c[2] || 1))) / (2 * sum(C.map(c => c[2] || 1))), n: q.length } : null; }
function estAll(d) {
  const w = settings(), p = estPerf(d), P0 = p && p.s != null ? cellPts(p.s) / 10 * w.pMot : null, parts = [['p', 'pMot', P0, 1, 1], ...['m', 's', 'i'].map(g => { const r = estPart(d, g); return [g, QUEST[g][0], r ? r.r * w[QUEST[g][0]] : null, r?.n || 0, QUEST[g][1].length]; })];
  const max = sum(PW.map(([k]) => w[k])) || 20;
  return { w, p, parts, tot: Math.round(sum(parts.map(x => x[2] || 0)) * 2 * 20 / max) / 2, full: parts.every(x => x[2] != null && x[3] === x[4]) };
}
A.eset = x => { const d = eD(), v = +x.val; if (x.g) { d[x.g] = d[x.g] || {}; d[x.g][x.k] = d[x.g][x.k] === v ? undefined : v; } else d[x.k] = d[x.k] === v ? undefined : v; eSave(); };
A.epl = x => A.eset({ k: x.k, val: x.n });
A.eopen = x => { const d = eD(); d.o = d.o === x.g ? null : x.g; eSave(); };
A.eclear = async () => { if (!await ask('Tout effacer ?', 'Tes réponses seront effacées de cet appareil.', 'Effacer')) return; EP = {}; eSave(); };
A.eprint = () => print();
A.etab = d => go('eleve', { et: d.t });
A.videoEleves = () => playVid('Le relais vitesse en vidéo', VIDEO_ELEVES.src, VIDEO_ELEVES.poster, VIDEO_ELEVES.vtt);

A.zimg = x => { const z = EPS4[+x.i], m = full(z.n, `<div class="zi"><img src="images/${z.img}.webp" alt="${z.alt}"></div>`); $('[data-x]', m).onclick = () => m.remove(); };

const bareme = (w, cur) => `<div class="scroll"><table><thead><tr><th>Zone réussie</th>${['−2 ou moins', '−1', 'Cible', '+1 ou plus'].map(x => `<th class="n">${x}</th>`).join('')}</tr></thead><tbody>${[1, 2, 3, 4].map(c => `<tr><td>${ctP(c)}</td>${[0, 1, 2, 3].map(g => `<td class="n n${cellLv(c - 1 + g)} ${cur && cur[0] === c && cur[1] === g ? 'me' : ''}"><b>${fr(cellPts(c - 1 + g) / 10 * w.pMot)}</b></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const vidH = () => `<button class="vban" data-a="videoEleves"><img src="${VIDEO_ELEVES.poster}" alt="Une élève s'élance, témoin en main" width="1280" height="720"><span class="vtx"><b>Le relais vitesse en vidéo</b><span>Le but, les rôles, les zones et ta note.</span><span class="btn pri big">Voir la vidéo (${VIDEO_ELEVES.duree})</span></span></button>`;
const eSeq = () => `<section class="two"><div class="card"><h2>Le but</h2><p>À deux, allez <b>le plus loin possible</b> dans le temps donné. Au coup de sifflet, on regarde le dernier plot dépassé par le témoin.</p><p>Pour aller loin, le témoin ne doit <b>jamais ralentir</b>, surtout quand il change de main.</p></div>
  <div class="card"><h2>Ta cible</h2><p>Chacun court d'abord seul. On additionne vos deux plots : c'est le score à battre ensemble.</p><div class="sumc"><span class="k" style="background:var(--don)">Plot 9</span><b>+</b><span class="k" style="background:var(--rec)">Plot 13</span><b>=</b><span class="k k2">Cible 22</span></div><p class="small muted">Exemple. Atteindre le plot 23 au relais, c'est être à +1.</p></div></section>
  <section class="sec"><h2>Trois choses à retenir</h2><div class="grid">${CHOSES.map(([t, c, x]) => `<div class="card" style="border-top:6px solid ${c}"><h3>${t}</h3><p>${x}</p></div>`).join('')}</div></section>
  <section class="card"><h2>La zone rétrécit quand vous réussissez</h2><div class="zones">${[1, 2, 3, 4].map(i => `<div class="k${i}" style="width:${CT[i].m * 10}%"><b>${CT[i].n}</b><span>${CT[i].m} m</span></div>`).join('')}</div><ul><li><b>2 réussites d'affilée</b> : vous passez à la zone suivante.</li><li><b>1 passage manqué</b> : vous revenez à la zone d'avant. Ce n'est jamais zéro.</li></ul></section>
  <section class="sec"><h2>Les quatre étapes</h2>${EPS4.map((z, i) => `<article class="card"><h3 class="eph">${i + 1}. ${z.n}</h3><p>${ETAPES[i][0]}</p><figure class="fig"><button class="zoom" data-a="zimg" data-i="${i}"><img src="images/${z.img}.webp" alt="${z.alt}" loading="lazy" width="1400" height="560"><span>Agrandir le schéma</span></button></figure><p class="fait"><b>C'est réussi quand :</b> ${ETAPES[i][1].charAt(0).toLowerCase() + ETAPES[i][1].slice(1)}</p></article>`).join('')}</section>
  <section class="card"><h2>Au fil des leçons</h2><div class="step">${LECONS.map(([l, t]) => `<div><b>Leçons ${l}</b><p class="small">${t}</p></div>`).join('')}</div><p class="small muted">C'est un repère : chaque binôme avance à son rythme.</p></section>
  <div class="row"><button class="btn pri big" data-a="etab" data-t="note">Estimer ma note</button><button class="btn big" data-a="etab" data-t="l1">Voir la leçon 1</button></div>`;
/** Plot d'une course seul avec sa vitesse : moitié du temps du relais, donc 1 plot = 2 km/h */
const soloGrid = (a, b, cur, k) => plotGrid(a, b, cur, 'epl', null, `data-k="${k}"`).replace('class="plots"', 'class="plots kmh"').replace(/>(\d+)<\/button>/g, (_, n) => ` aria-label="Plot ${n}, ${2 * n} km/h">${n}<small>${2 * n} km/h</small></button>`);
const eRoles = () => `<section class="sec"><h2>Six rôles dans chaque groupe</h2><div class="grid">${ROLES.map(([, c, t, x]) => `<div class="card" style="background:${c};color:#fff;border:0"><h3 class="eph">${t}</h3><p>${x}</p></div>`).join('')}</div><p>${CUMUL} On change à chaque passage.</p></section>
  <section class="card"><h2>Où se placer</h2>${trackSVG(1, 10)}</section>
  <section class="two"><div class="card"><h2>Juge et observateur</h2><ul><li><b>Juge :</b> le témoin change de main entre les deux lattes, sans tomber, et le receveur ne se retourne plus.</li><li><b>Observateur :</b> il conseille un seul réglage, « Pars plus tôt », « Pars plus tard » ou « Regarde devant ».</li></ul></div>
  <div class="card"><h2>Chronomètre et organisateur</h2><ul><li><b>Organisateur :</b> il vérifie que chacun est prêt et que la piste est libre, donne le départ, puis annonce qui fait quoi au passage suivant.</li><li><b>Chronomètre :</b> il siffle la fin et note le dernier plot atteint.</li></ul></div>
  <div class="card"><h2>Après la vidéo, raconte ta course</h2><ul>${RECIT.map(x => `<li>« ${x} »</li>`).join('')}</ul></div></section>`;
function eNote() {
  const d = eD(), R = estAll(d), { w, p } = R, pts = Object.fromEntries(R.parts.map(x => [x[0], x])), DESC = { p: 'Ta zone réussie et ton écart à la cible.', m: 'Quand tu cours : donneur et receveur.', s: 'Quand tu ne cours pas : juge, chronomètre, observateur, organisateur.', i: 'Échauffement, autonomie, répétitions, passages qui s\'enchaînent.' }, N = { p: 'Performance', m: 'Méthode', s: 'Rôles', i: 'Investissement' };
  const sum1 = { p: p?.s != null ? (d.c === 0 ? 'Pas encore de zone réussie' : `Zone ${CT[d.c].n}, ${d.e === 0 ? 'cible atteinte' : `écart ${sg(d.e)}`}`) : p?.cible ? `Cible : plot ${p.cible}` : 'À compléter' }; for (const g of ['m', 's', 'i']) sum1[g] = pts[g][3] ? `${pts[g][3]} réponse${pts[g][3] > 1 ? 's' : ''} sur ${pts[g][4]}` : 'À compléter';
  const ask3 = g => `${QUEST[g][1].map((c, i) => `<div class="q"><span>${QUEST[g][3] ? rolT(QUEST[g][3][i]) : ''}${QUEST[g][2][i]}${c[2] > 1 ? ` <b>(compte double)</b>` : ''}</span>${seg(d[g]?.[c[0]], [[0, 'Non'], [1, 'Parfois'], [2, 'Oui']], 'eset', `data-g="${g}" data-k="${c[0]}"`)}</div>`).join('')}`;
  const gapB = [[-2, '−2 ou moins'], [-1, '−1'], [0, 'Cible'], [1, '+1 ou plus']];
  const better = p?.s != null && p.s < 6 ? `<p class="fait"><b>Pour gagner des points :</b> ${d.c === 0 ? 'réussissez 2 passages d\'affilée dans la zone ROUGE.' : [d.c < 4 ? `réussir la zone ${CT[d.c + 1].n} avec le même écart (${fr(cellPts(p.s + 1) / 10 * w.pMot)} points)` : '', d.e < 1 ? `gagner un plot dans la même zone (${fr(cellPts(p.s + 1) / 10 * w.pMot)} points)` : ''].filter(Boolean).join(', ou ') + '.'}</p>` : '';
  const perf = `<h3>1. Vos deux courses seul</h3><p class="small">Seul, tu cours la moitié du temps : 1 plot vaut 2 km/h. Au relais, 1 plot vaut 1 km/h.</p><p class="small muted">Plot atteint par le donneur, départ arrêté :</p>${soloGrid(5, 15, d.a, 'a')}<p class="small muted">Plot atteint par le receveur, départ lancé :</p>${soloGrid(5, 18, d.b, 'b')}${p?.cible ? `<p class="fait">Votre cible : <b>plot ${p.cible}</b>, soit ${p.cible} km/h de moyenne au relais.</p>` : ''}
    <h3>2. La zone la plus courte réussie 2 fois d'affilée</h3><div class="chips">${[0, 1, 2, 3, 4].map(c => `<button class="chip ${d.c === c ? 'sel' : ''}" aria-pressed="${d.c === c}" data-a="eset" data-k="c" data-val="${c}">${c ? `${CT[c].n} ${CT[c].m} m` : 'Pas encore'}</button>`).join('')}</div>
    ${d.c === 0 ? '' : `<h3>3. Votre meilleur relais dans cette zone</h3><p class="small muted">Plots en plus ou en moins par rapport à votre cible${p?.cible ? ` (plot ${p.cible})` : ''} :</p><div class="chips">${gapB.map(([v, l]) => `<button class="chip ${d.e === v ? 'sel' : ''}" aria-pressed="${d.e === v}" data-a="eset" data-k="e" data-val="${v}">${l}${p?.cible ? ` · plot ${p.cible + v}${v === -2 ? ' ou avant' : v === 1 ? ' ou après' : ''}` : ''}</button>`).join('')}</div>`}${better}`;
  const box = (g, i) => `<section class="crit c${i} ${d.o === g ? 'open' : ''}"><button class="crith" data-a="eopen" data-g="${g}" aria-expanded="${d.o === g}"><span class="grow"><b>${N[g]}</b><span class="small">${pts[g][2] != null || sum1[g] !== 'À compléter' ? sum1[g] : DESC[g]}</span></span><span class="pts"><b>${pts[g][2] == null ? '–' : fr(pts[g][2])}</b> / ${w[pts[g][1]]}</span><span class="chev" aria-hidden="true"></span></button>${d.o === g ? `<div class="critb">${g === 'p' ? perf : ask3(g)}</div>` : ''}</section>`;
  return `<section class="np sec"><h2>Estimer ma note</h2><p>Touche une case et réponds franchement : ta note se calcule au fur et à mesure. Tes réponses restent sur cet appareil, elles ne sont envoyées à personne.</p></section>
  <div class="est"><div class="stack np">${['p', 'm', 's', 'i'].map(box).join('')}<details class="card"><summary>Le barème de la performance</summary>${bareme(w, p?.s != null && d.c ? [d.c, gapIdx(d.e)] : null)}<p class="small muted">Écart à votre cible, en plots. Non vaut 0, Parfois la moitié, Oui la totalité pour les autres critères.</p></details></div>
  <section class="card tot"><p class="po">Prénom : ………………………… Classe : ………… Date : …………</p><h2>Ma note estimée</h2>${R.parts.map(([g, k, v], i) => `<div class="q l${i}"><span><b>${N[g]}</b><br><span class="small">${sum1[g]}</span></span><span class="num"><b>${v == null ? '–' : fr(v)}</b> / ${w[k]}</span></div>`).join('')}<div class="totb" aria-live="polite"><span>Note estimée</span><b>${fr(R.tot)}</b><span>/ 20</span></div><p class="small muted">${R.full ? '' : 'Une case vide compte 0. '}C'est une estimation : ta note officielle est donnée par ton professeur. En leçon évaluée, deux points bonus sont possibles : projet de groupe tenu, et binôme qui bat le plus de binômes en course inversée.</p><p class="po">Mon prochain objectif : …………………………………………………………………………………</p><div class="row np"><button class="btn" data-a="eclear">Tout effacer</button><button class="btn pri" data-a="eprint">Imprimer ma page</button></div></section></div>
  <section class="two doors np lk"><button class="card ccard door" data-a="etab" data-t="roles"><span class="nm">Les rôles</span><span>Coureurs, chronomètre, juge, observateur, organisateur : qui fait quoi et où se placer.</span></button><button class="card ccard door" data-a="etab" data-t="seq"><span class="nm">La séquence</span><span>Le but, ta cible, les zones et les quatre étapes en images.</span></button><button class="card ccard door" data-a="etab" data-t="l1"><span class="nm">Leçon 1</span><span>Départ arrêté, départ lancé, relais : qui est où et quel matériel.</span></button></section>`;
}
/* Jamais ouvert en kiosque : la tablette n'y montre que les groupes et les illustrations (choix de Louis, 2 janvier 2027) */
V.eleve = () => { const t = S.et; return { t: t === 'roles' ? 'Les rôles' : t === 'seq' ? 'La séquence' : t === 'l1' ? 'Leçon 1' : 'Espace élèves', s: 'Relais vitesse', r: '', b: t === 'roles' ? eRoles() : t === 'seq' ? eSeq() : t === 'l1' ? eL1() : `<section class="np">${vidH()}</section>${eNote()}` }; };

/* ---------- Adresse directe de l'espace élèves ---------- */
function hashGo() { if (location.hash === '#eleves' && !S.k) { S.v = 'eleve'; S.et = 'note'; } }
addEventListener('hashchange', () => { hashGo(); render(); });

hashGo(); render();
