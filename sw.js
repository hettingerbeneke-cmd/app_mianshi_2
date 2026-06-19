/**
 * Service Worker - 离线缓存 + 秒开优化
 * 策略：Cache First（静态资源优先缓存），Network First（API 请求走网络）
 */

const CACHE_NAME = 'hhgrace-learning-v1';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/ai-agent.js',
  './js/data.js',
  './js/app.js',
];

// 安装：预缓存所有静态资源
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    }).then(() => {
      return self.skipWaiting();
    })
  );
});

// 激活：清理旧缓存
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      );
    }).then(() => {
      return self.clients.claim();
    })
  );
});

// 请求拦截
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  const req = event.request;

  // 跳过非 GET 请求
  if (req.method !== 'GET') return;

  // 跳过 API 请求（走网络，不缓存）
  if (url.pathname.includes('/v1/chat/completions')) return;

  // 静态资源：Cache First
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) {
        // 后台更新缓存（Stale-While-Revalidate）
        fetch(req).then((response) => {
          if (response.ok) {
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(req, response);
            });
          }
        }).catch(() => {});
        return cached;
      }
      // 没缓存：走网络
      return fetch(req).then((response) => {
        if (!response.ok) return response;
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(req, clone);
        });
        return response;
      }).catch(() => {
        // 离线且无缓存：返回空
        return new Response('Offline', { status: 503 });
      });
    })
  );
});