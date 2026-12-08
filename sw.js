/* Recebe os avisos (mesmo com o app fechado), abre o app ao tocar e guarda os arquivos do app
   para ele abrir mesmo quando a internet da igreja cai. Os dados das crianças NÃO ficam aqui:
   quem guarda e apaga a cópia dos dados é o Firebase (cloud.js). */
const CACHE = 'verbo-app-v3';
const SHELL = ['./', 'mascote.png', 'index.html', 'gestao.html', 'visitante.html', 'styles.css', 'app.js', 'cloud.js', 'firebase-config.js', 'theme.js', 'qrcode.js', 'qrdecode.js', 'manifest.webmanifest', 'icon-192.png', 'favicon.svg', 'hero-criancas.jpg'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));

// Biblioteca do Firebase e fontes têm o número da versão no endereço: podem vir direto do aparelho
const fixed = u => (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) || u.hostname === 'fonts.gstatic.com' || u.hostname === 'fonts.googleapis.com';

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (fixed(u)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; })));
    return;
  }
  if (u.origin !== self.location.origin) return;
  // arquivos do app: sempre a versão mais nova da internet; sem internet, a última guardada
  e.respondWith(fetch(req).then(r => {
    if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Verbo Crianças', { body: d.body || '', icon: 'icon-192.png', badge: 'badge-96.png', vibrate: [120, 60, 120], lang: 'pt-BR', tag: 'verbo-aviso', renotify: true, data: { url: d.url || './' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.length ? l[0].focus() : self.clients.openWindow(url)));
});
