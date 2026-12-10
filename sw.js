/* دليل التمريض — service worker: cache-first, network fallback */
const CACHE = 'nursing-shell-v83';
const SHELL = ['./',
  './index.html',
  './abbr-labs.js',
  './ecg-xray.js',
  './atlas.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './img/xr/c_normal.jpg',
  './img/xr/c_lat.jpg',
  './img/xr/c_cons.jpg',
  './img/xr/c_eff.jpg',
  './img/xr/c_ptx.jpg',
  './img/xr/c_ett.jpg',
  './img/xr/c_ngtube.jpg',
  './img/xr/c_stone.jpg',
  './img/xr/c_cvc.jpg',
  './img/xr/c_pace.jpg',
  './img/xr/c_rib.jpg',
  './img/xr/c_fx.jpg',
  './img/xr/c_free.jpg',
  './img/xr/c_gas.jpg',
  './img/xr/c_dens.jpg',
  './img/xr/c_cmp.jpg'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE; })
          .map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        try {
          if (res && res.ok && new URL(req.url).origin === self.location.origin) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, copy); });
          }
        } catch (e) {}
        return res;
      }).catch(function () {
        if (req.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});
