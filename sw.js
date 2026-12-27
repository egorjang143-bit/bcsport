// Generated precache. Keep all URLs relative to the GitHub Pages project directory.
const prefix = 'bcsport-offline-'
const cacheId = prefix + '1798396782497'
const resources = [
  'index.html',
  'manifest.webmanifest',
  'assets/back.webp',
  'assets/front.webp',
  'assets/icon-180.png',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/manrope-cyrillic.woff2',
  'assets/manrope-latin.woff2',
  'assets/side.webp',
  'assets/studio.webp',
  'assets/unbounded-latin.woff2',
  'css/atlas.css',
  'css/base.css',
  'css/screens.css',
  'js/app.js',
  'js/athlete.js',
  'js/atlas.js',
  'js/catalog.js',
  'js/icons.js',
  'js/library.js',
  'js/motion.js',
  'js/profile.js',
  'js/stats.js',
  'js/storage.js',
  'js/three.js',
  'js/ui.js',
  'js/workout.js',
  'js/zones.js',
  'assets/ex/111-0.webp',
  'assets/ex/111-1.webp',
  'assets/ex/112-0.webp',
  'assets/ex/112-1.webp',
  'assets/ex/192-0.webp',
  'assets/ex/192-1.webp',
  'assets/ex/213-0.webp',
  'assets/ex/213-1.webp',
  'assets/ex/225-0.webp',
  'assets/ex/225-1.webp',
  'assets/ex/227-0.webp',
  'assets/ex/227-1.webp',
  'assets/ex/230-0.webp',
  'assets/ex/230-1.webp',
  'assets/ex/233-0.webp',
  'assets/ex/233-1.webp',
  'assets/ex/247-0.webp',
  'assets/ex/247-1.webp',
  'assets/ex/248-0.webp',
  'assets/ex/248-1.webp',
  'assets/ex/270-0.webp',
  'assets/ex/270-1.webp',
  'assets/ex/277-0.webp',
  'assets/ex/277-1.webp',
  'assets/ex/294-0.webp',
  'assets/ex/294-1.webp',
  'assets/ex/305-0.webp',
  'assets/ex/305-1.webp',
  'assets/ex/323-0.webp',
  'assets/ex/323-1.webp',
  'assets/ex/338-0.webp',
  'assets/ex/338-1.webp',
  'assets/ex/351-0.webp',
  'assets/ex/351-1.webp',
  'assets/ex/422-0.webp',
  'assets/ex/422-1.webp',
  'assets/ex/424-0.webp',
  'assets/ex/424-1.webp',
  'assets/ex/45-0.webp',
  'assets/ex/45-1.webp',
  'assets/ex/46-0.webp',
  'assets/ex/46-1.webp',
  'assets/ex/460-0.webp',
  'assets/ex/460-1.webp',
  'assets/ex/467-0.webp',
  'assets/ex/467-1.webp',
  'assets/ex/48-0.webp',
  'assets/ex/48-1.webp',
  'assets/ex/495-0.webp',
  'assets/ex/495-1.webp',
  'assets/ex/53-0.webp',
  'assets/ex/53-1.webp',
  'assets/ex/551-0.webp',
  'assets/ex/551-1.webp',
  'assets/ex/566-0.webp',
  'assets/ex/566-1.webp',
  'assets/ex/572-0.webp',
  'assets/ex/572-1.webp',
  'assets/ex/580-0.webp',
  'assets/ex/580-1.webp',
  'assets/ex/597-0.webp',
  'assets/ex/597-1.webp',
  'assets/ex/61-0.webp',
  'assets/ex/61-1.webp',
  'assets/ex/616-0.webp',
  'assets/ex/616-1.webp',
  'assets/ex/628-0.webp',
  'assets/ex/628-1.webp',
  'assets/ex/629-0.webp',
  'assets/ex/629-1.webp',
  'assets/ex/638-0.webp',
  'assets/ex/638-1.webp',
  'assets/ex/641-0.webp',
  'assets/ex/641-1.webp',
  'assets/ex/643-0.webp',
  'assets/ex/643-1.webp',
  'assets/ex/648-0.webp',
  'assets/ex/648-1.webp',
  'assets/ex/649-0.webp',
  'assets/ex/649-1.webp',
  'assets/ex/65-0.webp',
  'assets/ex/65-1.webp',
  'assets/ex/659-0.webp',
  'assets/ex/659-1.webp',
  'assets/ex/682-0.webp',
  'assets/ex/682-1.webp',
  'assets/ex/702-0.webp',
  'assets/ex/702-1.webp',
  'assets/ex/770-0.webp',
  'assets/ex/770-1.webp',
  'assets/ex/772-0.webp',
  'assets/ex/772-1.webp',
  'assets/ex/776-0.webp',
  'assets/ex/776-1.webp',
  'assets/ex/790-0.webp',
  'assets/ex/790-1.webp',
  'assets/ex/81-0.webp',
  'assets/ex/81-1.webp',
  'assets/ex/820-0.webp',
  'assets/ex/820-1.webp',
  'assets/ex/847-0.webp',
  'assets/ex/847-1.webp',
  'assets/ex/881-0.webp',
  'assets/ex/881-1.webp',
  'assets/ex/9-0.webp',
  'assets/ex/9-1.webp',
  'assets/ex/90-0.webp',
  'assets/ex/90-1.webp',
  'assets/ex/96-0.webp',
  'assets/ex/96-1.webp',
]
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheId)
      const queue = resources.slice()
      async function load() {
        while (queue.length) {
          const url = new URL(queue.shift(), self.registration.scope)
          await cache.add(new Request(url, { cache: 'reload' }))
        }
      }
      await Promise.all(Array.from({ length: 6 }, load))
      await self.skipWaiting()
    })(),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith(prefix) && name !== cacheId) await caches.delete(name)
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request,
    url = new URL(req.url)
  if (req.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheId)
      const match = await cache.match(url.pathname.endsWith('/') ? 'index.html' : req, { ignoreSearch: true })
      return match || fetch(req)
    })(),
  )
})
