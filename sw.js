/* ============================================================
   AIDEA — Service Worker  |  Acompanhamento de Obra
   Versão: 1.0  |  Estratégia: Cache-first com fallback online
   ============================================================ */

const CACHE_NAME = 'aidea-obra-v1';

const STATIC_ASSETS = [
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
];

/* ---- INSTALL: pré-cache dos assets estáticos ---- */
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

/* ---- ACTIVATE: limpar caches antigos ---- */
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

/* ---- FETCH: cache-first para assets locais, network para fontes/externo ---- */
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Fontes Google e outros recursos externos: network-first
  if (!url.origin.includes(self.location.origin)) {
    event.respondWith(
      fetch(event.request).catch(() =>
        caches.match(event.request)
      )
    );
    return;
  }

  // Assets locais: cache-first
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        // Cachear respostas bem-sucedidas
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        // Fallback para o index.html se offline
        return caches.match('./index.html');
      });
    })
  );
});
