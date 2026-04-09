const CACHE_VERSION = 'flyify-v1.1.0';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const DYNAMIC_CACHE = `${CACHE_VERSION}-dynamic`;
const IMAGE_CACHE = `${CACHE_VERSION}-images`;

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.png',
];

const OFFLINE_API_ROUTES = [
  '/api/contractor/profile',
  '/api/contractor/jobs',
  '/api/contractor/wallet',
  '/api/client/dashboard-stats',
  '/api/client/campaigns',
  '/api/businesses',
  '/api/ff/sets',
  '/api/public/ff/events',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return Promise.allSettled(STATIC_ASSETS.map(url => cache.add(url)));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name.startsWith('flyify-') && name !== STATIC_CACHE && name !== DYNAMIC_CACHE && name !== IMAGE_CACHE)
          .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/api/')) {
    event.respondWith(handleApiRequest(request));
    return;
  }

  if (request.destination === 'image') {
    event.respondWith(handleImageRequest(request));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigationRequest(request));
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.status === 200) {
          const responseClone = response.clone();
          caches.open(DYNAMIC_CACHE).then((cache) => cache.put(request, responseClone));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});

async function handleApiRequest(request) {
  const url = new URL(request.url);
  const isOfflineSupported = OFFLINE_API_ROUTES.some((route) => url.pathname.startsWith(route));

  try {
    const response = await fetch(request);
    if (request.method === 'GET' && response.status === 200 && isOfflineSupported) {
      const responseClone = response.clone();
      const cache = await caches.open(DYNAMIC_CACHE);
      await cache.put(request, responseClone);
    }
    return response;
  } catch (error) {
    if (request.method === 'GET' && isOfflineSupported) {
      const cachedResponse = await caches.match(request);
      if (cachedResponse) return cachedResponse;
    }

    if (request.method === 'POST' && url.pathname.includes('/gps-ping')) {
      await storeForBackgroundSync(request);
      return new Response(JSON.stringify({ message: 'Stored for sync' }), {
        status: 202,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Offline' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

async function handleImageRequest(request) {
  const cachedResponse = await caches.match(request);
  if (cachedResponse) return cachedResponse;

  try {
    const response = await fetch(request);
    if (response.status === 200) {
      const responseClone = response.clone();
      const cache = await caches.open(IMAGE_CACHE);
      await cache.put(request, responseClone);
    }
    return response;
  } catch (error) {
    return new Response(
      '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect fill="#0a0e1a" width="100" height="100"/><text fill="#fff" x="50%" y="50%" text-anchor="middle" dy=".3em" font-size="12">Offline</text></svg>',
      { headers: { 'Content-Type': 'image/svg+xml' } }
    );
  }
}

async function handleNavigationRequest(request) {
  try {
    return await fetch(request);
  } catch (error) {
    const cachedResponse = await caches.match('/index.html');
    if (cachedResponse) return cachedResponse;
    return new Response('Offline - please check your connection', {
      status: 503,
      headers: { 'Content-Type': 'text/html' },
    });
  }
}

async function storeForBackgroundSync(request) {
  try {
    const db = await openDB();
    const body = await request.clone().text();
    const tx = db.transaction('sync-queue', 'readwrite');
    tx.objectStore('sync-queue').add({ url: request.url, method: request.method, body, timestamp: Date.now() });
  } catch (e) {}
}

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('flyify-sync', 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('sync-queue')) {
        db.createObjectStore('sync-queue', { keyPath: 'id', autoIncrement: true });
      }
    };
  });
}

self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-gps-pings') {
    event.waitUntil(syncGpsPings());
  }
});

async function syncGpsPings() {
  try {
    const db = await openDB();
    const tx = db.transaction('sync-queue', 'readonly');
    const all = await new Promise((resolve) => {
      const req = tx.objectStore('sync-queue').getAll();
      req.onsuccess = () => resolve(req.result);
    });
    for (const item of all) {
      try {
        await fetch(item.url, {
          method: item.method,
          body: item.body,
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        });
        const deleteTx = db.transaction('sync-queue', 'readwrite');
        deleteTx.objectStore('sync-queue').delete(item.id);
      } catch (error) {}
    }
  } catch (e) {}
}

self.addEventListener('push', (event) => {
  const data = event.data?.json() || {};
  const options = {
    body: data.body || 'New notification',
    icon: '/favicon.png',
    badge: '/favicon.png',
    vibrate: [200, 100, 200],
    data: { url: data.url || '/' },
    actions: data.actions || [],
  };
  event.waitUntil(
    self.registration.showNotification(data.title || 'Flyify', options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow(event.notification.data.url || '/'));
});
