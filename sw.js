// Service worker: guarda o app inteiro no aparelho para funcionar offline.
// Ao publicar uma nova versão, aumente CACHE para forçar a atualização.
const CACHE = 'assistente-v1.3.1';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/app.js',
  './js/engine.js',
  './js/kb.js',
  './js/personas.js',
  './js/character.js',
  './js/imageproc.js',
  './js/audio.js',
  './js/speech.js',
  './js/storage.js',
  './js/reminders.js',
  './js/platform.js',
  './js/game/items.js',
  './js/game/state.js',
  './js/game/accessories.js',
  './js/game/card.js',
  './js/game/games.js',
  './js/game/world.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/apple-touch-icon.png?v=2',
  './icons/icon-maskable-512.png',
];

// Baixa direto da rede (ignora o cache HTTP) para não guardar arquivos velhos.
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(ASSETS.map(async (u) => {
      const res = await fetch(new Request(u, { cache: 'reload' }));
      if (!res.ok) throw new Error('Falha ao baixar ' + u);
      await c.put(u, await clean(res));
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('assistente-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// O Safari recusa respostas "redirecionadas" em navegação offline: guardamos uma cópia limpa.
async function clean(res) {
  if (!res.redirected) return res;
  const body = await res.blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

// Cache primeiro (rápido e offline). Só arquivos do próprio app; nada externo.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Qualquer abertura de página dentro do app (com ?parâmetros, #, index.html...) recebe a tela do app.
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cached = await caches.match('./index.html', { cacheName: CACHE }) || await caches.match('./');
      if (cached) return cached;
      try { return await fetch(req); } catch { return new Response('<h1>Sem internet</h1><p>Abra o app uma vez com internet para ativar o modo offline.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } }); }
    })());
    return;
  }

  e.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') {
        const copy = await clean(res.clone());
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    } catch {
      return Response.error();
    }
  })());
});
