/* دليل التمريض — service worker
   - كاش البرنامج: اسمه بيتولّد من build.py (هاش على محتوى الملفات) — متعدّلوش بإيد.
   - كاش الأفلام: اسمه ثابت ومايتمسحش مع تحديث البرنامج، عشان الأفلام اللي نزلت تفضل.
*/
const PREFIX = 'nursing-';
const SHELL_CACHE = 'nursing-shell-3c12c8687f';
const FILMS_CACHE = 'nursing-films-v1';

const SHELL = ['./',
  './index.html',
  './abbr-labs.js',
  './ecg-xray.js',
  './atlas.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon-180.png'];

const FILMS_PATH = '/img/xr/';

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then(function (c) { return c.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

/* نقل الأفلام اللي المستخدم نزّلها قبل التحديث من الكاش القديم، وبعدها مسح القديم */
function migrateFilms() {
  return caches.keys().then(function (names) {
    var old = names.filter(function (n) {
      return n.indexOf(PREFIX + 'shell-') === 0 && n !== SHELL_CACHE;
    });
    if (!old.length) return;
    return caches.open(FILMS_CACHE).then(function (films) {
      return old.reduce(function (p, name) {
        return p.then(function () {
          return caches.open(name).then(function (c) {
            return c.keys().then(function (reqs) {
              return reqs.reduce(function (q, req) {
                if (req.url.indexOf(FILMS_PATH) === -1) return q;
                return q.then(function () {
                  return c.match(req).then(function (res) {
                    return res ? films.put(req, res) : null;
                  }).catch(function () {});
                });
              }, Promise.resolve());
            });
          });
        });
      }, Promise.resolve()).then(function () {
        return Promise.all(old.map(function (n) { return caches.delete(n); }));
      });
    });
  });
}

self.addEventListener('activate', function (event) {
  event.waitUntil(
    migrateFilms()
      .catch(function () {})
      .then(function () { return self.clients.claim(); })
  );
});

/* تنزيل مقدم للأفلام بعد فتح الصفحة: واحد واحد، فشل واحد ما يوقفش الباقي */
self.addEventListener('message', function (event) {
  var d = event.data || {};
  if (d.type !== 'films-preload' || !Array.isArray(d.urls)) return;
  var urls = d.urls.slice(0, 60);
  event.waitUntil(
    caches.open(FILMS_CACHE).then(function (films) {
      return urls.reduce(function (p, u) {
        return p.then(function () {
          return films.match(u, { ignoreSearch: true }).then(function (hit) {
            if (hit) return null;
            return fetch(new Request(u, { credentials: 'same-origin' })).then(function (res) {
              if (res && res.ok) return films.put(u, res.clone());
              return null;
            }).catch(function () { return null; });
          }).catch(function () { return null; });
        });
      }, Promise.resolve());
    }).catch(function () {})
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* الأفلام: من الكاش الثابت، ولو مش موجودة نجيبها ونحفظها */
  if (url.pathname.indexOf(FILMS_PATH) !== -1) {
    event.respondWith(
      caches.open(FILMS_CACHE).then(function (films) {
        return films.match(req, { ignoreSearch: true }).then(function (hit) {
          if (hit) return hit;
          return fetch(req).then(function (res) {
            if (res && res.ok) films.put(req, res.clone());
            return res;
          });
        });
      })
    );
    return;
  }

  /* باقي البرنامج */
  event.respondWith(
    caches.open(SHELL_CACHE).then(function (c) {
      return c.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          try {
            if (res && res.ok) c.put(req, res.clone());
          } catch (e) {}
          return res;
        }).catch(function () {
          if (req.mode === 'navigate') return c.match('./index.html');
          return Response.error();
        });
      });
    })
  );
});
