'use strict';
/* EN DIRECT ENTRE APPAREILS — même base Firebase (eps-pasteur) que le site de demi-fond.
   Éteint par défaut : rien ne sort de l'appareil tant que le professeur n'a pas activé le direct.
   Les données vont sous chronoDF/r<empreinte du code> ; les règles publiées exigent une connexion et le chemin exact.
   Chaque saisie part avec sa date (ts/…), pour réunir sans perte deux appareils qui ont déjà des données.
   Les vidéos ne sont jamais envoyées. Les classes d'exemple non plus. */
const FB_CONF = { apiKey: 'AIzaSyAJgRygktg-zkVSiTHgP2Co7AWb-E0I0Qw', authDomain: 'eps-pasteur.firebaseapp.com', databaseURL: 'https://eps-pasteur-default-rtdb.europe-west1.firebasedatabase.app', projectId: 'eps-pasteur', appId: '1:501398220240:web:490faf3a955393262b5dd5' };
const FB_SRC = ['app', 'auth', 'database'].map(x => `vendor/firebase-${x}-compat.js`);
const Sync = { code: LS.get('relaisV.code') || '', state: 'off', online: false, ref: null, err: '', out: LS.get('relaisV.out') || {}, dev: {}, me: '' };
const syncLabel = () => ({ off: 'Sur cet appareil', wait: 'Connexion…', on: Sync.online ? 'En direct' : 'Hors ligne', err: 'Direct interrompu' }[Sync.state]);
const isDemo = p => /^classes\/demo/.test(p);
const tsKey = p => 'ts/' + p.replaceAll('/', '|'), tsPath = k => k.replaceAll('|', '/');
/** Firebase rend les clés 0, 1, 2… sous forme de liste : on revient toujours à des objets */
const net = o => o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([, v]) => v != null).map(([k, v]) => [k, net(v)])) : o;
/** File d'attente gardée sur l'appareil : une saisie faite sans réseau part au retour, même après un rechargement */
function queue(path, val) {
  const o = Sync.out, anc = Object.keys(o).find(k => path.startsWith(k + '/'));
  if (anc) { const t = { v: o[anc] }; writeTree(t, 'v' + path.slice(anc.length), val); o[anc] = t.v ?? null; return; }
  for (const k of Object.keys(o)) if (k.startsWith(path + '/')) delete o[k];
  o[path] = clone(val) ?? null;
}
const keepOut = () => LS.set('relaisV.out', Object.keys(Sync.out).length ? Sync.out : null);
Remote.push = (full, dates = []) => {
  if (!Sync.code) return; for (const [p, v] of Object.entries(full)) if (!isDemo(p)) queue(p, v);
  for (const k of dates) if (!isDemo(k)) queue(tsKey(k), DB.ts[k] ?? null); keepOut(); flush();
};
let flushing = false;
async function flush() {
  if (!Sync.ref || flushing || !Object.keys(Sync.out).length) return; flushing = true;
  const sent = clone(Object.fromEntries(Object.entries(Sync.out).slice(0, 400)));
  try { await Sync.ref.update(sent); for (const k of Object.keys(sent)) if (JSON.stringify(Sync.out[k]) === JSON.stringify(sent[k])) delete Sync.out[k]; keepOut(); flushing = false; syncSay(); flush(); }
  catch (e) { flushing = false; syncErr(e); }
}
const syncSay = () => DB.subs.forEach(f => f(true));
function syncErr(e) { Sync.state = 'err'; Sync.err = /permission/i.test(e?.code || e?.message || '') ? 'La base refuse l\'accès. Vérifiez les règles Firebase de chronoDF.' : /network/i.test(e?.code || '') ? 'Pas de connexion internet : le direct reprendra dès qu\'elle revient.' : e?.message || String(e); syncSay(); }
const loadJs = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('Pas de connexion internet : le direct reprendra dès qu\'elle revient.')); }; document.head.append(s); });
async function syncHash(code) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('relais-vitesse/v1|' + code)); return 'r' + [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 40); }

/** Premier branchement d'un appareil : ses données et celles du direct se complètent. Les identifiants du direct font foi. */
function rejoint(r, rts) {
  const R0 = clone(r), T0 = { ...rts }; delete r.ts;
  const M = { data: sansDemo(DB.data), ts: Object.fromEntries(Object.entries(DB.ts).filter(([k]) => !isDemo(k))) }, demos = Object.entries(DB.data.classes || {}).filter(([k]) => k.startsWith('demo'));
  const tombe = k => /^classes\/[^/]+$/.test(k); // une classe effacée d'un côté et présente de l'autre est gardée
  for (const k of Object.keys(M.ts)) if (tombe(k)) delete M.ts[k];
  for (const k of Object.keys(rts)) if (tombe(k) && M.data.classes?.[k.slice(8)]) delete rts[k];
  LS.set(ALIAS, null); DB.data = r; DB.ts = rts;
  const x = rapproche(M), al = x.al, { u, ts } = reunit(x.j);
  for (const [p, v] of Object.entries(u)) writeTree(DB.data, p, v); DB.ts = ts; Sync.out = {};
  for (const cid of Object.keys(DB.data.classes || {})) if (!R0.classes?.[cid]) queue('classes/' + cid, DB.data.classes[cid]);
  for (const [p, v] of Object.entries(u)) if (!Object.keys(Sync.out).some(k => p.startsWith(k + '/'))) queue(p, v);
  if (!R0.ts) queue('ts', Object.fromEntries(Object.entries(ts).map(([k, t]) => [tsKey(k).slice(3), t]))); else for (const k of new Set([...Object.keys(ts), ...Object.keys(T0)])) if (ts[k] !== T0[k]) queue(tsKey(k), ts[k] ?? null);
  for (const [k, v] of demos) (DB.data.classes = DB.data.classes || {})[k] = v;
  if (Object.keys(al).length) { // mêmes classes créées séparément : l'écran ouvert et les vidéos suivent
    const t = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' && al[v] || (k === 'k' && v && typeof v === 'object' ? t(v) : v)])); S = t(S); keepS();
    VID.all().then(a => a.forEach(v => { const n = t(v); if (Object.keys(v).some(k => v[k] !== n[k])) VID.put({ ...n, blob: v.blob, id: v.id }); }));
  }
  keepOut();
}
function recu(h, val) {
  const r = net(val) || {}; Sync.dev = r.dev || {}; delete r.dev;
  // base vide alors que l'appareil a des classes : on remet, on n'efface pas
  if (LS.get('relaisV.joined') === h && !r.classes && !r.ts && Object.keys(sansDemo(DB.data).classes || {}).length) LS.set('relaisV.joined', null);
  const neuf = LS.get('relaisV.joined') !== h; if (!neuf) for (const [p, v] of Object.entries(Sync.out)) writeTree(r, p, v);
  const ts = Object.fromEntries(Object.entries(r.ts || {}).map(([k, t]) => [tsPath(k), t]));
  if (neuf) { rejoint(r, ts); LS.set('relaisV.joined', h); }
  else { delete r.ts; for (const [k, v] of Object.entries(DB.data.classes || {})) if (k.startsWith('demo')) (r.classes = r.classes || {})[k] = v; DB.data = r; DB.ts = ts; }
  DB.changed(true);
}
async function syncStart() {
  if (!Sync.code || Sync.ref || Sync.busy) return; Sync.busy = true; Sync.state = 'wait'; Sync.err = ''; syncSay();
  try {
    if (typeof firebase === 'undefined' || !firebase.database) for (const s of FB_SRC) await loadJs(s);
    if (!firebase.apps.length) firebase.initializeApp(FB_CONF);
    await firebase.auth().signInAnonymously();
    const code = Sync.code, h = await syncHash(code), db = firebase.database(), ref = db.ref('chronoDF/' + h);
    Sync.me = LS.get('relaisV.dev') || uid(); LS.set('relaisV.dev', Sync.me);
    db.ref('.info/connected').on('value', s => { Sync.online = !!s.val(); if (Sync.online) { ref.child('dev/' + Sync.me).onDisconnect().remove().catch(() => { }); Sync.seen = null; presence(ref); flush(); } syncSay(); });
    ref.on('value', s => { if (Sync.code !== code) return; Sync.state = 'on'; Sync.ref = ref; recu(h, s.val()); flush(); }, syncErr);
  } catch (e) { syncErr(e); } finally { Sync.busy = false; }
}
/** Dit aux autres appareils si celui-ci est en kiosque, et sur quelle leçon */
function presence(ref = Sync.ref) { if (!ref || !Sync.code) return; const v = S.k?.lid || '-'; if (Sync.seen === v) return; Sync.seen = v; ref.child('dev/' + Sync.me).set(v).catch(() => { }); }
const kiosksOn = lid => Object.entries(Sync.dev).filter(([k, v]) => k !== Sync.me && v === lid).length;
function syncStop() { try { Sync.ref?.off(); Sync.ref?.child('dev/' + Sync.me).remove(); firebase.database().ref('.info/connected').off(); } catch (e) { } Object.assign(Sync, { code: '', state: 'off', ref: null, out: {}, dev: {}, seen: null }); ['code', 'out', 'joined'].forEach(k => LS.set('relaisV.' + k, null)); }
addEventListener('online', () => { if (Sync.code && !Sync.ref) syncStart(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && Sync.code && !Sync.ref) syncStart(); });
if (Sync.code) { Sync.state = 'wait'; setTimeout(syncStart, 300); }
