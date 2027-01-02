'use strict';
/* SAUVEGARDE ET ÉCHANGE ENTRE APPAREILS, PAR FICHIER.
   Chaque saisie porte sa date (DB.ts, voir core.js). À la réception, les deux appareils se complètent :
   ce qui manque est ajouté, et si une même saisie diffère, la plus récente est gardée. Les vidéos ne voyagent pas. */
const ALIAS = 'relaisV.alias', SAVED = 'relaisV.saved';
const sansDemo = d => { const c = clone(d) || {}; for (const k of Object.keys(c.classes || {})) if (k.startsWith('demo')) delete c.classes[k]; return c; };
const paquet = () => JSON.stringify({ app: 'relaisV', v: 2, at: Date.now(), data: sansDemo(DB.data), ts: Object.fromEntries(Object.entries(DB.ts).filter(([k]) => !isDemo(k))) });
const nomFichier = ext => { const d = new Date(); return `relais-vitesse-${today()}-${String(d.getHours()).padStart(2, '0')}h${String(d.getMinutes()).padStart(2, '0')}.${ext}`; };
/** Fichier que le menu de partage accepte : .json si possible, sinon .txt */
function fichierPartage() { if (!navigator.canShare) return null; const p = paquet(); for (const [e, t] of [['json', 'application/json'], ['txt', 'text/plain']]) { const f = new File([p], nomFichier(e), { type: t }); try { if (navigator.canShare({ files: [f] })) return f; } catch (x) { } } return null; }
const marque = () => { LS.set(SAVED, Date.now()); const e = $('#svd'); if (e) e.textContent = derniere(); };
const derniere = () => { const t = LS.get(SAVED); return t ? `Dernière sauvegarde : ${new Date(t).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.` : 'Aucune sauvegarde faite depuis cet appareil.'; };

/* ---------- Réunion de deux jeux de données ---------- */
const bonneCle = k => /^[\w-]+$/.test(k) && !['__proto__', 'constructor', 'prototype'].includes(k);
const propre = o => o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k]) => bonneCle(k)).map(([k, v]) => [k, propre(v)])) : o;
const norme = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
/** Date d'une saisie, ou de la suppression qui la couvre */
function dateDe(ts, p) { let t = ts[p] || 0; for (let i = p.lastIndexOf('/'); i > 0; i = p.lastIndexOf('/', i - 1)) t = Math.max(t, ts[p.slice(0, i)] || 0); return t; }
/** Remplace des identifiants partout : clés, valeurs, paires « a_b » */
function renomme(j, M) {
  if (!Object.keys(M).length) return j; const has = s => Object.hasOwn(M, s);
  const tok = s => { if (has(s)) return M[s]; if (s.includes('_')) { const x = s.split('_'); if (x.length === 2 && x.some(has)) return pk(...x.map(y => has(y) ? M[y] : y)); } return s; };
  const deep = o => Array.isArray(o) ? o.map(deep) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [tok(k), deep(v)])) : typeof o === 'string' ? tok(o) : o;
  return { data: deep(j.data), ts: Object.fromEntries(Object.entries(j.ts).map(([k, v]) => [k.split('/').map(tok).join('/'), v])) };
}
/** Même classe, mêmes élèves ou même leçon créés séparément sur les deux appareils : on les reconnaît au lieu de les doubler */
function rapproche(j) {
  const al = LS.get(ALIAS) || {}, L = () => DB.data.classes || {}; j = renomme(j, al);
  const M = {}, pris = new Set(Object.keys(j.data.classes || {})), cle = c => norme(c.info?.name) + '|' + c.info?.level;
  for (const [r, c] of Object.entries(j.data.classes || {})) { if (L()[r] || !c.info || DB.ts['classes/' + r]) continue; const l = Object.keys(L()).find(k => !k.startsWith('demo') && !pris.has(k) && L()[k].info && cle(L()[k]) === cle(c)); if (l) { M[r] = l; pris.add(l); } }
  j = renomme(j, M); const N = {};
  for (const [cid, c] of Object.entries(j.data.classes || {})) for (const [g, f] of [['students', s => norme(s.first) + '|' + norme(s.last)], ['lessons', l => l.num + '|' + l.date]]) {
    const loc = L()[cid]?.[g] || {}, dist = c[g] || {}, p2 = new Set(Object.keys(dist));
    for (const [r, x] of Object.entries(dist)) { if (loc[r] || DB.ts[`classes/${cid}/${g}/${r}`]) continue; const l = Object.keys(loc).find(k => !p2.has(k) && f(loc[k]) === f(x)); if (l) { N[r] = l; p2.add(l); } }
  }
  return { j: renomme(j, N), al: { ...al, ...M, ...N } };
}
/** Une suppression ne compte que si rien n'a été remis au même endroit : mieux vaut garder une saisie en trop qu'en perdre une */
function valides(ts, at) { const pre = new Set(); for (const p of Object.keys(at)) for (let i = p.lastIndexOf('/'); i > 0; i = p.lastIndexOf('/', i - 1)) pre.add(p.slice(0, i)); return Object.fromEntries(Object.entries(ts).filter(([k]) => !pre.has(k))); }
/** Calcule les changements à faire ici. u : chemin → valeur (null = suppression) ; ts : dates réunies */
function reunit(j) {
  const a = atoms(sansDemo(DB.data)), b = atoms(j.data), la = valides(DB.ts, a), lb = valides(j.ts, b), u = {}, ts = { ...la }, n = { add: {}, maj: 0, del: 0 };
  for (const p of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const ia = Object.hasOwn(a, p), ib = Object.hasOwn(b, p), ta = dateDe(la, p), tb = dateDe(lb, p);
    if (ia && ib) { if (tb > ta && JSON.stringify(a[p]) !== JSON.stringify(b[p])) { u[p] = b[p]; n.maj++; } }
    else if (ib) { if (ta <= tb) { u[p] = b[p]; const g = p.split('/')[2]; n.add[g] = (n.add[g] || 0) + 1; } }
    else if (tb > ta) { u[p] = null; n.del++; }
  }
  for (const [k, t] of Object.entries(lb)) ts[k] = Math.max(ts[k] || 0, t);
  const fin = { ...a }; for (const [p, v] of Object.entries(u)) if (v == null) delete fin[p]; else fin[p] = v;
  return { u, ts: valides(ts, fin), n };
}
/** Une classe supprimée d'un côté et présente de l'autre : on demande, on ne devine pas */
async function classesSupprimees(j) {
  const now = Date.now(), L = DB.data.classes || {}, R = j.data.classes || {}, oublie = (o, c) => { for (const k of Object.keys(o)) if (k === c || k.startsWith(c + '/')) delete o[k]; };
  for (const [cid, c] of Object.entries(R)) { const p = 'classes/' + cid; if (L[cid] || !DB.ts[p]) continue;
    if (await ask(`Reprendre ${esc(c.info?.name || 'cette classe')} ?`, 'Vous aviez supprimé cette classe sur cet appareil. Elle est dans le fichier.', 'Reprendre la classe')) { oublie(DB.ts, p); for (const k of Object.keys(atoms(c, p))) j.ts[k] = now; } else { delete R[cid]; oublie(j.ts, p); } }
  for (const [cid, c] of Object.entries(L)) { const p = 'classes/' + cid, q = p + '/info/name'; if (cid.startsWith('demo') || R[cid] || !j.ts[p]) continue;
    if (j.ts[p] > (DB.ts[q] || 0) && await ask(`Supprimer ${esc(c.info?.name || 'cette classe')} ici aussi ?`, 'Cette classe a été supprimée sur l\'autre appareil. Si vous annulez, elle reste ici.', 'Supprimer la classe', true)) { j.ts = { ...j.ts, [p]: now }; await VID.delClass(cid).catch(() => { }); } else { oublie(j.ts, p); DB.ts[q] = now; } }
}
const QUOI = { students: ['élève', 'élèves'], lessons: ['leçon', 'leçons'], perfs: ['course seul', 'courses seul'], pass: ['relais', 'relais'], groups: ['composition de groupes', 'compositions de groupes'], runs: ['course comptée', 'courses comptées'], tap: ['observation de couleur', 'observations de couleur'], stops: ['arrêt', 'arrêts'], races: ['course inversée', 'courses inversées'], tour: ['tournoi', 'tournois'], inv: ['tirage au sort', 'tirages au sort'] };
function bilan(n, u) {
  const l = Object.entries(QUOI).filter(([k]) => n.add[k]).map(([k, [s, p]]) => pl(n.add[k], s, p)), reste = Object.entries(n.add).filter(([k]) => !QUOI[k] && k !== 'info').reduce((s, [, v]) => s + v, 0);
  if (reste) l.push(pl(reste, 'autre saisie', 'autres saisies')); const r = [];
  if (l.length) r.push(`Ajouté ici : ${l.join(', ')}.`); if (n.maj) r.push(`Mis à jour : ${pl(n.maj, 'saisie plus récente', 'saisies plus récentes')}.`); if (n.del) r.push(`Retiré : ${pl(n.del, 'saisie supprimée', 'saisies supprimées')} sur l'autre appareil.`);
  if (u['settings/pinH']) r.push('Le code du professeur est maintenant celui de l\'autre appareil.');
  return r.length ? r : ['Rien à ajouter : cet appareil avait déjà tout.'];
}
CH.imp = async el => {
  const f = el.files[0]; if (!f) return; let j;
  try { j = JSON.parse(await f.text()); if (j.app !== 'relaisV' || !j.data || typeof j.data !== 'object') throw 0; } catch (e) { el.value = ''; return toast('Ce fichier n\'est pas une sauvegarde de Relais vitesse. Choisissez un fichier relais-vitesse-….', { cls: 'bad', ms: 6000 }); }
  $('.modal [data-close]')?.click();
  const max = Date.now() + 6e5, avant = { data: clone(DB.data), ts: { ...DB.ts }, al: LS.get(ALIAS) };
  const ts = Object.fromEntries(Object.entries(j.ts || {}).filter(([k, t]) => k.split('/').every(bonneCle) && t > 0).map(([k, t]) => [k, Math.min(t, max)]));
  const x = rapproche({ data: sansDemo(propre(j.data)), ts }); await classesSupprimees(x.j);
  const r = reunit(x.j); LS.set(ALIAS, x.al); DB.apply(r.u, r.ts);
  const annule = () => { const inv = {}; for (const p of Object.keys(r.u)) inv[p] = p.split('/').reduce((o, k) => o?.[k], avant.data) ?? null; LS.set(ALIAS, avant.al); DB.apply(inv, avant.ts); toast('Réception annulée. Vos données sont comme avant.'); };
  modal(`<h2>Données reçues</h2><ul>${bilan(r.n, r.u).map(t => `<li>${t}</li>`).join('')}</ul><p class="small">Pour que l'autre appareil ait aussi les saisies de celui-ci, envoyez-lui un fichier en retour.</p><div class="row end">${Object.keys(r.u).length ? '<button class="btn" id="imp-no">Annuler la réception</button>' : ''}<button class="btn" id="imp-re">Envoyer en retour</button><button class="btn pri" data-close>Terminer</button></div>`, (m, close) => { $('#imp-re', m).onclick = () => { close(); A.save(); }; if ($('#imp-no', m)) $('#imp-no', m).onclick = () => { close(); annule(); }; });
};
A.exp = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([paquet()], { type: 'application/json' })); a.download = nomFichier('json'); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); marque(); toast('Fichier enregistré dans vos téléchargements.', { cls: 'ok' }); };
A.partage = async () => { const f = fichierPartage(); if (!f) return A.exp(); try { await navigator.share({ files: [f], title: 'Relais vitesse' }); marque(); } catch (e) { if (e.name !== 'AbortError') A.exp(); } };
const IMPB = (t = 'Choisir le fichier reçu') => `<label class="btn" tabindex="0">${t}<input type="file" accept=".json,.txt,application/json,text/plain" hidden data-c="imp"></label>`;
A.save = () => { const sh = !!fichierPartage(); modal(`<h2>Sauvegarde et échange</h2><p class="small muted" id="svd">${derniere()}</p>
  <div class="two"><section class="card"><h3>1. Envoyer</h3><p>Sur l'appareil qui a les saisies.</p><div class="stack">${sh ? '<button class="btn pri" data-a="partage">Envoyer vers l\'autre appareil</button><button class="btn" data-a="exp">Enregistrer le fichier</button>' : '<button class="btn pri" data-a="exp">Enregistrer le fichier</button>'}</div></section>
  <section class="card"><h3>2. Recevoir</h3><p>Sur l'autre appareil, avec le même bouton Sauvegarde.</p><div class="stack">${IMPB()}</div></section></div>
  <p class="small"><b>Rien n'est perdu :</b> les deux appareils se complètent. Si une même saisie diffère, la plus récente est gardée.</p><p class="small muted">Le fichier contient des prénoms et des notes. Passez par AirDrop, une clé USB ou votre espace personnel, jamais par un dossier public. Les vidéos restent sur l'appareil qui a filmé.</p><div class="row end"><button class="btn" data-close>Fermer</button></div>`, null, true); };
