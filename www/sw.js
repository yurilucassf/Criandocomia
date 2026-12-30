const CACHE_NAME = 'gingaswipe-v8';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './styles/main.css',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './vendor/three.module.min.js',
  './js/main.js',
  './js/native-bridge.js',
  './js/storage.js',
  './js/audio.js',
  './js/player-model.js',
  './js/pitch3d.js',
  './js/peneira-career.js',
  './js/season-engine.js',
  './js/career-etapa3.js',
  './js/world-career.js',
  './js/lifestyle-3d.js',
  './js/story-chapters.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
