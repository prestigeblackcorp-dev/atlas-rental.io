/* Atlas Affiliates service worker.
   Push notifications for the affiliate dashboard + just enough to be installable as a PWA.
   DELIBERATELY caches NOTHING: the dashboard is live, auth-gated, per-affiliate data, so every
   request must hit the network (a stale cached page could show the wrong session / CSRF, or one
   affiliate's data to the next). Scope is /affiliate/dashboard/ (it is registered from that folder),
   so it never touches the root app's own service worker at scope '/'. */

self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

// A fetch listener is present ONLY so the page meets PWA installability criteria. It never calls
// respondWith(), so the browser handles every request itself -- nothing is cached or intercepted.
self.addEventListener('fetch', function (e) { /* intentional no-op: pure network, nothing cached */ });

/* Web push (RFC 8291): new leads, referral signups, commission / payout updates. Inert until a push arrives.
   Matches the payload the worker sends: { title, body, url, tag }. */
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { try { d = { title: 'Atlas Affiliates', body: (e.data && e.data.text()) || '' }; } catch (__) { d = {}; } }
  var title = d.title || 'Atlas Affiliates';
  var opts = { body: d.body || '', icon: '/affiliate/dashboard/aff-icon-192.png', badge: '/affiliate/dashboard/aff-icon-192.png', data: { url: d.url || '/affiliate/dashboard/' } };
  if (d.tag) opts.tag = d.tag;
  e.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || '/affiliate/dashboard/';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (ws) {
    for (var i = 0; i < ws.length; i++) { if (ws[i].url.indexOf('/affiliate/dashboard') >= 0 && 'focus' in ws[i]) return ws[i].focus(); }
    if (clients.openWindow) return clients.openWindow(url);
  }));
});
