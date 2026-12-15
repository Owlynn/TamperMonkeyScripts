/* GES Tools : lanceur commun.
   - ne propose que les modules dont les adresses correspondent à la page ;
   - un seul bouton flottant, un menu, et une zone où s'empilent les fenêtres ;
   - les fenêtres restées ouvertes se rouvrent après un rechargement (utile pour les reprises automatiques) ;
   - tout l'affichage est dans un Shadow DOM : les scripts qui cherchent des boutons dans la page ne voient pas les nôtres. */
const GXCore = (function () {
  const modules = [];
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
    del: (k) => { try { localStorage.removeItem(k); } catch (e) {} },
  };
  const OPEN_KEY = (id) => 'gx_open_' + id;
  const globToRe = (g) => new RegExp('^' + g.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  let host = null, shadow = null, dock = null, overlay = null, fab = null, menu = null;
  const here = () => modules.filter((m) => m.match.some((re) => re.test(location.href)));

  function mount() {
    if (host) { if (!host.isConnected) document.documentElement.appendChild(host); return; }
    host = document.createElement('gx-tools');
    shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<style>' + GX_CSS + '</style>'
      + '<div class="gx-dock"></div><div class="gx-overlay" hidden></div>'
      + '<div class="gx-menu" hidden></div>'
      + '<button class="gx-fab" title="GES Tools">GES</button>';
    dock = shadow.querySelector('.gx-dock');
    overlay = shadow.querySelector('.gx-overlay');
    menu = shadow.querySelector('.gx-menu');
    fab = shadow.querySelector('.gx-fab');
    fab.addEventListener('click', () => { menu.hidden = !menu.hidden; if (!menu.hidden) drawMenu(); });
    menu.addEventListener('click', (e) => {
      const b = e.target.closest('[data-mod]');
      if (!b) return;
      const m = modules.find((x) => x.id === b.dataset.mod);
      if (isOpen(m)) close(m); else open(m);
      drawMenu();
    });
    document.addEventListener('mousedown', (e) => { if (!menu.hidden && !e.composedPath().includes(host)) menu.hidden = true; });
    document.documentElement.appendChild(host);
    // certaines applis (Outlook, GESPlanning) reconstruisent la page : on se raccroche si on a été retiré
    setInterval(() => { if (!host.isConnected) document.documentElement.appendChild(host); }, 1500);
  }

  const isOpen = (m) => !!(m.panel && !m.panel.root.hidden);

  function drawMenu() {
    const list = here();
    const groups = [...new Set(list.map((m) => m.group))];
    menu.innerHTML = groups.map((g) => '<div class="gx-menu-title">' + esc(g) + '</div>'
      + list.filter((m) => m.group === g).map((m) => '<button class="gx-item' + (isOpen(m) ? ' is-open' : '') + '" data-mod="' + m.id + '">'
        + '<span class="gx-dot"></span><span><b>' + esc(m.name) + '</b>' + (m.desc ? '<small>' + esc(m.desc) + '</small>' : '') + '</span></button>').join('')).join('');
    badge();
  }
  function badge() {
    const n = here().filter(isOpen).length;
    fab.innerHTML = 'GES' + (n ? '<span class="gx-badge">' + n + '</span>' : '');
  }

  function toast(msg, isErr) {
    mount();
    const t = document.createElement('div');
    t.className = 'gx-toast' + (isErr ? ' is-err' : '');
    t.textContent = msg;
    shadow.appendChild(t);
    setTimeout(() => t.remove(), 4000);
  }

  function start(m) {
    if (m.started) return;
    m.started = true;
    try { m.fn(m.api); } catch (e) {
      console.error('[GES Tools] ' + m.name, e);
      toast(m.name + ' : ' + e.message, true);
    }
  }
  function open(m) {
    mount();
    start(m);
    m.openHandlers.forEach((fn) => { try { fn(); } catch (e) { toast(m.name + ' : ' + e.message, true); } });
    if (m.panel) {
      m.panel.root.hidden = false;
      if (m.panel.wide) overlay.hidden = false;
    }
    store.set(OPEN_KEY(m.id), '1');
    badge();
  }
  function close(m) {
    if (m.panel) {
      m.panel.root.hidden = true;
      if (m.panel.wide && !modules.some((x) => x.panel && x.panel.wide && !x.panel.root.hidden)) overlay.hidden = true;
    }
    store.del(OPEN_KEY(m.id));
    badge();
  }

  function makeApi(m) {
    return {
      id: m.id,
      name: m.name,
      /* Crée la fenêtre standard du module. Le module remplit `body` avec les classes gx-*. */
      panel(opts) {
        opts = opts || {};
        mount();
        const root = document.createElement('div');
        root.className = 'gx-panel' + (opts.wide ? ' is-wide' : '');
        if (opts.width) root.style.width = opts.width;
        root.innerHTML = '<div class="gx-head"><span class="gx-title">' + esc(opts.title || m.name) + '</span>'
          + '<span class="gx-group">' + esc(m.group) + '</span>'
          + '<button class="gx-icon" data-gx="min" title="Réduire">–</button>'
          + '<button class="gx-icon" data-gx="close" title="Fermer">×</button></div><div class="gx-body"></div>';
        root.querySelector('.gx-head').addEventListener('click', (e) => {
          const a = e.target.dataset && e.target.dataset.gx;
          if (a === 'min') root.classList.toggle('is-min');
          if (a === 'close') { close(m); if (!menu.hidden) drawMenu(); }
        });
        (opts.wide ? overlay : dock).appendChild(root);
        m.panel = { root, body: root.querySelector('.gx-body'), wide: !!opts.wide };
        return m.panel;
      },
      /* Liste de cases à cocher (écoles…). Renvoie une fonction qui donne les cases dans l'ordre. */
      checkList(box, names, checked) {
        box.classList.add('gx-checks');
        names.forEach((n) => {
          const l = document.createElement('label');
          l.className = 'gx-check';
          l.innerHTML = '<input type="checkbox"' + (checked === false ? '' : ' checked') + '> <span>' + esc(n) + '</span>';
          box.appendChild(l);
        });
        return () => [...box.querySelectorAll('input[type="checkbox"]')];
      },
      /* Ajoute une ligne colorée dans un journal .gx-log (kind : 'err' | 'warn' | rien). */
      logLine(box, text, kind) {
        const d = document.createElement('div');
        d.textContent = text;
        if (kind) d.className = 'is-' + kind;
        box.appendChild(d);
        box.scrollTop = box.scrollHeight;
        return d;
      },
      toast,
      onOpen(fn) { m.openHandlers.push(fn); },
      isOpen: () => isOpen(m),
    };
  }

  return {
    define(meta, fn) {
      const m = Object.assign({ group: 'Divers', desc: '', early: false }, meta, {
        match: meta.match.map(globToRe), fn, started: false, panel: null, openHandlers: [],
      });
      m.api = makeApi(m);
      modules.push(m);
    },
    start() {
      const list = here();
      if (!list.length) return;
      // modules qui doivent démarrer avant la page (interception des requêtes, etc.)
      list.filter((m) => m.early).forEach(start);
      const ready = () => {
        mount();
        badge();
        list.filter((m) => store.get(OPEN_KEY(m.id))).forEach(open);
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
    },
  };
})();
