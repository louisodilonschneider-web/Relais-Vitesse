'use strict';
/* LEÇON 1 EN TROIS VOLETS : départ arrêté, départ lancé, relais. Les mêmes schémas et les mêmes textes servent à la page élève et à la fiche PDF.
   Repères fixes : relais de 10 s, donc course seul de 5 s et un plot tous les 2,78 m. */
const L1 = { dur: 10, elan: 10, frein: 15, pdf: 'docs/lecon-1.pdf' };
const L1V = { // une courte vidéo par volet ; de et a (en secondes) permettent de n'en montrer qu'un extrait
  arrete: { src: 'video/lecon1-depart-arrete.mp4', poster: 'video/lecon1-depart-arrete.webp', vtt: 'video/lecon1-depart-arrete.vtt' }, lance: { src: 'video/lecon1-depart-lance.mp4', poster: 'video/lecon1-depart-lance.webp', vtt: 'video/lecon1-depart-lance.vtt' }, relais: { src: 'video/lecon1-relais.mp4', poster: 'video/lecon1-relais.webp', vtt: 'video/lecon1-relais.vtt' } };
const l1m = n => (n * spacing(L1.dur)).toFixed(1).replace('.', ',');
const CO = { don: 'var(--don)', rec: 'var(--rec)', obs: 'var(--jug)', org: '#7A4A00', att: '#6f695f' };
const SP = fr(spacing(L1.dur), 2);
const DEP = {
  arrete: { t: 'Départ arrêté', s: 'Tous ensemble, un seul sifflet', a: 5, b: 15,
    qui: [['don', 'Coureur', 'Un par couloir, immobile derrière la ligne.'], ['obs', 'Observateur', 'Derrière les plots 8 à 11. Il ne regarde que son binôme, lit le dernier plot dépassé et le conseille.'], ['org', 'Organisateur', 'Un seul pour tous, à hauteur de la ligne. Il siffle le départ, puis la fin à 5 secondes.']],
    mat: [`11 plots, du n° 5 (${l1m(5)} m) au n° 15 (${l1m(15)} m), un tous les ${SP}\u00a0m`, '1 chronomètre et 1 sifflet pour tous', '15 m libres après le plot 15'],
    fin: 'On inverse les rôles après chaque course.' },
  lance: { t: 'Départ lancé', s: 'Un coureur à la fois', a: 5, b: 15,
    qui: [['rec', 'Coureur', 'Il part 10 m avant la ligne et la franchit déjà vite.'], ['obs', 'Observateur', 'Derrière les plots 11 à 14. Il lit le dernier plot dépassé et conseille.'], ['org', 'Chronomètre', 'À hauteur de la ligne. Il déclenche au passage du coureur et siffle 5 secondes après.'], ['org', 'Organisateur', 'À la marque des 10 m. Il fait partir le suivant quand la piste est libre et gère les rotations.']],
    mat: ['Les mêmes plots, à la même place', '1 marque au sol, 10 m avant la ligne', '1 chronomètre et 1 sifflet'],
    fin: 'On change de rôle après chaque course.' },
  relais: { t: 'Relais', s: 'À deux, pendant 10 secondes', a: 15, b: 28,
    qui: [['don', 'Donneur', 'Départ arrêté derrière la ligne, témoin main droite.'], ['rec', 'Receveur', 'Il choisit sa place. Il part à fond quand le donneur « grossit », puis regarde devant.'], ['obs', 'Juge et observateur', 'De profil, face à l\'échange. Il filme, pose le cône où le témoin change de main et conseille.'], ['org', 'Chronomètre et organisateur', 'Près des plots. Il donne le départ, siffle à 10 secondes et note le plot.']],
    mat: [`14 plots, du n° 15 (${l1m(15)} m) au n° 28 (${l1m(28)} m), un tous les ${SP}\u00a0m`, '1 témoin, 1 cône et 1 tablette par groupe', '1 chronomètre et 1 sifflet par groupe', 'Aucune latte au sol'],
    fin: 'Après chaque passage, les coureurs échangent leurs rôles avec les deux autres.' } };
/** Vue de dessus. Les deux courses seul sont à la même échelle ; le relais est plus long, donc plus serré. */
function l1SVG(k) {
  const lan = k === 'lance', rel = k === 'relais', D = DEP[k], sp = spacing(L1.dur), e = rel ? 11.3 : 15.4, X = m => rel ? 96 + m * e : 66 + (m + 12) * e, Y = i => 145 + i * 35, end = D.b * sp, P = 414;
  const t = (x, y, s, a = 'middle', o = '') => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="16" ${o}>${s}</text>`, B = 'font-weight="700"';
  const man = (x, y, c, n = '') => `<circle cx="${x}" cy="${y}" r="13" fill="${CO[c]}" stroke="#fff" stroke-width="3"/><text x="${x}" y="${y + 5.5}" text-anchor="middle" font-size="${n.length > 1 ? 13 : 15}" font-weight="800" fill="#fff">${n}</text>`;
  const ghost = (x, y, c, n) => `<circle cx="${x}" cy="${y}" r="13" fill="#fff" stroke="${CO[c]}" stroke-width="4"/><text x="${x}" y="${y + 5.5}" text-anchor="middle" font-size="15" font-weight="800" fill="${CO[c]}">${n}</text>`;
  const cote = (a, b, s, c) => `<path d="M${X(a)} 52v18M${X(b)} 52v18M${X(a)} 61H${X(b)}" stroke="${c}" stroke-width="3" fill="none"/>${t((X(a) + X(b)) / 2, 40, s, 'middle', `${B} fill="${c}"`)}`;
  const arr = (a, b, y) => `<path d="M${a} ${y}H${b}m-10-7l11 7-11 7" stroke="#fff" stroke-width="3" fill="none"/>`, vue = x => `<path d="M${x} ${P - 16}V${Y(0) + 15}" stroke="var(--jug)" stroke-width="2.5" stroke-dasharray="6 5"/>`;
  const leg = (x, c, a, b) => t(x, P + 36, a, 'middle', `${B} fill="${CO[c]}"`) + t(x, P + 56, b);
  let plots = ''; for (let i = D.a; i <= D.b; i++) { const x = X(i * sp); plots += `<path d="M${x - 9} 312l9-19 9 19z" fill="#EE7B19"/>${t(x, 335, i, 'middle', 'font-weight="800"')}${!rel || [15, 20, 24, 28].includes(i) ? t(x, 357, l1m(i), 'middle', 'style="font-size:15px"') : ''}`; }
  const seul = () => (lan ? [[0, 12]] : [[0, 9], [1, 11], [2, 8], [3, 10]]).map(([i, n]) => { const x = X(n * sp) + 20; return `<path d="M${x} ${P - 16}V${Y(i) + 15}" stroke="var(--jug)" stroke-width="2.5" stroke-dasharray="6 5"/>${ghost(x, Y(i), lan ? 'rec' : 'don', i + 1)}${man(x, P, 'obs', i + 1)}`; }).join('');
  const txt = { arrete: 'Départ arrêté, vue de dessus : quatre coureurs derrière la ligne, plots 5 à 15 de 13,9 m à 41,7 m, chaque observateur derrière les plots en face de son binôme, organisateur à hauteur de la ligne', lance: 'Départ lancé, vue de dessus : élan de 10 m avant la ligne, plots 5 à 15 de 13,9 m à 41,7 m, organisateur à la marque des 10 m, chronomètre à hauteur de la ligne, observateur derrière les plots', relais: 'Relais, vue de dessus : donneur derrière la ligne, receveur plus loin, cône à l\'endroit de l\'échange, observateur de profil en face, plots 15 à 28 de 41,7 m à 77,8 m, organisateur près des plots' }[k];
  const gens = rel ? `${man(X(0) - 22, Y(0), 'don', 'D')}${arr(X(1), X(24), Y(0))}${man(X(26.5), Y(0), 'rec', 'R')}${arr(X(28.5), X(34), Y(0))}<path d="M${X(36) - 9} ${Y(0) + 9}l9-19 9 19z" fill="#F2C230" stroke="#1A1712" stroke-width="1.5"/>${arr(X(38), X(22 * sp), Y(0))}${vue(X(36))}${man(X(36), P, 'obs', 'Ob')}${leg(X(36), 'obs', 'Juge et observateur', 'filme et conseille')}${man(X(66), P, 'org', 'C')}${leg(X(66), 'org', 'Chronomètre et organisateur', 'départ, sifflet et plot atteint')}${t(20, 117, 'Donneur', 'start', `${B} fill="${CO.don}"`)}${t(X(26.5), 117, 'Receveur', 'middle', `${B} fill="${CO.rec}"`)}${t(X(36), 117, 'Cône', 'middle', B)}`
    : `${[0, 1, 2, 3].map(i => man(lan ? X(-L1.elan) - 22 : X(0) - 22, Y(i), lan ? (i ? 'att' : 'rec') : 'don', i + 1)).join('')}${lan ? arr(X(-L1.elan) + 8, X(0) - 14, Y(0)) + arr(X(1), X(12 * sp) - 2, Y(0)) : [0, 1, 2, 3].map(i => arr(X(1), X(9), Y(i))).join('')}${seul()}${man(X(0), P, 'org', lan ? 'C' : 'Or')}${leg(X(0), 'org', lan ? 'Chronomètre' : 'Organisateur', lan ? 'siffle à 5 secondes' : 'siffle le départ et la fin')}${lan ? man(X(-L1.elan), P, 'org', 'Or') + leg(X(-L1.elan), 'org', 'Organisateur', 'donne le départ') : ''}${leg(X((lan ? 12 : 9.5) * sp) + 20, 'obs', lan ? 'Observateur' : 'Observateurs', lan ? 'lit le dernier plot dépassé' : 'chacun regarde seulement son binôme')}${t(20, 117, lan ? 'Le suivant attend' : 'Coureurs immobiles', 'start', `${B} fill="${lan ? CO.att : CO.don}"`)}`;
  return `<svg viewBox="0 22 1200 456" role="img" aria-label="${txt}">
  ${lan ? cote(-L1.elan, 0, '10 m d\'élan', CO.rec) : ''}${cote(0, end, rel ? 'Relais de 10 secondes' : 'Course de 5 secondes', 'var(--ink)')}${cote(end, end + L1.frein, '15 m pour ralentir', CO.att)}
  <path d="M${X(end + 12)} 106H${X(rel ? 41 : 5)}m10-7l-11 7 11 7" stroke="${CO.att}" stroke-width="2.5" stroke-dasharray="9 6" fill="none"/>${t(X(rel ? 64 : 28), 94, 'Retour en marchant, hors des couloirs', 'middle', `fill="${CO.att}" ${B}`)}
  <rect x="20" y="127" width="1160" height="141" fill="var(--track)"/><path d="M20 127H1180M20 162H1180M20 197H1180M20 232H1180M20 268H1180" stroke="#fff" stroke-width="2.5"/><path d="M${X(0)} 127V268" stroke="#fff" stroke-width="7"/>${t(X(0), 290, 'Ligne (0 m)', 'middle', B)}
  ${lan ? `<path d="M${X(-L1.elan)} 127V268" stroke="#fff" stroke-width="4" stroke-dasharray="8 6"/>` : ''}
  ${plots}${t(rel ? X(end) + 24 : X(D.a * sp) - 24, 335, 'Plot', rel ? 'start' : 'end', B)}${t(rel ? X(end) + 24 : X(D.a * sp) - 24, 357, 'Distance à la ligne, en m', rel ? 'start' : 'end')}${gens}</svg>`;
}
const l1Qui = d => `<div class="quis">${d.qui.map(([c, t, x]) => `<div style="border-color:${CO[c]}"><b>${t}</b><span>${x}</span></div>`).join('')}</div>`;
const l1Mat = d => `<ul>${d.mat.map(x => `<li>${x}</li>`).join('')}</ul>`;
A.videoL1 = d => { const v = L1V[d.k]; playVid(DEP[d.k].t, v.src, v.poster || '', v.vtt, v.de, v.a); };
const l1Body = (k, top = '') => { const d = DEP[k]; return `${top}
  <div><div class="wsvg l1s" tabindex="0" role="group" aria-label="Schéma, ${d.t.toLowerCase()}">${l1SVG(k)}</div><p class="small muted gl">Fais glisser le schéma pour tout voir.</p></div>
  <div class="two"><div><h3>Qui est où</h3>${l1Qui(d)}</div><div><h3>Le matériel</h3>${l1Mat(d)}<p class="fait">${d.fin}</p></div></div>`; };
const l1Vol = k => { const d = DEP[k]; return `<details class="card vol" id="l1-${k}"><summary><span class="grow"><b>${d.t}</b><span class="small">${d.s}</span></span><button class="btn sm vbt" data-a="videoL1" data-k="${k}" aria-label="Voir la vidéo : ${d.t.toLowerCase()}"><i aria-hidden="true"></i>Vidéo</button><span class="chev" aria-hidden="true"></span></summary><div class="volb">${l1Body(k)}</div></details>`; };
const eL1 = () => `<section class="sec"><p>Chacun court d'abord seul pendant 5 secondes. Vos deux plots donnent la cible à battre au relais.</p><div class="sumc"><span class="k" style="background:var(--don)">Arrêté 10</span><b>+</b><span class="k" style="background:var(--rec)">Lancé 12</span><b>=</b><span class="k k2">Cible 22</span></div></section>
  <section class="stack">${['arrete', 'lance', 'relais'].map(l1Vol).join('')}</section>
  <section class="row"><a class="btn pri" href="${L1.pdf}" target="_blank" rel="noopener">Ouvrir la fiche PDF</a><button class="btn" data-a="etab" data-t="note">Estimer ma note</button></section>`;
