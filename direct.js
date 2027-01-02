'use strict';
/* ÉCRANS DU DIRECT : activer, relier un autre appareil avec un QR code, changer le kiosque à distance. La mécanique est dans sync.js. */
const ALPH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => { const r = crypto.getRandomValues(new Uint8Array(12)); return 'RV-' + [...r].map((x, i) => (i && i % 4 === 0 ? '-' : '') + ALPH[x % ALPH.length]).join(''); };
/** Accepte un code tapé sans tirets ou en minuscules */
const readCode = t => { const s = String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^RV/, ''); return s.length === 12 && [...s].every(c => ALPH.includes(c)) ? `RV-${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}` : ''; };
const lienDirect = () => location.href.split('#')[0] + '#relier=' + Sync.code;
const livePill = () => Sync.code ? `<button class="live ${Sync.state === 'on' && Sync.online ? 'on' : ''}" data-a="${S.k || !isProf() ? 'liveSay' : 'live'}"><i></i><span>${syncLabel()}</span></button>` : '';
const nbDev = () => Object.keys(Sync.dev).length, nbOut = () => Object.keys(Sync.out).filter(k => !k.startsWith('ts')).length;
const liveTxt = () => Sync.state === 'on' ? Sync.online ? nbDev() > 1 ? `${nbDev()} appareils sont reliés en ce moment.` : 'Cet appareil est relié. Aucun autre n\'est ouvert en ce moment.' : `Pas de réseau. ${nbOut() ? 'Vos saisies sont gardées et partiront' : 'Vous pouvez continuer à noter, tout partira'} au retour de la connexion.` : Sync.state === 'err' ? Sync.err : 'Connexion en cours…';
async function qrSvg(t) { if (typeof qrcode === 'undefined') await loadJs('vendor/qrcode.js'); const q = qrcode(0, 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); }
function liveH() {
  if (!Sync.code) return `<h2>Tablette et téléphone en direct</h2><p>Ce que vous notez sur un appareil apparaît aussitôt sur les autres. Les élèves ont la tablette en kiosque, vous gardez le téléphone.</p>
    <div class="two"><section class="card"><h3>Premier appareil</h3><p>Commencez par celui qui a vos classes.</p><button class="btn pri" data-a="liveOn">Activer le direct</button></section>
    <section class="card"><h3>Appareil suivant</h3><form class="stack" data-submit="liveJoin"><label class="f"><span>Code affiché sur le premier appareil</span><input id="sc" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="RV-XXXX-XXXX-XXXX"></label><button class="btn">Relier cet appareil</button></form></section></div>
    <p class="small muted">Les prénoms, l'initiale du nom, les performances et les notes passent alors par votre base Firebase eps-pasteur, en Belgique. Les vidéos ne partent jamais.</p>`;
  return `<h2>Tablette et téléphone en direct</h2><div class="note ${Sync.state === 'on' && Sync.online ? 'okn' : 'warn'}"><b>${syncLabel()}.</b> ${liveTxt()}</div>
    <div class="qrl"><div class="qrb" id="qrb" aria-label="QR code pour relier un appareil"></div><div class="stack"><h3>Relier un autre appareil</h3><p>Scannez ce QR code avec l'appareil photo de la tablette ou du téléphone, puis acceptez.</p><p class="small">Si le site est installé sur son écran d'accueil, ouvrez-le et tapez plutôt ce code :</p><p class="code num">${Sync.code}</p></div></div>
    <p class="small muted">Ne montrez ni le QR code ni ce code aux élèves : ils ouvrent toutes vos classes.</p>
    <div class="row"><button class="btn danger" data-a="liveOff">Arrêter sur cet appareil</button>${Sync.state === 'err' ? '<button class="btn" data-a="liveRe">Réessayer</button>' : ''}</div>`;
}
const liveKey = () => [Sync.code, Sync.state, Sync.online, nbDev(), !!nbOut()].join();
function livePaint(f) { const e = $('#lv'); if (!e || (!f && e.dataset.k === liveKey())) return; e.dataset.k = liveKey(); e.innerHTML = typo(liveH()); if (Sync.code) qrSvg(lienDirect()).then(s => { const q = $('#qrb'); if (q) q.innerHTML = s; }).catch(() => { }); }
A.live = () => { modal('<div id="lv" class="stack"></div><div class="row end"><button class="btn" data-close>Fermer</button></div>', () => setTimeout(() => livePaint(true)), true); };
A.liveSay = () => toast(Sync.state === 'on' && Sync.online ? 'Cet appareil est relié en direct.' : 'Pas de réseau. Continuez : tout partira au retour de la connexion.');
function relie(c) { Sync.code = c; Sync.out = {}; LS.set('relaisV.code', c); LS.set('relaisV.joined', null); syncStart(); render(); livePaint(true); }
A.liveOn = () => relie(newCode());
A.liveJoin = f => { const c = readCode(f.code); if (!c) return toast('Ce code n\'est pas complet. Il ressemble à RV-XXXX-XXXX-XXXX.'); relie(c); };
A.liveRe = () => { Sync.ref = null; syncStart(); };
A.liveOff = async () => { if (!await ask('Arrêter le direct sur cet appareil ?', 'Ses données restent ici. Les autres appareils continuent ensemble.', 'Arrêter', true)) return; syncStop(); render(); livePaint(true); toast('Cet appareil n\'est plus relié. Ses données restent ici.'); };
DB.subs.add(() => { livePaint(); presence(); });
const liveCard = () => `<section class="card svb"><div class="grow"><h2>Tablette et téléphone en direct</h2><p class="small">${Sync.code ? liveTxt() : 'Donnez la tablette aux élèves et suivez tout depuis votre téléphone.'}</p></div><button class="btn ${Sync.code ? '' : 'pri'}" data-a="live">${Sync.code ? 'Relier un autre appareil' : 'Activer le direct'}</button></section>`;

/** Arrivée par le QR code : le code ne reste pas dans la barre d'adresse */
async function lienGo() {
  if (!location.hash.startsWith('#relier=')) return; const c = readCode(decodeURIComponent(location.hash.slice(8))); history.replaceState(null, '', location.pathname + location.search);
  if (!c) return toast('Ce lien n\'est pas complet. Scannez de nouveau le QR code.'); if (Sync.code === c) return toast('Cet appareil est déjà relié.'); if (S.k) return toast('Quittez d\'abord le kiosque avec le code du professeur.');
  const n = Object.keys(sansDemo(DB.data).classes || {}).length;
  if (await ask('Relier cet appareil ?', `${Sync.code ? 'Il quittera le direct auquel il est relié. ' : ''}${n ? 'Ses classes et celles du direct seront réunies, sans rien effacer.' : 'Vos classes vont s\'afficher ici et se mettre à jour en direct.'}`, 'Relier')) { if (Sync.code) syncStop(); relie(c); toast('Appareil relié. Le code du professeur ouvre vos classes.', { cls: 'ok', ms: 6000 }); }
}
addEventListener('hashchange', lienGo);
lienGo();
