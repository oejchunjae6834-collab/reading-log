/* 독서 기록장 — 서비스 워커
 * 앱 화면을 휴대폰에 보관해 두어 빨리 열리게 합니다.
 * - 앱 화면: 인터넷이 되면 항상 새 버전을 받고, 안 되면 보관본을 보여 줍니다.
 * - 바코드 라이브러리: 한 번 받으면 보관본을 씁니다.
 * - 기록 저장·불러오기(구글 앱스 스크립트)는 보관하지 않습니다.
 */
const CACHE = 'reading-log-v17';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const LIB_HOST = 'unpkg.com';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 바코드 라이브러리: 보관본 먼저
  if (url.hostname === LIB_HOST) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }))
    );
    return;
  }

  // 같은 사이트의 앱 화면: 새 버전 먼저, 안 되면 보관본
  if (url.origin === self.location.origin) {
    e.respondWith(
      fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
  }
  // 그 밖의 요청(구글 앱스 스크립트, 책 표지 그림 등)은 건드리지 않습니다.
});
