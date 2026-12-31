// Starts a Cocos Creator 3.x native project on the web engine (replaces the package's jsb main.js).
(() => {
  const status = document.getElementById('status');
  const fail = (e) => { console.error(e); if (status) status.textContent = 'Could not start the game.\n' + (e && e.message || e); };

  // Keep a converted game offline: its analytics/ad endpoints belong to the Android release.
  if (document.querySelector('meta[name=arecomp-network]').content !== 'allow') {
    const local = (u) => { try { const x = new URL(u, location.href); return x.origin === location.origin || /^(data|blob):$/.test(x.protocol); } catch { return false; } };
    const log = (u) => console.info('[arecomp] blocked request to ' + String(u).split('?')[0]);
    const fetch0 = window.fetch;
    window.fetch = function (r, o) { const u = r && r.url || r; return local(u) ? fetch0.call(this, r, o) : (log(u), Promise.reject(new TypeError('offline'))); };
    const open0 = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (m, u, ...a) { if (!local(u)) { log(u); u = 'data:,'; m = 'GET'; } return open0.call(this, m, u, ...a); };
    navigator.sendBeacon = (u) => { log(u); return true; };
    window.WebSocket = class { constructor(u) { log(u); throw new Error('offline'); } };
  }

  const loadScript = (url) => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = url;
    s.onload = () => { s.remove(); ok(); };
    s.onerror = () => no(new Error('Error loading ' + url));
    document.head.appendChild(s);
  });

  (async () => {
    const importMap = await (await fetch('src/import-map.json')).json();
    System.warmup({ importMap, importMapUrl: 'src/import-map.json', defaultHandler: (p) => loadScript(p.replace(/^\//, '')) });
    const { Application } = await System.import('./application.js');
    const cc = await System.import('cc');
    cc.game.once(cc.Game.EVENT_GAME_INITED, () => status.remove());
    // Landscape windows (desktop) show a portrait game in the portrait frame index.html lays out, not stretched full width.
    const { width, height } = JSON.parse(document.querySelector('meta[name=arecomp-size]').content);
    if (width < height && innerWidth > innerHeight) {
      cc.game.onPostBaseInitDelegate.add(() => cc.settings.overrideSettings('screen', 'exactFitScreen', false));
    }
    const app = new Application();
    await app.init(cc);
    await app.start();
  })().catch(fail);
})();
