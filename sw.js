
const RUNTIME_CACHE = 'care-log-runtime';
const NETWORK_WAIT_MS = 4000;
const STALE_PAGES = new Set();

self.addEventListener('install', function (event) {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) { return Promise.all(keys.map(function (k) { return caches.delete(k); })); })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/\/voice\/[^/]+\.(bin|wasm|mp3)$/.test(url.pathname)) return;

  const saved = function () {
    return caches.match(req).then(function (hit) {
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match(req, { ignoreSearch: true }).then(function (same) { return same || caches.match('./index.html'); });
      return undefined;
    });
  };
  const fromNetwork = function () {
    return fetch(req).then(function (res) {
      if (res && res.ok) {
        const copy = res.clone(), at = new URL(req.url);
        const key = req.mode === 'navigate' && at.search ? at.origin + at.pathname : req;
        caches.open(RUNTIME_CACHE).then(function (c) { c.put(key, copy); }).catch(function () {});
      }
      return res;
    });
  };
  const isPage = req.mode === 'navigate';
  const pageId = isPage ? (event.resultingClientId || '') : (event.clientId || '');
  if (isPage && pageId) STALE_PAGES.delete(pageId);

  event.respondWith(new Promise(function (resolve) {
    let done = false;
    const give = function (res, stale) {
      if (done) return;
      done = true;
      if (stale && isPage && pageId) { STALE_PAGES.add(pageId); if (STALE_PAGES.size > 20) STALE_PAGES.delete(STALE_PAGES.values().next().value); }
      resolve(res);
    };
    const network = fromNetwork();
    network.catch(function () {});
    const fallBack = function () { return saved().then(function (hit) { if (hit) give(hit, true); return hit; }); };
    const wait = function (ms) {
      const timer = ms ? setTimeout(fallBack, ms) : 0;
      network.then(function (res) { clearTimeout(timer); give(res, false); },
        function () { clearTimeout(timer); fallBack().then(function (hit) { if (!hit) give(Response.error(), false); }); });
    };
    if (!isPage && pageId && STALE_PAGES.has(pageId)) saved().then(function (hit) { if (hit) give(hit, false); else wait(0); });
    else wait(isPage ? NETWORK_WAIT_MS : 0);
  }));
});

self.addEventListener('push', function (event) {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data ? event.data.text() : '' }; }
  const title = data.title || 'Daybook';
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || 'Medicine reminder',
    tag: data.tag || 'daybook',
    renotify: true,
    icon: './icons/icon-192.png?i=2',
    badge: './icons/icon-192.png?i=2',
    data: { url: data.url || './' }
  }));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  let target = (event.notification.data && event.notification.data.url) || './';
  try { if (new URL(target, self.location.href).origin !== self.location.origin) target = './'; } catch (e) { target = './'; }
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (const client of list) {
      if (!('focus' in client)) continue;
      const line = new MessageChannel();
      const heard = new Promise(function (ok) { line.port1.onmessage = function () { ok(true); }; setTimeout(function () { ok(false); }, 1500); });
      client.postMessage({ type: 'notification-open', url: target }, [line.port2]);
      return Promise.all([client.focus().catch(function () {}), heard.then(function (yes) { if (!yes) return client.navigate(target).catch(function () {}); })]);
    }
    return self.clients.openWindow(target);
  }));
});
