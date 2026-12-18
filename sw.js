// ===== Pre$u · service worker =====
// Guarda la app en el móvil para que abra sin internet.
// - La página (index.html): primero intenta la versión nueva de internet; si no hay conexión, usa la guardada.
// - Iconos y manifest: se usan los guardados.
// Cuando subas una versión nueva a GitHub, cambia VERSION (ej: 'presu-v2') para renovar lo guardado.
const PREFIJO = 'presu:' + self.registration.scope + ':';
const VERSION = PREFIJO + 'ux-interacciones-v5';
const ARCHIVOS = ['./', 'index.html', 'manifest.webmanifest',
  'iconos/apple-touch-icon.png', 'iconos/icon-192.png', 'iconos/icon-512.png', 'iconos/icon-maskable-512.png',
  'img/ejemplo-automatizacion.jpg', 'assets/vendor/motion-mini.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(claves => Promise.all(claves.filter(k => k.startsWith(PREFIJO) && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req)
      .then(r => {
        // Solo se guarda si es la página buena (no una de error de GitHub ni la de un Wi-Fi con portal)
        if (r.ok && r.type === 'basic' && !r.redirected) { const copia = r.clone(); caches.open(VERSION).then(c => c.put('index.html', copia)); }
        return r;
      })
      .catch(() => caches.open(VERSION).then(c => c.match('index.html').then(r => r || c.match('./')))));
    return;
  }
  e.respondWith(caches.open(VERSION).then(c => c.match(req)).then(r => r || fetch(req)));
});
