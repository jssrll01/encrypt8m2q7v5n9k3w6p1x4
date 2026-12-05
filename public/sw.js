const VERSION = /*VERSION*/'dev'
const FILES = /*FILES*/[]
const CACHE = 'encrypt-' + VERSION

self.addEventListener('install', (e) => {
  const reqs = ['/'].concat(FILES).map((u) => new Request(u, { cache: 'reload' }))
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(reqs)))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('encrypt-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (e) => {
  const r = e.request
  if (r.method !== 'GET') return
  const u = new URL(r.url)
  if (u.origin !== self.location.origin) return
  if (r.mode === 'navigate') {
    e.respondWith(
      fetch(r).catch(() => caches.match('/index.html').then((x) => x || caches.match('/')))
    )
    return
  }
  e.respondWith(
    caches.match(r).then(
      (hit) =>
        hit ||
        fetch(r).then((res) => {
          if (res && res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((c) => c.put(r, copy))
          }
          return res
        })
    )
  )
})
