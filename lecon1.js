'use strict';
/* LEÇON 1 : LES DEUX COURSES SEUL. Les mêmes schémas et les mêmes textes servent à la page élève et à la fiche PDF (docs/lecon-1-departs.pdf).
   Repères fixes : relais de 10 s, donc course seul de 5 s et un plot tous les 2,78 m. */
const L1 = { s: 5, dur: 10, a: 5, b: 15, elan: 10, frein: 15, pdf: 'docs/lecon-1-departs.pdf' };
const L1V = { // ok: 1 quand les trois fichiers sont dans video/
  arrete: { ok: 0, src: 'video/depart-arrete.mp4', poster: 'video/depart-arrete.webp', vtt: 'video/depart-arrete.vtt', duree: '' },
  lance: { ok: 0, src: 'video/depart-lance.mp4', poster: 'video/depart-lance.webp', vtt: 'video/depart-lance.vtt', duree: '' } };
const l1m = n => (n * spacing(L1.dur)).toFixed(1).replace('.', ',');
const CO = { coureur: 'var(--don)', lance: 'var(--rec)', obs: 'var(--jug)', chrono: '#7A4A00', prof: 'var(--ink)', att: '#6f695f' };
const DEP = {
  arrete: { t: 'Départ arrêté', s: 'Tous ensemble, un coureur par couloir',
    qui: [['coureur', 'Les coureurs', 'Un par couloir, immobiles derrière la ligne, témoin en main.'], ['obs', 'Les binômes', 'Hors des couloirs, derrière les plots 8 à 11. Chacun ne regarde que son coureur.'], ['prof', 'Le professeur', 'Sur le côté, à hauteur de la ligne. Il siffle le départ, puis la fin.']],
    pas: ['Premier coup de sifflet : tous les coureurs partent à fond.', 'Deuxième coup de sifflet, 5 secondes après : chaque binôme repère le dernier plot dépassé par son coureur.', 'Le coureur ralentit seulement après le sifflet, puis revient en marchant, hors des couloirs.', 'Le binôme annonce le numéro du plot et le note. Ensuite, on inverse les rôles.'] },
  lance: { t: 'Départ lancé', s: 'Un coureur à la fois, couloir après couloir',
    qui: [['lance', 'Le coureur', 'Il part 10 m avant la ligne et la franchit déjà vite.'], ['chrono', 'Le chronométreur', 'Sur le côté, à hauteur de la ligne. Il lance le chrono quand le coureur la franchit et siffle 5 secondes après.'], ['obs', 'Le binôme', 'Hors des couloirs, derrière les plots 11 à 14. Il repère le dernier plot dépassé.'], ['att', 'Le coureur suivant', 'Il attend derrière la marque des 10 m.'], ['prof', 'Le professeur', 'Près de la marque des 10 m. Il fait partir le suivant quand la piste est libre.']],
    pas: ['Le coureur part de la marque des 10 m et accélère à fond.', 'Il franchit la ligne : le chrono démarre à cet instant.', 'Coup de sifflet 5 secondes après : le binôme repère le dernier plot dépassé.', 'Le coureur ralentit, puis revient en marchant, hors des couloirs. Le suivant part et on tourne dans le groupe.'] } };
/** Vue de dessus, même échelle en longueur pour les deux départs */
function l1SVG(k) {
  const lan = k === 'lance', sp = spacing(L1.dur), X = m => 66 + (m + 12) * 15.4, Y = i => 145 + i * 35, end = L1.b * sp, P = 414;
  const t = (x, y, s, a = 'middle', o = '') => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="16" ${o}>${s}</text>`, B = 'font-weight="700"';
  const man = (x, y, c, n = '', o = 1) => `<g opacity="${o}"><circle cx="${x}" cy="${y}" r="13" fill="${CO[c]}" stroke="#fff" stroke-width="3"/>${n ? `<text x="${x}" y="${y + 5.5}" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">${n}</text>` : ''}</g>`;
  const ghost = (x, y, c, n) => `<circle cx="${x}" cy="${y}" r="13" fill="#fff" stroke="${CO[c]}" stroke-width="4"/><text x="${x}" y="${y + 5.5}" text-anchor="middle" font-size="15" font-weight="800" fill="${CO[c]}">${n}</text>`;
  const cote = (a, b, s, c) => `<path d="M${X(a)} 52v18M${X(b)} 52v18M${X(a)} 61H${X(b)}" stroke="${c}" stroke-width="3" fill="none"/>${t((X(a) + X(b)) / 2, 40, s, 'middle', `${B} fill="${c}"`)}`;
  const arr = (a, b, y) => `<path d="M${a} ${y}H${b}m-10-7l11 7-11 7" stroke="#fff" stroke-width="3" fill="none"/>`;
  let plots = ''; for (let i = L1.a; i <= L1.b; i++) { const x = X(i * sp); plots += `<path d="M${x - 9} 312l9-19 9 19z" fill="#EE7B19"/>${t(x, 335, i, 'middle', 'font-weight="800"')}${t(x, 357, l1m(i), 'middle', 'style="font-size:15px"')}`; }
  const fin = lan ? [[0, 12]] : [[0, 9], [1, 11], [2, 8], [3, 10]];
  const vue = fin.map(([i, n]) => { const x = X(n * sp) + 20; return `<path d="M${x} ${P - 16}V${Y(i) + 15}" stroke="var(--jug)" stroke-width="2.5" stroke-dasharray="6 5"/>${ghost(x, Y(i), lan ? 'lance' : 'coureur', i + 1)}${man(x, P, 'obs', i + 1)}`; }).join('');
  const l = lan ? 'Départ lancé, vue de dessus : élan de 10 m avant la ligne, plots 5 à 15 de 13,9 m à 41,7 m, chronométreur à hauteur de la ligne, binôme derrière les plots' : 'Départ arrêté, vue de dessus : quatre coureurs derrière la ligne, plots 5 à 15 de 13,9 m à 41,7 m, chaque binôme derrière les plots en face de son coureur, professeur à hauteur de la ligne';
  return `<svg viewBox="0 22 1200 456" role="img" aria-label="${l}">
  ${lan ? cote(-L1.elan, 0, '10 m d\'élan', CO.lance) : ''}${cote(0, end, 'Course de 5 secondes', 'var(--ink)')}${cote(end, end + L1.frein, '15 m libres pour ralentir', CO.att)}
  <path d="M${X(end + 12)} 106H${X(5)}m10-7l-11 7 11 7" stroke="${CO.att}" stroke-width="2.5" stroke-dasharray="9 6" fill="none"/>${t(X(28), 94, 'Retour en marchant, hors des couloirs', 'middle', `fill="${CO.att}" ${B}`)}
  <rect x="20" y="127" width="1160" height="141" fill="var(--track)"/><path d="M20 127H1180M20 162H1180M20 197H1180M20 232H1180M20 268H1180" stroke="#fff" stroke-width="2.5"/><path d="M${X(0)} 127V268" stroke="#fff" stroke-width="7"/>${t(X(0), 290, 'Ligne (0 m)', 'middle', B)}
  ${lan ? `<path d="M${X(-L1.elan)} 127V268" stroke="#fff" stroke-width="4" stroke-dasharray="8 6"/>` : ''}
  ${plots}${t(X(L1.a * sp) - 24, 335, 'Plot', 'end', B)}${t(X(L1.a * sp) - 24, 357, 'Distance à la ligne, en m', 'end')}
  ${[0, 1, 2, 3].map(i => man(lan ? X(-L1.elan) - 22 : X(0) - 22, Y(i), lan ? (i ? 'att' : 'lance') : 'coureur', i + 1)).join('')}
  ${lan ? arr(X(-L1.elan) + 8, X(0) - 14, Y(0)) + arr(X(1), X(12 * sp) - 2, Y(0)) : [0, 1, 2, 3].map(i => arr(X(1), X(9), Y(i))).join('')}
  ${vue}
  ${lan ? `${man(X(0), P, 'chrono', 'C')}${t(X(0), P + 36, 'Chronométreur', 'middle', `${B} fill="${CO.chrono}"`)}${t(X(0), P + 56, 'à hauteur de la ligne')}${man(X(-L1.elan), P, 'prof', 'P')}${t(X(-L1.elan), P + 36, 'Professeur', 'middle', B)}${t(X(12 * sp) + 20, P + 36, 'Son binôme', 'middle', `${B} fill="var(--jug)"`)}${t(X(12 * sp) + 20, P + 56, 'repère le dernier plot dépassé')}${t(20, 117, 'Le suivant attend', 'start', `${B} fill="${CO.att}"`)}`
    : `${man(X(0), P, 'prof', 'P')}${t(X(0), P + 36, 'Professeur', 'middle', B)}${t(X(0), P + 56, 'siffle le départ et la fin')}${t(X(9.5 * sp) + 20, P + 36, 'Les binômes', 'middle', `${B} fill="var(--jug)"`)}${t(X(9.5 * sp) + 20, P + 56, 'chacun regarde seulement son coureur')}${t(20, 117, 'Coureurs immobiles', 'start', `${B} fill="var(--don)"`)}`}</svg>`;
}
const l1Qui = d => `<div class="quis">${d.qui.map(([c, t, x]) => `<div style="border-color:${CO[c]}"><b>${t}</b><span>${x}</span></div>`).join('')}</div>`;
const l1Pas = d => `<ol>${d.pas.map(x => `<li>${x}</li>`).join('')}</ol>`;
const l1Table = () => `<table class="dist"><thead><tr><th>Plot</th><th class="n">Distance</th><th class="n">Vitesse</th></tr></thead><tbody>${[...Array(L1.b - L1.a + 1)].map((_, i) => `<tr><td><b>${L1.a + i}</b></td><td class="n">${l1m(L1.a + i)} m</td><td class="n">${2 * (L1.a + i)} km/h</td></tr>`).join('')}</tbody></table>`;
A.videoL1 = d => { const v = L1V[d.k]; playVid(DEP[d.k].t, v.src, v.poster, v.vtt); };
const l1Dep = (k, i) => { const d = DEP[k], v = L1V[k]; return `<section class="sec" id="dep-${k}"><h2 class="eph">${i}. ${d.t}</h2><p>${d.s}.</p>
  ${v.ok ? `<button class="vban" data-a="videoL1" data-k="${k}"><img src="${v.poster}" alt="" width="1280" height="720"><span class="vtx"><b>${d.t}</b><span>${d.s}.</span><span class="btn pri big">Voir la vidéo${v.duree ? ` (${v.duree})` : ''}</span></span></button>` : ''}
  <div class="card"><h3>Le schéma</h3><div class="wsvg l1s" tabindex="0" role="group" aria-label="Schéma, ${d.t.toLowerCase()}">${l1SVG(k)}</div><p class="small muted gl">Fais glisser le schéma pour tout voir.</p></div>
  <div class="two"><div class="card"><h3>Qui est où</h3>${l1Qui(d)}</div><div class="card"><h3>Le déroulement</h3>${l1Pas(d)}</div></div></section>`; };
const eL1 = () => `<section class="card"><h2>Trouver votre cible</h2><p>Tu cours seul, 5 secondes, deux fois : une fois en <b>départ arrêté</b>, une fois en <b>départ lancé</b>. À chaque fois, ton binôme repère le dernier plot que tu dépasses.</p><p>La cible additionne le plot du donneur, départ arrêté, et celui du receveur, départ lancé.</p><div class="sumc"><span class="k" style="background:var(--don)">Arrêté 10</span><b>+</b><span class="k" style="background:var(--rec)">Lancé 12</span><b>=</b><span class="k k2">Cible 22</span></div>
  <div class="row"><a class="btn pri" href="${L1.pdf}" target="_blank" rel="noopener">Ouvrir la fiche PDF</a></div></section>
  ${l1Dep('arrete', 1)}${l1Dep('lance', 2)}
  <section class="two"><div class="card"><h2>Où sont les plots</h2><p>Le plot 5 est à ${l1m(5)} m de la ligne, puis il y a un plot tous les ${fr(spacing(L1.dur), 2)} m jusqu'au plot 15. Les mêmes plots servent aux deux départs. La vitesse est la moyenne sur les 5 secondes.</p>${l1Table()}</div>
  <div class="card"><h2>Pour la sécurité</h2><ul><li>Les binômes restent derrière les plots, jamais dans un couloir.</li><li>On ralentit tout droit, dans son couloir, sur les 15 m après le plot 15.</li><li>On revient en marchant, hors des couloirs.</li></ul><h3>Et après ?</h3><p>Note vos deux plots dans l'estimation : ta cible s'affiche toute seule.</p><div class="row"><button class="btn pri" data-a="etab" data-t="note">Estimer ma note</button></div></div></section>`;
