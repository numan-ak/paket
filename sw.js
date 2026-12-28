/* Paket offline: the whole game is a handful of files, so they are cached on install and the game
   keeps working with no connection. Files come from the cache and are refreshed in the background. */
const CACHE = 'paket-v34';
const SFX = ['door','tele','act','key2','allkeys','checkpoint','lock','die','glitch','respawn','start','win','star','ui','near'];
const SHELL = ['./', './index.html', './welcome.js', './game.js?v=34', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './favicon.png']
  .concat(SFX.map(n => './assets/pk-' + n + '.mp3'));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('paket-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !fonts) return;
  /* the ban list must always be fresh; it is cached by the game itself */
  if (url.pathname.endsWith('/ban.json')) return;

  if (req.mode === 'navigate') {
    /* shared levels arrive as #e=… on the same page, so every navigation is the game page */
    e.respondWith(fetch(req).then(res => {
      const game = /\/(index\.html)?$/.test(url.pathname);
      if (res.ok && game) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); }
      return res;
    }).catch(() => caches.match(/\/(index\.html)?$/.test(url.pathname) ? './index.html' : req).then(r => r || caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: !fonts && url.pathname.endsWith('.mp3') }).then(hit => {
    const net = fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
