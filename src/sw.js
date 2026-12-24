/* 부모 폰 알림. 화면 파일은 저장하지 않는다 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch { /* 빈 알림 */ }
  if (typeof d.todo === 'number' && self.navigator.setAppBadge) self.navigator.setAppBadge(d.todo).catch(() => {});
  e.waitUntil(self.registration.showNotification(d.title || '우리집 마을', { body: d.body || '새 소식이 있어요', tag: d.tag || 'town', renotify: true, icon: '/icon.png' }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => {
    const c = l.find((x) => new URL(x.url).pathname.startsWith('/phone'));
    if (!c) return self.clients.openWindow('/phone');
    c.postMessage('today'); return c.focus();
  }));
});
