/* Hors ligne : réseau d'abord, copie locale si le stade n'a pas de réseau. */
const C = 'relaisV-29', F = ['./', 'index.html', 'style.css', 'core.js', 'sync.js', 'direct.js', 'vendor/firebase-app-compat.js', 'vendor/firebase-auth-compat.js', 'vendor/firebase-database-compat.js', 'vendor/qrcode.js', 'media.js', 'contenu.js', 'sauve.js', 'lecon.js', 'rencontres.js', 'inverse.js', 'groupes.js', 'lecon1.js', 'ui.js', 'eleves.js', 'images/qr-eleves.svg', 'video/eleves.webp', 'video/lecon1-relais.webp', 'video/lecon1-depart-arrete.webp', 'video/lecon1-depart-lance.webp', 'docs/lecon-1.pdf', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'fonts/inter.woff2', 'images/zone-libre.webp', 'images/zone-retrecie.webp', 'images/zone-signalee.webp', 'images/zone-regulee.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(x => new Request(x, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('relaisV-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || e.request.headers.has('range')) return;
  e.respondWith((async () => {
    const c = await caches.open(C), hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.status === 200) c.put(e.request, r.clone()); return r; });
    if (!hit) return net; net.catch(() => { });
    return Promise.race([net, new Promise(r => setTimeout(r, 2500, hit))]).catch(() => hit);
  })());
});
