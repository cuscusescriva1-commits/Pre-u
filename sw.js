// Pre$u: arranque inmediato desde una versión completa de la app.
// El HTML y sus recursos se actualizan juntos al instalar un nuevo SW.
// No toca localStorage, no sincroniza datos y nunca recarga una pantalla abierta.
const SCOPE = new URL(self.registration.scope);
const PREFIJO = 'presu:' + SCOPE.href + ':';
const VERSION = PREFIJO + 'motion-mint-turbo-v10';
const absoluta = ruta => new URL(ruta, SCOPE).href;
const SHELL = absoluta('index.html');
const ARCHIVOS = ['index.html','manifest.webmanifest','iconos/apple-touch-icon.png',
  'iconos/icon-192.png','iconos/icon-512.png','iconos/icon-maskable-512.png',
  'img/ejemplo-automatizacion.jpg','assets/vendor/motion-mini.js'].map(absoluta);
const ESTATICOS = new Set(ARCHIVOS);
const htmlValido = r => !!r && r.ok && r.type==='basic' && !r.redirected &&
  (r.headers.get('content-type')||'').toLowerCase().includes('text/html');

self.addEventListener('install', e => {
  e.waitUntil((async()=>{
    const cache=await caches.open(VERSION);
    // Una sola copia del HTML; saltar la caché HTTP antigua al precargar una versión nueva.
    await cache.addAll(ARCHIVOS.map(url=>new Request(url,{cache:'reload'})));
    if(!htmlValido(await cache.match(SHELL)))throw Error('Pre$u: HTML de instalación no válido');
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async()=>{
    const claves=await caches.keys();
    await Promise.all(claves.filter(k=>k.startsWith(PREFIJO)&&k!==VERSION).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

async function abrirApp(req){
  // Las visitas normales no esperan a la red, ni siquiera si hay cobertura pero va mal.
  let cache;
  try{
    cache=await caches.open(VERSION);
    const guardada=await cache.match(SHELL);
    if(htmlValido(guardada))return guardada;
  }catch(_){}
  // Reparación si se ha vaciado la caché de recursos. La URL original conserva sus parámetros.
  try{
    const r=await fetch(req);
    if(htmlValido(r)&&cache){try{await cache.put(SHELL,r.clone());}catch(_){}}
    return r;
  }catch(_){
    return new Response('<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Pre$u · Sin conexión</title><body style="font:17px system-ui;padding:24px"><h1>Pre$u</h1><p>No se ha podido abrir la copia sin conexión. Conéctate a internet y vuelve a abrir la aplicación.</p></body></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
  }
}

async function recurso(req){
  let cache;
  try{
    cache=await caches.open(VERSION);
    const guardado=await cache.match(req);
    if(guardado)return guardado;
  }catch(_){}
  const r=await fetch(req);
  if(cache&&r.ok&&r.type==='basic'&&!r.redirected){try{await cache.put(req,r.clone());}catch(_){}}
  return r;
}

self.addEventListener('fetch', e => {
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==SCOPE.origin)return;
  // No interceptar otras páginas del repositorio ni recursos de terceros.
  if(req.mode==='navigate'&&(url.pathname===SCOPE.pathname||url.pathname===new URL(SHELL).pathname)){
    e.respondWith(abrirApp(req));return;
  }
  if(ESTATICOS.has(url.href)&&url.href!==SHELL)e.respondWith(recurso(req));
});
