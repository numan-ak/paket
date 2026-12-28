/* Paket app shell: connects the web game to the phone. Loaded before game.js only in the store builds.
   - haptics on deaths, wins and badges
   - Game Center on iOS: sign-in, the "stars" leaderboard and one achievement per badge
   - the system share sheet where the web view has none (Android)
   - links to websites open in the in-app browser, mail links in the mail app */
(function () {
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var ios = C.getPlatform() === 'ios';
  function P(name) { try { return (C.Plugins && C.Plugins[name]) || C.registerPlugin(name); } catch (e) { return null; } }
  function call(name, method, arg) {
    var p = P(name);
    if (!p || !p[method]) return Promise.resolve(null);
    try { return Promise.resolve(p[method](arg || {})).catch(function () { return null; }); } catch (e) { return Promise.resolve(null); }
  }

  /* full screen: the status bar stays hidden while playing */
  call('StatusBar', 'hide');
  document.addEventListener('visibilitychange', function () { if (!document.hidden) call('StatusBar', 'hide'); });

  /* Game Center (iOS) */
  var LB = 'paket_stars', gcReady = false, sent = {}, lastStars = -1;
  if (ios) {
    window.PAKET_GC = true;
    call('GameCenter', 'auth').then(function (r) { gcReady = !!(r && r.ok); flush(); });
  }
  var pending = null;
  function flush() {
    if (!gcReady || !pending) return;
    var p = pending; pending = null;
    if (p.stars !== lastStars) { lastStars = p.stars; call('GameCenter', 'score', { leaderboard: LB, score: p.stars }); }
    (p.badges || []).forEach(function (id) {
      if (sent[id]) return; sent[id] = 1;
      call('GameCenter', 'achieve', { id: 'paket_' + id, percent: 100 });
    });
  }

  function haptic(kind) {
    if (kind === 'die') call('Haptics', 'impact', { style: 'HEAVY' });
    else if (kind === 'win') call('Haptics', 'notification', { type: 'SUCCESS' });
    else if (kind === 'badge') call('Haptics', 'notification', { type: 'SUCCESS' });
  }

  window.PaketNative = function (ev, d) {
    if (ev === 'die') haptic('die');
    else if (ev === 'win') haptic('win');
    else if (ev === 'badges') { haptic('badge'); }
    else if (ev === 'progress') { pending = d; flush(); }
    else if (ev === 'gc') {
      if (gcReady) call('GameCenter', 'dashboard');
      else call('GameCenter', 'auth').then(function (r) { gcReady = !!(r && r.ok); flush(); if (gcReady) call('GameCenter', 'dashboard'); });
    }
  };

  /* share sheet where the web view has none (Android): text and links go through the Share plugin */
  if (!navigator.share) {
    navigator.share = function (data) {
      data = data || {};
      return call('Share', 'share', { title: data.title || 'Paket', text: data.text || '', url: data.url || undefined, dialogTitle: 'Paket' });
    };
    navigator.canShare = function (data) { return !(data && data.files); };
  }

  /* links: websites in the in-app browser, mail and other schemes in their own apps */
  function route(url) {
    if (/^https?:/i.test(url)) { call('Browser', 'open', { url: url, presentationStyle: 'popover' }); return true; }
    if (/^(mailto|tel|sms):/i.test(url)) { location.href = url; return true; }
    return false;
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (/^(https?|mailto|tel|sms):/i.test(href) && route(a.href)) e.preventDefault();
  }, true);
  var open0 = window.open;
  window.open = function (url) {
    if (url && route(String(url))) return null;
    return open0 ? open0.apply(window, arguments) : null;
  };
})();
