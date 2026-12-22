const CACHE_NAME = 'keep-shell-v2-4';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/variables.css',
  './css/reset.css',
  './css/layout.css',
  './css/components.css',
  './css/responsive.css',
  './js/app.js',
  './js/core/config.js',
  './js/core/eventBus.js',
  './js/core/errorHandler.js',
  './js/core/dependencyContainer.js',
  './js/models/Memory.js',
  './js/models/Attachment.js',
  './js/adapters/indexedDBAdapter.js',
  './js/adapters/localSearchAdapter.js',
  './js/adapters/localMediaAdapter.js',
  './js/adapters/documentScannerAdapter.js',
  './js/adapters/cloudSyncStubAdapter.js',
  './js/services/localizationService.js',
  './js/services/memoryService.js',
  './js/services/importService.js',
  './js/services/backupService.js',
  './js/services/searchService.js',
  './js/services/syncService.js',
  './js/services/aiService.js',
  './js/features/memories/memoriesView.js',
  './js/features/capture/captureSheet.js',
  './js/features/search/searchBar.js',
  './js/features/settings/settingsSheet.js',
  './js/utils/dom.js',
  './locales/fr.json',
  './locales/en.json',
  './locales/it.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).catch(() => caches.match('./index.html'));
    })
  );
});
