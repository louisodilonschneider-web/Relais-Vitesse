'use strict';
/* CONTENUS PÉDAGOGIQUES — source : « Transmettre à pleine vitesse dans une zone mobile. Le pari de la marque humaine »
   (T. Fabre, L.-O. Schneider), version du 29 octobre 2026. */
const EPS4 = [
  { n: 'Zone libre', img: 'zone-libre', alt: 'Le donneur en rouge part à fond, le receveur en bleu choisit son point de départ, aucune latte au sol, un juge marque l\'endroit de l\'échange, plots à partir de 50 m', site: 'Le kiosque affiche « Pas de latte ». Après 2 passages réussis d\'affilée, il passe tout seul le binôme en contrat ROUGE.', cue: 'Le receveur se place où il veut. Le donneur ne ralentit pas, le receveur reçoit à sa vitesse maximale.',
    pert: 'Se coordonner avec son partenaire et se répartir la distance. Aucune latte, aucun repère de départ au sol.',
    but: 'Explorer le milieu et trouver où l\'échange se fait naturellement.',
    cont: 'Courir droit ; pousser au départ (pieds en T, genoux hauts) ; choisir son moment de départ.',
    juge: 'Pose un cône à l\'endroit exact où le témoin change de main.',
    crit: '2 transmissions consécutives réussies.',
    zoom: 'Un plot à 5 m après le départ du receveur : la transmission est interdite avant ce plot.' },
  { n: 'Zone rétrécie', img: 'zone-retrecie', alt: 'Quatre zones de couleur de plus en plus courtes, du rouge au bleu, avec la même latte avant', site: 'Rien à régler. Le kiosque affiche la couleur et la taille de la zone. Après chaque passage, il dit s\'il faut avancer ou reculer la latte.', cue: 'Le témoin change de main entre les deux lattes.',
    pert: 'Deux lattes cadrent l\'échange, autour de l\'endroit repéré en zone libre. C\'est la réussite du binôme qui décide de la taille de la zone.',
    but: 'Réussir dans un espace de plus en plus court : ROUGE 10 m, JAUNE 8 m, VERT 6 m, BLEU 4 m.',
    cont: 'Une fois lancé, le receveur ne se retourne plus ; main « sur des rails, à la poche » ; geste franc du donneur.',
    juge: 'Réussi si le témoin change de main entre les lattes, ne tombe pas, sans choc et sans arrêt.',
    crit: '2 réussites d\'affilée : contrat suivant, la latte arrière avance de 2 m. 1 passage manqué : contrat précédent. Jamais de zéro.',
    zoom: 'Interdire le bras tendu hors de la zone.' },
  { n: 'Zone signalée', img: 'zone-signalee', alt: 'Les quatre zones avec leur nombre d\'appuis : 6-7 en rouge, 5-6 en jaune, 4-5 en vert, 3-4 en bleu', site: 'Dans la leçon, touchez « Signalée ». Le kiosque rappelle le « Hop ! » et le juge répond à une question de plus.', cue: 'Le donneur crie « Hop ! » une fois entré dans les lattes. Le receveur tend alors le bras, sans se retourner.',
    pert: 'Un signal sonore ancré aux lattes déclenche le placement de la main et du bras.',
    but: 'Synchroniser l\'échange et sortir vite de la zone.',
    cont: 'Bras tendu d\'un coup au « Hop ! » ; geste unique, vite et sec ; accélérer jusqu\'à la sortie.',
    juge: 'Écoute si le « Hop ! » est dit entre les lattes et compte les appuis.',
    crit: '« Hop ! » dans la zone, puis échange en moins de 3 à 4 appuis. Signal hors zone, piétinement ou rupture de vitesse : contrat précédent.',
    zoom: 'Double signal : « Go ! » pour partir, puis « Hop ! » pour la main.' },
  { n: 'Zone régulée', img: 'zone-regulee', alt: 'Les quatre zones, un élève filme de profil et les juges regardent la vidéo avec les coureurs', site: 'Dans la leçon, touchez « Régulée » et cochez « Passage évalué ». Les élèves filment, se revoient, et la note se calcule.', cue: 'Trois passages pour battre votre cible. Revoyez la vidéo entre deux essais.',
    pert: 'L\'écart à la cible et la vidéo de profil aident le binôme à se régler seul.',
    but: 'S\'engager dans un projet : approcher ou dépasser sa cible dans la zone la plus courte possible.',
    cont: 'Ajuster son moment de départ, l\'instant du « Hop ! », retarder l\'extension du bras.',
    juge: 'Un juge relève le plot atteint au coup de sifflet, l\'autre filme de profil à hauteur des lattes.',
    crit: 'Gain de transmission (écart à la cible) et contrat validé, sur 3 passages par binôme.',
    zoom: 'Raconter sa course : « où était ton partenaire quand tu as poussé sur tes appuis ? »' },
];
/** Illustration d'une zone (1 à 4), qui s'agrandit au toucher */
const illu = n => { const z = EPS4[n - 1]; return `<figure class="fig"><button class="zoom" data-a="zimg" data-i="${n - 1}" aria-label="Agrandir l'illustration : ${z.n.toLowerCase()}"><img src="images/${z.img}.webp" alt="${z.alt}" width="1400" height="560"><span>Agrandir l'illustration</span></button></figure>`; };
const EXPS = [
  ['Quand ?', 'Partir à fond à la marque humaine', 'Le receveur, de profil, regarde son partenaire arriver par-dessus l\'épaule. Quand il « grossit » assez, il part à fond, puis regarde devant.',
    ['Pieds en T, orteils qui poussent fort', 'Appuis rapprochés et dynamiques', 'Genoux hauts et vers l\'avant'], ['Avant le départ : le donneur, par-dessus l\'épaule', 'Après : devant soi, sans se retourner'], 'Le regard reste loin devant, le départ se fait sans piétiner.'],
  ['Comment ?', 'Transmettre en un coup', 'Mains inversées : main droite du donneur, main gauche du receveur. Un seul geste, franc.',
    ['Geste franc, d\'une traite', 'Bras tendu vers l\'arrière, poignet mobile', 'Regard devant soi'], ['Main ouverte, pouce écarté', 'Contact net du témoin', 'Chacun sa moitié de couloir'], 'Le receveur est déjà lancé quand le donneur arrive, le geste est unique.'],
  ['Où ?', 'Sortir vite de la zone mobile', 'Au « Hop ! », le receveur tend le bras sans ralentir. On échange le plus loin possible dans la zone.',
    ['Garder le bras jusqu\'au « Hop ! »', 'Ne plus se retourner'], ['La voix du partenaire', 'La fin de la zone, là où l\'on va le plus vite'], 'Le « Hop ! » est dit dans la zone, personne ne ralentit.']];
const PACE = [
  ['Proscrire', ['Contrat perdu si l\'échange sort des lattes ou s\'il y a un choc.', 'Pas de marque de départ fixe au sol.'], ['J\'explore ma zone de transmission.', 'Je ne transmets plus au ralenti, ni bras déjà tendu.']],
  ['Amplifier', ['Avancer la latte arrière de 2 m après chaque contrat réussi.', 'Lier la zone au score pour valoriser la prise de risque.'], ['Je pars à fond pour recevoir dans un espace réduit.', 'Je sens que la vitesse ne baisse pas.']],
  ['Connecter', ['Relier le nombre d\'appuis à la zone.', 'Relier le « Hop ! » au moment où le binôme va le plus vite.'], ['J\'ajuste mon départ à ce que je vois et j\'entends.', 'J\'associe le « Hop ! » au bras qui se tend.']],
  ['Enquêter', ['« Comment as-tu su que ton partenaire arrivait moins vite ? Qu\'as-tu changé dans ta mise en action ? »', '« Regarde la tablette : tes épaules sont-elles restées dans l\'axe de la course ? »'], ['Je repère ce que je vois avant de partir.', 'Je mets des mots sur ce que je ressens.']]];
/** Ce que dit l'article → ce que fait le site */
const LIENS = [
  ['La cible', 'On additionne les plots du donneur, départ arrêté, et du receveur, départ lancé. Au relais, le binôme essaie de faire mieux.', 'Vous notez les deux courses. Le site calcule la cible de chaque binôme et la montre sur la grille de plots.'],
  ['La zone mobile', '2 réussites d\'affilée : la zone rétrécit de 2 m. 1 échec : elle s\'élargit. Jamais de zéro.', 'Les élèves touchent « Réussi » ou « Manqué ». Le site annonce le contrat suivant, binôme par binôme.'],
  ['La marque humaine', 'Le receveur part quand son partenaire « grossit » assez. Pas de plot de départ au sol.', 'Quand un passage est manqué, le site demande ce qui s\'est passé et conseille de partir plus tôt ou plus tard.'],
  ['Les juges', 'Groupes de 4 : deux courent, un chronomètre et organise, un filme, juge et conseille.', 'Le kiosque dit qui fait quoi, et fait tourner les binômes après chaque passage.'],
  ['La vidéo', 'Les élèves se revoient pour comprendre et corriger leur échange.', 'Ils filment dans le site, 10 secondes au plus, regardent au ralenti, puis suppriment ou valident.'],
  ['Les critères tressés', 'Performance, méthode et rôles comptent ensemble. Votre barème y ajoute l\'investissement.', 'La note avance de leçon en leçon dans Évaluation.']];
const RECIT = ['Au moment de débuter l\'échange, je me dis…, je pense à…', 'Au cours de la transmission, je cherche à…', 'Au cours de la transmission, je suis attentif à…, je ressens…', 'À la fin du passage, je me dis…'];
/** Illustration 4 de l'article : quelles expériences dans quels espaces */
const tissSVG = (() => {
  const E = ['Partir à fond', 'Transmettre en un coup', 'Sortir vite de la zone'], Z = ['Zone libre', 'Zone rétrécie', 'Zone signalée', 'Zone régulée'], L = [[0, 0], [0, 1], [1, 0], [1, 1], [1, 2], [2, 1], [2, 2], [2, 3]], C = ['#C0251B', '#1D5FBF', '#2A7A3A'], ey = i => 64 + i * 84, zy = i => 36 + i * 74;
  return `<div class="wsvg"><svg viewBox="0 0 700 300" style="min-width:520px;max-width:820px" role="img" aria-label="Partir à fond se travaille en zone libre et rétrécie. Transmettre en un coup, en zone libre, rétrécie et signalée. Sortir vite, en zone rétrécie, signalée et régulée.">${L.map(([e, z]) => `<path d="M232 ${ey(e)}C330 ${ey(e)} 380 ${zy(z)} 462 ${zy(z)}" fill="none" stroke="${C[e]}" stroke-width="4"/><path d="M460 ${zy(z) - 7}l12 7-12 7z" fill="${C[e]}"/>`).join('')}${E.map((t, i) => `<rect x="2" y="${ey(i) - 25}" width="230" height="50" rx="8" fill="${C[i]}"/><text x="117" y="${ey(i) + 6}" text-anchor="middle" font-size="17" font-weight="700" fill="#fff">${t}</text>`).join('')}${Z.map((t, i) => `<rect x="476" y="${zy(i) - 23}" width="220" height="46" rx="8" fill="#fff" stroke="#1A1712" stroke-width="2"/><text x="586" y="${zy(i) + 6}" text-anchor="middle" font-size="17" font-weight="700">${i + 1}. ${t}</text>`).join('')}</svg></div>`;
})();
/** Plots vraiment utiles : au coup de sifflet, personne n'est encore aux plots 1 à 4 */
const plotMax = dur => Math.min(28, Math.floor(80 / spacing(dur)));
function plotsFor(mode, dur, cibles = []) { return mode === 'solo' ? [5, 15] : [Math.max(5, Math.min(15, ...cibles.map(c => c - 2))), Math.max(Math.min(28, Math.max(plotMax(dur), ...cibles.map(c => c + 3))), 16)]; }
const STEPS = [[1, 2, 'Explorer', 'Courses seul, cible, zone libre puis ROUGE', 'Expérience 1'], [3, 5, 'Partir à fond', 'Zone rétrécie, contrats au rythme de chaque binôme', 'Expérience 1'], [6, 8, 'Échanger et sortir', 'Zone signalée, le « Hop ! »', 'Expériences 2 et 3'], [9, 10, 'Projet', 'Zone régulée, 3 passages, évaluation', 'Les trois réunies']];
const ROLES = [['d', 'var(--don)', 'Donneur', 'Part arrêté, court à fond, ne ralentit pas.'], ['r', 'var(--rec)', 'Receveur', 'De profil, part à fond quand le donneur « grossit » assez. Puis regarde devant.'], ['c', '#7A4A00', 'Chronomètre', 'Siffle la fin et note le dernier plot atteint.'], ['f', 'var(--jug)', 'Film et juge de zone', 'De profil, à hauteur des lattes. Dit si c\'est réussi et déplace la latte.'], ['o', 'var(--jug)', 'Observateur', 'Régule : il regarde ses camarades courir, puis leur conseille un réglage.'], ['g', '#7A4A00', 'Organisateur', 'Donne les départs et gère les rotations du groupe.']];
const CUMUL = 'À 4, un élève est chronomètre et organisateur, un autre est juge et observateur. À 5 ou 6, on se partage ces rôles.';

/** Piste vue de dessus, à l'échelle en largeur (80 m) */
function trackSVG(stage, dur, [pa, pb] = plotsFor('relais', dur)) {
  const solo = stage === 'solo'; if (solo) stage = 0;
  const X = m => 30 + m * 11, sp = spacing(dur), mid = 36, front = mid + 5, rear = front - (CT[stage].m || 0), col = `var(--c${stage})`;
  const t = (x, y, s, o = '') => `<text x="${x}" y="${y}" font-size="14" ${o}>${s}</text>`, man = (x, y, c, l, a = 'middle') => `<circle cx="${x}" cy="${y}" r="10" fill="${c}"/>${l ? t(x, y - 17, l, `text-anchor="${a}" font-weight="700" fill="${c}"`) : ''}`;
  let plots = ''; for (let i = pa; i <= pb && i * sp <= 81; i++) plots += `<path d="M${X(i * sp) - 5} 172l5-11 5 11z" fill="#EE7B19"/>${i % 5 === 0 || i === pa ? t(X(i * sp), 189, i, 'text-anchor="middle" font-weight="700"') : ''}`;
  const zone = stage ? `<rect x="${X(rear)}" y="94" width="${X(front) - X(rear)}" height="52" fill="${col}" opacity=".85"/><path d="M${X(rear)} 88v64M${X(front)} 88v64" stroke="#1A1712" stroke-width="5"/>${t((X(rear) + X(front)) / 2, 78, `${CT[stage].n} ${CT[stage].m} m`, 'text-anchor="middle" font-weight="800"')}` : t(X(mid), 78, 'Pas de latte : échange libre', 'text-anchor="middle" font-weight="800"');
  const wrap = (l, x) => `<div class="wsvg" tabindex="0" role="group" aria-label="Schéma de la piste"><svg viewBox="0 0 940 262" role="img" aria-label="${l}"><rect x="0" y="90" width="940" height="60" fill="var(--track)"/><path d="M0 90H940M0 150H940" stroke="#fff" stroke-width="3"/><path d="M${X(0)} 90v60" stroke="#fff" stroke-width="6"/>${x}</svg></div>`, jug = (m, l) => `<circle cx="${X(m)}" cy="218" r="10" fill="var(--jug)"/>${t(X(m), 248, l, 'text-anchor="middle" font-weight="700" fill="var(--jug)"')}`;
  if (solo) return wrap('Course seul : ligne de départ, plots numérotés de 5 à 15, chronométreur à hauteur des plots', `${man(X(0) - 12, 120, '#8E1710')}${t(8, 78, 'Un seul coureur', 'font-weight="700" fill="var(--don)"')}<path d="M${X(3)} 120H${X(26)}m-9-7l10 7-10 7" stroke="#fff" stroke-width="3" fill="none"/>${plots}${t(X(pa * sp), 78, 'Arrivée au coup de sifflet, entre ces plots', 'font-weight="800"')}${jug((pa + pb) / 2 * sp, 'Observateur : lit le dernier plot dépassé')}`);
  const rx = stage ? rear - 9 : mid - 10;
  return `<div class="wsvg" tabindex="0" role="group" aria-label="Schéma de la piste"><svg viewBox="0 0 940 262" role="img" aria-label="Piste vue de dessus : départ du donneur à 0 m, receveur, zone d'échange, plots numérotés à partir du ${pa}, chronométreur et juge-vidéo">
  <rect x="0" y="90" width="940" height="60" fill="var(--track)"/><path d="M0 90H940M0 150H940" stroke="#fff" stroke-width="3"/><path d="M${X(0)} 90v60" stroke="#fff" stroke-width="6"/>
  ${zone}${man(X(0) - 12, 120, '#8E1710')}${t(8, 78, 'Donneur, départ arrêté', 'font-weight="700" fill="var(--don)"')}${man(X(rx), 120, '#12407F')}${t(X(rx), 52, 'Receveur', 'text-anchor="middle" font-weight="700" fill="var(--rec)"')}<path d="M${X(rx)} 57v48" stroke="var(--rec)" stroke-width="2"/>
  <path d="M${X(50)} 120H${X(74)}m-9-7l10 7-10 7" stroke="#fff" stroke-width="3" fill="none"/>
  ${plots}
  ${stage ? `<path d="M${X(front) - 30} 222L${X(rear)} 158H${X(front)}z" fill="var(--jug)" opacity=".16"/>` : ''}<circle cx="${X(mid)}" cy="224" r="10" fill="var(--jug)"/>${t(X(mid) + 17, 229, 'Juge et observateur : filme et conseille', 'font-weight="700" fill="var(--jug)"')}
  <circle cx="${X(70)}" cy="224" r="10" fill="#7A4A00"/>${t(X(70), 250, 'Chronomètre et organisateur', 'text-anchor="middle" font-weight="700" fill="#7A4A00"')}
  ${stage ? '' : `<path d="M${X(mid) - 9} 90l9-20 9 20z" fill="#EE7B19" opacity="0"/>`}</svg></div>`;
}
const heroSVG = `<svg viewBox="0 0 1200 84" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 20H1200M0 52H1200" stroke="#fff" stroke-width="3" opacity=".75"/><rect x="520" y="24" width="210" height="25" fill="#F2C230"/><path d="M520 18v37M730 18v37" stroke="#1A1712" stroke-width="5"/>${[...Array(30)].map((_, i) => `<path d="M${i * 42 + 6} 78l7-16 7 16z" fill="#1A1712"/>`).join('')}<circle cx="470" cy="36" r="10" fill="#fff"/><path d="M480 36h20" stroke="#D9A400" stroke-width="6" stroke-linecap="round"/><circle cx="600" cy="36" r="10" fill="#12407F"/></svg>`;
