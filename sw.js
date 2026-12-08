/* Daybook service worker.
   Rule: NETWORK-FIRST, ALWAYS. Never cache-first.
   - install: skipWaiting so a new worker takes over immediately
   - activate: delete every cache so stale files can never be served
   - fetch: go to the network; only if the network fails, or has not answered
     after a few seconds (v521), fall back to a copy saved from an earlier
     successful response (offline and weak-signal safety net)
   - push: medicine reminders sent by the bridge (see "Reminders" in CLAUDE.md) */

const RUNTIME_CACHE = 'care-log-runtime';
const NETWORK_WAIT_MS = 4000; // how long the network has to answer before a saved copy is used (v521)
const STALE_PAGES = new Set(); // pages opened from their saved copy in this worker's lifetime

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
  // Only handle same-origin app files. Firebase, fonts and CDN requests go straight to the network.
  if (url.origin !== self.location.origin) return;

  /* v521: still network-first, with a time limit. On a weak signal a request can hang for a minute or more before it
     fails, and the app sat on a blank screen until it did. Now, if the network has not answered the page itself after
     NETWORK_WAIT_MS and a copy from an earlier successful load is saved, that copy is served; the network's answer, when
     it comes, still replaces the saved copy for next time. With no saved copy it waits for the network exactly as before.
     A page opened from its saved copy takes its own files from the saved copies too (STALE_PAGES), and a page that came
     from the network waits for the network for its files (a saved one only if the network fails, as before), so one
     screen is never a mix of an old page and new scripts. */
  const saved = function () {
    return caches.match(req).then(function (hit) {
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match('./index.html');
      return undefined;
    });
  };
  const fromNetwork = function () {
    return fetch(req).then(function (res) {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(RUNTIME_CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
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
    network.catch(function () {}); // answered below; never an unhandled rejection
    const fallBack = function () { return saved().then(function (hit) { if (hit) give(hit, true); return hit; }); };
    const wait = function (ms) {
      const timer = ms ? setTimeout(fallBack, ms) : 0;
      network.then(function (res) { clearTimeout(timer); give(res, false); },
        function () { clearTimeout(timer); fallBack().then(function (hit) { if (!hit) give(Response.error(), false); }); });
    };
    /* a file for a page that was itself opened from its saved copy: the saved copy first, the network only without one */
    if (!isPage && pageId && STALE_PAGES.has(pageId)) saved().then(function (hit) { if (hit) give(hit, false); else wait(0); });
    else wait(isPage ? NETWORK_WAIT_MS : 0);
  }));
});

/* A reminder from the bridge: { title, body, tag, url } */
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

/* Tapping the notification opens Daybook on the Meds tab (an open window is reused) */
self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  let target = (event.notification.data && event.notification.data.url) || './';
  try { if (new URL(target, self.location.href).origin !== self.location.origin) target = './'; } catch (e) { target = './'; } // only ever opens Daybook itself
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (const client of list) {
      if ('focus' in client) { client.navigate(target).catch(function () {}); return client.focus(); }
    }
    return self.clients.openWindow(target);
  }));
});
