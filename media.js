'use strict';
/* CHRONO, SIFFLET, CAMÉRA, VIDÉOS (gardées sur l'appareil dans IndexedDB) */
let actx = null, wake = null;
function audioOn() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch (e) { } }
function beep(f = 700, d = .14) { if (!actx) return; const o = actx.createOscillator(), g = actx.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.value = .25; o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + d); }
function whistle(d = .55) { // sifflet à roulette : porteuse 2,6 kHz modulée
  if (!actx) return; const t = actx.currentTime, g = actx.createGain(), l = actx.createOscillator(), lg = actx.createGain(); l.frequency.value = 38; lg.gain.value = 170; l.connect(lg);
  for (const f of [2550, 2750]) { const o = actx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; lg.connect(o.frequency); o.connect(g); o.start(t); o.stop(t + d); }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.6, t + .02); g.gain.setValueAtTime(.6, t + d - .06); g.gain.linearRampToValueAtTime(0, t + d); g.connect(actx.destination); l.start(t); l.stop(t + d);
}
const awake = async on => { try { if (on) wake = await navigator.wakeLock?.request('screen'); else { wake?.release(); wake = null; } } catch (e) { } };
/** Compte à rebours vocalisé par 2 bips, sifflet au départ, sifflet à la fin */
function runClock(sec, { pre = true, onTick, onGo, onEnd }) {
  let raf = 0, to = [], t0 = 0, dead = false; audioOn();
  const go = () => { if (dead) return; whistle(.35); t0 = performance.now(); onGo?.(); const f = () => { if (dead) return; const e = (performance.now() - t0) / 1000; if (e >= sec) { onTick(sec, true); return; } onTick(e, false); raf = requestAnimationFrame(f); }; f(); to.push(setTimeout(() => { if (!dead) { whistle(.9); onTick(sec, true); onEnd?.(); } }, sec * 1000)); };
  if (pre) { onTick(null, false, 'À vos marques'); beep(600); to.push(setTimeout(() => { onTick(null, false, 'Prêts'); beep(600); }, 1100), setTimeout(go, 2200 + Math.random() * 500)); } else go();
  return () => { dead = true; cancelAnimationFrame(raf); to.forEach(clearTimeout); };
}
function full(title, html) {
  const m = document.createElement('div'); m.className = 'full'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', title);
  m.innerHTML = `<div class="hd"><b>${title}</b><button class="btn" data-x>Fermer</button></div>${html}`; document.body.append(m); return m;
}
function openChrono({ sec, title, pre = true, hint, done }) {
  const m = full(title, `<div class="clk"><div class="t" id="ck-t">${fr(sec)}</div><div class="m" id="ck-m">${hint}</div></div><div class="row nw"><button class="btn big grow go" id="ck-go">${pre ? 'Donner le départ' : 'Il passe la ligne'}</button></div>`);
  let stop = null; const T = $('#ck-t', m), M = $('#ck-m', m), B = $('#ck-go', m); audioOn(); awake(true);
  const close = () => { stop?.(); awake(false); m.remove(); };
  $('[data-x]', m).onclick = close;
  const idle = () => { stop?.(); stop = null; T.textContent = fr(sec); M.textContent = hint; B.textContent = pre ? 'Donner le départ' : 'Il passe la ligne'; B.className = 'btn big grow go'; B.onclick = start; };
  const start = () => { B.textContent = 'Annuler ce départ'; B.className = 'btn big grow'; B.onclick = idle;
    stop = runClock(sec, { pre, onTick: (e, end, msg) => { if (msg) { T.textContent = '…'; M.textContent = msg; return; } T.textContent = (sec - e).toFixed(1).replace('.', ','); M.textContent = end ? 'Stop ! Quel est le dernier plot atteint ?' : 'Courez !'; }, onEnd: () => { B.textContent = 'Noter le plot'; B.className = 'btn big grow pri'; B.onclick = () => { close(); done?.(); }; if (!$('#ck-re', m)) B.insertAdjacentHTML('afterend', '<button class="btn big" id="ck-re">Refaire</button>'); $('#ck-re', m).onclick = () => { $('#ck-re', m).remove(); idle(); }; } }); };
  B.onclick = start; B.focus();
}

/* ---------- Vidéos ---------- */
const VID = {
  db: null,
  open() { return this.db || (this.db = new Promise((ok, no) => { const r = indexedDB.open('relaisV', 1); r.onupgradeneeded = () => r.result.createObjectStore('v', { keyPath: 'id' }).createIndex('cid', 'cid'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); })); },
  async tx(mode, f) { const db = await this.open(); return new Promise((ok, no) => { const t = db.transaction('v', mode), q = f(t.objectStore('v')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error || new Error('Mémoire pleine')); }); },
  put(v) { navigator.storage?.persist?.().catch(() => { }); return this.tx('readwrite', s => s.put(v)); },
  get(id) { return this.tx('readonly', s => s.get(id)); }, del(id) { return this.tx('readwrite', s => s.delete(id)); },
  async of(cid, f = () => true) { try { const a = await this.tx('readonly', s => s.index('cid').getAll(cid)); return a.filter(f).sort((x, y) => y.at - x.at); } catch (e) { return []; } },
  async all() { try { return await this.tx('readonly', s => s.getAll()); } catch (e) { return []; } },
  async delClass(cid) { for (const v of await this.of(cid)) await this.del(v.id); },
};
/** Lecteur : ralenti, image par image, curseur */
function player(m, blob, controls) {
  const url = URL.createObjectURL(blob);
  const v = document.createElement('video'); v.src = url; v.playsInline = true; v.muted = false; v.preload = 'auto';
  const bar = document.createElement('div'); bar.className = 'stack';
  bar.innerHTML = `<input type="range" min="0" max="1000" value="0" aria-label="Position dans la vidéo"><div class="row"><button class="btn" data-p>Lecture</button><button class="btn" data-f="-1" aria-label="Image précédente">‹ image</button><button class="btn" data-f="1" aria-label="Image suivante">image ›</button><span class="grow"></span>${[[.25, '¼'], [.5, '½'], [1, '1×']].map(([r, l]) => `<button class="btn ${r === .5 ? 'on' : ''}" data-r="${r}" aria-label="Vitesse ${l}">${l}</button>`).join('')}</div>${controls}`;
  m.append(v, bar); const R = $('input', bar), PB = $('[data-p]', bar); let dur = 0, fix = true;
  v.onloadedmetadata = () => { if (!isFinite(v.duration)) v.currentTime = 1e7; else { dur = v.duration; fix = false; v.playbackRate = .5; } };
  v.ondurationchange = v.ontimeupdate = () => { if (fix && isFinite(v.duration) && v.duration > 0) { fix = false; dur = v.duration; v.currentTime = 0; v.playbackRate = .5; } if (dur && !fix) R.value = v.currentTime / dur * 1000; };
  v.onplay = v.onpause = () => { PB.textContent = v.paused ? 'Lecture' : 'Pause'; };
  PB.onclick = v.onclick = () => { if (v.paused) { if (v.ended || v.currentTime >= dur - .05) v.currentTime = 0; v.play().catch(() => { }); } else v.pause(); };
  R.oninput = () => { v.pause(); v.currentTime = R.value / 1000 * dur; };
  $$('[data-f]', bar).forEach(b => b.onclick = () => { v.pause(); v.currentTime = Math.max(0, Math.min(dur, v.currentTime + b.dataset.f / 30)); });
  $$('[data-r]', bar).forEach(b => b.onclick = () => { v.playbackRate = +b.dataset.r; $$('[data-r]', bar).forEach(x => x.classList.toggle('on', x === b)); });
  return { bar, free() { v.pause(); URL.revokeObjectURL(url); v.remove(); bar.remove(); } };
}
const FILM = 10; // durée maximale d'un film, en secondes
/** Durée d'une vidéo choisie sur l'appareil ; null si elle est illisible */
const duree = f => new Promise(ok => {
  const v = document.createElement('video'), u = URL.createObjectURL(f); let t = 0;
  const fin = x => { clearTimeout(t); v.onerror = v.ondurationchange = null; URL.revokeObjectURL(u); ok(x); }, lu = () => { if (isFinite(v.duration) && v.duration > 0) fin(v.duration); };
  t = setTimeout(() => fin(null), 8000); v.preload = 'metadata'; v.muted = true; v.onloadedmetadata = () => { if (isFinite(v.duration)) lu(); else v.currentTime = 1e7; }; v.ondurationchange = lu; v.onerror = () => fin(null); v.src = u;
});
/** Filmer (10 s au plus), revoir, puis supprimer ou valider. meta = { cid, lid, gid, d, r } */
function openCamera({ title, sec, meta, saved }) {
  const m = full(title, ''); let st = null, rec = null, stop = null, face = 'environment', pl = null, lim = 0, chrono = false, gone = false; const sif = sec <= FILM;
  const kill = () => { stop?.(); stop = null; clearTimeout(lim); if (rec?.state === 'recording') { rec.onstop = null; rec.stop(); } st?.getTracks().forEach(t => t.stop()); st = null; };
  const close = () => { gone = true; kill(); pl?.free(); awake(false); m.remove(); }; $('[data-x]', m).onclick = close; awake(true); audioOn();
  const clear = () => { pl?.free(); pl = null; $$(':scope>:not(.hd)', m).forEach(x => x.remove()); };
  const fallback = msg => { clear(); m.insertAdjacentHTML('beforeend', `<div class="clk"><p class="m">${msg}</p><p>Vous pouvez filmer avec l'appareil photo de la tablette ou choisir une vidéo, de ${FILM} secondes au plus.</p><label class="btn big pri">Filmer ou choisir<input type="file" accept="video/*" capture="environment" hidden></label></div>`); $('input', m).onchange = async e => { const f = e.target.files[0]; if (!f) return; const d = await duree(f); e.target.value = ''; if (gone) return; if (d == null) return toast('Cette vidéo ne se lit pas ici. Essaie avec une autre.', { cls: 'bad', ms: 6000 }); if (d > FILM + .3) return toast(`Cette vidéo dure ${fr(d, 0)} s, le maximum est de ${FILM} s. Refilme plus court, ou coupe-la dans tes photos.`, { cls: 'bad', ms: 8000 }); review(f); }; };
  async function live() {
    clear(); kill(); if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return fallback('La caméra n\'est pas disponible directement dans cette page.');
    const video = { facingMode: face, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } };
    try { try { st = await navigator.mediaDevices.getUserMedia({ video, audio: true }); } catch (e) { st = await navigator.mediaDevices.getUserMedia({ video }); } } catch (e) { if (!gone) fallback('La caméra est refusée ou indisponible sur cet appareil.'); return; }
    if (gone) { kill(); return; }
    m.insertAdjacentHTML('beforeend', `<video autoplay muted playsinline></video><div class="q"><span id="cm-s">Tiens la tablette de profil, à hauteur des lattes.</span><button class="btn" id="cm-f">Changer de caméra</button></div><div class="row">${sif ? `<button class="btn ${chrono ? 'on' : ''}" id="cm-c" aria-pressed="${chrono}">Sifflet ${sec} s : ${chrono ? 'oui' : 'non'}</button>` : ''}<button class="btn big grow del" id="cm-r">Filmer, ${FILM} s au plus</button></div>`);
    $('video', m).srcObject = st; $('#cm-f', m).onclick = () => { face = face === 'user' ? 'environment' : 'user'; live(); };
    const C = $('#cm-c', m); if (C) C.onclick = () => { chrono = !chrono; C.classList.toggle('on', chrono); C.setAttribute('aria-pressed', chrono); C.textContent = `Sifflet ${sec} s : ${chrono ? 'oui' : 'non'}`; };
    $('#cm-r', m).onclick = start;
  }
  function start() {
    const type = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)); const parts = []; let auto = false;
    try { rec = new MediaRecorder(st, { ...(type && { mimeType: type }), videoBitsPerSecond: 3e6 }); } catch (e) { return fallback('Cet appareil ne sait pas enregistrer dans la page.'); }
    rec.ondataavailable = e => e.data.size && parts.push(e.data);
    rec.onstop = () => { const b = new Blob(parts, { type: (rec.mimeType || type || 'video/webm').split(';')[0] }); if (!auto) stop?.(); stop = null; clearTimeout(lim); st?.getTracks().forEach(t => t.stop()); st = null; b.size ? review(b) : fallback('La vidéo est vide. Réessaie.'); };
    const S = $('#cm-s', m), B = $('#cm-r', m), fin = () => rec?.state === 'recording' && rec.stop(); $$('#cm-f,#cm-c', m).forEach(x => { x.disabled = true; }); B.textContent = 'Arrêter'; S.className = 'recd'; S.textContent = 'Prépare-toi';
    // le film démarre au coup de sifflet du départ et s'arrête seul, au plus tard à 10 s
    const go = () => { const t0 = Date.now(); rec.start(500); lim = setTimeout(() => { auto = true; fin(); }, FILM * 1000 - 80); B.onclick = fin; if (chrono) return; S.textContent = `Encore ${FILM} s`; const iv = setInterval(() => { if (rec?.state !== 'recording') return clearInterval(iv); S.textContent = `Encore ${Math.max(0, Math.ceil(FILM - (Date.now() - t0) / 1000))} s`; }, 200); };
    if (chrono) { B.onclick = live; stop = runClock(sec, { pre: true, onGo: go, onTick: (e, end, msg) => { S.textContent = msg || (end ? 'Stop ! Dernier plot ?' : fr(sec - e) + ' s'); } }); } else go();
  }
  function review(blob) {
    clear(); pl = player(m, blob, '<div class="row nw"><button class="btn big del grow" data-no>Supprimer</button><button class="btn big go grow" data-yes>Valider</button></div>');
    $('[data-no]', pl.bar).onclick = () => { toast('Vidéo supprimée.'); live(); };
    $('[data-yes]', pl.bar).onclick = async ev => { ev.target.disabled = true; const v = { id: 'v' + uid(), ...meta, at: Date.now(), blob }; try { await VID.put(v); close(); toast('Vidéo gardée sur la fiche des deux élèves.', { cls: 'ok' }); saved?.(v.id); place().then(p => { if (p.libre != null && p.libre < 50 * MOV) toast('Il reste peu de place pour les vidéos sur cet appareil. Le professeur peut en supprimer dans Réglages.', { cls: 'bad', ms: 8000 }); }).catch(() => { }); } catch (e) { ev.target.disabled = false; toast('La vidéo n\'a pas pu être gardée : mémoire pleine ou navigation privée. Supprimez d\'anciennes vidéos.', { cls: 'bad', ms: 7000 }); } };
  }
  live();
}
/** Résultat du passage filmé : écart à la cible, écrit dans la couleur du contrat (choix de Louis, 2 janvier 2027). t = écrit en grand, k = contrat, d = la même chose en mots */
const signe = e => (e < 0 ? '−' : '+') + Math.abs(e);
function vidRes(v, all = passesOf(v.cid)) {
  const p = all.find(x => x.vid === v.id); if (!p) return { t: '', k: 0, d: Object.values(D).some(d => d?.vid === v.id) ? 'Résultat à noter dans le relais' : 'Résultat non noté' };
  const c = pCible(v.cid, p), e = p.n != null && c != null ? p.n - c : null;
  return { k: p.stage, no: !p.ok, t: e != null ? signe(e) : p.n != null ? 'plot ' + p.n : p.ok ? 'Réussi' : 'Manqué', s: !p.ok && p.n != null ? 'manqué' : '', d: `${p.stage ? `Contrat ${CT[p.stage].n}` : 'Zone libre'}, ${p.ok ? 'réussi' : 'manqué'}${p.n != null ? `, plot ${p.n}` : ''}${c != null ? `, cible ${c}` : ''}` };
}
const vidChip = r => r.t ? `<span class="vr v${r.k}">${r.t}${r.s ? `<small>${r.s}</small>` : ''}</span>` : '';
/** Efface des vidéos de cet appareil. Au kiosque, il faut le code du professeur */
async function delVid(ids) {
  const n = ids.length, un = n === 1; if (!n) return false;
  if (!await (S.k ? askPin(un ? 'Il faut le code pour supprimer cette vidéo.' : 'Il faut le code pour supprimer ces vidéos.') : ask(un ? 'Supprimer cette vidéo ?' : `Supprimer ${n} vidéos ?`, `${un ? 'Elle sera effacée' : 'Elles seront effacées'} de cet appareil, sans retour possible. Le résultat du passage reste.`, 'Supprimer', true))) return false;
  try { for (const id of ids) { await VID.del(id); VSEL.delete(id); for (const d of Object.values(D)) if (d?.vid === id) delete d.vid; } } catch (e) { toast('La vidéo n\'a pas pu être supprimée. Réessayez.', { cls: 'bad' }); render(); return false; }
  keepD(); render(); toast(un ? 'Vidéo supprimée.' : `${n} vidéos supprimées.`); return true;
}
const MO = 1e6, MOV = 4; // un film de 10 s pèse environ 4 Mo (3 Mbit/s)
/** Place des vidéos sur l'appareil, d'après le navigateur : { n, mo, libre } en Mo ; libre est null s'il ne le dit pas */
async function place() {
  const a = await VID.all(), e = await navigator.storage?.estimate?.().catch(() => null);
  return { n: a.length, mo: sum(a.map(v => v.blob?.size || 0)) / MO, libre: e?.quota ? Math.max(0, e.quota - (e.usage || 0)) / MO : null };
}
const poids = mo => mo >= 1000 ? `${fr(mo / 1000)} Go` : `${fr(mo, 0)} Mo`;
const placeT = p => `<b>${p.n ? `${pl(p.n, 'vidéo')}, ${poids(p.mo)}` : 'Aucune vidéo'}</b> sur cet appareil.${p.libre == null ? '' : p.libre < 50 * MOV ? ` Il reste peu de place, environ ${pl(Math.floor(p.libre / MOV), 'vidéo')} : supprimez-en.` : ` Le navigateur peut encore en garder ${p.libre / MOV > 2000 ? 'plusieurs milliers' : `environ ${fr(Math.floor(p.libre / MOV / 10) * 10, 0)}`}.`}`;
const VSEL = new Set(); // vidéos choisies dans la page Vidéos
async function openVideo(id) {
  const v = await VID.get(id).catch(() => null); if (!v) return toast('Cette vidéo n\'est pas sur cet appareil.');
  const r = vidRes(v), m = full(`${nm(v.cid, v.d)} → ${nm(v.cid, v.r)}`, ''), pl = player(m, v.blob, `${S.k ? '<p>À quel moment le receveur est-il parti ? Le « Hop ! » est-il dit entre les lattes ? Le receveur regarde-t-il devant ?</p>' : ''}<div class="row"><span class="grow small">${r.d}</span><button class="btn del" data-no>Supprimer cette vidéo</button></div>`);
  $('.hd b', m).insertAdjacentHTML('afterend', vidChip(r));
  const close = () => { pl.free(); m.remove(); }; $('[data-x]', m).onclick = close;
  $('[data-no]', m).onclick = async () => { if (await delVid([id])) close(); };
}
/** Remplit une zone <div data-vids> après l'affichage : data-sid (un élève), data-gid (un groupe) ou data-all (page Vidéos, à cocher) */
let vidUrls = [], vidN = 0;
async function fillVids() {
  const moi = ++vidN, els = $$('[data-vids]'), U = []; if (!els.length) { vidUrls.forEach(u => URL.revokeObjectURL(u)); vidUrls = []; return; }
  const num = v => CL(v.cid).lessons?.[v.lid]?.num ?? -1;
  for (const el of els) {
    const { cid, sid, gid, lid, all, par } = el.dataset, max = +el.dataset.max || 6, ids = gid ? gMembers(groupsOf(cid, lid).find(g => g.id === gid) || { pairs: [], judges: [] }) : null, PS = {};
    const L = all ? (await VID.all()).filter(v => (!cid || v.cid === cid) && (!lid || v.lid === lid) && (!sid || v.d === sid || v.r === sid)).sort((x, y) => (par ? num(y) - num(x) : 0) || y.at - x.at) : await VID.of(cid, v => sid ? v.d === sid || v.r === sid : ids.includes(v.d) || ids.includes(v.r));
    if (moi !== vidN || !el.isConnected) { U.forEach(u => URL.revokeObjectURL(u)); return; }
    let der; el.innerHTML = L.length ? L.slice(0, max).map(v => { const l = CL(v.cid).lessons?.[v.lid], tete = par && der !== v.lid ? `<h2 class="vlec">${l ? `${lessonT(l)} <span class="small muted">${dateFr(l.date)}</span>` : 'Leçon supprimée'} <span class="pill">${pl(L.filter(x => x.lid === v.lid).length, 'vidéo')}</span></h2>` : ''; der = v.lid; const r = vidRes(v, PS[v.cid] = PS[v.cid] || passesOf(v.cid)), q = `${nm(v.cid, v.d)} → ${nm(v.cid, v.r)}`, on = VSEL.has(v.id); return `${tete}<div class="vid ${all && on ? 'sel' : ''}"><button data-a="vid" data-id="${v.id}" aria-label="Revoir ${q}. ${r.d}"><video muted playsinline preload="metadata" src="${U[U.push(URL.createObjectURL(v.blob)) - 1]}#t=0.1"></video>${vidChip(r)}</button><div class="small"><b>${q}</b><span>${r.d}</span><span class="muted">${all ? `${esc(CL(v.cid).info?.name || 'Classe supprimée')} · ` : ''}${new Date(v.at).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>${all ? `<label class="vck"><input type="checkbox" data-c="vsel" data-id="${v.id}" ${on ? 'checked' : ''}>Choisir</label>` : `<button class="btn sm" data-a="vidDel" data-id="${v.id}" aria-label="Supprimer la vidéo ${q}">Supprimer</button>`}</div></div>`; }).join('') + (L.length > max ? `<button class="btn" style="grid-column:1/-1" data-a="vidMore">Voir plus de vidéos (${L.length - max})</button>` : '') : `<div class="empty" style="grid-column:1/-1">${all && (lid || sid) ? 'Aucune vidéo ici, sur cet appareil.' : 'Aucune vidéo validée sur cet appareil.'}</div>`;
    if (all) { vidL = L.map(v => v.id); for (const id of [...VSEL]) if (!vidL.includes(id)) VSEL.delete(id); vselBar(); }
  }
  vidUrls.forEach(u => URL.revokeObjectURL(u)); vidUrls = U;
}
let vidL = [];
/** Barre de la page Vidéos : combien sont choisies */
function vselBar() {
  const n = VSEL.size, b = $('#vdel'), t = $('#vall'); if (!b) return; b.disabled = !n; b.textContent = n ? `Supprimer ${pl(n, 'vidéo')}` : 'Supprimer';
  t.disabled = !vidL.length; t.textContent = n && n === vidL.length ? 'Ne rien choisir' : `Tout choisir${vidL.length ? ` (${vidL.length})` : ''}`;
}
