const CACHE_NAME = 'lulu-mundo-selvagem-v14';

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './src/main.js',
  './src/engine.js',
  './src/sprites.js',
  './src/levels.js',
  './src/story.js',
  './src/characters.js',
  './src/cards.js',
  './src/audio.js',
  './assets/world-banner.jpg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/characters/lulu.jpg',
  './assets/characters/lulu-gato-selvagem.jpg',
  './assets/characters/lala.jpg',
  './assets/characters/mackenzie.jpg',
  './assets/characters/baco.jpg',
  './assets/cards/lulu-gato-selvagem.jpg',
  './assets/cards/lala-grito-supersonico.jpg',
  './assets/cards/mackenzie-saltitante.jpg',
  './assets/cards/baco-magico.jpg',
  './assets/cards/dupla-felina.jpg',
  './assets/cards/dupla-do-barulho.jpg',
  './assets/cards/uniao-faz-a-forca.jpg',
  './assets/cards/explorador-iniciante.jpg',
  './assets/cards/festa-dos-morangos.jpg',
  './assets/cards/guardiao-da-luz.jpg',
  './assets/cards/explorador-terras.jpg',
  './assets/cards/mestre-arco-iris.jpg',
  './assets/sprites/lulu.png',
  './assets/sprites/lulu-body.png',
  './assets/sprites/lulu-leg-back.png',
  './assets/sprites/lulu-leg-front.png',
  './assets/sprites/lulu-wild.png',
  './assets/sprites/lulu-wild-body.png',
  './assets/sprites/lulu-wild-leg-back.png',
  './assets/sprites/lulu-wild-leg-front.png',
  './assets/sprites/lala.png',
  './assets/sprites/lala-body.png',
  './assets/sprites/lala-leg-back.png',
  './assets/sprites/lala-leg-front.png',
  './assets/sprites/mackenzie.png',
  './assets/sprites/mackenzie-body.png',
  './assets/sprites/mackenzie-leg-back.png',
  './assets/sprites/mackenzie-leg-front.png',
  './assets/sprites/baco.png',
  './assets/sprites/baco-body.png',
  './assets/sprites/baco-leg-back.png',
  './assets/sprites/baco-leg-front.png',
  './assets/backgrounds/bg-forest.jpg',
  './assets/backgrounds/bg-crystal.jpg',
  './assets/backgrounds/bg-canopy.jpg',
  './assets/backgrounds/bg-temple.jpg',
  './assets/backgrounds/bg-beach.jpg',
  './assets/backgrounds/bg-snow.jpg',
  './assets/backgrounds/bg-mushroom.jpg',
  './assets/backgrounds/bg-rainbow.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
