'use strict';
/* CONTENUS PÉDAGOGIQUES — source : « Transmettre à pleine vitesse dans une zone mobile. Le pari de la marque humaine »
   (T. Fabre, L.-O. Schneider), version du 29 octobre 2026. */
const EPS4 = [
  { n: 'Zone libre', cue: 'Le receveur se place où il veut. Le donneur ne ralentit pas, le receveur reçoit à sa vitesse maximale.',
    pert: 'Se coordonner avec son partenaire et se répartir la distance. Aucune latte, aucun cône au sol.',
    but: 'Explorer le milieu et trouver où l\'échange se fait naturellement.',
    cont: 'Courir droit ; pousser au départ (pieds en T, genoux hauts) ; choisir son moment de départ.',
    juge: 'Repère l\'endroit exact où le témoin change de main.',
    crit: '2 transmissions consécutives réussies.',
    zoom: 'Un plot à 5 m après le départ du receveur : la transmission est interdite avant ce plot.' },
  { n: 'Zone rétrécie', cue: 'Le témoin change de main entre les deux lattes.',
    pert: 'Deux lattes cadrent l\'échange, autour de l\'endroit repéré en zone libre. C\'est la réussite du binôme qui décide de la taille de la zone.',
    but: 'Réussir dans un espace de plus en plus court : ROUGE 10 m, JAUNE 8 m, VERT 6 m, BLEU 4 m.',
    cont: 'Une fois lancé, le receveur ne se retourne plus ; main « sur des rails, à la poche » ; geste franc du donneur.',
    juge: 'Réussi si le témoin change de main entre les lattes, ne tombe pas, sans choc et sans arrêt.',
    crit: '2 réussites d\'affilée : contrat suivant, la latte arrière avance de 2 m. 1 passage manqué : contrat précédent. Jamais de zéro.',
    zoom: 'Interdire le bras tendu hors de la zone.' },
  { n: 'Zone signalée', cue: 'Le donneur crie « Hop ! » une fois entré dans les lattes. Le receveur tend alors le bras, sans se retourner.',
    pert: 'Un signal sonore ancré aux lattes déclenche le placement de la main et du bras.',
    but: 'Synchroniser l\'échange et sortir vite de la zone.',
    cont: 'Bras tendu d\'un coup au « Hop ! » ; geste unique, vite et sec ; accélérer jusqu\'à la sortie.',
    juge: 'Écoute si le « Hop ! » est dit entre les lattes et compte les appuis.',
    crit: '« Hop ! » dans la zone, puis échange en moins de 3 à 4 appuis. Signal hors zone, piétinement ou rupture de vitesse : contrat précédent.',
    zoom: 'Double signal : « Go ! » pour partir, puis « Hop ! » pour la main.' },
  { n: 'Zone régulée', cue: 'Trois passages pour battre votre cible. Revoyez la vidéo entre deux essais.',
    pert: 'L\'écart à la cible et la vidéo de profil aident le binôme à se régler seul.',
    but: 'S\'engager dans un projet : approcher ou dépasser sa cible dans la zone la plus courte possible.',
    cont: 'Ajuster son moment de départ, l\'instant du « Hop ! », retarder l\'extension du bras.',
    juge: 'Un juge relève le plot atteint au coup de sifflet, l\'autre filme de profil à hauteur des lattes.',
    crit: 'Gain de transmission (écart à la cible) et contrat validé, sur 3 passages par binôme.',
    zoom: 'Raconter sa course : « où était ton partenaire quand tu as poussé sur tes appuis ? »' },
];
const EXPS = [['Quand ?', 'Partir à fond à la marque humaine', 'Le receveur, de profil, regarde son partenaire arriver par-dessus l\'épaule. Quand il « grossit » assez, il part à fond, puis regarde devant.'],
  ['Comment ?', 'Transmettre en un coup', 'Mains inversées (main droite du donneur, main gauche du receveur), bras tendu, main ouverte, pouce écarté. Un seul geste.'],
  ['Où ?', 'Sortir vite de la zone mobile', 'Au « Hop ! », le receveur tend le bras sans ralentir. On échange le plus loin possible dans la zone.']];
const PACE = [['Proscrire', 'Contrat perdu si l\'échange se fait hors des lattes ou s\'il y a un choc. Pas de marque de départ fixe au sol.'],
  ['Amplifier', 'Avancer la latte arrière de 2 m à chaque contrat réussi. Lier la zone au score pour valoriser la prise de risque.'],
  ['Connecter', 'Relier le nombre d\'appuis à la zone, et le « Hop ! » au moment où le binôme accélère.'],
  ['Enquêter', '« Comment as-tu su que ton partenaire arrivait moins vite ? Qu\'as-tu changé dans ta mise en action ? »']];
const STEPS = [[1, 2, 'Explorer', 'Courses seul, cible, zone libre puis ROUGE', 'Expérience 1'], [3, 5, 'Partir à fond', 'Zone rétrécie, contrats au rythme de chaque binôme', 'Expérience 1'], [6, 8, 'Échanger et sortir', 'Zone signalée, le « Hop ! »', 'Expériences 2 et 3'], [9, 10, 'Projet', 'Zone régulée, 3 passages, évaluation', 'Les trois réunies']];
const ROLES = [['d', 'var(--don)', 'Donneur', 'Part arrêté, court à fond, ne ralentit pas.'], ['r', 'var(--rec)', 'Receveur', 'De profil, part à fond quand le donneur « grossit » assez. Puis regarde devant.'], ['c', 'var(--jug)', 'Chronomètre', 'Donne le départ et le coup de sifflet final. Note le dernier plot atteint.'], ['f', 'var(--jug)', 'Film et juge de zone', 'De profil, à hauteur des lattes. Dit si c\'est réussi et déplace la latte.']];

/** Piste vue de dessus, à l'échelle en largeur (80 m) */
function trackSVG(stage, dur) {
  const X = m => 30 + m * 11, sp = spacing(dur), mid = 36, front = mid + 5, rear = front - (CT[stage].m || 0), col = `var(--c${stage})`;
  const t = (x, y, s, o = '') => `<text x="${x}" y="${y}" font-size="14" ${o}>${s}</text>`, man = (x, y, c, l, a = 'middle') => `<circle cx="${x}" cy="${y}" r="10" fill="${c}"/>${l ? t(x, y - 17, l, `text-anchor="${a}" font-weight="700" fill="${c}"`) : ''}`;
  let plots = ''; for (let i = 1; i * sp <= 80; i++) plots += `<path d="M${X(i * sp) - 5} 172l5-11 5 11z" fill="#EE7B19"/>${i % 5 === 0 ? t(X(i * sp), 189, i, 'text-anchor="middle" font-weight="700"') : ''}`;
  const zone = stage ? `<rect x="${X(rear)}" y="94" width="${X(front) - X(rear)}" height="52" fill="${col}" opacity=".85"/><path d="M${X(rear)} 88v64M${X(front)} 88v64" stroke="#1A1712" stroke-width="5"/>${t((X(rear) + X(front)) / 2, 78, `${CT[stage].n} ${CT[stage].m} m`, 'text-anchor="middle" font-weight="800"')}` : t(X(mid), 78, 'Pas de latte : échange libre', 'text-anchor="middle" font-weight="800"');
  const rx = stage ? rear - 9 : mid - 10;
  return `<div class="wsvg" tabindex="0" role="group" aria-label="Schéma de la piste"><svg viewBox="0 0 940 262" role="img" aria-label="Piste vue de dessus : départ du donneur à 0 m, receveur, zone d'échange, plots numérotés tous les ${fr(sp, 2)} m, chronométreur et juge-vidéo">
  <rect x="0" y="90" width="940" height="60" fill="var(--track)"/><path d="M0 90H940M0 150H940" stroke="#fff" stroke-width="3"/><path d="M${X(0)} 90v60" stroke="#fff" stroke-width="6"/>
  ${zone}${man(X(0) - 12, 120, '#8E1710')}${t(8, 78, 'Donneur, départ arrêté', 'font-weight="700" fill="var(--don)"')}${man(X(rx), 120, '#12407F')}${t(X(rx), 52, 'Receveur', 'text-anchor="middle" font-weight="700" fill="var(--rec)"')}<path d="M${X(rx)} 57v48" stroke="var(--rec)" stroke-width="2"/>
  <path d="M${X(50)} 120H${X(74)}m-9-7l10 7-10 7" stroke="#fff" stroke-width="3" fill="none"/>
  ${plots}
  ${stage ? `<path d="M${X(front) - 30} 222L${X(rear)} 158H${X(front)}z" fill="var(--jug)" opacity=".16"/>` : ''}<circle cx="${X(mid)}" cy="224" r="10" fill="var(--jug)"/>${t(X(mid) + 17, 229, 'Tablette : filme de profil et juge la zone', 'font-weight="700" fill="var(--jug)"')}
  <circle cx="${X(74)}" cy="224" r="10" fill="var(--jug)"/>${t(X(74) - 2, 250, 'Chrono : note le plot', 'text-anchor="middle" font-weight="700" fill="var(--jug)"')}
  ${t(8, 214, `Un plot tous les ${fr(sp, 2)} m`, 'fill="#8A4300" font-weight="700"')}</svg></div>`;
}
const heroSVG = `<svg viewBox="0 0 1200 84" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 20H1200M0 52H1200" stroke="#fff" stroke-width="3" opacity=".75"/><rect x="520" y="24" width="210" height="25" fill="#F2C230"/><path d="M520 18v37M730 18v37" stroke="#1A1712" stroke-width="5"/>${[...Array(30)].map((_, i) => `<path d="M${i * 42 + 6} 78l7-16 7 16z" fill="#1A1712"/>`).join('')}<circle cx="470" cy="36" r="10" fill="#fff"/><path d="M480 36h20" stroke="#D9A400" stroke-width="6" stroke-linecap="round"/><circle cx="600" cy="36" r="10" fill="#12407F"/></svg>`;
