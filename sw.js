/* 근거자료 검색 — 서비스워커 (오프라인 캐시)
   - 설치 시 앱 셸 + 데이터(약 40MB)를 캐시에 저장 → 이후 인터넷 없이 동작
   - 데이터/코드 갱신 시 아래 CACHE 버전 숫자만 올리면 전체 재캐시됨 */
const CACHE = 'refsearch-v1';

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-180.png',
  './data/refsearch_law.js',
  './data/refsearch_kosha.js',
  './data/refsearch_kcs.js',
  './data/refsearch_kds.js',
  './data/refsearch_nhcs.js',
  './data/refsearch_pdf_images.js',
  './data/refsearch_hwp_images.js',
  './data/refsearch_patch.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      // 일부 파일이 실패해도 설치가 멈추지 않도록 개별 캐싱
      .then((c) => Promise.all(ASSETS.map((u) => c.add(u).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* 캐시 우선(cache-first): 오프라인 우선 동작.
   GET 요청만 처리, 캐시에 없으면 네트워크에서 받아 캐시에 채움. */
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => hit);
    })
  );
});
