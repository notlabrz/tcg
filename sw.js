// DC TCG : reçoit les notifications et met à jour la pastille de l'icône (ne met rien en cache)
const BADGE = 'dc-badge';
async function getBadge() { try { const r = await (await caches.open(BADGE)).match('n'); return r ? +(await r.text()) || 0 : 0; } catch (_) { return 0; } }
async function setBadge(n) {
  try { await (await caches.open(BADGE)).put('n', new Response(String(n))); } catch (_) {}
  try { if (n > 0) await self.navigator.setAppBadge(n); else await self.navigator.clearAppBadge(); } catch (_) {}
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data && typeof e.data.dcbadge === 'number') e.waitUntil(setBadge(e.data.dcbadge)); });
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: 'DC TCG', body: e.data ? e.data.text() : '' }; }
  e.waitUntil((async () => {
    await self.registration.showNotification(typeof d.title === 'string' ? d.title : 'DC TCG', {
      body: d.body || '', tag: d.tag || undefined, icon: 'icon-192.png', badge: 'icon-192.png',
      data: { url: d.url || '' }
    });
    await setBadge((await getBadge()) + 1);
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const q = (e.notification.data && e.notification.data.url) || '';
  const target = new URL(q, self.registration.scope).href;
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of list) {
      if (c.url.startsWith(self.registration.scope)) {
        c.postMessage({ dcgo: q });
        return c.focus();
      }
    }
    return self.clients.openWindow(target);
  })());
});
