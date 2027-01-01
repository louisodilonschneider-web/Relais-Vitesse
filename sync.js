'use strict';
/* SYNCHRONISATION FACULTATIVE ENTRE APPAREILS — même principe et même base que le site de demi-fond.
   Éteinte par défaut : rien ne sort de l'appareil tant qu'un code n'est pas saisi dans Réglages.
   Les données vont sous chronoDF/r<empreinte du code> (les règles déjà publiées couvrent ce chemin).
   Les vidéos ne sont jamais envoyées. Les classes d'exemple non plus. */
const FB_CONF = { apiKey: 'AIzaSyAJgRygktg-zkVSiTHgP2Co7AWb-E0I0Qw', authDomain: 'eps-pasteur.firebaseapp.com', databaseURL: 'https://eps-pasteur-default-rtdb.europe-west1.firebasedatabase.app', projectId: 'eps-pasteur', appId: '1:501398220240:web:0e06218e46ff17932b5dd5' };
const FB_SRC = ['app', 'auth', 'database'].map(x => `https://cdn.jsdelivr.net/npm/firebase@10.12.2/firebase-${x}-compat.js`);
const Sync = { code: LS.get('relaisV.code') || '', state: 'off', online: false, ref: null, err: '', out: LS.get('relaisV.out') || {} };
const syncLabel = () => ({ off: 'Sur cet appareil', wait: 'Connexion…', on: Sync.online ? 'Synchronisé' : 'Hors ligne, en attente', err: 'Synchro en erreur' }[Sync.state]);
const isDemo = p => /^classes\/demo/.test(p);
/** File d'attente gardée sur l'appareil : une saisie faite sans réseau part au retour, même après un rechargement */
function queue(path, val) {
  const o = Sync.out, anc = Object.keys(o).find(k => path.startsWith(k + '/'));
  if (anc) { const t = { v: o[anc] }; writeTree(t, 'v' + path.slice(anc.length), val); o[anc] = t.v ?? null; return; }
  for (const k of Object.keys(o)) if (k.startsWith(path + '/')) delete o[k];
  o[path] = clone(val) ?? null;
}
Remote.push = full => { if (!Sync.code) return; for (const [p, v] of Object.entries(full)) if (!isDemo(p)) queue(p, v); LS.set('relaisV.out', Sync.out); flush(); };
let flushing = false;
async function flush() {
  if (!Sync.ref || flushing || !Object.keys(Sync.out).length) return; flushing = true;
  const sent = clone(Sync.out);
  try { await Sync.ref.update(sent); for (const k of Object.keys(sent)) if (JSON.stringify(Sync.out[k]) === JSON.stringify(sent[k])) delete Sync.out[k]; LS.set('relaisV.out', Sync.out); flushing = false; if (Object.keys(Sync.out).length) flush(); }
  catch (e) { flushing = false; syncErr(e); }
}
function syncErr(e) { Sync.state = 'err'; Sync.err = /permission/i.test(e?.code || e?.message || '') ? 'La base refuse l\'accès. Vérifiez les règles Firebase de chronoDF.' : e?.message || String(e); DB.subs.forEach(f => f()); }
const loadJs = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Pas de connexion internet : la synchronisation reprendra au prochain lancement.')); document.head.append(s); });
async function syncHash(code) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('relais-vitesse/v1|' + code)); return 'r' + [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 40); }
async function syncStart() {
  if (!Sync.code) return; Sync.state = 'wait'; DB.subs.forEach(f => f());
  try {
    if (typeof firebase === 'undefined') for (const s of FB_SRC) await loadJs(s);
    if (!firebase.apps.length) firebase.initializeApp(FB_CONF);
    await firebase.auth().signInAnonymously();
    const h = await syncHash(Sync.code), db = firebase.database(), ref = db.ref('chronoDF/' + h);
    db.ref('.info/connected').on('value', s => { Sync.online = !!s.val(); if (Sync.online) flush(); DB.subs.forEach(f => f()); });
    ref.on('value', s => {
      const remote = s.val() || {};
      if (LS.get('relaisV.joined') !== h) { // premier branchement : on envoie les classes qui n'existent que sur cet appareil
        LS.set('relaisV.joined', h);
        for (const [k, v] of Object.entries(DB.data.classes || {})) if (!k.startsWith('demo') && !remote.classes?.[k]) queue('classes/' + k, v);
        LS.set('relaisV.out', Sync.out);
      }
      for (const [p, v] of Object.entries(Sync.out)) writeTree(remote, p, v);
      for (const [k, v] of Object.entries(DB.data.classes || {})) if (k.startsWith('demo')) (remote.classes = remote.classes || {})[k] = v;
      DB.data = remote; Sync.state = 'on'; Sync.ref = ref; DB.changed(); flush();
    }, syncErr);
  } catch (e) { syncErr(e); }
}
function syncStop() { try { Sync.ref?.off(); firebase.database().ref('.info/connected').off(); } catch (e) { } Object.assign(Sync, { code: '', state: 'off', ref: null, out: {} }); ['code', 'out', 'joined'].forEach(k => LS.set('relaisV.' + k, null)); }
addEventListener('online', () => { if (Sync.code && !Sync.ref) syncStart(); });
if (Sync.code) setTimeout(syncStart, 300);
