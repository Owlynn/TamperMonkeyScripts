// ==UserScript==
// @name        GES Tools
// @namespace   jay.ges-tools
// @version     2.0.11
// @description Tous les outils Geschool, GESPlanning, SharePoint et Outlook de Jay, dans un seul script, filtrés selon la page
// @match       https://geschool.reseau-ges.fr/application*
// @match       https://planning.reseau-ges.fr/*
// @match       https://outlook.office.com/*
// @match       https://outlook.office365.com/*
// @match       https://outlook.live.com/*
// @match       https://outlook.cloud.microsoft/*
// @match       https://reseauges75.sharepoint.com/sites/GESEDUCTIVE/*
// @require     https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js
// @updateURL   https://raw.githubusercontent.com/Owlynn/TamperMonkeyScripts/main/ges-tools/dist/ges-tools.user.js
// @downloadURL https://raw.githubusercontent.com/Owlynn/TamperMonkeyScripts/main/ges-tools/dist/ges-tools.user.js
// @run-at      document-start
// @grant       none
// ==/UserScript==
// Fichier généré par build.js le 2026-12-21 : modifier les fichiers de modules/ et core/, pas celui-ci.
(function () {
'use strict';
const GX_CSS = "/* Design commun de tous les modules GES Tools.\n   Tout vit dans un Shadow DOM : la page ne déteint pas sur ces styles, et ces styles ne touchent pas la page. */\n:host {\n  all: initial;\n  --gx-accent: #6b4fbb;\n  --gx-accent-dark: #563d9e;\n  --gx-accent-soft: #f1edfb;\n  --gx-ink: #1f1d2b;\n  --gx-muted: #6e6a7c;\n  --gx-line: #e6e2ef;\n  --gx-bg: #ffffff;\n  --gx-bg-soft: #f8f7fb;\n  --gx-ok: #1a7f37;\n  --gx-warn: #b26b00;\n  --gx-err: #c0392b;\n  --gx-radius: 12px;\n  --gx-font: system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif;\n  --gx-mono: ui-monospace, \"Cascadia Mono\", Consolas, monospace;\n}\n* { box-sizing: border-box; }\n\n/* ---------- Bouton flottant + menu ---------- */\n.gx-fab {\n  position: fixed; right: 16px; bottom: 16px; z-index: 2147483647;\n  width: 46px; height: 46px; border-radius: 50%; border: 0; cursor: pointer;\n  background: var(--gx-accent); color: #fff; font: 700 12px/1 var(--gx-font); letter-spacing: .03em;\n  box-shadow: 0 4px 14px rgba(40, 20, 90, .35); transition: transform .15s, background .15s;\n}\n.gx-fab:hover { background: var(--gx-accent-dark); transform: scale(1.05); }\n.gx-fab .gx-badge {\n  position: absolute; top: -3px; right: -3px; min-width: 18px; height: 18px; padding: 0 5px;\n  border-radius: 9px; background: #fff; color: var(--gx-accent); font: 700 11px/18px var(--gx-font);\n  box-shadow: 0 1px 4px rgba(0,0,0,.25);\n}\n.gx-menu {\n  position: fixed; right: 16px; bottom: 72px; z-index: 2147483647; width: 300px; max-height: 70vh; overflow: auto;\n  background: var(--gx-bg); color: var(--gx-ink); font: 13px/1.4 var(--gx-font);\n  border: 1px solid var(--gx-line); border-radius: var(--gx-radius); box-shadow: 0 10px 30px rgba(30, 20, 60, .22);\n  padding: 6px;\n}\n.gx-menu[hidden] { display: none; }\n.gx-menu-title { padding: 8px 10px 4px; font-weight: 700; font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: var(--gx-muted); }\n.gx-item {\n  display: flex; align-items: flex-start; gap: 10px; width: 100%; padding: 8px 10px; border: 0; border-radius: 8px;\n  background: none; color: inherit; font: inherit; text-align: left; cursor: pointer;\n}\n.gx-item:hover { background: var(--gx-accent-soft); }\n.gx-item .gx-dot { flex: none; width: 8px; height: 8px; margin-top: 6px; border-radius: 50%; background: var(--gx-line); }\n.gx-item.is-open .gx-dot { background: var(--gx-ok); }\n.gx-item b { display: block; font-weight: 600; }\n.gx-item small { display: block; color: var(--gx-muted); font-size: 12px; }\n\n/* ---------- Zone des fenêtres ---------- */\n.gx-dock {\n  position: fixed; right: 16px; bottom: 72px; z-index: 2147483646; max-width: calc(100vw - 32px);\n  display: flex; flex-direction: row-reverse; flex-wrap: wrap-reverse; align-items: flex-end; gap: 12px;\n  pointer-events: none;\n}\n.gx-overlay {\n  position: fixed; inset: 0; z-index: 2147483646; display: flex; justify-content: center; align-items: flex-start;\n  padding-top: 4vh; pointer-events: none;\n}\n.gx-overlay[hidden] { display: none; }\n\n/* ---------- Fenêtre ---------- */\n.gx-panel {\n  pointer-events: auto; width: 400px; max-height: calc(100vh - 100px); display: flex; flex-direction: column;\n  background: var(--gx-bg); color: var(--gx-ink); font: 13px/1.45 var(--gx-font);\n  border: 1px solid var(--gx-line); border-radius: var(--gx-radius); box-shadow: 0 10px 30px rgba(30, 20, 60, .22);\n  overflow: hidden;\n}\n.gx-panel[hidden] { display: none; }\n.gx-panel.is-wide { width: min(1100px, 96vw); max-height: 92vh; }\n.gx-head {\n  flex: none; display: flex; align-items: center; gap: 8px; padding: 10px 12px;\n  background: var(--gx-accent); color: #fff;\n}\n.gx-head .gx-group { font-size: 11px; font-weight: 600; opacity: .75; text-transform: uppercase; letter-spacing: .05em; }\n.gx-head .gx-title { flex: 1; font-weight: 700; font-size: 13.5px; }\n.gx-icon {\n  width: 24px; height: 24px; border: 0; border-radius: 6px; background: transparent; color: #fff;\n  font: 600 15px/24px var(--gx-font); cursor: pointer; text-align: center; padding: 0;\n}\n.gx-icon:hover { background: rgba(255,255,255,.18); }\n.gx-body { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; }\n.gx-panel.is-min .gx-body { display: none; }\n\n/* ---------- Blocs ---------- */\n.gx-section { padding: 10px 12px; border-bottom: 1px solid var(--gx-line); display: grid; gap: 8px; }\n.gx-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }\n.gx-field { display: grid; gap: 3px; font-size: 12px; color: var(--gx-muted); font-weight: 600; }\n.gx-field > * { font-weight: 400; }\n.gx-grid { display: grid; grid-template-columns: auto 1fr; gap: 6px 10px; align-items: center; }\n.gx-hint { color: var(--gx-muted); font-size: 12px; }\n.gx-grow { flex: 1; min-width: 0; }\n.gx-pad { padding: 0 12px; overflow: auto; }\n.gx-ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n\ninput[type=\"text\"], input[type=\"number\"], input[type=\"date\"], input:not([type]), select, textarea {\n  font: 13px var(--gx-font); color: var(--gx-ink); background: #fff;\n  border: 1px solid #cfcadb; border-radius: 7px; padding: 5px 8px; outline: none; max-width: 100%;\n}\ninput:focus, select:focus, textarea:focus { border-color: var(--gx-accent); box-shadow: 0 0 0 3px var(--gx-accent-soft); }\ntextarea { width: 100%; resize: vertical; }\ntextarea.gx-code, input.gx-code { font: 12px var(--gx-mono); }\ninput.gx-full { width: 100%; }\ninput[type=\"checkbox\"] { accent-color: var(--gx-accent); width: 15px; height: 15px; margin: 0; vertical-align: -2px; }\ninput[type=\"file\"] { font: 12px var(--gx-font); }\nlabel { cursor: pointer; }\n.gx-check { display: flex; align-items: center; gap: 7px; font-size: 12.5px; color: var(--gx-ink); }\n.gx-checks { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 10px; }\ndetails summary { cursor: pointer; font-weight: 600; color: var(--gx-accent); }\n\n/* ---------- État + journal ---------- */\n.gx-status {\n  padding: 8px 12px; background: var(--gx-accent-soft); border-left: 3px solid var(--gx-accent);\n  font-weight: 600; font-size: 12.5px; white-space: pre-wrap; user-select: text; max-height: 120px; overflow: auto;\n}\n.gx-status:empty { display: none; }\n.gx-log {\n  height: 180px; overflow: auto; padding: 8px 12px; background: var(--gx-bg-soft); margin: 0;\n  font: 11.5px/1.5 var(--gx-mono); color: #3a3648; white-space: pre-wrap; user-select: text;\n}\n.gx-log.is-short { height: auto; max-height: 150px; }\n.gx-log.is-short:empty { display: none; }\n.gx-log .is-err, .gx-err { color: var(--gx-err); }\n.gx-log .is-warn, .gx-warn { color: var(--gx-warn); }\n.gx-ok { color: var(--gx-ok); }\n\n/* ---------- Boutons ---------- */\n.gx-actions { flex: none; display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 12px; border-top: 1px solid var(--gx-line); background: #fff; }\n.gx-btn {\n  padding: 6px 11px; border-radius: 7px; border: 1px solid #cfcadb; background: #fff; color: var(--gx-ink);\n  font: 600 12.5px var(--gx-font); cursor: pointer; transition: background .12s, border-color .12s;\n}\n.gx-btn:hover { background: var(--gx-bg-soft); border-color: #b9b2cc; }\n.gx-btn:disabled { opacity: .5; cursor: default; }\n.gx-btn.is-primary { background: var(--gx-accent); border-color: var(--gx-accent); color: #fff; }\n.gx-btn.is-primary:hover { background: var(--gx-accent-dark); }\n.gx-btn.is-success { background: var(--gx-ok); border-color: var(--gx-ok); color: #fff; }\n.gx-btn.is-ghost { border-color: transparent; color: var(--gx-muted); padding: 6px 6px; }\n.gx-spacer { flex: 1; }\n\n/* ---------- Tableaux ---------- */\n.gx-table { border-collapse: collapse; width: 100%; font-size: 12px; }\n.gx-table th { position: sticky; top: 0; background: var(--gx-bg-soft); text-align: left; font-weight: 600; color: var(--gx-muted); }\n.gx-table th, .gx-table td { padding: 5px 7px; border-bottom: 1px solid var(--gx-line); vertical-align: top; }\n.gx-table tr.is-err td { color: var(--gx-err); }\n.gx-table tr.is-done td { color: var(--gx-ok); }\n.gx-table .gx-sub { color: var(--gx-muted); }\n\n/* ---------- Notification ---------- */\n.gx-toast {\n  position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 2147483647;\n  max-width: 480px; padding: 9px 14px; border-radius: 9px; background: var(--gx-ink); color: #fff;\n  font: 13px/1.4 var(--gx-font); box-shadow: 0 6px 20px rgba(0,0,0,.3);\n}\n.gx-toast.is-err { background: var(--gx-err); }\n";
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

// ===== Module : Contrôle des notes (geschool-controle-notes.js) =====
GXCore.define({"id":"geschool-controle-notes","name":"Contrôle des notes","group":"Geschool","desc":"CSV des notes de CC manquantes, avec reprise","match":["https://geschool.reseau-ges.fr/application*"],"early":false}, function (GX) {
(function () {
  'use strict';

  const ECOLES = [
    ['ESGI-TOULOUSE', 'BCH_SE1_000_ALT'],
    ['EFAB-TOULOUSE', 'BCH_SE1_000_ALT'],
    ['ENGDE TOULOUSE', 'NV6_SE1_000_ALT'],
    ['ISA-TOULOUSE', 'BCH_SE3_000_ALT'],
    ['MAESTRIS-BTS-TOULOUSE', 'BTS_SE1_000_ALT'],
    ['PPA-SPORT-TOULOUSE', 'BCH_SE1_000_ALT'],
    ['PPA-TOULOUSE', 'BCH_SE1_000_ALT'],
  ];

  const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
  const flat = s => norm(s).replace(/[-_]/g, ' ');
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const waitFor = async (fn, ms = 3000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { const r = fn(); if (r) return r; await sleep(150); }
    return null;
  };
  const visible = e => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth
      && getComputedStyle(e).visibility !== 'hidden';
  };
  const fire = (el, types, xy) => {
    const o = { bubbles: true, cancelable: true, view: window };
    if (xy) {
      const r = el.getBoundingClientRect();
      o.button = 0;
      o.clientX = Math.round(r.left + r.width / 2);
      o.clientY = Math.round(r.top + r.height / 2);
    }
    types.forEach(t => el.dispatchEvent(new MouseEvent(t, o)));
  };
  const clickAll = el => fire(el, ['mouseover', 'mousedown', 'mouseup', 'click'], true);
  const real = c => c.textContent.trim() && !/^chargement/.test(norm(c.textContent));
  const visibleOpts = () => [...document.querySelectorAll('[class*="combo-list-item"],[role="option"]')]
    .filter(e => visible(e) && real(e));
  const listEl = input => document.getElementById(input.getAttribute('aria-owns'));
  const isOpen = input => { const l = listEl(input); return !!(l && visible(l)); };
  const optsOf = input => {
    const l = listEl(input);
    const a = l && visible(l) ? [...l.children].filter(real) : [];
    return a.length ? a : visibleOpts();
  };

  const today = new Date();
  const p2 = n => (n < 10 ? '0' : '') + n;
  const schoolStart = today.getMonth() + 1 >= 8 ? today.getFullYear() : today.getFullYear() - 1;
  const defAnnee = schoolStart + '-' + (schoolStart + 1);
  const dateStr = today.getFullYear() + '-' + p2(today.getMonth() + 1) + '-' + p2(today.getDate());

  // ---------- Fenetre ----------
  const SID = 'notes';
  const ss = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  let logLines = [];
  try { logLines = JSON.parse(ss.get('gesx_log_' + SID) || '[]'); } catch (e) {}
  const { root: ui, body } = GX.panel({ title: 'Contrôle des notes' });
  body.innerHTML =
    '<div class="gx-section" data-r="form"><div class="gx-row">'
    + '<label class="gx-field">Année <input class="an" type="text" size="9" value="' + defAnnee + '"></label>'
    + '<label class="gx-field">Semestre <select><option value="1">1</option><option value="2">2</option></select></label></div>'
    + '<div class="gx-row">'
    + '<label class="gx-field gx-grow">Promotion contient <input class="fp gx-full" type="text" placeholder="(toutes)"></label>'
    + '<label class="gx-field gx-grow">Classe contient <input class="fc gx-full" type="text" placeholder="(toutes)"></label></div>'
    + '<div class="ec"></div></div>'
    + '<div class="gx-status" data-r="status">Prêt</div>'
    + '<div class="gx-log" data-r="log"></div>'
    + '<div class="gx-actions">'
    + '<button class="gx-btn is-primary" data-a="run">Lancer / reprendre</button>'
    + '<button class="gx-btn" data-a="stop">Stop</button>'
    + '<button class="gx-btn" data-a="reset">Recommencer</button>'
    + '<button class="gx-btn" data-a="forget" title="Oublie les promotions sans classe mémorisées">Oublier les vides</button>'
    + '<button class="gx-btn" data-a="csv">Télécharger CSV</button>'
    + '<span class="gx-spacer"></span>'
    + '<button class="gx-btn is-ghost" data-a="copy">Copier le log</button>'
    + '<button class="gx-btn is-ghost" data-a="clear">Vider</button></div>';
  const inAn = body.querySelector('.an'), selSem = body.querySelector('select');
  const inPromo = body.querySelector('.fp'), inClasse = body.querySelector('.fc');
  const boxEc = body.querySelector('.ec');
  const logBox = body.querySelector('[data-r="log"]'), statusEl = body.querySelector('[data-r="status"]');
  const drawLog = () => { logBox.textContent = ''; logLines.forEach(l => GX.logLine(logBox, l, / ERREUR /.test(l) ? 'err' : '')); };
  drawLog();
  const say = m => { statusEl.textContent = m; };
  const log = (m, isErr) => {
    const t = new Date().toLocaleTimeString('fr-FR');
    const line = '[' + t + '] ' + (isErr ? 'ERREUR ' : '') + m;
    logLines.push(line);
    if (logLines.length > 300) { logLines.shift(); if (logBox.firstChild) logBox.removeChild(logBox.firstChild); }
    ss.set('gesx_log_' + SID, JSON.stringify(logLines));
    GX.logLine(logBox, line, isErr ? 'err' : '');
    (isErr ? console.error : console.log)('[GES notes]', m);
  };
  const checks = GX.checkList(boxEc, ECOLES.map(e => e[0]));

  let busy = false, stopFlag = false;
  const HEAD = ['École', 'Promotion', 'Classe', 'Matière', 'Nb étudiants', 'Nb colonnes CC', 'Détail notes saisies',
    'CC sans note', 'Statut'];
  // Une sauvegarde par annee + semestre (changer de semestre n'efface plus l'autre) et la derniere selection
  const SKEY0 = 'gesx_state_' + SID;
  const LKEY = 'gesx_last_' + SID;
  let state = null, dead = false, autoCancel = false;
  const keyOf = (annee, sem) => SKEY0 + '_' + annee + '_S' + sem;
  const loadState = (annee, sem) => { try { return JSON.parse(ss.get(keyOf(annee, sem)) || 'null'); } catch (e) { return null; } };
  const saveState = () => {
    if (!state || dead) return;
    ss.set(keyOf(state.params.annee, state.params.sem), JSON.stringify(state));
    ss.set(LKEY, JSON.stringify(state.params));
  };
  const dataAll = () => state ? Object.keys(state.res).reduce((a, k) => a.concat(state.res[k]), []) : [];
  const nbDone = st => Object.keys(st.done).filter(k => k.indexOf('C|') === 0).length;
  // Memoire des promotions sans classe, par annee + semestre (independante de la sauvegarde de progression)
  const EKEY = 'gesx_empty_' + SID;
  let empties = {};
  try { empties = JSON.parse(ss.get(EKEY) || '{}') || {}; } catch (e) {}
  const saveEmpties = () => ss.set(EKEY, JSON.stringify(empties));
  const ekey = (annee, sem, ecole, promo) => [annee, sem, ecole, promo].join('|');
  const partRows = ck => {
    const p = (state && state.part && state.part[ck]) || {};
    return Object.keys(p).sort((a, b) => parseInt(a, 10) - parseInt(b, 10)).map(k => p[k]);
  };

  const topCombo = cap => {
    const c = [...document.querySelectorAll('div')].find(d => !d.children.length && d.textContent.trim() === cap && visible(d));
    const box = c && c.parentElement && c.parentElement.parentElement;
    return box && box.querySelector('.x-form-field-wrap');
  };

  async function closeList(input, trig) {
    if (isOpen(input)) { fire(trig, ['click']); await waitFor(() => !isOpen(input), 1500); }
  }
  // Ouvre la liste une seule fois et attend les vraies options (hors "Chargement...").
  async function openList(wrap, ms, tries) {
    const input = wrap.querySelector('input'), trig = wrap.querySelector('img.x-form-trigger');
    for (let k = 0; k < tries; k++) {
      if (!isOpen(input)) fire(trig, ['click']);
      const got = await waitFor(() => (isOpen(input) && optsOf(input).length) ? optsOf(input) : null, ms);
      if (got) { await sleep(300); return optsOf(input).length ? optsOf(input) : got; }
      await closeList(input, trig);
      await sleep(1500);
    }
    return [];
  }
  async function unlocked(wrap, label) {
    if (!wrap) throw new Error('menu introuvable : ' + label);
    if (!await waitFor(() => !wrap.classList.contains('x-masked'), 8000)) throw new Error(label + ' reste verrouillé');
  }

  async function selectIn(wrap, wanted, label) {
    await unlocked(wrap, label);
    const input = wrap.querySelector('input'), trig = wrap.querySelector('img.x-form-trigger');
    const w = flat(wanted);
    if (input.value && flat(input.value) === w) return;
    const find = o => o.find(x => flat(x.textContent) === w) || o.find(x => flat(x.textContent).includes(w));
    let opt = null, names = [];
    for (let k = 0; k < 3 && !opt; k++) {
      const o = await openList(wrap, 8000, 1);
      names = o.map(x => x.textContent.trim());
      opt = find(o);
      if (!opt) { await closeList(input, trig); await sleep(1200); }
    }
    if (!opt) throw new Error('« ' + wanted + ' » absent de ' + label + '. Options : ' + (names.join(' | ') || 'liste vide'));
    fire(opt, ['mouseover', 'mousedown', 'mouseup', 'click']);
    if (!await waitFor(() => flat(input.value) === flat(opt.textContent), 3000))
      throw new Error('sélection non prise en compte pour ' + label);
    await sleep(700);
  }

  async function listOptions(wrap, label) {
    await unlocked(wrap, label);
    const input = wrap.querySelector('input'), trig = wrap.querySelector('img.x-form-trigger');
    const o = await openList(wrap, 8000, 3);
    const names = o.map(x => x.textContent.trim()).filter(Boolean);
    await closeList(input, trig);
    await sleep(500);
    const seen = {};
    return names.filter(n => {
      if (seen[n] || /^(toutes?|selectionnez.*|chargement.*)$/.test(norm(n))) return false;
      seen[n] = 1; return true;
    });
  }

  const leafText = re => [...document.querySelectorAll('span,div,td,label')]
    .filter(e => !ui.contains(e) && e.children.length === 0 && visible(e) && re.test(norm(e.textContent)));

  const matHead = () => [...document.querySelectorAll('.x-grid3-hd-inner')]
    .filter(visible).find(e => /^matieres?$/.test(norm(e.textContent)));
  const matPanel = () => { const h = matHead(); return h && h.closest('.x-grid-panel'); };
  const matRows = panel => [...panel.querySelectorAll('.x-grid3-row')].filter(visible);
  const matName = (row) => {
    const h = matHead();
    const id = h && h.getAttribute('x-col');
    const cell = id && (row.querySelector('.x-grid3-col-' + id) || row.querySelector('.x-grid3-td-' + id));
    return ((cell || row).textContent || '').replace(/\s+/g, ' ').trim();
  };
  const matCell = (row) => {
    const h = matHead();
    const id = h && h.getAttribute('x-col');
    return (id && row.querySelector('.x-grid3-td-' + id)) || row.querySelector('td.x-grid3-cell') || row;
  };

  const nexamHead = () => [...document.querySelectorAll('.x-grid3-hd-inner')]
    .filter(visible).find(e => e.getAttribute('x-col') === 'nexam');
  const notesSig = () => {
    const t = leafText(/^notes - /).map(e => e.textContent.trim()).join('|');
    const h = nexamHead();
    const p = h && h.closest('.x-grid-panel');
    const r = p ? [...p.querySelectorAll('.x-grid3-row')].map(x => x.textContent).join('|') : '';
    return t + '##' + r;
  };
  function readNotes() {
    const h = nexamHead();
    if (!h) throw new Error('grille des notes introuvable');
    const panel = h.closest('.x-grid-panel') || document;
    const heads = [...panel.querySelectorAll('.x-grid3-hd-inner')].filter(visible)
      .map(e => ({ id: e.getAttribute('x-col') || '', label: e.textContent.trim() }));
    const ccs = heads.filter(x => /^cc\d+$/.test(x.id));
    const rows = [...panel.querySelectorAll('.x-grid3-row')];
    const filled = id => rows.filter(r => {
      const c = r.querySelector('.x-grid3-col-' + id);
      return c && c.textContent.replace(/\u00a0/g, '').trim() !== '';
    }).length;
    const n = rows.length;
    const cc = ccs.map(c => ({ label: c.label || c.id.toUpperCase(), f: filled(c.id) }));
    const ex = filled('nexam');
    return { n: n, cc: cc, ex: ex };
  }

  function findMenu() {
    const all = leafText(/^saisie des notes/).filter(e => !e.closest('.x-tab-strip'));
    return all.find(e => norm(e.textContent).includes('planning')) || all[0] || null;
  }

  async function expandGroups(panel) {
    const hds = [...panel.querySelectorAll('.x-grid-group-collapsed .x-grid-group-hd')];
    if (!hds.length) return;
    hds.forEach(h => clickAll(h));
    await sleep(500);
  }

  async function setFilters(ecole, promo, sem, annee) {
    await selectIn(topCombo('Année Scolaire'), annee, 'Année Scolaire');
    await selectIn(topCombo('Ecole'), ecole, 'Ecole');
    await sleep(800);
    await selectIn(topCombo('Promotion'), promo, 'Promotion');
    await sleep(800);
    await selectIn(topCombo('Semestre'), 'Semestre ' + sem, 'Semestre');
    await sleep(800);
  }

  async function collectClasse(ecole, promo, cls, sem, annee, ck) {
    const out = [];
    const part = (state.part[ck] = state.part[ck] || {});
    await setFilters(ecole, promo, sem, annee);
    await selectIn(topCombo('Classe / Groupe'), cls, 'Classe / Groupe');

    const item = findMenu();
    if (!item) throw new Error('« Saisie des notes [GES-Planning] » introuvable (menu replié ?)');
    clickAll(item);

    const titleOk = () => leafText(/^matieres/).some(e => flat(e.textContent).includes(flat(cls)));
    await waitFor(titleOk, 10000);
    const panel = await waitFor(matPanel, 8000);
    if (!panel) throw new Error('liste des matières introuvable');
    await sleep(1200);
    await expandGroups(panel);
    const n = matRows(panel).length;
    if (!n) {
      out.push([ecole, promo, cls, '', 0, '', '', '', 'Aucune matière']);
      log(cls + ' : aucune matière');
      return { mat: 0, pb: 0, out: out, complete: true };
    }
    const names = matRows(panel).map(matName);
    let pb = 0, errs = 0;
    for (let k = 0; k < names.length; k++) {
      if (stopFlag) break;
      const pkey = k + '|' + names[k];
      if (part[pkey]) { out.push(part[pkey]); if (part[pkey][8] !== 'OK') pb++; continue; }
      say(ecole + ' / ' + promo + ' / ' + cls + ' : matière ' + (k + 1) + '/' + names.length + ' ' + names[k]);
      try {
        const p2x = matPanel();
        const rows = p2x ? matRows(p2x) : [];
        const row = rows[k];
        if (!row) throw new Error('ligne matière introuvable');
        const before = notesSig();
        clickAll(matCell(row));
        await waitFor(() => notesSig() !== before, 6000);
        await sleep(900);
        const r = readNotes();
        const ccAny = r.cc.some(c => c.f > 0), exAny = r.ex > 0;
        let s;
        if (r.n === 0) s = 'Aucun étudiant';
        else if (!ccAny && !exAny) s = 'Aucune note';
        else if (!ccAny) s = 'Pas de note de CC';
        else if (!exAny) s = 'Pas de note d\'Exam';
        else s = 'OK';
        if (s !== 'OK') { pb++; log('  ' + cls + ' / ' + names[k] + ' : ' + s); }
        const detail = r.cc.map(c => c.label + ' ' + c.f + '/' + r.n).concat(['Exam ' + r.ex + '/' + r.n]).join(' | ');
        const vides = r.cc.length ? r.cc.filter(c => c.f === 0).map(c => c.label).join(' | ') : 'aucune colonne CC';
        const nrow = [ecole, promo, cls, names[k], r.n, r.cc.length, detail, vides, s];
        out.push(nrow); part[pkey] = nrow; saveState();
      } catch (err) {
        if (!topCombo('Année Scolaire')) throw err;
        pb++; errs++;
        out.push([ecole, promo, cls, names[k], '', '', '', '', 'ERREUR : ' + err.message]);
        log(cls + ' / ' + names[k] + ' : ' + err.message, true);
        console.log('Geschool notes, erreur', ecole, promo, cls, names[k], err);
      }
    }
    log(ecole + ' / ' + promo + ' / ' + cls + ' : ' + names.length + ' matières, ' + pb + ' à signaler');
    return { mat: names.length, pb: pb, out: out, complete: !stopFlag && !errs };
  }

  const esc = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  function downloadCsv(annee, sem) {
    const data = dataAll();
    if (!data.length) { say('Rien à télécharger pour le moment.'); return; }
    const csv = '\uFEFF' + [HEAD].concat(data).map(r => r.map(esc).join(';')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'controle_notes_' + annee + '_S' + sem + '_' + dateStr + '.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    log('CSV téléchargé (' + data.length + ' lignes)');
  }

  async function run(auto) {
    if (busy) return;
    const annee = inAn.value.trim();
    if (!/^\d{4}-\d{4}$/.test(annee)) { say('Année invalide (ex. 2026-2027).'); return; }
    const sem = selSem.value;
    const fp = flat(inPromo.value), fc = flat(inClasse.value);
    const todo = ECOLES.filter((e, i) => checks()[i].checked);
    if (!todo.length) { say('Aucune école cochée.'); return; }
    const params = { annee: annee, sem: sem, fp: inPromo.value.trim(), fc: inClasse.value.trim(), ecoles: todo.map(e => e[0]) };
    const old = loadState(annee, sem);
    if (old && old.params) {
      state = old;
      state.params = params;
      state.part = state.part || {};
      state.lp = state.lp || {};
      state.lc = state.lc || {};
      log('Reprise : ' + nbDone(state) + ' classe(s) et '
        + Object.keys(state.done).filter(k => k.indexOf('S|') === 0).length + ' école(s) déjà faite(s)');
    } else {
      state = { params: params, done: {}, res: {}, part: {}, lp: {}, lc: {}, running: true, tries: 0 };
    }
    let fails = 0;
    state.running = true;
    if (!auto) state.tries = 0;
    saveState();
    busy = true; stopFlag = false;
    log('Début : ' + annee + ', semestre ' + sem + ', ' + todo.length + ' école(s)');
    const res = [];
    for (const e of todo) {
      if (stopFlag) { res.push(e[0] + ' : non traitée (arrêt)'); continue; }
      if (state.done['S|' + e[0]]) { res.push(e[0] + ' : déjà traitée (sauvegarde)'); log(e[0] + ' : déjà traitée (sauvegarde)'); continue; }
      let nbCl = 0, nbMat = 0, nbPb = 0, nbErr = 0;
      try {
        // la liste des promotions est gardée dans la sauvegarde : pas de relecture à la reprise
        let promos = state.lp[e[0]];
        if (!promos) {
          say(e[0] + ' : lecture des promotions...');
          await selectIn(topCombo('Année Scolaire'), annee, 'Année Scolaire');
          await selectIn(topCombo('Ecole'), e[0], 'Ecole');
          await sleep(1500);
          promos = await listOptions(topCombo('Promotion'), 'Promotion');
          if (!promos.length) throw new Error('liste des promotions vide');
          state.lp[e[0]] = promos;
          saveState();
        }
        if (fp) promos = promos.filter(p => flat(p).includes(fp));
        log(e[0] + ' : ' + promos.length + ' promotion(s)');
        for (const promo of promos) {
          if (stopFlag) break;
          const pk = 'P|' + e[0] + '|' + promo;
          if (state.done[pk]) { log(promo + ' : déjà faite (sauvegarde)'); continue; }
          const ek = ekey(annee, sem, e[0], promo);
          if (empties[ek]) {
            const rk = 'E|' + e[0] + '|' + promo;
            if (!state.res[rk]) state.res[rk] = [[e[0], promo, '', '', '', '', '', '', 'Aucune classe (mémorisé)']];
            state.done[pk] = 1; saveState();
            log(promo + ' : aucune classe (mémorisé), ignorée');
            continue;
          }
          try {
            const lck = e[0] + '|' + promo;
            let classes = state.lc[lck], vide = false;
            if (!classes) {
              say(e[0] + ' / ' + promo + ' : lecture des classes...');
              await setFilters(e[0], promo, sem, annee);
              await sleep(700);
              try {
                classes = await listOptions(topCombo('Classe / Groupe'), 'Classe / Groupe');
              } catch (err) {
                // Une promotion sans classe laisse le menu « Classe / Groupe » verrouillé : c'est un vide, pas une erreur
                if (!/reste verrouillé/.test(err.message) || !topCombo('Année Scolaire')) throw err;
                const w = topCombo('Classe / Groupe');
                if (w && await waitFor(() => !w.classList.contains('x-masked'), 7000)) classes = await listOptions(topCombo('Classe / Groupe'), 'Classe / Groupe');
                else { classes = []; log(promo + ' : menu Classe / Groupe verrouillé, promotion sans classe'); }
              }
              vide = !classes.length;
              if (!vide) { state.lc[lck] = classes; saveState(); }
            }
            if (fc) classes = classes.filter(c => flat(c).includes(fc));
            log(promo + ' : ' + classes.length + ' classe(s)');
            if (!classes.length) {
              if (vide) { empties[ek] = 1; saveEmpties(); log(promo + ' : aucune classe, mémorisé pour ' + annee + ' S' + sem); }
              state.res['E|' + e[0] + '|' + promo] = [[e[0], promo, '', '', '', '', '', '', vide ? 'Aucune classe' : 'Aucune classe ne correspond au filtre']];
              if (!fc) state.done[pk] = 1;
              saveState();
              continue;
            }
            let allOk = true;
            for (const cls of classes) {
              if (stopFlag) { allOk = false; break; }
              const ck = 'C|' + e[0] + '|' + promo + '|' + cls;
              if (state.done[ck]) { continue; }
              let s2 = null, lastErr = null;
              for (let a = 0; a < 3 && !s2 && !stopFlag; a++) {
                try {
                  if (!topCombo('Année Scolaire')) {
                    say('Session perdue ? Reconnecte-toi, la reprise est automatique.');
                    log('Barre du haut absente, attente de la reconnexion (10 min max)', true);
                    if (!await waitFor(() => stopFlag || topCombo('Année Scolaire'), 600000)) throw new Error('reconnexion non détectée');
                    if (stopFlag) throw new Error('arrêt demandé');
                    await sleep(3000);
                  }
                  s2 = await collectClasse(e[0], promo, cls, sem, annee, ck);
                } catch (err) {
                  lastErr = err;
                  log(promo + ' / ' + cls + ' : ' + err.message + ' (essai ' + (a + 1) + '/3)', true);
                  console.log('Geschool notes, erreur classe', e[0], promo, cls, err);
                  await sleep(2000);
                }
              }
              if (s2) {
                state.res[ck] = s2.out;
                if (s2.complete) { state.done[ck] = 1; delete state.part[ck]; state.tries = 0; fails = 0; } else { allOk = false; }
                saveState();
                nbCl++; nbMat += s2.mat; nbPb += s2.pb;
              } else {
                allOk = false;
                if (!stopFlag) {
                  nbErr++;
                  state.res[ck] = partRows(ck).concat([[e[0], promo, cls, '', '', '', '', '', 'ERREUR classe : ' + lastErr.message]]);
                  saveState();
                  if (++fails >= 3) { stopFlag = true; log('3 classes en échec de suite : arrêt, progression sauvegardée', true); }
                }
              }
            }
            if (allOk && !fc) { state.done[pk] = 1; saveState(); }
          } catch (err) {
            nbErr++;
            state.res['E|' + e[0] + '|' + promo] = [[e[0], promo, '', '', '', '', '', '', 'ERREUR promotion : ' + err.message]];
            saveState();
            log(e[0] + ' / ' + promo + ' : ' + err.message, true);
            console.log('Geschool notes, erreur promotion', e[0], promo, err);
          }
        }
        if (!stopFlag && !fp && promos.every(p => state.done['P|' + e[0] + '|' + p])) { state.done['S|' + e[0]] = 1; saveState(); }
        res.push(e[0] + ' : ' + nbCl + ' classes, ' + nbMat + ' matières, ' + nbPb + ' à signaler'
          + (nbErr ? ', ' + nbErr + ' erreurs' : ''));
      } catch (err) {
        res.push(e[0] + ' : ÉCHEC : ' + err.message);
        log(e[0] + ' : ' + err.message, true);
        console.log('Geschool notes, échec', e[0], err);
      }
      log(res[res.length - 1]);
      say(res.join('\n'));
    }
    if (dead) { busy = false; return; }
    state.running = false;
    saveState();
    const r = (stopFlag ? 'Arrêté, progression sauvegardée (Lancer / reprendre pour continuer).' : 'Terminé') + ' (' + annee + ', semestre ' + sem + ').\n' + res.join('\n');
    say(r);
    log(stopFlag ? 'Arrêté, progression sauvegardée' : 'Terminé');
    downloadCsv(annee, sem);
    busy = false;
  }

  ui.addEventListener('click', e => {
    const a = e.target.getAttribute && e.target.getAttribute('data-a');
    if (a === 'run') run();
    if (a === 'reset') {
      // marche aussi quand un traitement ou une reprise automatique tourne : on efface, on fige l'ancien traitement, on recharge
      dead = true; stopFlag = true; autoCancel = true;
      ss.set(keyOf(inAn.value.trim(), selSem.value), '');
      try { const l = JSON.parse(ss.get(LKEY) || 'null'); if (l && l.annee) ss.set(keyOf(l.annee, l.sem), ''); } catch (err) {}
      log('Sauvegarde effacée : le prochain lancement repart du début (la mémoire des promotions sans classe est conservée)');
      if (busy) { say('Sauvegarde effacée, rechargement de la page...'); setTimeout(() => location.reload(), 600); }
      else { state = null; dead = false; stopFlag = false; say('Sauvegarde effacée.'); }
    }
    if (a === 'stop') {
      stopFlag = true; autoCancel = true;
      if (busy) { say('Arrêt demandé, le CSV partiel sera généré...'); log('Arrêt demandé'); }
      else {
        const cur = loadState(inAn.value.trim(), selSem.value);
        if (cur) { cur.running = false; ss.set(keyOf(cur.params.annee, cur.params.sem), JSON.stringify(cur)); }
        say('Reprise automatique annulée.'); log('Reprise automatique annulée');
      }
    }
    if (a === 'forget') { empties = {}; saveEmpties(); log('Mémoire des promotions sans classe effacée'); say('Mémoire des vides effacée.'); }
    if (a === 'csv') downloadCsv(inAn.value.trim(), selSem.value);
    if (a === 'copy') navigator.clipboard.writeText(logLines.join('\n')).then(() => say('Log copié'));
    if (a === 'clear') { logLines = []; ss.set('gesx_log_' + SID, '[]'); logBox.textContent = ''; }
  });
  // Reprise automatique apres rechargement de la page ou reconnexion
  // ancienne sauvegarde unique -> sauvegarde par annee + semestre
  try {
    const leg = JSON.parse(ss.get(SKEY0) || 'null');
    if (leg && leg.params && !ss.get(keyOf(leg.params.annee, leg.params.sem))) {
      ss.set(keyOf(leg.params.annee, leg.params.sem), JSON.stringify(leg));
      ss.set(LKEY, JSON.stringify(leg.params));
    }
    if (leg) ss.set(SKEY0, '');
  } catch (e) {}
  let last = null;
  try { last = JSON.parse(ss.get(LKEY) || 'null'); } catch (e) {}
  if (last && last.annee) {
    inAn.value = last.annee; selSem.value = last.sem;
    inPromo.value = last.fp || ''; inClasse.value = last.fc || '';
    checks().forEach((c, i) => { c.checked = (last.ecoles || []).indexOf(ECOLES[i][0]) >= 0; });
  }
  const st0 = last && last.annee ? loadState(last.annee, last.sem) : null;
  const nEmp = Object.keys(empties).length;
  if (nEmp) log('Mémoire : ' + nEmp + ' promotion(s) sans classe connue(s)');
  if (st0) {
    log('Sauvegarde trouvée : ' + nbDone(st0) + ' classe(s) faite(s), '
      + Object.keys(st0.done).filter(k => k.indexOf('S|') === 0).length + ' école(s) terminée(s)' + (st0.running ? ' (traitement interrompu)' : ''));
    if (st0.running && (st0.tries || 0) < 5) {
      inAn.value = st0.params.annee; selSem.value = st0.params.sem;
      inPromo.value = st0.params.fp; inClasse.value = st0.params.fc;
      checks().forEach((c, i) => { c.checked = st0.params.ecoles.indexOf(ECOLES[i][0]) >= 0; });
      st0.tries = (st0.tries || 0) + 1;
      ss.set(keyOf(st0.params.annee, st0.params.sem), JSON.stringify(st0));
      log('Reprise automatique (essai ' + st0.tries + '/5), attente de la barre du haut...');
      (async () => {
        const ok = await waitFor(() => autoCancel || topCombo('Année Scolaire'), 300000);
        if (autoCancel) return;
        if (!ok) { log('Barre du haut introuvable : reconnecte-toi puis clique sur Lancer / reprendre', true); return; }
        await sleep(3000);
        if (autoCancel) return;
        run(true);
      })();
    }
  }
})();
});

// ===== Module : Dépôt des bulletins (geschool-depot-bulletins.js) =====
GXCore.define({"id":"geschool-depot-bulletins","name":"Dépôt des bulletins","group":"Geschool","desc":"Dépose chaque PDF d'un dossier dans les Documents (Scolarité) de l'étudiant","match":["https://geschool.reseau-ges.fr/application*"],"early":false}, function (GX) {
(function () {
  'use strict';

  const TOP_CAPS = ['Année Scolaire', 'Ecole', 'Promotion', 'Semestre', 'Session',
    'Option / Filière', 'Classe / Groupe', 'Spécialisation'];

  const ECOLES = ['ESGI-TOULOUSE', 'EFAB-TOULOUSE', 'ENGDE TOULOUSE', 'ISA-TOULOUSE',
    'MAESTRIS-BTS-TOULOUSE', 'PPA-SPORT-TOULOUSE', 'PPA-TOULOUSE'];

  // [école, code promotion, classe] : même table que la saisie du suivi
  const TRI = [
    ['ESGI-TOULOUSE','BCH_SE1_000_ALT','1ESGI'], ['ESGI-TOULOUSE','BCH_SE1_000_INI','1ESGI'],
    ['ESGI-TOULOUSE','BCH_SE2_000_ALT','2ESGI'], ['ESGI-TOULOUSE','BCH_SE2_000_INI','2ESGI'],
    ['ESGI-TOULOUSE','BCH_SE3_000_ALT','3ESGI'], ['ESGI-TOULOUSE','BCH_SE3_000_INI','3ESGI'],
    ['ESGI-TOULOUSE','MAS_SE1_000_ALT','4ESGI'], ['ESGI-TOULOUSE','MAS_SE1_000_INI','4ESGI'],
    ['ESGI-TOULOUSE','MAS_SE2_000_ALT','5ESGI'], ['ESGI-TOULOUSE','MAS_SE2_000_INI','5ESGI'],
    ['EFAB-TOULOUSE','BCH_SE1_000_ALT','1EFAB'], ['EFAB-TOULOUSE','BCH_SE1_000_INI','1EFAB'],
    ['EFAB-TOULOUSE','BCH_SE2_000_ALT','2EFAB'], ['EFAB-TOULOUSE','BCH_SE2_000_INI','2EFAB'],
    ['EFAB-TOULOUSE','BCH_SE3_000_ALT','3EFAB'], ['EFAB-TOULOUSE','BCH_SE3_000_INI','3EFAB'],
    ['EFAB-TOULOUSE','BTS_SE1_000_ALT','1BTS PI'], ['EFAB-TOULOUSE','BTS_SE1_000_INI','1BTS PI'],
    ['EFAB-TOULOUSE','BTS_SE2_000_ALT','2BTS PI'], ['EFAB-TOULOUSE','BTS_SE2_000_INI','2BTS PI'],
    ['EFAB-TOULOUSE','MAS_SE1_000_ALT','4EFAB'], ['EFAB-TOULOUSE','MAS_SE1_000_INI','4EFAB'],
    ['EFAB-TOULOUSE','MAS_SE2_000_ALT','5EFAB'], ['EFAB-TOULOUSE','MAS_SE2_000_INI','5EFAB'],
    ['ENGDE TOULOUSE','NV6_SE1_000_ALT','1ENGDE DCG'], ['ISA-TOULOUSE','BCH_SE3_000_ALT','3ISA'],
    ['ISA-TOULOUSE','BCH_SE3_000_INI','3ISA'], ['ISA-TOULOUSE','BTS_SE1_000_ALT','1BTS ISA'],
    ['ISA-TOULOUSE','BTS_SE1_000_INI','1BTS ISA'], ['ISA-TOULOUSE','BTS_SE2_000_ALT','2BTS ISA'],
    ['ISA-TOULOUSE','BTS_SE2_000_INI','2BTS ISA'], ['ISA-TOULOUSE','MAS_SE1_000_ALT','4ISA'],
    ['ISA-TOULOUSE','MAS_SE1_000_INI','4ISA'], ['ISA-TOULOUSE','MAS_SE2_000_ALT','5ISA'],
    ['ISA-TOULOUSE','MAS_SE2_000_INI','5ISA'], ['MAESTRIS-BTS-TOULOUSE','BTS_SE1_000_ALT','1BTS ERA'],
    ['MAESTRIS-BTS-TOULOUSE','BTS_SE1_000_INI','1BTS ERA'],
    ['MAESTRIS-BTS-TOULOUSE','BTS_SE2_000_ALT','2BTS ERA'],
    ['MAESTRIS-BTS-TOULOUSE','BTS_SE2_000_INI','2BTS ERA'], ['PPA-SPORT-TOULOUSE','BCH_SE1_000_ALT','1PPA SPORT'],
    ['PPA-SPORT-TOULOUSE','BCH_SE1_000_INI','1PPA SPORT'], ['PPA-SPORT-TOULOUSE','BCH_SE2_000_ALT','2PPA SPORT'],
    ['PPA-SPORT-TOULOUSE','BCH_SE2_000_INI','2PPA SPORT'], ['PPA-SPORT-TOULOUSE','BCH_SE3_000_ALT','3PPA SPORT'],
    ['PPA-SPORT-TOULOUSE','BCH_SE3_000_INI','3PPA SPORT'], ['PPA-SPORT-TOULOUSE','MAS_SE1_000_ALT','4PPA SPORT'],
    ['PPA-SPORT-TOULOUSE','MAS_SE1_000_INI','4PPA SPORT'], ['PPA-SPORT-TOULOUSE','MAS_SE2_000_ALT','5PPA SPORT'],
    ['PPA-SPORT-TOULOUSE','MAS_SE2_000_INI','5PPA SPORT'], ['PPA-SPORT-TOULOUSE','NV5_SE1_000_ALT','NV5 PPA'],
    ['PPA-TOULOUSE','BCH_SE1_000_ALT','1PPA'], ['PPA-TOULOUSE','BCH_SE1_000_INI','1PPA'],
    ['PPA-TOULOUSE','BCH_SE2_000_ALT','2PPA'], ['PPA-TOULOUSE','BCH_SE2_000_INI','2PPA'],
    ['PPA-TOULOUSE','BCH_SE3_000_ALT','3PPA'], ['PPA-TOULOUSE','BCH_SE3_000_INI','3PPA'],
    ['PPA-TOULOUSE','MAS_SE1_000_ALT','4PPA'], ['PPA-TOULOUSE','MAS_SE1_000_INI','4PPA'],
    ['PPA-TOULOUSE','MAS_SE2_000_ALT','5PPA'], ['PPA-TOULOUSE','MAS_SE2_000_INI','5PPA'],
    ['PPA-TOULOUSE','NV5_SE1_000_ALT','NV5 PPA'], ['PPA-TOULOUSE','NV5_SE2_000_ALT','NV5 PPA'],
  ];
  const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';

  /* ---------- outils (mêmes que la saisie du suivi) ---------- */
  const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
  const flat = s => norm(s).replace(/[-_]/g, ' ');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const waitFor = async (fn, ms = 3000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { const r = fn(); if (r) return r; await sleep(100); }
    return null;
  };
  const visible = e => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth
      && getComputedStyle(e).visibility !== 'hidden';
  };
  const fire = (el, types, xy) => {
    const o = { bubbles: true, cancelable: true, view: window };
    if (xy) {
      const r = el.getBoundingClientRect();
      o.button = 0;
      o.clientX = Math.round(r.left + r.width / 2);
      o.clientY = Math.round(r.top + r.height / 2);
    }
    types.forEach(t => el.dispatchEvent(new MouseEvent(t, o)));
  };
  const CLICK = ['mouseover', 'mousedown', 'mouseup', 'click'];
  const setText = (el, v) => {
    el.focus(); el.value = v;
    ['input', 'keyup', 'change'].forEach(t => el.dispatchEvent(new Event(t, { bubbles: true })));
    el.blur();
  };
  const visibleOpts = () => [...document.querySelectorAll('[class*="combo-list-item"],[role="option"]')].filter(visible);
  const optsOf = input => {
    const l = document.getElementById(input.getAttribute('aria-owns'));
    const a = l && visible(l) ? [...l.children].filter(c => c.textContent.trim()) : [];
    return a.length ? a : visibleOpts();
  };

  /* ---------- fenêtre ---------- */
  const { root: ui, body } = GX.panel({ title: 'Dépôt des bulletins' });
  body.innerHTML = '<div class="gx-section"><div class="gx-grid">'
    + '<span>Dossier</span><input type="file" data-r="dir" webkitdirectory multiple>'
    + '<span>École</span><select data-r="ecole">' + ECOLES.map(e => '<option>' + esc(e) + '</option>').join('') + '</select>'
    + '<span>Promotion</span><select data-r="promo"></select>'
    + '<span>Semestre</span><select data-r="sem">' + [1, 2, 3, 4, 5, 6].map(n => '<option value="' + n + '">Semestre ' + n + '</option>').join('') + '</select>'
    + '<span>Type de document</span><input type="text" data-r="type" placeholder="facultatif">'
    + '<span>Commentaire</span><input type="text" data-r="com" placeholder="facultatif">'
    + '</div>'
    + '<label class="gx-check"><input type="checkbox" data-r="val" checked> valider et enchaîner automatiquement</label>'
    + '<label class="gx-check"><input type="checkbox" data-r="dup" checked> ignorer si un document du même titre existe déjà</label></div>'
    + '<div class="gx-status" data-r="st">Choisis le dossier des bulletins</div>'
    + '<div class="gx-log is-short" data-r="log"></div>'
    + '<div class="gx-actions">'
    + '<button class="gx-btn is-primary" data-a="run">Lancer</button>'
    + '<button class="gx-btn" data-a="stop">Stop</button><span class="gx-spacer"></span>'
    + '<button class="gx-btn is-ghost" data-a="back" title="Fichier précédent">‹</button>'
    + '<button class="gx-btn is-ghost" data-a="skip" title="Passer au fichier suivant">›</button></div>';
  const $ = r => body.querySelector('[data-r="' + r + '"]');
  const btn = a => body.querySelector('[data-a="' + a + '"]');
  const st = $('st'), logBox = $('log');
  const say = m => { st.textContent = m; };
  const log = (m, k) => GX.logLine(logBox, m, k);

  const fillPromos = () => {
    const codes = [...new Map(TRI.filter(r => r[0] === $('ecole').value).map(r => [r[1], r[2]])).entries()];
    $('promo').innerHTML = '<option value="">toutes (essayer chaque promo)</option>'
      + codes.map(([c, cl]) => '<option value="' + esc(c) + '">' + esc(cl + ' · ' + c) + '</option>').join('');
  };
  fillPromos();
  $('ecole').addEventListener('change', fillPromos);

  /* ---------- nom de l'étudiant ---------- */
  const isUpperTok = t => /\p{L}{2}/u.test(t) && t === t.toUpperCase();
  function splitName(s) {
    const toks = s.replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    const fam = toks.filter(isUpperTok), pre = toks.filter(t => !isUpperTok(t));
    if (fam.length) return { fam: fam.join(' '), pre: pre.join(' ') };
    return null;
  }
  // « Bulletin - DUPONT Jean (2).pdf » → DUPONT / Jean
  function nameFromFileName(fname) {
    let b = fname.replace(/\.[^.]+$/, '').replace(/\s*\(\d+\)\s*$/, '');
    if (b.includes(' - ')) b = b.slice(b.indexOf(' - ') + 3);
    return splitName(b);
  }

  // Lecture du PDF, seulement si le nom du fichier ne donne rien
  let pdfReady = null;
  const loadScript = src => new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => ko(new Error('chargement impossible : ' + src));
    document.head.appendChild(s);
  });
  const loadPdfJs = () => pdfReady || (pdfReady = (async () => {
    if (!window.pdfjsLib) await loadScript(PDFJS + 'pdf.min.js');
    if (!window.pdfjsWorker) await loadScript(PDFJS + 'pdf.worker.min.js');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js';
  })());
  async function pdfLines(file) {
    await loadPdfJs();
    const doc = await window.pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const tc = await (await doc.getPage(1)).getTextContent();
    const rows = [];
    tc.items.filter(t => t.str && t.str.trim()).forEach(t => {
      const y = t.transform[5], r = rows.find(r => Math.abs(r.y - y) < 3);
      (r ? r.items : (rows.push({ y, items: [] }), rows[rows.length - 1].items)).push({ x: t.transform[4], s: t.str });
    });
    return rows.sort((a, b) => b.y - a.y).map(r => r.items.sort((a, b) => a.x - b.x).map(i => i.s).join('   '));
  }
  const LABEL_FULL = /(?:^|[^a-z])(?:nom et prenom|nom prenom|prenom et nom|prenom nom|etudiante?|apprenante?|eleve|stagiaire|alternante?|candidate?)\s*(?:\(e\))?\s*:\s*/;
  const LABEL_NOM = /(?:^|[^a-z])nom\s*:\s*/, LABEL_PRE = /(?:^|[^a-z])prenoms?\s*:\s*/;
  const cut = v => v.split(/\s{3,}|\t/)[0].replace(/\s+[^\s:]+\s*:.*$/, '').trim();
  function nameFromLines(lines) {
    let nom = '', pre = '';
    for (let i = 0; i < lines.length; i++) {
      const n = norm(lines[i]);
      const grab = re => { const m = re.exec(n); if (!m) return ''; const v = cut(lines[i].trim().slice(m.index + m[0].length)); return v || cut(lines[i + 1] || ''); };
      const f = grab(LABEL_FULL);
      if (f) return splitName(f) || { fam: f.split(' ').pop(), pre: f.split(' ').slice(0, -1).join(' ') };
      nom = nom || grab(LABEL_NOM); pre = pre || grab(LABEL_PRE);
    }
    return nom ? { fam: nom, pre } : null;
  }
  async function studentOf(e) {
    if (e.who) return e.who;
    let w = nameFromFileName(e.file.name);
    if (!w) {
      say('Lecture du PDF ' + e.file.name + '...');
      w = nameFromLines(await pdfLines(e.file));
    }
    if (!w) throw new Error('nom introuvable (ni dans le nom du fichier, ni dans le PDF)');
    return (e.who = w);
  }

  /* ---------- Geschool : bandeau du haut et recherche ---------- */
  const topCombo = cap => {
    const c = [...document.querySelectorAll('div')].find(d => !d.children.length && d.textContent.trim() === cap && visible(d));
    const box = c && c.parentElement && c.parentElement.parentElement;
    return box && box.querySelector('.x-form-field-wrap');
  };
  const topInputs = () => TOP_CAPS.map(c => topCombo(c)).filter(Boolean)
    .map(w => w.querySelector('input')).filter(Boolean);
  const clearSession = () => {
    const w = topCombo('Session'), i = w && w.querySelector('input');
    if (i && /^\d{6,}$/.test(i.value.trim())) setText(i, '');
  };

  async function selectIn(wrap, wanted, label) {
    if (!wrap) throw new Error('menu introuvable : ' + label);
    if (!await waitFor(() => !wrap.classList.contains('x-masked'), 5000)) throw new Error(label + ' reste verrouillé');
    const input = wrap.querySelector('input'), trig = wrap.querySelector('img.x-form-trigger');
    const w = flat(wanted);
    if (input.value && flat(input.value).includes(w)) return;
    await waitFor(() => !optsOf(input).length, 2000);
    const find = () => {
      const o = optsOf(input);
      return o.find(x => flat(x.textContent) === w) || o.find(x => flat(x.textContent).includes(w));
    };
    let opt = null;
    for (let k = 0; k < 3 && !opt; k++) {
      fire(trig, ['click']);
      opt = await waitFor(find, 2500);
      if (!opt && k < 2) { fire(trig, ['click']); await sleep(500); await waitFor(() => !optsOf(input).length, 1500); }
    }
    if (!opt) {
      const names = optsOf(input).map(o => o.textContent.trim());
      fire(trig, ['click']);
      throw new Error('« ' + wanted + ' » absent de ' + label + '. Options : ' + (names.join(' | ') || 'liste vide'));
    }
    fire(opt, CLICK);
    if (!await waitFor(() => flat(input.value) === flat(opt.textContent), 2000))
      throw new Error('sélection non prise en compte pour ' + label);
  }
  async function selectSemestre(n) {
    let last = null;
    for (const w of ['Semestre ' + n, 'S' + n, String(n)]) {
      try { await selectIn(topCombo('Semestre'), w, 'Semestre'); return; }
      catch (err) { last = err; await sleep(300); }
    }
    throw last;
  }

  const getItems = () => [...document.querySelectorAll('.search-item')].filter(visible).map(el => {
    const c = [...el.querySelectorAll('td')].map(td => td.textContent.trim());
    return { el: el, num: (c[0] || '').replace(/\D/g, ''), name: c[1] || '', classe: c[5] || '' };
  });
  // Barre de recherche étudiant de la page principale : jamais un champ d'une fenêtre (filtres de Documents…)
  let mainSearch = null;
  const searchBox = () => {
    if (mainSearch && mainSearch.isConnected && visible(mainSearch)) return mainSearch;
    const excl = topInputs();
    const all = [...document.querySelectorAll('input.x-form-text:not([readonly])')]
      .filter(i => visible(i) && !excl.includes(i))
      .sort((a, b) => b.offsetWidth - a.offsetWidth);
    // ni dans une fenêtre, ni dans le contenu d'un onglet (filtres de Documents…) ; la plus haute de la page
    const main = all.filter(i => !i.closest('.x-window') && !i.closest('.x-tab-panel-body'))
      .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top || b.offsetWidth - a.offsetWidth);
    const found = main[0] || null;
    if (found) mainSearch = found;
    return found;
  };
  const typeIn = (si, v) => {
    si.focus(); si.value = v;
    si.dispatchEvent(new Event('input', { bubbles: true }));
    ['keydown', 'keypress', 'keyup'].forEach(t =>
      si.dispatchEvent(new KeyboardEvent(t, { bubbles: true, key: 'a', keyCode: 65 })));
  };
  const hasFam = (item, w) => (' ' + flat(item.name) + ' ').includes(' ' + flat(w.fam) + ' ');
  async function search(w, ms) {
    const si = searchBox();
    if (!si) throw new Error('champ de recherche introuvable');
    typeIn(si, '');
    await sleep(300);
    typeIn(si, w.fam);
    const same = () => getItems().filter(i => hasFam(i, w));
    return (await waitFor(() => same().length, ms)) ? same() : null;
  }
  // Choisit la bonne fiche parmi les résultats ; refuse plutôt que de risquer la mauvaise.
  function choose(items, w) {
    const full = [norm(w.fam + ' ' + w.pre), norm(w.pre + ' ' + w.fam)];
    const exact = w.pre ? items.filter(i => full.includes(norm(i.name))) : [];
    if (exact.length === 1) return { it: exact[0], warn: '' };
    if (exact.length > 1) throw new Error(exact.length + ' homonymes exacts, à déposer à la main');
    if (items.length === 1) {
      const first = norm(w.pre).split(' ')[0];
      if (!w.pre) return { it: items[0], warn: ' (prénom non vérifié)' };
      if (first && norm(items[0].name).includes(first)) return { it: items[0], warn: ' (prénom un peu différent : ' + items[0].name + ')' };
      throw new Error('seul résultat « ' + items[0].name + ' » : prénom différent, à vérifier à la main');
    }
    throw new Error(items.length + ' étudiants « ' + w.fam + ' » : ' + items.map(i => i.name).join(', '));
  }

  let lastPromo = '';
  async function openStudent(w) {
    clearSession();
    const ecole = $('ecole').value, chosen = $('promo').value;
    const codes = chosen ? [chosen] : [...new Set(TRI.filter(r => r[0] === ecole).map(r => r[1]))]
      .sort((a, b) => (b === lastPromo) - (a === lastPromo));
    const attempts = chosen ? codes : [null, ...codes];
    say('Sélection ' + ecole + '...');
    await selectIn(topCombo('Ecole'), ecole, 'Ecole');
    let m = null;
    const tried = [];
    for (const code of attempts) {
      if (code) { say('Promotion ' + code + '...'); await selectIn(topCombo('Promotion'), code, 'Promotion'); }
      await selectSemestre($('sem').value);
      say('Recherche de ' + w.fam + (code ? ' (' + code + ')' : '') + '...');
      m = await search(w, attempts.length > 1 ? 5000 : 10000);
      if (m) { if (code) lastPromo = code; break; }
      tried.push(code || 'promotion actuelle');
    }
    if (!m) throw new Error('étudiant introuvable dans ' + ecole + ' (essayé : ' + tried.join(', ') + ')');
    const { it, warn } = choose(m, w);
    fire(it.el, CLICK);
    await waitFor(() => !getItems().length, 4000);
    await sleep(800);
    const want = norm(it.name);
    if (!await waitFor(() => norm(document.body.innerText).includes(want), 8000) && !findDocsTile())
      throw new Error("fiche de " + it.name + " non ouverte à l'écran");
    return { name: it.name, warn };
  }

  /* ---------- Documents ---------- */
  const findDocsTile = () => {
    const t = [...document.querySelectorAll('.quick-action')].find(d => /^documents?$/i.test(d.textContent.trim()) && visible(d));
    if (t) return t;
    const img = [...document.querySelectorAll('img[src*="saisie-documents-student"]')].find(visible);
    return img && (img.closest('.quick-action') || img.parentElement);
  };
  const findDlg = () => {
    const h = [...document.querySelectorAll('.x-window-header-text, .x-window-header span, .x-window-header')]
      .find(e => norm(e.textContent) === 'ajout document' && visible(e));
    return h && h.closest('.x-window');
  };
  const findAjouter = () => {
    const b = [...document.querySelectorAll('button')].filter(b => b.textContent.trim() === 'Ajouter' && visible(b)).pop();
    if (b) return b;
    const img = [...document.querySelectorAll('img[src*="icons-flat/add.png"]')].filter(visible).pop();
    return img && (img.closest('button, .x-btn, table') || img);
  };
  const itemOf = (box, label) => [...box.querySelectorAll('.x-form-item')].find(i => {
    const l = i.querySelector('label');
    return l && norm(l.textContent).replace(/\s*:$/, '') === norm(label);
  });
  // Filtre « Catégorie » du panneau Documents (hors fenêtre d'ajout)
  const catFilter = () => {
    const dlg = findDlg();
    const lab = [...document.querySelectorAll('label, div, span')].find(e => !e.children.length && visible(e)
      && /^categorie\s*:?$/.test(norm(e.textContent)) && !(dlg && dlg.contains(e)));
    let p = lab;
    for (let k = 0; p && k < 5; k++, p = p.parentElement) {
      const w = p.querySelector('.x-form-field-wrap');
      if (w) return w;
    }
    return null;
  };
  const docRows = () => [...document.querySelectorAll('.x-grid3-row')].filter(visible);

  // Écoute les réponses « getUserDocuments » de Geschool : la liste des documents de l'étudiant,
  // plus fiable que la grille qui se remplit en différé.
  const docReplies = [];
  (function hookXhr() {
    const P = XMLHttpRequest.prototype;
    if (P.__gxDocHook) return;
    P.__gxDocHook = true;
    const send = P.send;
    P.send = function (bodyTxt) {
      if (typeof bodyTxt === 'string' && bodyTxt.includes('Application.getUserDocuments')) {
        this.addEventListener('load', () => {
          docReplies.push({ at: Date.now(), text: this.responseText || '' });
          if (docReplies.length > 20) docReplies.shift();
        });
      }
      return send.apply(this, arguments);
    };
  })();
  const gwtText = t => t.replace(/\\x([0-9a-f]{2})/gi, (m, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\u([0-9a-f]{4})/gi, (m, h) => String.fromCharCode(parseInt(h, 16)));
  // Liste des documents reçue après t0 (ou null si rien reçu)
  const docsSince = t0 => {
    const r = docReplies.filter(x => x.at >= t0).pop();
    return r ? norm(gwtText(r.text)) : null;
  };

  async function closeDlg() {
    const d = findDlg();
    if (!d) return true;
    const b = [...d.querySelectorAll('button')].find(b => ['annuler', 'fermer'].includes(norm(b.textContent)))
      || d.querySelector('.x-tool-close');
    if (b) fire(b, CLICK);
    return !!(await waitFor(() => !findDlg(), 3000));
  }

  // Fenêtres ouvertes par l'outil (fiche étudiant, Documents…) : toutes celles absentes au moment de « Lancer »
  let baseWins = new Set();
  const visibleWins = () => [...document.querySelectorAll('.x-window')].filter(visible);
  // Onglets (fiche étudiant, Documents…) : ceux ouverts depuis « Lancer », plus tout onglet « Documents »
  let baseTabs = new Set();
  const closableTabs = () => [...document.querySelectorAll('.x-tab-strip li')]
    .filter(li => visible(li) && li.querySelector('.x-tab-strip-close'));
  const tabsToClose = () => closableTabs().filter(li => !baseTabs.has(li) || /document/.test(norm(li.textContent)));
  async function closeNewTabs() {
    for (let k = 0; k < 8; k++) {
      const li = tabsToClose().pop();
      if (!li) return true;
      const x = li.querySelector('.x-tab-strip-close');
      fire(x, ['mouseover', 'mousedown', 'mouseup', 'click'], true);
      if (!await waitFor(() => !li.isConnected || !visible(li), 3000)) return false;
      await sleep(300);
    }
    return !tabsToClose().length;
  }
  async function closeNewWins() {
    for (let k = 0; k < 6; k++) {
      const w = visibleWins().filter(x => !baseWins.has(x)).pop();
      if (!w) return true;
      const x = [...w.querySelectorAll('.x-tool-close')].filter(visible).shift()
        || [...w.querySelectorAll('button')].find(b => ['fermer', 'annuler'].includes(norm(b.textContent)) && visible(b));
      if (!x) return false;
      fire(x, CLICK);
      if (!await waitFor(() => !visible(w) || !w.isConnected, 3000)) return false;
      await sleep(300);
    }
    return !visibleWins().some(x => !baseWins.has(x));
  }
  // Remet tout à zéro avant l'étudiant suivant : fenêtres fermées, recherche vidée
  async function reset() {
    await closeDlg();
    if (!await closeNewWins()) log('Une fenêtre (Documents / étudiant) n\'a pas pu être fermée automatiquement', 'warn');
    if (!await closeNewTabs()) log('Un onglet (Documents / étudiant) n\'a pas pu être fermé automatiquement', 'warn');
    const si = searchBox();
    if (si) {
      // croix « effacer » à côté de la barre de recherche, puis champ vidé
      const wrap = si.closest('.x-form-field-wrap') || si.parentElement;
      const clr = wrap && [...wrap.querySelectorAll('img, div')].find(t => visible(t) && /clear/.test((t.className || '') + ' ' + (t.getAttribute('src') || '')));
      if (clr) { fire(clr, CLICK); await sleep(300); }
      typeIn(si, '');
      si.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape', keyCode: 27 }));
      si.blur();
      await sleep(300);
      if (si.value) { si.value = ''; si.dispatchEvent(new Event('change', { bubbles: true })); }
      if (si.value) log('La recherche étudiant n\'a pas pu être vidée', 'warn');
    }
    await waitFor(() => !getItems().length, 2000);
    await sleep(400);
  }

  function putFile(dlg, file) {
    const inp = dlg.querySelector('input[type="file"]');
    if (!inp) throw new Error('champ Fichier introuvable');
    const dt = new DataTransfer();
    dt.items.add(file);
    inp.files = dt.files;
    ['input', 'change'].forEach(t => inp.dispatchEvent(new Event(t, { bubbles: true })));
    const item = itemOf(dlg, 'Fichier'), shown = item && item.querySelector('input:not([type="file"])');
    if (shown && !shown.value) shown.value = file.name;
    if (!inp.files.length) throw new Error('le fichier n\'a pas pu être joint');
  }

  async function runOne(e) {
    await reset();
    const w = await studentOf(e);
    const stu = await openStudent(w);
    const who = stu.name + stu.warn;

    say('Ouverture des documents de ' + stu.name + '...');
    const tile = await waitFor(findDocsTile, 8000);
    if (!tile) throw new Error("tuile « Documents » introuvable");
    const t0 = Date.now();
    fire(tile, CLICK, true);
    let add = await waitFor(findAjouter, 4000);
    if (!add) { fire(tile, ['mousedown', 'mouseup', 'click', 'dblclick'], true); add = await waitFor(findAjouter, 5000); }

    const cat = await waitFor(catFilter, 3000);
    if (cat) await selectIn(cat, 'Scolarité', 'Catégorie (documents)');
    add = await waitFor(findAjouter, 5000);
    if (!add) throw new Error("« Ajouter » introuvable (Documents ne s'est pas ouvert ?)");

    if ($('dup').checked) {
      say('Contrôle des documents déjà présents...');
      const t = norm(e.title);
      const list = await waitFor(() => docsSince(t0), 10000);
      await sleep(1000);
      const inList = list !== null && (docsSince(t0) || '').includes(t);
      const inGrid = docRows().some(r => norm(r.textContent).includes(t));
      if (inList || inGrid) return { dup: true, who };
      if (list === null && !docRows().length) {
        if (!$('val').checked) log('Liste des documents non reçue : doublon non vérifié pour ' + who, 'warn');
        else throw new Error('liste des documents non reçue, doublon impossible à vérifier : rien déposé');
      }
    }

    fire(add, CLICK);
    const dlg = await waitFor(findDlg, 8000);
    if (!dlg) throw new Error('fenêtre « Ajout document » introuvable');
    await sleep(600);
    say('Remplissage pour ' + who + '...');
    const titre = itemOf(dlg, 'Titre');
    if (!titre) throw new Error('champ Titre introuvable');
    setText(titre.querySelector('input'), e.title);
    await selectIn(itemOf(dlg, 'Catégorie')?.querySelector('.x-form-field-wrap'), 'Scolarité', 'Catégorie');
    const type = $('type').value.trim();
    if (type) {
      const tw = itemOf(dlg, 'Type de document')?.querySelector('.x-form-field-wrap');
      await waitFor(() => tw && !tw.querySelector('input').disabled && !tw.closest('.x-item-disabled'), 3000);
      await selectIn(tw, type, 'Type de document');
    }
    putFile(dlg, e.file);
    const com = $('com').value.trim();
    if (com && dlg.querySelector('textarea')) setText(dlg.querySelector('textarea'), com);
    const vis = dlg.querySelector('input[type="checkbox"]');
    if (vis && !vis.checked) fire(vis, ['click']);

    if (!$('val').checked) {
      say('Rempli pour ' + who + '. Vérifie que c\'est la bonne fiche, puis Valider. Ensuite Lancer pour le suivant.');
      return { manual: true, who };
    }
    await sleep(400);
    const val = [...dlg.querySelectorAll('button')].find(b => norm(b.textContent) === 'valider');
    if (!val) throw new Error('bouton « Valider » introuvable');
    say('Envoi de ' + e.file.name + '...');
    fire(val, CLICK);
    if (!await waitFor(() => !findDlg(), 60000)) {
      const bad = [...dlg.querySelectorAll('.x-form-invalid')].map(i => i.closest('.x-form-item')?.querySelector('label')?.textContent.replace(':', '').trim()).filter(Boolean);
      throw new Error('la fenêtre est restée ouverte' + (bad.length ? ' (champ à remplir : ' + bad.join(', ') + ')' : ''));
    }
    return { ok: true, who };
  }

  /* ---------- file d'attente ---------- */
  let queue = [], idx = 0, busy = false, stopFlag = false;
  const show = () => {
    const c = queue[idx];
    say(!queue.length ? 'Aucun PDF dans ce dossier' : c ? (idx + 1) + '/' + queue.length + ' : ' + c.file.name : 'Liste terminée');
  };
  $('dir').addEventListener('change', ev => {
    const files = [...ev.target.files].filter(f => /\.pdf$/i.test(f.name))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    queue = files.map(f => ({ file: f, title: f.name.replace(/\.pdf$/i, ''), who: null }));
    idx = 0; logBox.textContent = '';
    queue.forEach(e => {
      const w = nameFromFileName(e.file.name);
      e.who = w;
      log(e.file.name + ' → ' + (w ? w.fam + (w.pre ? ' ' + w.pre : '') : 'nom lu dans le PDF au moment du dépôt'), w ? '' : 'warn');
    });
    show();
  });

  async function run() {
    if (busy) return;
    if (!queue[idx]) { show(); return; }
    if (findDlg()) { say('Valide ou ferme la fenêtre « Ajout document » ouverte, puis relance.'); return; }
    busy = true; stopFlag = false;
    baseWins = new Set(visibleWins());
    baseTabs = new Set(closableTabs());
    mainSearch = null;
    searchBox();
    const total = queue.length;
    let done = 0, dups = 0, skipped = 0;
    logBox.textContent = '';
    try {
      while (queue[idx] && !stopFlag) {
        const e = queue[idx];
        try {
          const r = await runOne(e);
          idx++;
          if (r.manual) break;
          if (r.dup) { dups++; log('Déjà présent : ' + e.file.name + ' (' + r.who + ')', 'warn'); }
          else { done++; log('Déposé : ' + e.file.name + ' → ' + r.who); }
          await sleep(800);
          await reset();
        } catch (err) {
          if (!$('val').checked) throw err;
          skipped++;
          log('Ignoré : ' + e.file.name + ' : ' + err.message, 'err');
          idx++;
          if (!await closeDlg()) throw new Error('impossible de fermer la fenêtre « Ajout document », ferme-la à la main puis relance');
          await reset();
        }
      }
      if ($('val').checked) say((stopFlag ? 'Arrêté. ' : 'Terminé. ') + done + ' déposé(s) sur ' + total + ', ' + dups + ' déjà présent(s), ' + skipped + ' ignoré(s).'
        + (idx < total ? ' Restants : ' + (total - idx) + ' (reprendre avec Lancer).' : ''));
    } catch (err) { say('Arrêt : ' + err.message); }
    busy = false;
  }

  btn('run').onclick = run;
  btn('stop').onclick = () => { stopFlag = true; say('Arrêt demandé, fin du fichier en cours...'); };
  btn('skip').onclick = () => { idx = Math.min(queue.length, idx + 1); show(); };
  btn('back').onclick = () => { idx = Math.max(0, idx - 1); show(); };
})();
});

// ===== Module : Export absences (geschool-export-absences.js) =====
GXCore.define({"id":"geschool-export-absences","name":"Export absences","group":"Geschool","desc":"Lance l'export des absences école par école","match":["https://geschool.reseau-ges.fr/application*"],"early":false}, function (GX) {
(function () {
  'use strict';

  const ECOLES = [
    ['ESGI-TOULOUSE', 'BCH_SE1_000_ALT'],
    ['EFAB-TOULOUSE', 'BCH_SE1_000_ALT'],
    ['ENGDE TOULOUSE', 'NV6_SE1_000_ALT'],
    ['ISA-TOULOUSE', 'BCH_SE3_000_ALT'],
    ['MAESTRIS-BTS-TOULOUSE', 'BTS_SE1_000_ALT'],
    ['PPA-SPORT-TOULOUSE', 'BCH_SE1_000_ALT'],
    ['PPA-TOULOUSE', 'BCH_SE1_000_ALT'],
  ];

  const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
  const flat = s => norm(s).replace(/[-_]/g, ' ');
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const waitFor = async (fn, ms = 3000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { const r = fn(); if (r) return r; await sleep(150); }
    return null;
  };
  const visible = e => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth
      && getComputedStyle(e).visibility !== 'hidden';
  };
  const fire = (el, types, xy) => {
    const o = { bubbles: true, cancelable: true, view: window };
    if (xy) {
      const r = el.getBoundingClientRect();
      o.button = 0;
      o.clientX = Math.round(r.left + r.width / 2);
      o.clientY = Math.round(r.top + r.height / 2);
    }
    types.forEach(t => el.dispatchEvent(new MouseEvent(t, o)));
  };
  const clickAll = el => fire(el, ['mouseover', 'mousedown', 'mouseup', 'click'], true);
  const setText = (el, v) => {
    el.focus(); el.value = v;
    ['input', 'keyup', 'change'].forEach(t => el.dispatchEvent(new Event(t, { bubbles: true })));
    el.blur();
  };
  const visibleOpts = () => [...document.querySelectorAll('[class*="combo-list-item"],[role="option"]')].filter(visible);
  const optsOf = input => {
    const l = document.getElementById(input.getAttribute('aria-owns'));
    const a = l && visible(l) ? [...l.children].filter(c => c.textContent.trim()) : [];
    return a.length ? a : visibleOpts();
  };

  const today = new Date();
  const p2 = n => (n < 10 ? '0' : '') + n;
  const todayStr = p2(today.getDate()) + '/' + p2(today.getMonth() + 1) + '/' + today.getFullYear();

  const { root: ui, body } = GX.panel({ title: 'Export absences' });
  body.innerHTML = '<div class="gx-section"><div class="gx-row">'
    + '<label class="gx-field">Semestre <select><option value="1">1</option><option value="2">2</option></select></label>'
    + '<label class="gx-field">Début <input data-r="debut" type="text" value="07/09/' + today.getFullYear() + '" size="10" placeholder="jj/mm/aaaa"></label></div>'
    + '<div class="ec"></div></div>'
    + '<div class="gx-status" data-r="st">Prêt</div>'
    + '<div class="gx-actions"><button class="gx-btn is-primary" data-a="run">Lancer</button><button class="gx-btn" data-a="stop">Stop</button></div>';
  const selSem = body.querySelector('select'), inDebut = body.querySelector('[data-r="debut"]');
  const boxEc = body.querySelector('.ec'), st = body.querySelector('[data-r="st"]');
  const bRun = body.querySelector('[data-a="run"]'), bStop = body.querySelector('[data-a="stop"]');
  const say = m => { st.textContent = m; };
  const checks = GX.checkList(boxEc, ECOLES.map(e => e[0]));

  let busy = false, stopFlag = false;

  const topCombo = cap => {
    const c = [...document.querySelectorAll('div')].find(d => !d.children.length && d.textContent.trim() === cap && visible(d));
    const box = c && c.parentElement && c.parentElement.parentElement;
    return box && box.querySelector('.x-form-field-wrap');
  };

  async function selectIn(wrap, wanted, label) {
    if (!wrap) throw new Error('menu introuvable : ' + label);
    if (!await waitFor(() => !wrap.classList.contains('x-masked'), 5000)) throw new Error(label + ' reste verrouillé');
    const input = wrap.querySelector('input'), trig = wrap.querySelector('img.x-form-trigger');
    const w = flat(wanted);
    if (input.value && flat(input.value).includes(w)) return;
    await waitFor(() => !optsOf(input).length, 2000);
    const find = () => {
      const o = optsOf(input);
      return o.find(x => flat(x.textContent) === w) || o.find(x => flat(x.textContent).includes(w));
    };
    let opt = null;
    for (let k = 0; k < 3 && !opt; k++) {
      fire(trig, ['click']);
      opt = await waitFor(find, 2500);
      if (!opt && k < 2) { fire(trig, ['click']); await sleep(500); await waitFor(() => !optsOf(input).length, 1500); }
    }
    if (!opt) {
      const names = optsOf(input).map(o => o.textContent.trim());
      fire(trig, ['click']);
      throw new Error('« ' + wanted + ' » absent de ' + label + '. Options : ' + (names.join(' | ') || 'liste vide'));
    }
    fire(opt, ['mouseover', 'mousedown', 'mouseup', 'click']);
    if (!await waitFor(() => flat(input.value) === flat(opt.textContent), 2000))
      throw new Error('sélection non prise en compte pour ' + label);
  }

  const textEl = txt => {
    const ws = (Array.isArray(txt) ? txt : [txt]).map(norm);
    const all = [...document.querySelectorAll('body *')]
      .filter(e => !ui.contains(e) && visible(e) && ws.includes(norm(e.textContent)));
    return all.filter(e => !all.some(o => o !== e && e.contains(o)))[0] || null;
  };
  const itemByLabel = start => [...document.querySelectorAll('.x-form-item')].find(i => {
    const l = i.querySelector('label');
    return l && visible(l) && norm(l.textContent).startsWith(norm(start));
  });
  const findBtn = txt => [...document.querySelectorAll('button')]
    .filter(b => norm(b.textContent) === norm(txt) && visible(b)).pop();
  const nbRows = () => [...document.querySelectorAll('.x-grid3-row')].filter(visible).length;

  async function closeModal() {
    const b = findBtn('Annuler');
    if (b) { clickAll(b); await sleep(500); }
  }
  async function closeTab() {
    const t = textEl('Total absences étudiants');
    const li = t && t.closest('li');
    const x = li && li.querySelector('.x-tab-strip-close');
    if (x) { clickAll(x); await sleep(800); }
  }

  async function exportEcole(ecole, code, sem, debut) {
    const m = debut.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    const ys = +m[3], ms = +m[2];
    const start = ms >= 8 ? ys : ys - 1;
    const annee = start + '-' + (start + 1);

    say(ecole + ' : sélection...');
    await selectIn(topCombo('Année Scolaire'), annee, 'Année Scolaire');
    await selectIn(topCombo('Ecole'), ecole, 'Ecole');
    await selectIn(topCombo('Promotion'), code, 'Promotion');
    await selectIn(topCombo('Semestre'), 'Semestre ' + sem, 'Semestre');

    say(ecole + ' : ouverture de Total absences...');
    let item = textEl('Total absences étudiants');
    if (!item) {
      const req = textEl(['Requêtes', 'Requête']);
      if (!req) throw new Error('onglet « Requêtes » introuvable');
      clickAll(req);
      item = await waitFor(() => textEl('Total absences étudiants'), 5000);
      if (!item) throw new Error('« Total absences étudiants » introuvable après clic sur Requêtes');
    }
    clickAll(item);
    const fd = await waitFor(() => itemByLabel('Date de début'), 8000);
    if (!fd) throw new Error('fenêtre Paramètres introuvable');
    await sleep(500);

    say(ecole + ' : paramètres...');
    setText(itemByLabel('Date de début').querySelector('input'), debut);
    setText(itemByLabel('Date de fin').querySelector('input'), todayStr);
    await selectIn(itemByLabel('Absences sur').querySelector('.x-form-field-wrap'), 'Semestre sélectionné', 'Absences sur');
    await sleep(300);
    const val = findBtn('Valider');
    if (!val) throw new Error('bouton Valider introuvable');
    clickAll(val);
    if (!await waitFor(() => !itemByLabel('Date de début'), 8000)) throw new Error('la fenêtre Paramètres est restée ouverte');

    say(ecole + ' : chargement de la liste...');
    if (!await waitFor(() => textEl('Abs. non justifiées'), 25000)) throw new Error('liste des absences non affichée');
    await sleep(1000);
    const n = nbRows();

    const exp = findBtn('Exporter');
    if (!exp) throw new Error('bouton Exporter introuvable');
    clickAll(exp);
    await sleep(3000);
    await closeTab();
    return n;
  }

  async function run() {
    if (busy) return;
    const debut = inDebut.value.trim();
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(debut)) { say('Date de début invalide (jj/mm/aaaa).'); return; }
    const sem = selSem.value;
    const todo = ECOLES.filter((e, i) => checks()[i].checked);
    if (!todo.length) { say('Aucune école cochée.'); return; }
    busy = true; stopFlag = false;
    const res = [];
    for (const e of todo) {
      if (stopFlag) { res.push(e[0] + ' : non traitée (arrêt)'); continue; }
      try {
        const n = await exportEcole(e[0], e[1], sem, debut);
        res.push(e[0] + ' : export lancé (' + n + ' lignes affichées)');
      } catch (err) {
        res.push(e[0] + ' : ÉCHEC : ' + err.message);
        console.log('Geschool export, échec', e[0], err);
        await closeModal();
      }
      say(res.join('\n'));
    }
    const r = 'Terminé. Semestre ' + sem + ', du ' + debut + ' au ' + todayStr + '.\n' + res.join('\n');
    say(r); console.log(r);
    busy = false;
  }

  bRun.onclick = run;
  bStop.onclick = () => { stopFlag = true; say('Arrêt demandé, fin de l\'école en cours...'); };
})();
});

// ===== Module : Export désistés (geschool-export-desistes.js) =====
GXCore.define({"id":"geschool-export-desistes","name":"Export désistés","group":"Geschool","desc":"Lance l'export des désistés école par école","match":["https://geschool.reseau-ges.fr/application*"],"early":false}, function (GX) {
(function () {
  'use strict';

  const ECOLES = [
    ['ESGI-TOULOUSE', 'BCH_SE1_000_ALT'],
    ['EFAB-TOULOUSE', 'BCH_SE1_000_ALT'],
    ['ENGDE TOULOUSE', 'NV6_SE1_000_ALT'],
    ['ISA-TOULOUSE', 'BCH_SE3_000_ALT'],
    ['MAESTRIS-BTS-TOULOUSE', 'BTS_SE1_000_ALT'],
    ['PPA-SPORT-TOULOUSE', 'BCH_SE1_000_ALT'],
    ['PPA-TOULOUSE', 'BCH_SE1_000_ALT'],
  ];

  const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
  const flat = s => norm(s).replace(/[-_]/g, ' ');
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const waitFor = async (fn, ms = 3000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { const r = fn(); if (r) return r; await sleep(150); }
    return null;
  };
  const visible = e => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth
      && getComputedStyle(e).visibility !== 'hidden';
  };
  const fire = (el, types, xy) => {
    const o = { bubbles: true, cancelable: true, view: window };
    if (xy) {
      const r = el.getBoundingClientRect();
      o.button = 0;
      o.clientX = Math.round(r.left + r.width / 2);
      o.clientY = Math.round(r.top + r.height / 2);
    }
    types.forEach(t => el.dispatchEvent(new MouseEvent(t, o)));
  };
  const clickAll = el => fire(el, ['mouseover', 'mousedown', 'mouseup', 'click'], true);
  const visibleOpts = () => [...document.querySelectorAll('[class*="combo-list-item"],[role="option"]')].filter(visible);
  const optsOf = input => {
    const l = document.getElementById(input.getAttribute('aria-owns'));
    const a = l && visible(l) ? [...l.children].filter(c => c.textContent.trim()) : [];
    return a.length ? a : visibleOpts();
  };

  const today = new Date();
  const schoolStart = today.getMonth() + 1 >= 8 ? today.getFullYear() : today.getFullYear() - 1;
  const annee = schoolStart + '-' + (schoolStart + 1);

  const { root: ui, body } = GX.panel({ title: 'Export désistés (' + annee + ')' });
  body.innerHTML = '<div class="gx-section"><div class="gx-row">'
    + '<label class="gx-field">Semestre <select><option value="1">1</option><option value="2">2</option></select></label></div>'
    + '<div class="ec"></div></div>'
    + '<div class="gx-status" data-r="st">Prêt</div>'
    + '<div class="gx-actions"><button class="gx-btn is-primary" data-a="run">Lancer</button><button class="gx-btn" data-a="stop">Stop</button></div>';
  const selSem = body.querySelector('select');
  const boxEc = body.querySelector('.ec'), st = body.querySelector('[data-r="st"]');
  const bRun = body.querySelector('[data-a="run"]'), bStop = body.querySelector('[data-a="stop"]');
  const say = m => { st.textContent = m; };
  const checks = GX.checkList(boxEc, ECOLES.map(e => e[0]));

  let busy = false, stopFlag = false;

  const topCombo = cap => {
    const c = [...document.querySelectorAll('div')].find(d => !d.children.length && d.textContent.trim() === cap && visible(d));
    const box = c && c.parentElement && c.parentElement.parentElement;
    return box && box.querySelector('.x-form-field-wrap');
  };

  async function selectIn(wrap, wanted, label) {
    if (!wrap) throw new Error('menu introuvable : ' + label);
    if (!await waitFor(() => !wrap.classList.contains('x-masked'), 5000)) throw new Error(label + ' reste verrouillé');
    const input = wrap.querySelector('input'), trig = wrap.querySelector('img.x-form-trigger');
    const w = flat(wanted);
    if (input.value && flat(input.value).includes(w)) return;
    await waitFor(() => !optsOf(input).length, 2000);
    const find = () => {
      const o = optsOf(input);
      return o.find(x => flat(x.textContent) === w) || o.find(x => flat(x.textContent).includes(w));
    };
    let opt = null;
    for (let k = 0; k < 3 && !opt; k++) {
      fire(trig, ['click']);
      opt = await waitFor(find, 2500);
      if (!opt && k < 2) { fire(trig, ['click']); await sleep(500); await waitFor(() => !optsOf(input).length, 1500); }
    }
    if (!opt) {
      const names = optsOf(input).map(o => o.textContent.trim());
      fire(trig, ['click']);
      throw new Error('« ' + wanted + ' » absent de ' + label + '. Options : ' + (names.join(' | ') || 'liste vide'));
    }
    fire(opt, ['mouseover', 'mousedown', 'mouseup', 'click']);
    if (!await waitFor(() => flat(input.value) === flat(opt.textContent), 2000))
      throw new Error('sélection non prise en compte pour ' + label);
  }

  const textEl = txt => {
    const ws = (Array.isArray(txt) ? txt : [txt]).map(norm);
    const all = [...document.querySelectorAll('body *')]
      .filter(e => !ui.contains(e) && visible(e) && ws.includes(norm(e.textContent)));
    return all.filter(e => !all.some(o => o !== e && e.contains(o)))[0] || null;
  };
  const findBtn = txt => [...document.querySelectorAll('button')]
    .filter(b => norm(b.textContent) === norm(txt) && visible(b)).pop();
  const rowsSig = () => [...document.querySelectorAll('.x-grid3-row')].filter(visible)
    .map(r => r.textContent).join('|');
  const nbRows = () => [...document.querySelectorAll('.x-grid3-row')].filter(visible).length;
  const findRadio = () => [...document.querySelectorAll('input[type="radio"]')].find(i => {
    const l = i.parentElement && i.parentElement.querySelector('label');
    return l && visible(l) && norm(l.textContent) === 'etudiants desistes';
  });

  async function closeListTab() {
    const li = document.querySelector('li.x-tab-strip-active');
    if (!li || !norm(li.textContent).includes('liste des etudiants')) return;
    const x = li.querySelector('.x-tab-strip-close');
    if (x) { clickAll(x); await sleep(800); }
  }

  async function exportEcole(ecole, code, sem) {
    say(ecole + ' : sélection des filtres...');
    await selectIn(topCombo('Année Scolaire'), annee, 'Année Scolaire');
    await selectIn(topCombo('Ecole'), ecole, 'Ecole');
    await selectIn(topCombo('Promotion'), code, 'Promotion');
    await selectIn(topCombo('Semestre'), 'Semestre ' + sem, 'Semestre');

    say(ecole + ' : ouverture de Liste des étudiants...');
    let item = textEl('Liste des étudiants');
    if (!item) {
      const sai = textEl('Saisie');
      if (!sai) throw new Error('onglet « Saisie » introuvable');
      clickAll(sai);
      item = await waitFor(() => textEl('Liste des étudiants'), 5000);
      if (!item) throw new Error('« Liste des étudiants » introuvable après clic sur Saisie');
    }
    clickAll(item);

    say(ecole + ' : sélection des étudiants désistés...');
    const radio = await waitFor(findRadio, 12000);
    if (!radio) throw new Error('case « Etudiants désistés » introuvable');
    await sleep(1500);
    const before = rowsSig();
    if (!radio.checked) {
      clickAll(radio.parentElement.querySelector('label'));
      await sleep(400);
      if (!radio.checked) { radio.click(); await sleep(400); }
    }
    if (!radio.checked) throw new Error('case « Etudiants désistés » non cochée');
    await waitFor(() => rowsSig() !== before, 5000);
    await sleep(2000);
    const n = nbRows();

    const exp = findBtn('Exporter');
    if (!exp) throw new Error('bouton Exporter introuvable');
    clickAll(exp);
    await sleep(3000);
    await closeListTab();
    return n;
  }

  async function run() {
    if (busy) return;
    const sem = selSem.value;
    const todo = ECOLES.filter((e, i) => checks()[i].checked);
    if (!todo.length) { say('Aucune école cochée.'); return; }
    busy = true; stopFlag = false;
    const res = [];
    for (const e of todo) {
      if (stopFlag) { res.push(e[0] + ' : non traitée (arrêt)'); continue; }
      try {
        const n = await exportEcole(e[0], e[1], sem);
        res.push(e[0] + ' : export lancé (' + n + ' lignes affichées)');
      } catch (err) {
        res.push(e[0] + ' : ÉCHEC : ' + err.message);
        console.log('Geschool export désistés, échec', e[0], err);
      }
      say(res.join('\n'));
    }
    const r = 'Terminé. Semestre ' + sem + ', ' + annee + '.\n' + res.join('\n');
    say(r); console.log(r);
    busy = false;
  }

  bRun.onclick = run;
  bStop.onclick = () => { stopFlag = true; say('Arrêt demandé, fin de l\'école en cours...'); };
})();
});

// ===== Module : Export étudiants (geschool-export-etudiants.js) =====
GXCore.define({"id":"geschool-export-etudiants","name":"Export étudiants","group":"Geschool","desc":"Lance l'export des étudiants école par école","match":["https://geschool.reseau-ges.fr/application*"],"early":false}, function (GX) {
(function () {
  'use strict';

  const ECOLES = [
    ['ESGI-TOULOUSE', 'BCH_SE1_000_ALT'],
    ['EFAB-TOULOUSE', 'BCH_SE1_000_ALT'],
    ['ENGDE TOULOUSE', 'NV6_SE1_000_ALT'],
    ['ISA-TOULOUSE', 'BCH_SE3_000_ALT'],
    ['MAESTRIS-BTS-TOULOUSE', 'BTS_SE1_000_ALT'],
    ['PPA-SPORT-TOULOUSE', 'BCH_SE1_000_ALT'],
    ['PPA-TOULOUSE', 'BCH_SE1_000_ALT'],
  ];

  const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
  const flat = s => norm(s).replace(/[-_]/g, ' ');
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const waitFor = async (fn, ms = 3000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { const r = fn(); if (r) return r; await sleep(150); }
    return null;
  };
  const visible = e => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth
      && getComputedStyle(e).visibility !== 'hidden';
  };
  const fire = (el, types, xy) => {
    const o = { bubbles: true, cancelable: true, view: window };
    if (xy) {
      const r = el.getBoundingClientRect();
      o.button = 0;
      o.clientX = Math.round(r.left + r.width / 2);
      o.clientY = Math.round(r.top + r.height / 2);
    }
    types.forEach(t => el.dispatchEvent(new MouseEvent(t, o)));
  };
  const clickAll = el => fire(el, ['mouseover', 'mousedown', 'mouseup', 'click'], true);
  const visibleOpts = () => [...document.querySelectorAll('[class*="combo-list-item"],[role="option"]')].filter(visible);
  const optsOf = input => {
    const l = document.getElementById(input.getAttribute('aria-owns'));
    const a = l && visible(l) ? [...l.children].filter(c => c.textContent.trim()) : [];
    return a.length ? a : visibleOpts();
  };

  const today = new Date();
  const schoolStart = today.getMonth() + 1 >= 8 ? today.getFullYear() : today.getFullYear() - 1;
  const annee = schoolStart + '-' + (schoolStart + 1);

  const { root: ui, body } = GX.panel({ title: 'Export étudiants (' + annee + ')' });
  body.innerHTML = '<div class="gx-section"><div class="gx-row">'
    + '<label class="gx-field">Semestre <select><option value="1">1</option><option value="2">2</option></select></label></div>'
    + '<div class="ec"></div></div>'
    + '<div class="gx-status" data-r="st">Prêt</div>'
    + '<div class="gx-actions"><button class="gx-btn is-primary" data-a="run">Lancer</button><button class="gx-btn" data-a="stop">Stop</button></div>';
  const selSem = body.querySelector('select');
  const boxEc = body.querySelector('.ec'), st = body.querySelector('[data-r="st"]');
  const bRun = body.querySelector('[data-a="run"]'), bStop = body.querySelector('[data-a="stop"]');
  const say = m => { st.textContent = m; };
  const checks = GX.checkList(boxEc, ECOLES.map(e => e[0]));

  let busy = false, stopFlag = false;

  const topCombo = cap => {
    const c = [...document.querySelectorAll('div')].find(d => !d.children.length && d.textContent.trim() === cap && visible(d));
    const box = c && c.parentElement && c.parentElement.parentElement;
    return box && box.querySelector('.x-form-field-wrap');
  };

  async function selectIn(wrap, wanted, label) {
    if (!wrap) throw new Error('menu introuvable : ' + label);
    if (!await waitFor(() => !wrap.classList.contains('x-masked'), 5000)) throw new Error(label + ' reste verrouillé');
    const input = wrap.querySelector('input'), trig = wrap.querySelector('img.x-form-trigger');
    const w = flat(wanted);
    if (input.value && flat(input.value).includes(w)) return;
    await waitFor(() => !optsOf(input).length, 2000);
    const find = () => {
      const o = optsOf(input);
      return o.find(x => flat(x.textContent) === w) || o.find(x => flat(x.textContent).includes(w));
    };
    let opt = null;
    for (let k = 0; k < 3 && !opt; k++) {
      fire(trig, ['click']);
      opt = await waitFor(find, 2500);
      if (!opt && k < 2) { fire(trig, ['click']); await sleep(500); await waitFor(() => !optsOf(input).length, 1500); }
    }
    if (!opt) {
      const names = optsOf(input).map(o => o.textContent.trim());
      fire(trig, ['click']);
      throw new Error('« ' + wanted + ' » absent de ' + label + '. Options : ' + (names.join(' | ') || 'liste vide'));
    }
    fire(opt, ['mouseover', 'mousedown', 'mouseup', 'click']);
    if (!await waitFor(() => flat(input.value) === flat(opt.textContent), 2000))
      throw new Error('sélection non prise en compte pour ' + label);
  }

  const textEl = txt => {
    const ws = (Array.isArray(txt) ? txt : [txt]).map(norm);
    const all = [...document.querySelectorAll('body *')]
      .filter(e => !ui.contains(e) && visible(e) && ws.includes(norm(e.textContent)));
    return all.filter(e => !all.some(o => o !== e && e.contains(o)))[0] || null;
  };
  const findBtn = txt => [...document.querySelectorAll('button')]
    .filter(b => norm(b.textContent) === norm(txt) && visible(b)).pop();
  const nbRows = () => [...document.querySelectorAll('.x-grid3-row')].filter(visible).length;

  async function closeListTab() {
    const li = document.querySelector('li.x-tab-strip-active');
    if (!li || !norm(li.textContent).includes('liste des etudiants')) return;
    const x = li.querySelector('.x-tab-strip-close');
    if (x) { clickAll(x); await sleep(800); }
  }

  async function exportEcole(ecole, code, sem) {
    say(ecole + ' : sélection des filtres...');
    await selectIn(topCombo('Année Scolaire'), annee, 'Année Scolaire');
    await selectIn(topCombo('Ecole'), ecole, 'Ecole');
    await selectIn(topCombo('Promotion'), code, 'Promotion');
    await selectIn(topCombo('Semestre'), 'Semestre ' + sem, 'Semestre');

    say(ecole + ' : ouverture de Liste des étudiants...');
    let item = textEl('Liste des étudiants');
    if (!item) {
      const sai = textEl('Saisie');
      if (!sai) throw new Error('onglet « Saisie » introuvable');
      clickAll(sai);
      item = await waitFor(() => textEl('Liste des étudiants'), 5000);
      if (!item) throw new Error('« Liste des étudiants » introuvable après clic sur Saisie');
    }
    clickAll(item);

    say(ecole + ' : chargement de la liste...');
    if (!await waitFor(() => findBtn('Exporter'), 20000)) throw new Error('liste non affichée (bouton Exporter absent)');
    await waitFor(nbRows, 8000);
    await sleep(2500);
    const n = nbRows();

    const exp = findBtn('Exporter');
    if (!exp) throw new Error('bouton Exporter introuvable');
    clickAll(exp);
    await sleep(3000);
    await closeListTab();
    return n;
  }

  async function run() {
    if (busy) return;
    const sem = selSem.value;
    const todo = ECOLES.filter((e, i) => checks()[i].checked);
    if (!todo.length) { say('Aucune école cochée.'); return; }
    busy = true; stopFlag = false;
    const res = [];
    for (const e of todo) {
      if (stopFlag) { res.push(e[0] + ' : non traitée (arrêt)'); continue; }
      try {
        const n = await exportEcole(e[0], e[1], sem);
        res.push(e[0] + ' : export lancé (' + n + ' lignes affichées)');
      } catch (err) {
        res.push(e[0] + ' : ÉCHEC : ' + err.message);
        console.log('Geschool export étudiants, échec', e[0], err);
      }
      say(res.join('\n'));
    }
    const r = 'Terminé. Semestre ' + sem + ', ' + annee + '.\n' + res.join('\n');
    say(r); console.log(r);
    busy = false;
  }

  bRun.onclick = run;
  bStop.onclick = () => { stopFlag = true; say('Arrêt demandé, fin de l\'école en cours...'); };
})();
});

// ===== Module : Saisie du suivi (geschool-saisie-suivi.js) =====
GXCore.define({"id":"geschool-saisie-suivi","name":"Saisie du suivi","group":"Geschool","desc":"Remplit le Suivi GES à partir de ta todo collée","match":["https://geschool.reseau-ges.fr/application*"],"early":false}, function (GX) {
(function () {
  'use strict';

  const TYPE_MAP = {
    'Envoi du mail de désistement': 'Désistement',
    'Courrier de désistement reçu et transmis aux CRE': 'Désistement',
    'Désistement': 'Désistement',
    "Ne s'est pas présenté à la convocation": 'autres',
    'Convocation AP': 'convocation directeur',
    'Convocation RP': 'convocation directeur',
    'Convocation conseil de discipline': 'convocation conseil de discipline',
    "Convocation aux CRE aide à la recherche d'alternance": 'autres',
    'Mail alerte absences': 'suivi absences école',
    'Entretien / appel / message': 'rdv étudiant : suivi cursus',
  };

  const SEMESTRE = ['Semestre 1', 'S1', '1'];
  const TOP_CAPS = ['Année Scolaire', 'Ecole', 'Promotion', 'Semestre', 'Session',
    'Option / Filière', 'Classe / Groupe', 'Spécialisation'];

  const ECOLES = ['ESGI-TOULOUSE', 'EFAB-TOULOUSE', 'ENGDE TOULOUSE', 'ISA-TOULOUSE',
    'MAESTRIS-BTS-TOULOUSE', 'PPA-SPORT-TOULOUSE', 'PPA-TOULOUSE'];

  const TRI = [
    ['ESGI-TOULOUSE','BCH_SE1_000_ALT','1ESGI'], ['ESGI-TOULOUSE','BCH_SE1_000_INI','1ESGI'],
    ['ESGI-TOULOUSE','BCH_SE2_000_ALT','2ESGI'], ['ESGI-TOULOUSE','BCH_SE2_000_INI','2ESGI'],
    ['ESGI-TOULOUSE','BCH_SE3_000_ALT','3ESGI'], ['ESGI-TOULOUSE','BCH_SE3_000_INI','3ESGI'],
    ['ESGI-TOULOUSE','MAS_SE1_000_ALT','4ESGI'], ['ESGI-TOULOUSE','MAS_SE1_000_INI','4ESGI'],
    ['ESGI-TOULOUSE','MAS_SE2_000_ALT','5ESGI'], ['ESGI-TOULOUSE','MAS_SE2_000_INI','5ESGI'],
    ['EFAB-TOULOUSE','BCH_SE1_000_ALT','1EFAB'], ['EFAB-TOULOUSE','BCH_SE1_000_INI','1EFAB'],
    ['EFAB-TOULOUSE','BCH_SE2_000_ALT','2EFAB'], ['EFAB-TOULOUSE','BCH_SE2_000_INI','2EFAB'],
    ['EFAB-TOULOUSE','BCH_SE3_000_ALT','3EFAB'], ['EFAB-TOULOUSE','BCH_SE3_000_INI','3EFAB'],
    ['EFAB-TOULOUSE','BTS_SE1_000_ALT','1BTS PI'], ['EFAB-TOULOUSE','BTS_SE1_000_INI','1BTS PI'],
    ['EFAB-TOULOUSE','BTS_SE2_000_ALT','2BTS PI'], ['EFAB-TOULOUSE','BTS_SE2_000_INI','2BTS PI'],
    ['EFAB-TOULOUSE','MAS_SE1_000_ALT','4EFAB'], ['EFAB-TOULOUSE','MAS_SE1_000_INI','4EFAB'],
    ['EFAB-TOULOUSE','MAS_SE2_000_ALT','5EFAB'], ['EFAB-TOULOUSE','MAS_SE2_000_INI','5EFAB'],
    ['ENGDE TOULOUSE','NV6_SE1_000_ALT','1ENGDE DCG'], ['ISA-TOULOUSE','BCH_SE3_000_ALT','3ISA'],
    ['ISA-TOULOUSE','BCH_SE3_000_INI','3ISA'], ['ISA-TOULOUSE','BTS_SE1_000_ALT','1BTS ISA'],
    ['ISA-TOULOUSE','BTS_SE1_000_INI','1BTS ISA'], ['ISA-TOULOUSE','BTS_SE2_000_ALT','2BTS ISA'],
    ['ISA-TOULOUSE','BTS_SE2_000_INI','2BTS ISA'], ['ISA-TOULOUSE','MAS_SE1_000_ALT','4ISA'],
    ['ISA-TOULOUSE','MAS_SE1_000_INI','4ISA'], ['ISA-TOULOUSE','MAS_SE2_000_ALT','5ISA'],
    ['ISA-TOULOUSE','MAS_SE2_000_INI','5ISA'], ['MAESTRIS-BTS-TOULOUSE','BTS_SE1_000_ALT','1BTS ERA'],
    ['MAESTRIS-BTS-TOULOUSE','BTS_SE1_000_INI','1BTS ERA'],
    ['MAESTRIS-BTS-TOULOUSE','BTS_SE2_000_ALT','2BTS ERA'],
    ['MAESTRIS-BTS-TOULOUSE','BTS_SE2_000_INI','2BTS ERA'], ['PPA-SPORT-TOULOUSE','BCH_SE1_000_ALT','1PPA SPORT'],
    ['PPA-SPORT-TOULOUSE','BCH_SE1_000_INI','1PPA SPORT'], ['PPA-SPORT-TOULOUSE','BCH_SE2_000_ALT','2PPA SPORT'],
    ['PPA-SPORT-TOULOUSE','BCH_SE2_000_INI','2PPA SPORT'], ['PPA-SPORT-TOULOUSE','BCH_SE3_000_ALT','3PPA SPORT'],
    ['PPA-SPORT-TOULOUSE','BCH_SE3_000_INI','3PPA SPORT'], ['PPA-SPORT-TOULOUSE','MAS_SE1_000_ALT','4PPA SPORT'],
    ['PPA-SPORT-TOULOUSE','MAS_SE1_000_INI','4PPA SPORT'], ['PPA-SPORT-TOULOUSE','MAS_SE2_000_ALT','5PPA SPORT'],
    ['PPA-SPORT-TOULOUSE','MAS_SE2_000_INI','5PPA SPORT'], ['PPA-SPORT-TOULOUSE','NV5_SE1_000_ALT','NV5 PPA'],
    ['PPA-TOULOUSE','BCH_SE1_000_ALT','1PPA'], ['PPA-TOULOUSE','BCH_SE1_000_INI','1PPA'],
    ['PPA-TOULOUSE','BCH_SE2_000_ALT','2PPA'], ['PPA-TOULOUSE','BCH_SE2_000_INI','2PPA'],
    ['PPA-TOULOUSE','BCH_SE3_000_ALT','3PPA'], ['PPA-TOULOUSE','BCH_SE3_000_INI','3PPA'],
    ['PPA-TOULOUSE','MAS_SE1_000_ALT','4PPA'], ['PPA-TOULOUSE','MAS_SE1_000_INI','4PPA'],
    ['PPA-TOULOUSE','MAS_SE2_000_ALT','5PPA'], ['PPA-TOULOUSE','MAS_SE2_000_INI','5PPA'],
    ['PPA-TOULOUSE','NV5_SE1_000_ALT','NV5 PPA'], ['PPA-TOULOUSE','NV5_SE2_000_ALT','NV5 PPA'],
  ];

  const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
  const flat = s => norm(s).replace(/[-_]/g, ' ');
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const waitFor = async (fn, ms = 3000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { const r = fn(); if (r) return r; await sleep(100); }
    return null;
  };
  const visible = e => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth
      && getComputedStyle(e).visibility !== 'hidden';
  };
  const fire = (el, types, xy) => {
    const o = { bubbles: true, cancelable: true, view: window };
    if (xy) {
      const r = el.getBoundingClientRect();
      o.button = 0;
      o.clientX = Math.round(r.left + r.width / 2);
      o.clientY = Math.round(r.top + r.height / 2);
    }
    types.forEach(t => el.dispatchEvent(new MouseEvent(t, o)));
  };
  const setText = (el, v) => {
    el.focus(); el.value = v;
    ['input', 'keyup', 'change'].forEach(t => el.dispatchEvent(new Event(t, { bubbles: true })));
    el.blur();
  };
  const visibleOpts = () => [...document.querySelectorAll('[class*="combo-list-item"],[role="option"]')].filter(visible);
  const optsOf = input => {
    const l = document.getElementById(input.getAttribute('aria-owns'));
    const a = l && visible(l) ? [...l.children].filter(c => c.textContent.trim()) : [];
    return a.length ? a : visibleOpts();
  };

  const { root: ui, body } = GX.panel({ title: 'Saisie du suivi' });
  body.innerHTML = '<div class="gx-section">'
    + '<textarea class="gx-code" rows="4" placeholder="Colle ta todo ici"></textarea>'
    + '<label class="gx-check"><input type="checkbox" checked> choisir école et trigramme</label>'
    + '<label class="gx-check"><input type="checkbox" checked> valider et enchaîner automatiquement</label>'
    + '<label class="gx-check"><input type="checkbox" checked> ignorer si déjà présent</label></div>'
    + '<div class="gx-status" data-r="st">Colle la todo puis clique sur Charger</div>'
    + '<div class="gx-actions">'
    + '<button class="gx-btn" data-a="load">Charger</button>'
    + '<button class="gx-btn is-primary" data-a="run">Lancer</button>'
    + '<button class="gx-btn" data-a="stop">Stop</button><span class="gx-spacer"></span>'
    + '<button class="gx-btn is-ghost" data-a="back" title="Entrée précédente">‹</button>'
    + '<button class="gx-btn is-ghost" data-a="skip" title="Passer à l\'entrée suivante">›</button></div>';
  const ta = body.querySelector('textarea'), st = body.querySelector('[data-r="st"]');
  const [chk, chkVal, chkDup] = body.querySelectorAll('input[type="checkbox"]');
  const [bLoad, bRun, bSkip, bBack, bStop] = ['load', 'run', 'skip', 'back', 'stop'].map(a => body.querySelector('[data-a="' + a + '"]'));
  const say = m => { st.textContent = m; };

  let queue = [], idx = 0, busy = false, lastEcole = '', stopFlag = false;
  const cur = () => queue[idx];
  const show = () => {
    if (!queue.length) { say('Aucune entrée reconnue'); return; }
    const c = cur();
    say(c ? (idx + 1) + '/' + queue.length + ' : ' + c.libelle + ' | ' + (c.classe || 'classe ?')
      + ' | ' + (c.date || 'date du jour') : 'Liste terminée');
  };

  function parse(text) {
    const L = text.split('\n'), out = [];
    for (let i = 0; i < L.length; i++) {
      const a = L[i].trim().match(/^-\s+(.+?)\s*\(([^)]*)\)\s*(?:·\s*N.{0,2}\s*[ée]tudiant\s+(\d+))?\s*$/i);
      if (!a || norm(a[2]).split(',')[0].trim() !== 'a faire') continue;
      const parts = a[1].split(' : ');
      const libelle = parts[0].trim(), name = parts.slice(1).join(' : ').trim();
      const nx = (L[i + 1] || '').trim();
      const b = nx.match(/^(.+?)\s*·\s*(\d{2}\/\d{2}\/\d{4})\s+-\s+([\s\S]+)$/);
      if (!a[3] && !b) continue;
      if (!a[3] && !name) continue;
      out.push({
        libelle: libelle, name: name, todoName: name, num: a[3] || '',
        classe: b ? b[1].trim() : '', date: b ? b[2] : '',
        comment: b ? b[3].trim() : libelle + (nx && !/^-\s/.test(nx) ? ' : ' + nx : ''),
        warn: '',
      });
    }
    return out;
  }

  const candidates = classe => {
    const c = flat(classe);
    const rows = TRI.filter(r => { const p = flat(r[2]); return c === p || c.startsWith(p + ' '); });
    const best = Math.max(0, ...rows.map(r => r[2].length));
    return rows.filter(r => r[2].length === best);
  };

  const nameVariants = name => {
    const t = name.split(/\s+/);
    let i = 0;
    while (i < t.length - 1 && t[i] === t[i].toUpperCase()) i++;
    const nom = t.slice(0, i).join(' '), pre = t.slice(i).join(' ');
    return [norm(nom + ' ' + pre), norm(pre + ' ' + nom)];
  };
  const familyName = name => {
    const t = name.split(/\s+/);
    let i = 0;
    while (i < t.length - 1 && t[i] === t[i].toUpperCase()) i++;
    return t.slice(0, i).join(' ') || t[0];
  };
  const screenText = () => {
    ui.style.display = 'none';
    const s = norm(document.body.innerText);
    ui.style.display = '';
    return s;
  };
  const screenHasAny = (names, num) => {
    const s = screenText();
    if (names.some(n => n && nameVariants(n).some(v => s.includes(v)))) return 'nom';
    if (num && s.includes(num)) return 'num';
    return '';
  };

  const stripDate = s => norm(s).replace(/^\d{2}\/\d{2}\/\d{4}\s*-\s*/, '');
  const suiviRows = () => [...document.querySelectorAll('.x-grid3-row')]
    .filter(r => r.querySelector('.x-grid3-col-gal_comments') && visible(r));
  const existing = e => {
    const want = stripDate(e.comment);
    if (!want) return null;
    return suiviRows().find(r => {
      const c = stripDate(r.querySelector('.x-grid3-col-gal_comments').textContent);
      const dc = r.querySelector('.x-grid3-col-gal_crea_date');
      const d = dc ? dc.textContent.trim() : '';
      return c && (c === want || c.includes(want)) && (!e.date || d === e.date);
    });
  };

  const findQuick = () => [...document.querySelectorAll('.quick-action')]
    .find(d => /^suivi ges$/i.test(d.textContent.trim()) && visible(d));
  const findAjouter = () => [...document.querySelectorAll('button')]
    .find(b => b.textContent.trim() === 'Ajouter' && visible(b));
  const findValider = () => [...document.querySelectorAll('button')]
    .find(b => norm(b.textContent) === 'valider' && visible(b));
  const findForm = () => {
    const l = [...document.querySelectorAll('label.x-form-item-label')]
      .find(l => l.textContent.trim() === 'Date suivi' && visible(l));
    return l && l.closest('form');
  };
  async function closeForm() {
    if (!findForm()) return true;
    const b = [...document.querySelectorAll('button')].find(b =>
      ['annuler', 'fermer', 'close', 'cancel'].includes(norm(b.textContent)) && visible(b));
    const x = [...document.querySelectorAll('.x-tool-close')].filter(visible).pop();
    const t = b || x;
    if (t) fire(t, ['mouseover', 'mousedown', 'mouseup', 'click']);
    return !!(await waitFor(() => !findForm(), 3000));
  }
  const topCombo = cap => {
    const c = [...document.querySelectorAll('div')].find(d => !d.children.length && d.textContent.trim() === cap && visible(d));
    const box = c && c.parentElement && c.parentElement.parentElement;
    return box && box.querySelector('.x-form-field-wrap');
  };
  const topInputs = () => TOP_CAPS.map(c => topCombo(c)).filter(Boolean)
    .map(w => w.querySelector('input')).filter(Boolean);
  const promoValue = () => {
    const w = topCombo('Promotion'), i = w && w.querySelector('input');
    return i && i.value && !i.classList.contains('x-form-empty-field') ? i.value : '';
  };
  const clearSession = () => {
    const w = topCombo('Session'), i = w && w.querySelector('input');
    if (i && /^\d{6,}$/.test(i.value.trim())) setText(i, '');
  };

  async function selectIn(wrap, wanted, label) {
    if (!wrap) throw new Error('menu introuvable : ' + label);
    if (!await waitFor(() => !wrap.classList.contains('x-masked'), 5000)) throw new Error(label + ' reste verrouillé');
    const input = wrap.querySelector('input'), trig = wrap.querySelector('img.x-form-trigger');
    const w = flat(wanted);
    if (input.value && flat(input.value).includes(w)) return;
    await waitFor(() => !optsOf(input).length, 2000);
    const find = () => {
      const o = optsOf(input);
      return o.find(x => flat(x.textContent) === w) || o.find(x => flat(x.textContent).includes(w));
    };
    let opt = null;
    for (let k = 0; k < 3 && !opt; k++) {
      fire(trig, ['click']);
      opt = await waitFor(find, 2500);
      if (!opt) {
        if (k < 2) { fire(trig, ['click']); await sleep(500); await waitFor(() => !optsOf(input).length, 1500); }
      }
    }
    if (!opt) {
      const names = optsOf(input).map(o => o.textContent.trim());
      fire(trig, ['click']);
      throw new Error('« ' + wanted + ' » absent de ' + label + '. Options : ' + (names.join(' | ') || 'liste vide'));
    }
    fire(opt, ['mouseover', 'mousedown', 'mouseup', 'click']);
    if (!await waitFor(() => flat(input.value) === flat(opt.textContent), 2000))
      throw new Error('sélection non prise en compte pour ' + label);
  }

  async function selectSemestre() {
    let last = null;
    for (const w of SEMESTRE) {
      try { await selectIn(topCombo('Semestre'), w, 'Semestre'); return; }
      catch (err) { last = err; await sleep(300); }
    }
    throw last;
  }

  async function pick(form, label, wanted) {
    const item = [...form.querySelectorAll('.x-form-item')].find(i =>
      norm(i.querySelector('label') && i.querySelector('label').textContent) === norm(label));
    if (!item) throw new Error('champ introuvable : ' + label);
    await selectIn(item.querySelector('.x-form-field-wrap'), wanted, label);
  }

  const getItems = () => [...document.querySelectorAll('.search-item')].filter(visible).map(el => {
    const c = [...el.querySelectorAll('td')].map(td => td.textContent.trim());
    return { el: el, num: (c[0] || '').replace(/\D/g, ''), name: c[1] || '', classe: c[5] || '' };
  });
  const searchBox = () => {
    const excl = topInputs();
    return [...document.querySelectorAll('input.x-form-text:not([readonly])')]
      .filter(i => visible(i) && !excl.includes(i) && !ui.contains(i))
      .sort((a, b) => b.offsetWidth - a.offsetWidth)[0];
  };
  const typeIn = (si, v) => {
    si.focus(); si.value = v;
    si.dispatchEvent(new Event('input', { bubbles: true }));
    ['keydown', 'keypress', 'keyup'].forEach(t =>
      si.dispatchEvent(new KeyboardEvent(t, { bubbles: true, key: 'a', keyCode: 65 })));
  };
  async function search(e, ms) {
    const si = searchBox();
    if (!si) throw new Error('champ de recherche introuvable');
    typeIn(si, '');
    await sleep(300);
    typeIn(si, e.num || familyName(e.name));
    const same = () => getItems().filter(i => e.num ? i.num === e.num : norm(i.name) === norm(e.name));
    return (await waitFor(() => same().length, ms)) ? same() : null;
  }

  async function openStudent(e, auto) {
    clearSession();
    let attempts = [{ ecole: null, code: null }];
    if (auto) {
      const c = e.classe ? candidates(e.classe) : [];
      attempts = (c.length ? c.map(r => ({ ecole: r[0], code: r[1] })) : ECOLES.map(x => ({ ecole: x, code: null })))
        .sort((a, b) => (b.ecole === lastEcole) - (a.ecole === lastEcole));
    }
    const tried = [];
    let m = null;
    for (const t of attempts) {
      const label = t.ecole ? t.ecole + (t.code ? ' / ' + t.code : '') : 'sélection actuelle';
      if (t.ecole) {
        say('Sélection ' + label + '...');
        await selectIn(topCombo('Ecole'), t.ecole, 'Ecole');
        if (t.code) await selectIn(topCombo('Promotion'), t.code, 'Promotion');
      }
      say('Semestre 1...');
      await selectSemestre();
      say('Recherche ' + (e.num ? 'du N° ' + e.num : 'de ' + familyName(e.name)) + ' (' + label + ')...');
      m = await search(e, attempts.length > 1 ? 6000 : 10000);
      if (m) { lastEcole = t.ecole || lastEcole; break; }
      tried.push(label);
    }
    if (!m) throw new Error('étudiant introuvable (essayé : ' + tried.join(', ')
      + '). Promotion sélectionnée : ' + (promoValue() || 'aucune'));
    if (m.length > 1) {
      const c = m.filter(i => norm(i.classe).includes(norm(e.classe)));
      if (!e.classe || c.length !== 1) throw new Error(m.length + ' homonymes, choisis à la main');
      m = c;
    }
    const it = m[0];
    e.name = it.name;
    fire(it.el, ['mouseover', 'mousedown', 'mouseup', 'click']);
    const closed = await waitFor(() => !getItems().length, 4000);
    await sleep(800);
    const names = [it.name, e.todoName];
    const ok = await waitFor(() => screenHasAny(names, e.num), 8000);
    e.warn = '';
    if (!ok) {
      if (closed && findQuick()) e.warn = ' Attention : nom non vérifié à l\'écran.';
      else throw new Error("nom non retrouvé à l'écran après sélection (liste fermée : " + (closed ? 'oui' : 'non')
        + ", tuile Suivi GES : " + (findQuick() ? 'oui' : 'non') + ")");
    }
  }

  async function fill(form, e) {
    if (e.date) setText(form.querySelector('input[name="creadate"]'), e.date);
    await pick(form, 'Activité', 'Pédagogie');
    const entry = Object.entries(TYPE_MAP).find(([k]) => norm(k) === norm(e.libelle));
    await pick(form, 'Type', (entry && entry[1]) || '@@');
    await pick(form, 'Suite', 'Aucune');
    await pick(form, 'Etat', 'Effectué');
    await pick(form, 'Public', 'Étudiant inscrit');
    setText(form.querySelector('textarea'), e.comment);
  }

  async function runOne(e) {
    await openStudent(e, chk.checked);
    say('Ouverture du suivi...');
    const quick = await waitFor(findQuick, 8000);
    if (!quick) throw new Error("tuile « Suivi GES » introuvable à l'écran");
    fire(quick, ['mouseover', 'mousedown', 'mouseup', 'click'], true);
    let add = await waitFor(findAjouter, 3000);
    if (!add) {
      fire(quick, ['mousedown', 'mouseup', 'click', 'mousedown', 'mouseup', 'click', 'dblclick'], true);
      add = await waitFor(findAjouter, 5000);
    }
    if (!add) {
      const img = quick.querySelector('img');
      if (img) fire(img, ['mousedown', 'mouseup', 'click']);
      add = await waitFor(findAjouter, 5000);
    }
    if (!add) throw new Error("« Ajouter » introuvable (Suivi GES ne s'est pas ouvert ?)");
    if (chkDup.checked) {
      say('Contrôle des doublons...');
      await waitFor(() => suiviRows().length, 2000);
      await sleep(700);
      if (existing(e)) return 'dup';
    }
    await sleep(300);
    fire(add, ['mouseover', 'mousedown', 'mouseup', 'click']);
    const form = await waitFor(findForm, 8000);
    if (!form) throw new Error('fenêtre Suivi Ges introuvable');
    await sleep(800);
    say('Remplissage...');
    await fill(form, e);
    const who = e.name + (e.classe ? ' (' + e.classe + ')' : '');
    if (!chkVal.checked) {
      say('Rempli pour ' + who + '. Vérifie que la fiche est la sienne, puis Valider. Ensuite Lancer pour la suivante.' + e.warn);
      return false;
    }
    say('Validation...');
    await sleep(400);
    const val = findValider();
    if (!val) throw new Error('bouton « Valider » introuvable, formulaire rempli pour ' + who);
    fire(val, ['mouseover', 'mousedown', 'mouseup', 'click']);
    if (!await waitFor(() => !findForm(), 8000))
      throw new Error('la fenêtre est restée ouverte après Valider (champ obligatoire manquant ?), pour ' + who);
    say('Validé ' + (idx + 1) + '/' + queue.length + ' : ' + who + '.' + e.warn);
    return true;
  }

  async function run() {
    if (busy) return;
    if (!cur()) { show(); return; }
    if (findForm()) { say('Valide ou ferme la fenêtre Suivi Ges ouverte, puis relance.'); return; }
    busy = true; stopFlag = false;
    const total = queue.length;
    let done = 0;
    const skipped = [], dups = [];
    const lab = e => (e.num || e.todoName || e.libelle);
    const recap = head => head + ' ' + done + ' validée(s) sur ' + total + ', '
      + dups.length + ' déjà présente(s), ' + skipped.length + ' ignorée(s).'
      + (skipped.length ? '\nIgnorées :\n' + skipped.join('\n') : '')
      + (dups.length ? '\nDéjà présentes :\n' + dups.join('\n') : '')
      + (idx < total ? '\nRestantes : ' + (total - idx) + ' (reprendre avec Lancer).' : '');
    try {
      while (cur() && !stopFlag) {
        const e = cur();
        try {
          const r = await runOne(e);
          if (r === 'dup') {
            dups.push((idx + 1) + ' : ' + lab(e));
            idx++;
            if (!chkVal.checked) { say('Déjà présent dans Suivi GES : ' + lab(e) + '. Rien ajouté.'); break; }
            await sleep(500);
            continue;
          }
          idx++;
          if (!r) break;
          done++;
          await sleep(1000);
        } catch (err) {
          if (!chkVal.checked) throw err;
          skipped.push((idx + 1) + ' : ' + lab(e) + ' : ' + String(err.message).slice(0, 80));
          console.log('Geschool saisie, ignorée', idx + 1, e, err.message);
          idx++;
          if (!await closeForm()) throw new Error('impossible de fermer la fenêtre Suivi Ges ouverte, ferme-la à la main puis relance');
          await sleep(500);
        }
      }
      if (chkVal.checked) { const r = recap(stopFlag ? 'Arrêté.' : 'Terminé.'); say(r); console.log(r); }
    } catch (err) { const r = recap('Arrêt (' + err.message + ').'); say(r); console.log(r); }
    busy = false;
  }

  bLoad.onclick = () => { queue = parse(ta.value); idx = 0; ta.value = ''; show(); };
  bRun.onclick = run;
  bStop.onclick = () => { stopFlag = true; say('Arrêt demandé, fin de l\'entrée en cours...'); };
  bSkip.onclick = () => { idx++; show(); };
  bBack.onclick = () => { idx = Math.max(0, idx - 1); show(); };
})();
});

// ===== Module : Syllabus par intervenant (geschool-syllabus.js) =====
GXCore.define({"id":"geschool-syllabus","name":"Syllabus par intervenant","group":"Geschool","desc":"CSV des syllabus par intervenant","match":["https://geschool.reseau-ges.fr/application*"],"early":false}, function (GX) {
(function () {
  'use strict';

  const ECOLES = [
    ['ESGI-TOULOUSE', 'BCH_SE1_000_ALT'],
    ['EFAB-TOULOUSE', 'BCH_SE1_000_ALT'],
    ['ENGDE TOULOUSE', 'NV6_SE1_000_ALT'],
    ['ISA-TOULOUSE', 'BCH_SE3_000_ALT'],
    ['MAESTRIS-BTS-TOULOUSE', 'BTS_SE1_000_ALT'],
    ['PPA-SPORT-TOULOUSE', 'BCH_SE1_000_ALT'],
    ['PPA-TOULOUSE', 'BCH_SE1_000_ALT'],
  ];
  const TOP_CAPS = ['Année Scolaire', 'Ecole', 'Promotion', 'Semestre', 'Session',
    'Option / Filière', 'Classe / Groupe', 'Spécialisation'];
  const FILTRE = 'Intervenants avec cours';

  const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
  const flat = s => norm(s).replace(/[-_]/g, ' ');
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const waitFor = async (fn, ms = 3000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { const r = fn(); if (r) return r; await sleep(150); }
    return null;
  };
  const visible = e => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth
      && getComputedStyle(e).visibility !== 'hidden';
  };
  const fire = (el, types, xy) => {
    const o = { bubbles: true, cancelable: true, view: window };
    if (xy) {
      const r = el.getBoundingClientRect();
      o.button = 0;
      o.clientX = Math.round(r.left + r.width / 2);
      o.clientY = Math.round(r.top + r.height / 2);
    }
    types.forEach(t => el.dispatchEvent(new MouseEvent(t, o)));
  };
  const clickAll = el => fire(el, ['mouseover', 'mousedown', 'mouseup', 'click'], true);
  const dblAll = el => fire(el, ['mouseover', 'mousedown', 'mouseup', 'click', 'mousedown', 'mouseup', 'click', 'dblclick'], true);
  const visibleOpts = () => [...document.querySelectorAll('[class*="combo-list-item"],[role="option"]')].filter(visible);
  const optsOf = input => {
    const l = document.getElementById(input.getAttribute('aria-owns'));
    const a = l && visible(l) ? [...l.children].filter(c => c.textContent.trim()) : [];
    return a.length ? a : visibleOpts();
  };

  const today = new Date();
  const p2 = n => (n < 10 ? '0' : '') + n;
  const schoolStart = today.getMonth() + 1 >= 8 ? today.getFullYear() : today.getFullYear() - 1;
  const defAnnee = schoolStart + '-' + (schoolStart + 1);
  const dateStr = today.getFullYear() + '-' + p2(today.getMonth() + 1) + '-' + p2(today.getDate());

  // ---------- Fenetre ----------
  const SID = 'syllabus';
  const ss = {
    get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} },
  };
  let logLines = [];
  try { logLines = JSON.parse(ss.get('gesx_log_' + SID) || '[]'); } catch (e) {}
  const { root: ui, body } = GX.panel({ title: 'Syllabus par intervenant' });
  body.innerHTML =
    '<div class="gx-section" data-r="form"><div class="gx-row">'
    + '<label class="gx-field">Année <input class="an" type="text" size="9" value="' + defAnnee + '"></label>'
    + '<label class="gx-field">Semestre <select><option value="1">1</option><option value="2">2</option></select></label></div>'
    + '<div class="ec"></div></div>'
    + '<div class="gx-status" data-r="status">Prêt</div>'
    + '<div class="gx-log" data-r="log"></div>'
    + '<div class="gx-actions">'
    + '<button class="gx-btn is-primary" data-a="run">Lancer</button>'
    + '<button class="gx-btn" data-a="stop">Stop</button>'
    + '<button class="gx-btn" data-a="csv">Télécharger CSV</button>'
    + '<span class="gx-spacer"></span>'
    + '<button class="gx-btn is-ghost" data-a="copy">Copier le log</button>'
    + '<button class="gx-btn is-ghost" data-a="clear">Vider</button></div>';
  const inAn = body.querySelector('.an'), selSem = body.querySelector('select');
  const boxEc = body.querySelector('.ec');
  const logBox = body.querySelector('[data-r="log"]'), statusEl = body.querySelector('[data-r="status"]');
  logLines.forEach(l => GX.logLine(logBox, l, / ERREUR /.test(l) ? 'err' : ''));
  const say = m => { statusEl.textContent = m; };
  const log = (m, isErr) => {
    const t = new Date().toLocaleTimeString('fr-FR');
    const line = '[' + t + '] ' + (isErr ? 'ERREUR ' : '') + m;
    logLines.push(line);
    if (logLines.length > 300) { logLines.shift(); if (logBox.firstChild) logBox.removeChild(logBox.firstChild); }
    ss.set('gesx_log_' + SID, JSON.stringify(logLines));
    GX.logLine(logBox, line, isErr ? 'err' : '');
    (isErr ? console.error : console.log)('[GES syllabus]', m);
  };
  const checks = GX.checkList(boxEc, ECOLES.map(e => e[0]));

  let busy = false, stopFlag = false;
  const HEAD = ['École', 'Intervenant', 'Syllabus', 'Année', 'Créé le', 'H/semaine', 'Coef.', 'ECTS', 'Statut',
    'Nb champs vides', 'Champs vides'];
  let data = [];

  const topCombo = cap => {
    const c = [...document.querySelectorAll('div')].find(d => !d.children.length && d.textContent.trim() === cap && visible(d));
    const box = c && c.parentElement && c.parentElement.parentElement;
    return box && box.querySelector('.x-form-field-wrap');
  };
  const topInputs = () => TOP_CAPS.map(c => topCombo(c)).filter(Boolean)
    .map(w => w.querySelector('input')).filter(Boolean);

  async function selectIn(wrap, wanted, label) {
    if (!wrap) throw new Error('menu introuvable : ' + label);
    if (!await waitFor(() => !wrap.classList.contains('x-masked'), 5000)) throw new Error(label + ' reste verrouillé');
    const input = wrap.querySelector('input'), trig = wrap.querySelector('img.x-form-trigger');
    const w = flat(wanted);
    if (input.value && flat(input.value).includes(w)) return;
    await waitFor(() => !optsOf(input).length, 2000);
    const find = () => {
      const o = optsOf(input);
      return o.find(x => flat(x.textContent) === w) || o.find(x => flat(x.textContent).includes(w));
    };
    let opt = null;
    for (let k = 0; k < 3 && !opt; k++) {
      fire(trig, ['click']);
      opt = await waitFor(find, 2500);
      if (!opt && k < 2) { fire(trig, ['click']); await sleep(500); await waitFor(() => !optsOf(input).length, 1500); }
    }
    if (!opt) {
      const names = optsOf(input).map(o => o.textContent.trim());
      fire(trig, ['click']);
      throw new Error('« ' + wanted + ' » absent de ' + label + '. Options : ' + (names.join(' | ') || 'liste vide'));
    }
    fire(opt, ['mouseover', 'mousedown', 'mouseup', 'click']);
    if (!await waitFor(() => flat(input.value) === flat(opt.textContent), 2000))
      throw new Error('sélection non prise en compte pour ' + label);
  }

  const textEl = txt => {
    const ws = (Array.isArray(txt) ? txt : [txt]).map(norm);
    const all = [...document.querySelectorAll('body *')]
      .filter(e => !ui.contains(e) && visible(e) && ws.includes(norm(e.textContent)));
    return all.filter(e => !all.some(o => o !== e && e.contains(o)))[0] || null;
  };
  const leafText = re => [...document.querySelectorAll('span,div,td,label')]
    .filter(e => !ui.contains(e) && e.children.length === 0 && visible(e) && re.test(norm(e.textContent)));

  const intRows = () => [...document.querySelectorAll('.x-grid3-row')].filter(r => visible(r)
    && r.querySelector('.x-grid3-col-tc_name') && r.querySelector('.x-grid3-col-tc_firstname'));
  const rowName = r => ({
    nom: r.querySelector('.x-grid3-col-tc_name').textContent.trim(),
    prenom: r.querySelector('.x-grid3-col-tc_firstname').textContent.trim(),
  });

  const sylPanel = () => {
    const h = [...document.querySelectorAll('.x-grid3-hd-inner')]
      .filter(visible).find(e => norm(e.textContent) === 'ects');
    return h && h.closest('.x-grid-panel');
  };
  const parseRgb = s => {
    const m = (s || '').match(/(\d+)\D+(\d+)\D+(\d+)/);
    return m ? [+m[1], +m[2], +m[3]] : [0, 0, 0];
  };
  const statutCouleur = color => {
    const [r, g, b] = parseRgb(color);
    if (g > r + 30 && g > b + 30) return 'Validé';
    if (r > g + 60 && r > b + 60) return 'À valider';
    return 'Autre année (gris)';
  };
  const FIELDS = { 'nom': 'nom', 'annee': 'annee', 'cree le': 'cree', 'h/semaine': 'h', 'coef.': 'coef', 'ects': 'ects' };
  const sylHeads = panel => [...panel.querySelectorAll('.x-grid3-hd-inner')].map(h => ({
    key: FIELDS[norm(h.textContent)] || null, id: h.getAttribute('x-col'),
  }));
  function rowObj(heads, row) {
    const cells = [...row.querySelectorAll('td.x-grid3-cell')];
    const o = {};
    heads.forEach((h, i) => {
      if (!h.key) return;
      const cell = (h.id && row.querySelector('.x-grid3-td-' + h.id)) || cells[i];
      o[h.key] = cell ? cell.textContent.trim() : '';
      if (h.key === 'nom' && cell) {
        const sp = cell.querySelector('[style*="color"]') || cell.querySelector('.x-grid3-cell-inner') || cell;
        o.couleur = getComputedStyle(sp).color;
      }
    });
    return o;
  }
  const readSyl = panel => {
    const h = sylHeads(panel);
    return [...panel.querySelectorAll('.x-grid3-row')].map(r => rowObj(h, r));
  };
  const sigPanel = panel => [...panel.querySelectorAll('.x-grid3-row')].map(r => r.textContent).join('|');
  const sameKey = (a, b) => norm(a.nom) === norm(b.nom) && norm(a.cree) === norm(b.cree) && norm(a.annee) === norm(b.annee);

  const inRange = (e, panel) => {
    const pr = panel.getBoundingClientRect(), r = e.getBoundingClientRect(), cx = (r.left + r.right) / 2;
    return cx >= pr.left - 5 && cx <= pr.right + 5 && r.top >= pr.top;
  };
  const nbPages = panel => {
    const el = leafText(/^sur \d+$/).find(e => inRange(e, panel));
    return el ? +norm(el.textContent).match(/\d+/)[0] : 1;
  };
  const navBtn = (panel, kind) => [...document.querySelectorAll('[class*="x-tbar-page-' + kind + '"]')]
    .find(e => visible(e) && inRange(e, panel));
  const curPage = panel => {
    const pr = panel.getBoundingClientRect();
    const i = [...document.querySelectorAll('input.x-form-text')].find(e => visible(e) && inRange(e, panel)
      && e.getBoundingClientRect().top >= pr.bottom - 5 && e.offsetWidth < 70 && /^\d+$/.test(e.value.trim()));
    return i ? +i.value.trim() : null;
  };
  async function stepPage(panel, kind) {
    const b = navBtn(panel, kind);
    if (!b) throw new Error('bouton de pagination « ' + kind + ' » introuvable');
    const before = sigPanel(panel);
    clickAll(b);
    await waitFor(() => sigPanel(panel) !== before, 6000);
    await sleep(500);
  }
  async function gotoPage(p) {
    let panel = sylPanel();
    if (!panel) throw new Error('grille des syllabus introuvable');
    let cur = curPage(panel);
    if (cur === p) return;
    if (cur === null || cur > p) {
      if (navBtn(panel, 'first')) { await stepPage(panel, 'first'); cur = 1; }
      else if (cur !== null) throw new Error('retour à la page ' + p + ' impossible');
      else cur = 1;
    }
    while (cur < p) { await stepPage(panel, 'next'); cur++; }
  }
  async function readAllPages(panel) {
    let out = readSyl(panel).map(o => { o.page = 1; return o; });
    const n = nbPages(panel);
    let note = '';
    for (let p = 2; p <= n; p++) {
      const b = navBtn(panel, 'next');
      if (!b) { note = ' (page ' + p + ' non lue, bouton suivant introuvable)'; break; }
      const before = sigPanel(panel);
      clickAll(b);
      await waitFor(() => sigPanel(panel) !== before, 6000);
      await sleep(500);
      out = out.concat(readSyl(panel).map(o => { o.page = p; return o; }));
    }
    return { rows: out, note: note };
  }

  const findDetail = () => [...document.querySelectorAll('fieldset')].find(f => visible(f)
    && norm((f.querySelector('.x-fieldset-header-text') || {}).textContent) === 'syllabus');
  function emptyFields(fs) {
    const out = [];
    fs.querySelectorAll('.x-form-item').forEach(it => {
      const lab = it.querySelector('label.x-form-item-label');
      const inp = it.querySelector('input.x-form-text, textarea');
      if (!lab || !inp) return;
      const name = lab.textContent.replace(/:\s*$/, '').trim();
      if (!name) return;
      const v = (inp.value || '').trim();
      if (!v) out.push(name);
      else if (v === '0' && inp.getAttribute('role') === 'spinbutton') out.push(name + ' (0)');
    });
    const ticks = [...fs.querySelectorAll('.x-tree3-node-check')];
    if (ticks.length) {
      const checked = ticks.some(i => {
        let x = (i.style.backgroundPosition || '').split(' ')[0];
        if (!x) { const m = (i.getAttribute('style') || '').match(/no-repeat\s+(-?\d+)px/); x = m ? m[1] + 'px' : ''; }
        return x && x !== '-18px';
      });
      if (!checked) out.push('Contrôles de connaissances');
    }
    const radios = [...fs.querySelectorAll('input[type="radio"]')];
    if (radios.length && !radios.some(r => r.checked)) out.push('Examen final');
    const g = fs.querySelector('.x-grid-panel');
    if (g && !g.querySelectorAll('.x-grid3-row').length) out.push('Liste des affectations');
    return out;
  }

  const CLOSE_RE = /^(fermer|retour|annuler|quitter|close|x)$/;
  function diagClose() {
    const act = document.querySelector('li.x-tab-strip-active');
    const btns = [...document.querySelectorAll('button, .x-btn-text, a.x-tool, .x-tool')]
      .filter(e => visible(e) && !ui.contains(e))
      .map(e => (norm(e.textContent) || e.className.toString().replace(/\s+/g, '.')).slice(0, 40));
    return 'onglet actif : ' + (act ? act.textContent.trim().slice(0, 40) : '?')
      + ' ; éléments cliquables visibles : ' + btns.slice(0, 25).join(' | ');
  }
  async function closeDetail(fs, tabBefore) {
    const gone = () => !findDetail();
    const holder = fs.closest('.x-window') || fs.closest('.x-panel') || document;
    const tries = [
      () => {
        const win = fs.closest('.x-window');
        const x = win && win.querySelector('.x-tool-close');
        if (x) clickAll(x);
      },
      () => {
        const now = document.querySelector('li.x-tab-strip-active');
        if (now && now !== tabBefore) {
          const x = now.querySelector('.x-tab-strip-close');
          if (x) clickAll(x);
        }
      },
      () => {
        const pools = [holder, document];
        for (const pool of pools) {
          const b = [...pool.querySelectorAll('button, .x-btn-text, .x-btn')]
            .find(e => visible(e) && !ui.contains(e) && CLOSE_RE.test(norm(e.textContent)));
          if (b) { clickAll(b); return; }
        }
      },
      () => {
        const o = { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true, cancelable: true };
        [document.activeElement || document.body, document].forEach(t => {
          t.dispatchEvent(new KeyboardEvent('keydown', o));
          t.dispatchEvent(new KeyboardEvent('keyup', o));
        });
      },
    ];
    for (const t of tries) {
      try { t(); } catch (e) { /* essai suivant */ }
      if (await waitFor(gone, 2500)) { await sleep(700); return; }
    }
    const err = new Error('fiche syllabus impossible à fermer (' + diagClose() + ')');
    err.fatal = true;
    throw err;
  }
  async function inspectSyl(r) {
    await gotoPage(r.page);
    const panel = sylPanel();
    const heads = sylHeads(panel);
    const row = [...panel.querySelectorAll('.x-grid3-row')].find(x => sameKey(rowObj(heads, x), r));
    if (!row) throw new Error('ligne introuvable pour ouvrir la fiche');
    const cell = row.querySelector('td.x-grid3-cell');
    const tabBefore = document.querySelector('li.x-tab-strip-active');
    dblAll(cell);
    const fs = await waitFor(findDetail, 10000);
    if (!fs) throw new Error('la fiche du syllabus ne s\'est pas ouverte');
    await waitFor(() => {
      const i = fs.querySelector('input.x-form-text');
      return i && i.value.trim();
    }, 4000);
    await sleep(1200);
    let res;
    try {
      const vides = emptyFields(fs);
      res = { vides: vides };
    } finally {
      await closeDetail(fs, tabBefore);
    }
    return res;
  }

  async function closeTabSyl() {
    const li = document.querySelector('li.x-tab-strip-active');
    if (!li || !norm(li.textContent).includes('syllab')) return;
    const x = li.querySelector('.x-tab-strip-close');
    if (x) { clickAll(x); await sleep(800); }
  }

  async function collectEcole(ecole, code, sem, annee) {
    say(ecole + ' : filtres...');
    await selectIn(topCombo('Année Scolaire'), annee, 'Année Scolaire');
    await selectIn(topCombo('Ecole'), ecole, 'Ecole');
    await selectIn(topCombo('Promotion'), code, 'Promotion');
    await selectIn(topCombo('Semestre'), 'Semestre ' + sem, 'Semestre');

    say(ecole + ' : ouverture de Gestion des syllabi...');
    const item = textEl(['Gestion des syllabi', 'Gestion des syllabus']);
    if (!item) throw new Error('« Gestion des syllabi » introuvable (menu replié ?)');
    clickAll(item);

    say(ecole + ' : choix « ' + FILTRE + ' »...');
    const excl = topInputs();
    const cands = await waitFor(() => {
      const c = [...document.querySelectorAll('input.x-form-text[readonly]')]
        .filter(i => visible(i) && !excl.includes(i) && !ui.contains(i));
      return c.length ? c : null;
    }, 10000);
    if (!cands) throw new Error('liste déroulante des filtres introuvable');
    let okSel = false, lastErr = null;
    for (const i of cands) {
      try {
        await selectIn(i.closest('.x-form-field-wrap'), FILTRE, 'filtre');
        okSel = true; break;
      } catch (err) { lastErr = err; }
    }
    if (!okSel) throw lastErr || new Error('« ' + FILTRE + ' » introuvable');

    say(ecole + ' : liste des intervenants...');
    if (!await waitFor(() => intRows().length, 15000)) throw new Error('aucun intervenant affiché');
    await sleep(1000);
    const noms = intRows().map(rowName);
    log(ecole + ' : ' + noms.length + ' intervenants');
    const stats = { n: noms.length, sans: 0, aValider: 0, valide: 0, erreurs: 0 };
    let fatal = null;

    for (let k = 0; k < noms.length; k++) {
      if (stopFlag || fatal) break;
      const nm = noms[k];
      const label = (nm.nom + ' ' + nm.prenom).trim();
      say(ecole + ' : ' + (k + 1) + '/' + noms.length + ' ' + label);
      try {
        const row = intRows().find(r => { const x = rowName(r); return x.nom === nm.nom && x.prenom === nm.prenom; });
        if (!row) throw new Error('ligne intervenant introuvable');
        clickAll(row.querySelector('.x-grid3-col-tc_name'));
        const hasTitle = () => leafText(/^liste des syllabus/).length > 0;
        const titleOk = () => leafText(/^liste des syllabus/).some(e => {
          const t = norm(e.textContent);
          return t.includes(norm(nm.nom)) && t.includes(norm(nm.prenom));
        });
        if (hasTitle()) {
          if (!await waitFor(titleOk, 8000)) throw new Error('liste des syllabus non mise à jour pour cet intervenant');
        } else {
          await sleep(1500);
        }
        await sleep(900);
        const panel = await waitFor(sylPanel, 6000);
        if (!panel) throw new Error('grille des syllabus introuvable');
        const rd = await readAllPages(panel);
        const mine = rd.rows.filter(r => norm(r.annee || '') === norm(annee));
        if (!mine.length) {
          stats.sans++;
          data.push([ecole, label, '', annee, '', '', '', '', 'Aucun syllabus pour cette année' + rd.note, '', '']);
          log(label + ' : aucun syllabus ' + annee);
        } else {
          log(label + ' : ' + mine.length + ' syllabus ' + annee);
          for (const r of mine) {
            const s = statutCouleur(r.couleur);
            let nb = '', vides = '';
            if (s === 'Validé') stats.valide++;
            if (s === 'À valider') {
              stats.aValider++;
              say(ecole + ' : ' + label + ' : fiche « ' + (r.nom || '') + ' »...');
              try {
                const d = await inspectSyl(r);
                nb = d.vides.length;
                vides = d.vides.join(' | ');
                log('  à valider : ' + (r.nom || '') + ' (' + nb + ' champs vides)');
              } catch (err) {
                vides = 'ERREUR fiche : ' + err.message;
                log('fiche « ' + (r.nom || '') + ' » : ' + err.message, true);
                console.log('Geschool syllabus, erreur fiche', ecole, label, r.nom, err);
                if (err.fatal) { fatal = err; }
              }
            }
            data.push([ecole, label, r.nom || '', r.annee || '', r.cree || '', r.h || '', r.coef || '', r.ects || '', s + rd.note, nb, vides]);
            if (fatal) break;
          }
        }
      } catch (err) {
        stats.erreurs++;
        data.push([ecole, label, '', annee, '', '', '', '', 'ERREUR : ' + err.message, '', '']);
        log(label + ' : ' + err.message, true);
        console.log('Geschool syllabus, erreur', ecole, label, err);
        if (err.fatal) fatal = err;
      }
    }
    await closeTabSyl();
    if (fatal) throw new Error('arrêt de l\'école : ' + fatal.message);
    return stats;
  }

  const esc = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  function downloadCsv(annee) {
    if (!data.length) { say('Rien à télécharger pour le moment.'); return; }
    const csv = '\uFEFF' + [HEAD].concat(data).map(r => r.map(esc).join(';')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'syllabus_intervenants_' + annee + '_' + dateStr + '.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    log('CSV téléchargé (' + data.length + ' lignes)');
  }

  async function run() {
    if (busy) return;
    const annee = inAn.value.trim();
    if (!/^\d{4}-\d{4}$/.test(annee)) { say('Année invalide (ex. 2026-2027).'); return; }
    const sem = selSem.value;
    const todo = ECOLES.filter((e, i) => checks()[i].checked);
    if (!todo.length) { say('Aucune école cochée.'); return; }
    busy = true; stopFlag = false; data = [];
    log('Début : ' + annee + ', semestre ' + sem + ', ' + todo.length + ' école(s)');
    const res = [];
    for (const e of todo) {
      if (stopFlag) { res.push(e[0] + ' : non traitée (arrêt)'); continue; }
      try {
        const s = await collectEcole(e[0], e[1], sem, annee);
        res.push(e[0] + ' : ' + s.n + ' intervenants, ' + s.sans + ' sans syllabus, '
          + s.valide + ' validés, ' + s.aValider + ' à valider' + (s.erreurs ? ', ' + s.erreurs + ' erreurs' : ''));
      } catch (err) {
        res.push(e[0] + ' : ÉCHEC : ' + err.message);
        log(e[0] + ' : ' + err.message, true);
        console.log('Geschool syllabus, échec', e[0], err);
        await closeTabSyl();
      }
      log(res[res.length - 1]);
    }
    const r = 'Terminé (' + annee + ', semestre ' + sem + ').\n' + res.join('\n');
    say(r);
    log('Terminé');
    downloadCsv(annee);
    busy = false;
  }

  ui.addEventListener('click', e => {
    const a = e.target.getAttribute && e.target.getAttribute('data-a');
    if (a === 'run') run();
    if (a === 'stop') { stopFlag = true; say('Arrêt demandé, le CSV partiel sera généré...'); log('Arrêt demandé'); }
    if (a === 'csv') downloadCsv(inAn.value.trim());
    if (a === 'copy') navigator.clipboard.writeText(logLines.join('\n')).then(() => say('Log copié'));
    if (a === 'clear') { logLines = []; ss.set('gesx_log_' + SID, '[]'); logBox.textContent = ''; }
  });
})();
});

// ===== Module : Export des groupes (gesplanning-export-groupes.js) =====
GXCore.define({"id":"gesplanning-export-groupes","name":"Export des groupes","group":"GESPlanning","desc":"Toutes les écoles, tous les groupes, en CSV","match":["https://planning.reseau-ges.fr/*"],"early":false}, function (GX) {
(function () {
  'use strict';

  const SEP = ';';
  // Mettre true pour déplier les sous-niveaux (cliquer sur les flèches fait recharger la page sur ce site)
  const EXPAND_CHILDREN = true;
  const ROW_SEL = 'table.ui-treetable-scrollable-body-table tbody.ui-treetable-tbody > tr';
  const KEY_LOG = 'gesx_log';
  const KEY_RUN = 'gesx_running';
  const KEY_TRIES = 'gesx_tries';

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const ss = {
    get: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} },
    del: (k) => { try { sessionStorage.removeItem(k); } catch (e) {} },
  };

  // ---------- Fenêtre ----------
  let panel, logBox, statusEl, runBtn;
  let logLines = [];
  try { logLines = JSON.parse(ss.get(KEY_LOG) || '[]'); } catch (e) {}

  // La fenêtre est gérée par GES Tools (elle reste accrochée même si GESPlanning reconstruit la page).
  function buildPanel() {
    if (panel) return;
    const p = GX.panel({ title: 'Export des groupes' });
    panel = p.root;
    p.body.innerHTML =
      '<div class="gx-section gx-hint">Coche toutes les écoles, déplie tous les groupes et télécharge la liste en CSV.</div>' +
      '<div class="gx-status" data-r="status">Prêt</div>' +
      '<div class="gx-log" data-r="log"></div>' +
      '<div class="gx-actions">' +
      '<button class="gx-btn is-primary" data-a="run">Lancer</button>' +
      '<button class="gx-btn" data-a="stop">Stop</button>' +
      '<span class="gx-spacer"></span>' +
      '<button class="gx-btn is-ghost" data-a="copy">Copier le log</button>' +
      '<button class="gx-btn is-ghost" data-a="clear">Vider</button></div>';
    logBox = p.body.querySelector('[data-r="log"]');
    statusEl = p.body.querySelector('[data-r="status"]');
    runBtn = p.body.querySelector('[data-a="run"]');
    p.body.addEventListener('click', (e) => {
      const a = e.target.getAttribute && e.target.getAttribute('data-a');
      if (a === 'run') { ss.set(KEY_TRIES, '0'); run(); }
      if (a === 'stop') stop();
      if (a === 'copy') navigator.clipboard.writeText(logLines.join('\n')).then(() => setStatus('Log copié'));
      if (a === 'clear') { logLines = []; ss.set(KEY_LOG, '[]'); logBox.textContent = ''; }
    });
    logLines.forEach((l) => GX.logLine(logBox, l, / ERREUR /.test(l) ? 'err' : ''));
  }

  function ensurePanel() {
    if (!panel) buildPanel();
  }

  function log(msg, isErr) {
    const t = new Date().toLocaleTimeString('fr-FR');
    const line = '[' + t + '] ' + (isErr ? 'ERREUR ' : '') + msg;
    logLines.push(line);
    ensurePanel();
    if (logLines.length > 300) { logLines.shift(); if (logBox.firstChild) logBox.removeChild(logBox.firstChild); }
    ss.set(KEY_LOG, JSON.stringify(logLines));
    GX.logLine(logBox, line, isErr ? 'err' : '');
    (isErr ? console.error : console.log)('[GES export]', msg);
  }
  function setStatus(s) { ensurePanel(); statusEl.textContent = s; }

  window.addEventListener('error', (e) => log('JS : ' + e.message, true));
  window.addEventListener('unhandledrejection', (e) => log('Promesse rejetée : ' + (e.reason && e.reason.message || e.reason), true));
  window.addEventListener('beforeunload', () => {
    if (ss.get(KEY_RUN) && !/recharge/.test(logLines[logLines.length - 1] || '')) {
      logLines.push('[' + new Date().toLocaleTimeString('fr-FR') + '] La page se recharge...');
      ss.set(KEY_LOG, JSON.stringify(logLines));
    }
  });

  // ---------- Arrêt ----------
  let stopFlag = false, resumeTimer = null;
  const STOP = new Error('Arrêté');
  const checkStop = () => { if (stopFlag) throw STOP; };
  function stop() {
    if (resumeTimer) { clearTimeout(resumeTimer); resumeTimer = null; }
    ss.del(KEY_RUN);
    if (!running) { setStatus('Arrêté'); log('Reprise automatique annulée'); return; }
    stopFlag = true;
    setStatus('Arrêt demandé...');
    log('Arrêt demandé');
  }

  // ---------- Étapes ----------
  async function checkAllSchools() {
    let clicked = 0;
    for (let i = 0; i < 60; i++) {
      checkStop();
      const boxes = [...document.querySelectorAll('p-checkbox[name="schools"] .ui-chkbox-box')];
      if (!boxes.length) { log('Liste des écoles introuvable'); break; }
      const next = boxes.find((b) => !b.classList.contains('ui-state-active'));
      if (!next) {
        log('Écoles : ' + boxes.length + ' cochées (' + clicked + ' cliquées)');
        return;
      }
      const label = txt(next.closest('p-checkbox') && next.closest('p-checkbox').querySelector('label'));
      next.click();
      clicked++;
      log('Coche : ' + label);
      setStatus('Cochage des écoles (' + clicked + ')');
      await sleep(500);
    }
  }

  async function waitStable(timeout = 20000) {
    const start = Date.now();
    let last = -1, since = Date.now();
    while (Date.now() - start < timeout) {
      const c = document.querySelectorAll(ROW_SEL).length;
      if (c !== last) { last = c; since = Date.now(); }
      else if (c > 0 && Date.now() - since > 1500) return c;
      await sleep(300);
    }
    return last;
  }

  // Les liens des togglers sont href="#" : on bloque la navigation, sinon la page se recharge
  document.addEventListener(
    'click',
    (e) => {
      const a = e.target.closest && e.target.closest('a.ui-treetable-toggler');
      if (a) e.preventDefault();
    },
    true
  );

  // Liste les lignes avec une clé stable (chemin complet "parent > enfant").
  // Le tableau redessine toutes ses lignes après chaque dépliage : on ne peut pas
  // garder les éléments d'un tour sur l'autre, il faut les retrouver par leur chemin.
  function rowEntries() {
    const stack = [], out = [];
    document.querySelectorAll(ROW_SEL).forEach((tr) => {
      const td = tr.querySelector(':scope > td');
      if (!td) return;
      const name = txt(td.querySelector(':scope > span'));
      if (!name) return;
      const tg = td.querySelector('a.ui-treetable-toggler');
      const level = Math.round((tg ? parseInt(tg.style.marginLeft, 10) || 0 : 0) / 16);
      stack[level] = name; stack.length = level + 1;
      out.push({ key: stack.join(' > '), tg });
    });
    return out;
  }

  const isCollapsed = (tg) =>
    tg && tg.style.visibility !== 'hidden' && getComputedStyle(tg).visibility !== 'hidden' &&
    !!tg.querySelector('i.fa-chevron-circle-right');

  async function expandAll() {
    const tried = new Set();
    let n = 0;
    for (let guard = 0; guard < 3000; guard++) {
      checkStop();
      // On relit le tableau à chaque fois et on prend le premier groupe encore replié
      const next = rowEntries().find((r) => !tried.has(r.key) && isCollapsed(r.tg));
      if (!next) { log('Dépliage terminé : ' + n + ' groupes dépliés'); return; }
      tried.add(next.key);
      const before = document.querySelectorAll(ROW_SEL).length;
      // Un clic à la fois : tout cliquer d'un coup fait recharger la page
      next.tg.click();
      const t0 = Date.now();
      while (Date.now() - t0 < 3000) {
        await sleep(150);
        if (document.querySelectorAll(ROW_SEL).length !== before) break;
        const cur = rowEntries().find((r) => r.key === next.key);
        if (cur && cur.tg && cur.tg.querySelector('i.fa-chevron-circle-down')) break;
      }
      await sleep(250);
      n++;
      setStatus('Dépliage : ' + n + ' groupes');
      if (n % 25 === 0) log('Dépliés : ' + n);
    }
    log('Dépliage arrêté : limite de sécurité atteinte', true);
  }

  function readRows() {
    const headers = [...document.querySelectorAll('.ui-treetable-scrollable-header th')].map(txt).slice(1);
    const rows = [], stack = [];
    document.querySelectorAll(ROW_SEL).forEach((tr) => {
      const tds = tr.querySelectorAll(':scope > td');
      if (tds.length < 2) return;
      const name = txt(tds[0].querySelector(':scope > span'));
      if (!name) return;
      const tg = tds[0].querySelector('a.ui-treetable-toggler');
      const level = Math.round((tg ? parseInt(tg.style.marginLeft, 10) || 0 : 0) / 16);
      stack[level] = name; stack.length = level + 1;
      rows.push({
        name, level,
        parent: level > 0 ? stack[level - 1] : '',
        isClass: !!tds[0].querySelector('.studentsListClassChipStyle'),
        cols: [...tds].slice(1).map(txt),
      });
    });
    return { headers, rows };
  }

  function toCsv({ headers, rows }) {
    const n = rows.reduce((m, r) => Math.max(m, r.cols.length), 0);
    const head = ['Groupe', 'Groupe parent', 'Niveau', 'Lié à une classe'];
    for (let i = 0; i < n; i++) head.push(headers[i] || 'Colonne ' + (i + 1));
    const esc = (v) => '"' + String(v).replace(/"/g, '""') + '"';
    const lines = [head.map(esc).join(SEP)];
    rows.forEach((r) => {
      const l = [r.name, r.parent, r.level, r.isClass ? 'oui' : 'non'];
      for (let i = 0; i < n; i++) l.push(r.cols[i] || '');
      lines.push(l.map(esc).join(SEP));
    });
    return '﻿' + lines.join('\r\n');
  }

  function download(content, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8;' }));
    a.download = filename;
    document.documentElement.appendChild(a);
    a.click();
    a.remove();
  }

  // ---------- Lancement ----------
  let running = false;
  async function run() {
    if (running) return;
    running = true;
    stopFlag = false;
    resumeTimer = null;
    ss.set(KEY_RUN, '1');
    runBtn && (runBtn.disabled = true);
    try {
      log('Début');
      await checkAllSchools();
      setStatus('Chargement des groupes...');
      checkStop();
      const c = await waitStable();
      checkStop();
      log('Lignes chargées : ' + c);
      if (!c) { log('Aucune ligne de groupe trouvée', true); return; }
      if (EXPAND_CHILDREN) {
        setStatus('Dépliage...');
        await expandAll();
        await waitStable();
      } else {
        log('Dépliage désactivé (les ' + c + ' lignes sont déjà les groupes)');
      }
      checkStop();
      setStatus('Export...');
      const data = readRows();
      log('Groupes lus : ' + data.rows.length);
      log('En-têtes : ' + JSON.stringify(data.headers));
      const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      const idx = data.headers.findIndex((h) => norm(h).includes('ecole'));
      log(idx >= 0 ? 'Colonne école : "' + data.headers[idx] + '"' : 'Colonne école introuvable, recherche dans toutes les colonnes', idx < 0);
      // Le filtre se décide sur le groupe principal (niveau 0), ses sous-groupes suivent.
      // École vide = gardé (les sous-groupes n'ont pas d'école).
      let keep = true;
      data.rows = data.rows.filter((r) => {
        if (r.level === 0) {
          if (idx >= 0) {
            const v = r.cols[idx] || '';
            keep = !v.trim() || norm(v).includes('toulouse');
          } else {
            keep = r.cols.some((v) => norm(v).includes('toulouse'));
          }
        }
        return keep;
      });
      log('Groupes TOULOUSE gardés : ' + data.rows.length);
      if (!data.rows.length) {
        log('Aucun groupe TOULOUSE : pas de CSV. Colle-moi ce log.', true);
        setStatus('0 groupe gardé');
        return;
      }
      const d = new Date().toISOString().slice(0, 10);
      download(toCsv(data), 'groupes-gesplanning-' + d + '.csv');
      log('CSV téléchargé');
      setStatus('Terminé : ' + data.rows.length + ' groupes');
    } catch (e) {
      if (e === STOP) { log('Arrêté, aucun CSV généré'); setStatus('Arrêté'); return; }
      log(e.message + '\n' + (e.stack || ''), true);
      setStatus('Erreur, voir le log');
    } finally {
      ss.del(KEY_RUN);
      running = false;
      runBtn && (runBtn.disabled = false);
    }
  }

  buildPanel();

  // Reprise automatique si la page s'est rechargée en cours de route (3 essais max)
  if (ss.get(KEY_RUN)) {
    const tries = parseInt(ss.get(KEY_TRIES) || '0', 10) + 1;
    ss.set(KEY_TRIES, String(tries));
    if (tries <= 3) {
      log('Reprise après rechargement (essai ' + tries + '/3)');
      resumeTimer = setTimeout(run, 2000);
    } else {
      ss.del(KEY_RUN);
      log('Trop de rechargements, arrêt. Clique sur Lancer.', true);
    }
  }
})();
});

// ===== Module : Planifier les partiels (gesplanning-partiels.js) =====
GXCore.define({"id":"gesplanning-partiels","name":"Planifier les partiels","group":"GESPlanning","desc":"Crée les partiels depuis le CSV de Suivi Scolarité","match":["https://planning.reseau-ges.fr/*"],"early":true}, function (GX) {
/*
  Entrée : le CSV « Partiels en CSV (période) » de l'appli (Date;Début;Fin;Matière;Groupe GesPlanning;Nombre d'étudiants;École)
  ou le texte de « Copier le planning » (colonne Groupe GesPlanning « nom (nb) + nom (nb) »).
  Rien n'est créé sans passer par « Analyser » : le tableau montre groupe, créneau et salles avant « Créer ».
  Aucun jeton n'est écrit dans ce script : il reprend l'en-tête d'autorisation des requêtes que fait GesPlanning lui-même,
  en mémoire seulement (jamais dans localStorage).
*/
(function () {
  'use strict';

  const API = 'https://api.kordis.fr';
  const KEY_CONF = 'gespp_conf';
  const KEY_DONE = 'gespp_crees';

  // ---------- Capture de la session (en-têtes des appels de GesPlanning à l'API) ----------
  let HDR = null;       // en-têtes de la dernière requête authentifiée vers l'API
  let SCHOOLS = '';     // identifiant(s) d'école vus dans les requêtes
  let YEAR = '';        // année vue dans /studentsgroups/AAAA
  const seen = (url) => {
    const u = String(url || '');
    if (u.indexOf(API) !== 0) return;
    const m = u.match(/[?&]schools=([\d,]+)/); if (m) SCHOOLS = m[1];
    const y = u.match(/\/studentsgroups\/(\d{4})\b/); if (y) YEAR = y[1];
  };
  const keep = (h) => {
    const out = {};
    Object.keys(h).forEach((k) => { if (!/^(content-length|content-type|host)$/i.test(k)) out[k.toLowerCase()] = h[k]; });
    if (out.authorization) HDR = out;
  };
  const XO = XMLHttpRequest.prototype.open, XS = XMLHttpRequest.prototype.setRequestHeader, XSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, url) { this.__gpu = url; this.__gph = {}; seen(url); return XO.apply(this, arguments); };
  XMLHttpRequest.prototype.setRequestHeader = function (k, v) { if (this.__gph) this.__gph[k] = v; return XS.apply(this, arguments); };
  // groupes que GesPlanning charge lui-même (page Étudiants, planning d'un groupe) : gardés en mémoire
  const PASSIVE = [];
  XMLHttpRequest.prototype.send = function () {
    const u = String(this.__gpu || '');
    if (u.indexOf(API) === 0 && this.__gph) keep(this.__gph);
    if (u.indexOf(API) === 0 && /\/studentsgroups/.test(u)) this.addEventListener('load', function () { try { if (this.status === 200) { const j = JSON.parse(this.responseText); PASSIVE.push(j); if (PASSIVE.length > 60) PASSIVE.shift(); } } catch (e) {} });
    return XSend.apply(this, arguments);
  };
  const F = window.fetch;
  if (F) window.fetch = function (input, init) {
    try {
      const url = typeof input === 'string' ? input : (input && input.url);
      seen(url);
      if (String(url || '').indexOf(API) === 0 && init && init.headers && !init.__gpp) {
        const h = {}; const H = init.headers;
        if (H.forEach) H.forEach((v, k) => { h[k] = v; }); else Object.assign(h, H);
        keep(h);
      }
    } catch (e) {}
    return F.apply(this, arguments);
  };

  // ---------- Utilitaires ----------
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\u2010-\u2015]/g, '-').replace(/\s*-\s*/g, ' - ').replace(/\s+/g, ' ').trim();
  const pad = (n) => String(n).padStart(2, '0');
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const CONF = Object.assign({ titre: 'Partiel - {matiere}', campus: 'Toulouse', exclure: 'Laboratoire, Studio', capa: '', ratio: 2, conc: 4, ecoles: '' }, lsGet(KEY_CONF, {}));

  async function api(method, path, body) {
    if (!HDR) throw new Error('session GesPlanning pas encore vue : navigue dans le planning (ouvre un groupe ou une semaine), puis réessaie');
    const h = Object.assign({}, HDR, { accept: 'application/json, text/plain, */*' });
    if (body !== undefined) h['content-type'] = 'application/json';
    const init = { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), __gpp: 1 };
    const r = await F.call(window, API + path, init);
    const t = await r.text();
    diag(method + ' ' + path.split('?')[0] + ' : HTTP ' + r.status + ', ' + t.length + ' caractères, forme ' + shape(t));
    if (!r.ok) throw new Error(method + ' ' + path.split('?')[0] + ' : HTTP ' + r.status + (t ? ' ' + t.slice(0, 160) : ''));
    try { return t ? JSON.parse(t) : null; } catch (e) { return t; }
  }
  // diagnostic : forme des réponses (noms de champs seulement, jamais les valeurs)
  const DIAG = [];
  const diag = (m) => { DIAG.push(m); if (DIAG.length > 200) DIAG.shift(); };
  function shape(t) {
    let j; try { j = JSON.parse(t); } catch (e) { return 'texte'; }
    const one = (x, d) => {
      if (Array.isArray(x)) return '[' + x.length + (x.length ? ' x ' + one(x[0], d + 1) : '') + ']';
      if (x && typeof x === 'object') return d > 2 ? '{...}' : '{' + Object.keys(x).slice(0, 25).map((k) => k + (x[k] && typeof x[k] === 'object' ? ':' + one(x[k], d + 1) : '')).join(',') + '}';
      return typeof x;
    };
    return one(j, 0);
  }
  async function pool(items, n, fn) {
    let i = 0; const out = new Array(items.length);
    await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; try { out[k] = await fn(items[k], k); } catch (e) { out[k] = e; } } }));
    return out;
  }
  // parcourt tout objet JSON ; cb(obj, cle, ancetres)
  function walk(x, cb, key, anc) {
    anc = anc || [];
    if (Array.isArray(x)) { x.forEach((v) => walk(v, cb, key, anc)); return; }
    if (!x || typeof x !== 'object') return;
    cb(x, key, anc);
    const a2 = anc.concat([x]);
    Object.keys(x).forEach((k) => { const v = x[k]; if (v && typeof v === 'object') walk(v, cb, k, a2); });
  }
  const NAME_F = ['name', 'label', 'nom', 'title', 'libelle', 'full_name', 'fullName', 'display_name'];
  const nameOf = (o) => {
    for (const f of NAME_F) if (typeof o[f] === 'string' && o[f].trim()) return o[f].trim();
    for (const k of Object.keys(o)) if (/(name|label|libelle|title)$/i.test(k) && typeof o[k] === 'string' && o[k].trim()) return o[k].trim();
    return '';
  };
  const ID_F = ['id', 'student_group_id', 'studentGroupId', 'group_id', 'groupId', 'room_id', 'roomId'];
  const idOf = (o) => { for (const f of ID_F) { const v = o[f]; if (typeof v === 'number') return v; if (/^\d+$/.test(String(v || ''))) return +v; } return null; };
  const numField = (o, re) => { for (const k of Object.keys(o)) if (re.test(k) && (typeof o[k] === 'number' || /^\d+$/.test(String(o[k])))) return +o[k]; return null; };

  // ---------- Lecture du CSV ----------
  function parseCsv(text) {
    text = String(text || '').replace(/^\uFEFF/, '');
    const first = text.split(/\r?\n/)[0] || '';
    const sep = (first.match(/\t/g) || []).length > (first.match(/;/g) || []).length ? '\t' : ';';
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
      if (c === '"' && cell === '') q = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((c) => String(c).trim()));
  }
  const toIso = (s) => {
    s = String(s || '').trim(); let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) return m[3] + '-' + pad(m[2]) + '-' + pad(m[1]);
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[0] : '';
  };
  const toMin = (s) => { const m = String(s || '').trim().match(/^(\d{1,2})\s*[:h]\s*(\d{2})?/i); return m ? (+m[1]) * 60 + (+(m[2] || 0)) : null; };
  const durMin = (s) => {
    const t = String(s || '').trim().toLowerCase(); if (!t) return null;
    let m = t.match(/^(\d{1,2}):(\d{2})/); if (m) return (+m[1]) * 60 + (+m[2]);
    m = t.match(/^(\d{1,2})\s*h\s*(\d{1,2})?/); if (m) return (+m[1]) * 60 + (+(m[2] || 0));
    m = t.match(/^(\d{1,3})\s*min/); return m ? +m[1] : null;
  };
  const hhmm = (m) => pad(Math.floor(m / 60)) + ':' + pad(m % 60);

  // une ligne par groupe : {iso, s, e, mat, grp, nb, err}
  function readItems(text) {
    const rows = parseCsv(text); if (!rows.length) return [];
    const H = rows[0].map(norm), col = (...names) => H.findIndex((h) => names.some((n) => h === n || h.indexOf(n) === 0));
    const cD = col('date'), cS = col('debut'), cE = col('fin'), cM = col('matiere', 'module'), cG = col('groupe gesplanning', 'groupe'),
      cN = col("nombre d'etudiants", 'nombre', 'nb'), cDu = col('duree');
    // salles choisies dans l'appli (facultatif) : « S002 » ou « S002 + S004 »
    const cSa = H.findIndex((h) => h === 'salle' || h === 'salles'), cSec = col('salle de secours', 'salle secours', 'secours');
    const salles = (t) => String(t || '').split(/\s*\+\s*/).map((x) => x.trim()).filter(Boolean);
    if (cD < 0 || cS < 0 || cM < 0 || cG < 0) throw new Error('colonnes Date, Début, Matière (ou Module) et Groupe GesPlanning attendues sur la première ligne');
    const out = [];
    rows.slice(1).forEach((r, i) => {
      const v = (c) => (c >= 0 ? String(r[c] || '').trim() : '');
      const iso = toIso(v(cD)), s = toMin(v(cS)); let e = toMin(v(cE));
      if (e == null && s != null) { const d = durMin(v(cDu)); if (d != null) e = s + d; }
      const base = { ligne: i + 2, iso, s, e, mat: v(cM), salles: salles(v(cSa)), secours: salles(v(cSec)) };
      const g = v(cG);
      // « nom (12) + nom (8) » (Copier le planning) ou un seul nom avec la colonne Nombre d'étudiants (CSV)
      const parts = g.split(/\s\+\s/).map((x) => x.trim()).filter(Boolean);
      if (!parts.length) parts.push('');
      parts.forEach((p) => {
        const m = p.match(/^(.*?)\s*\((\d+)\)\s*$/);
        const nom = m ? m[1] : p, nb = m ? +m[2] : (parseInt(v(cN), 10) || null);
        const it = Object.assign({}, base, { grp: nom, nb });
        if (!iso) it.err = 'date illisible';
        else if (s == null) it.err = 'heure de début manquante';
        else if (e == null || e <= s) it.err = 'heure de fin manquante (ni Fin ni Durée)';
        else if (!nom || /^a relier/i.test(norm(nom))) it.err = 'pas de groupe GesPlanning (à relier dans l\'appli)';
        out.push(it);
      });
    });
    return out;
  }
  const ms = (iso, min) => { const [y, mo, d] = iso.split('-').map(Number); return new Date(y, mo - 1, d, Math.floor(min / 60), min % 60).getTime(); };

  // ---------- Groupes ----------
  let GROUPS = null; // nom normalisé -> {id, nom, nb}
  function addGroups(json, into) {
    walk(json, (o) => {
      const id = idOf(o), n = nameOf(o);
      if (id == null || !n) return;
      const k = norm(n);
      if (!into[k]) into[k] = { id, nom: n, nb: numField(o, /^(nb_?students|students?_?(count|number|nb)|nb_?etudiants|nbstudents|student_count|effectif)$/i) };
    });
  }
  // nom exact, sinon sans espaces ni tirets, sinon un seul groupe qui contient le nom
  const squash = (s) => norm(s).replace(/[\s\-_]/g, '');
  function findGroup(nom) {
    const k = norm(nom); if (GROUPS[k]) return GROUPS[k];
    const sq = squash(nom), L = Object.values(GROUPS);
    const a = L.filter((g) => squash(g.nom) === sq); if (a.length === 1) return a[0];
    const b = L.filter((g) => squash(g.nom).indexOf(sq) >= 0); if (b.length === 1) return b[0];
    return null;
  }
  async function loadGroups(du, au, log) {
    const into = {};
    const year = YEAR || (() => { const d = new Date(du + 'T12:00:00'); return String(d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1); })();
    const ec = SCHOOLS || String(CONF.ecoles || '').replace(/\s/g, '');
    const sc = ec ? '&schools=' + ec : '';
    PASSIVE.forEach((j) => addGroups(j, into));
    if (PASSIVE.length) log(Object.keys(into).length + ' groupe(s) déjà chargés par GesPlanning');
    if (!ec) log('Identifiant d\'école inconnu : ouvre la page Étudiants de GesPlanning (ou remplis « Écoles (id) » dans les Réglages), puis relance l\'analyse.', 1);
    if (ec) try { addGroups(await api('GET', '/studentsgroups?start=' + ms(du, 0) + '&end=' + ms(au, 1439) + sc), into); } catch (e) { log('Groupes de la période : ' + e.message, 1); }
    let roots = [];
    if (ec) try { const j = await api('GET', '/studentsgroups/' + year + '?isclass=true' + sc + '&includeDesisted=false'); const r = {}; addGroups(j, r); roots = Object.values(r); Object.keys(r).forEach((k) => { if (!into[k]) into[k] = r[k]; }); } catch (e) { log('Groupes-classes ' + year + ' : ' + e.message, 1); }
    // sous-groupes : enfants de chaque groupe-classe, puis enfants des enfants (deux niveaux)
    let lvl = roots, vus = new Set(roots.map((g) => g.id));
    for (let d = 0; d < 2 && lvl.length; d++) {
      log('Lecture des sous-groupes de ' + lvl.length + ' groupe(s)...');
      const nxt = [];
      await pool(lvl, CONF.conc, async (g) => {
        const r = {}; addGroups(await api('GET', '/studentsgroups/studentgroup/' + g.id + '/children?includeDuplicatedParent=true'), r);
        Object.values(r).forEach((x) => { if (!into[norm(x.nom)]) into[norm(x.nom)] = x; if (!vus.has(x.id)) { vus.add(x.id); nxt.push(x); } });
      });
      lvl = nxt;
    }
    return into;
  }

  // ---------- Salles ----------
  const capaManuelle = () => {
    const m = {};
    String(CONF.capa || '').split(/[\n,;]+/).forEach((l) => { const x = l.match(/^\s*(.+?)\s*=\s*(\d+)\s*$/); if (x) m[norm(x[1])] = +x[2]; });
    return m;
  };
  function roomsOf(json) {
    const out = [], ids = new Set(), camp = norm(CONF.campus), CM = capaManuelle();
    const exc = String(CONF.exclure || '').split(',').map(norm).filter(Boolean);
    const push = (o, anc) => {
      const id = idOf(o), n = nameOf(o); if (id == null || !n || ids.has(id)) return;
      let cap = numField(o, /^(capacity|capacite|capacité|places|nb_?places|seats|max_?students|maxstudents|size)$/i);
      if (cap == null) { const m = n.match(/(\d+)\s*places/i); if (m) cap = +m[1]; }
      if (CM[norm(n)] != null) cap = CM[norm(n)];
      const where = anc.map(nameOf).filter(Boolean).join(' / ');
      ids.add(id); out.push({ id, nom: n, cap, where, exclue: exc.some((x) => norm(n).indexOf(x) >= 0) });
    };
    walk(json, (o, key, anc) => { if (/rooms?$/i.test(String(key || '')) && idOf(o) != null) push(o, anc); });
    if (!out.length) walk(json, (o, key, anc) => { if (numField(o, /^(capacity|capacite|places|nb_?places|seats)$/i) != null) push(o, anc); });
    const dansCampus = camp ? out.filter((r) => norm(r.where + ' ' + r.nom).indexOf(camp) >= 0) : out;
    return { all: out, rooms: dansCampus.length ? dansCampus : out, campusTrouve: !camp || dansCampus.length > 0 };
  }
  // salles nommées dans le CSV : toutes doivent être libres (sinon null)
  function roomsByName(free, names) {
    if (!names || !names.length) return null;
    const out = [];
    for (const n of names) {
      const k = norm(n), re = new RegExp('(^|[^a-z0-9])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'); // « S004 » trouve « Toulouse - S004 », mais « S003 » ne prend pas « S003 A »
      const r = free.find((x) => norm(x.nom) === k) || free.find((x) => re.test(norm(x.nom)));
      if (!r || out.includes(r)) return null;
      out.push(r);
    }
    return out.map((r) => Object.assign({ u: r.cap ? Math.floor(r.cap / CONF.ratio) : '?' }, r, { cap: r.cap || '?' }));
  }
  // plus petite salle qui suffit, sinon plusieurs salles (des plus grandes aux plus petites, puis on retire l'inutile)
  function pickRooms(free, nb) {
    const ok = free.filter((r) => !r.exclue && r.cap).map((r) => Object.assign({ u: Math.floor(r.cap / CONF.ratio) }, r)).filter((r) => r.u > 0);
    const one = ok.filter((r) => r.u >= nb).sort((a, b) => a.u - b.u)[0];
    if (one) return [one];
    const desc = ok.slice().sort((a, b) => b.u - a.u), got = []; let s = 0;
    for (const r of desc) { if (s >= nb) break; got.push(r); s += r.u; }
    if (s < nb) return null;
    const last = got.pop(); s -= last.u;
    const fin = ok.filter((r) => !got.includes(r) && r.u >= nb - s).sort((a, b) => a.u - b.u)[0] || last;
    return got.concat([fin]);
  }

  // ---------- Contrôle des réservations existantes du groupe ----------
  const tms = (v) => (typeof v === 'number' ? v : v ? Date.parse(v) : NaN);
  async function busy(gid, s, e) {
    const j = await api('GET', '/planning/reservationsGroups?start=' + (s - 86400000) + '&end=' + (e + 86400000) + '&studentGroupId=' + gid + '&teacherId=0&disciplineId=0&roomIds=0&includeSubGroups=true&includeCanceled=false&token=' + Date.now());
    const hits = [];
    walk(j, (o) => {
      const a = tms(o.start_date), b = tms(o.end_date);
      if (isFinite(a) && isFinite(b) && a < e && s < b && !/cancel/i.test(String(o.state || ''))) hits.push((o.title || nameOf(o) || 'réservation') + ' ' + new Date(a).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }));
    });
    return [...new Set(hits)];
  }

  // ---------- Fenêtre ----------
  let panel, ITEMS = [], busyRooms = [];
  const titleOf = (it) => CONF.titre.replace(/\{matiere\}/gi, it.mat).replace(/\{groupe\}/gi, it.grp);
  const doneKey = (it) => it.iso + '|' + it.s + '|' + it.gid + '|' + norm(titleOf(it));

  // La fenêtre s'ouvre depuis le menu GES Tools (le reste du module tourne dès le chargement pour capter la session).
  function ui() {
    if (panel || !document.body) return;
    const p = GX.panel({ title: 'Planifier les partiels', wide: true });
    panel = p.root;
    const b = (a, t, cls) => '<button class="gx-btn' + (cls ? ' ' + cls : '') + '" data-a="' + a + '">' + t + '</button>';
    p.body.innerHTML =
      '<div class="gx-section">' +
      '<div class="gx-row"><b>1.</b> Colle le CSV de l\'appli (Calendrier, « Partiels en CSV ») ou le texte de « Copier le planning », ou charge le fichier : <input type="file" accept=".csv,.txt" data-f="file"></div>' +
      '<textarea data-f="csv" rows="5" class="gx-code"></textarea>' +
      '<div class="gx-row"><b>2.</b> Plage à planifier : <label class="gx-row">du <input type="date" data-f="du"></label><label class="gx-row">au <input type="date" data-f="au"></label><span data-f="plage" class="gx-hint"></span></div>' +
      '<details><summary>Réglages</summary><div class="gx-grid" style="margin-top:8px">' +
      '<span>Titre</span><input data-c="titre" title="{matiere} et {groupe} sont remplacés">' +
      '<span>Campus</span><input data-c="campus" title="Seules les salles de ce campus sont proposées">' +
      '<span>Salles exclues</span><input data-c="exclure" title="Mots du nom de salle, séparés par des virgules">' +
      '<span>Écoles (id)</span><input data-c="ecoles" style="width:160px" title="Seulement si le script ne le trouve pas seul : nombre après schools= dans les adresses de l\'API">' +
      '<span>Places par étudiant</span><input data-c="ratio" type="number" min="1" max="4" style="width:70px" title="2 = une rangée sur deux">' +
      '<span>Capacités à la main</span><textarea data-c="capa" rows="3" placeholder="Seulement si GesPlanning ne donne pas la capacité : une salle par ligne, Nom = places"></textarea>' +
      '</div></details></div>' +
      '<div class="gx-status" data-f="st"></div>' +
      '<div data-f="res" class="gx-pad"></div>' +
      '<pre data-f="log" class="gx-log is-short"></pre>' +
      '<div class="gx-actions">' + b('ana', '3. Analyser') + b('go', '4. Créer les lignes cochées', 'is-success') + b('stop', 'Stop') +
      '<span class="gx-spacer"></span>' + b('diag', 'Copier le diagnostic', 'is-ghost') + '</div>';
    const $ = (s) => panel.querySelector(s);
    Object.keys(CONF).forEach((k) => { const el = $('[data-c="' + k + '"]'); if (el) el.value = CONF[k]; });
    panel.addEventListener('change', (e) => {
      const c = e.target.dataset.c;
      if (c) { CONF[c] = e.target.type === 'number' ? Math.max(1, +e.target.value || 2) : e.target.value; lsSet(KEY_CONF, CONF); }
      if (e.target.dataset.f === 'file' && e.target.files[0]) { const r = new FileReader(); r.onload = () => { $('[data-f=csv]').value = r.result; plage(true); }; r.readAsText(e.target.files[0], 'utf-8'); }
      if (e.target.dataset.f === 'du' || e.target.dataset.f === 'au') plage(false);
    });
    $('[data-f=csv]').addEventListener('input', () => plage(true));
    panel.addEventListener('click', (e) => {
      const a = e.target.dataset && e.target.dataset.a;
      if (a === 'ana') analyse().catch((x) => log('Erreur : ' + x.message, 1));
      if (a === 'go') create().catch((x) => log('Erreur : ' + x.message, 1));
      if (a === 'stop') { stopFlag = true; status('Arrêt demandé, fin de la ligne en cours...'); }
      if (a === 'diag') copyDiag();
    });
  }
  const $ = (s) => panel.querySelector(s);
  function log(m, err) { ui(); GX.logLine($('[data-f=log]'), (err ? '⚠ ' : '') + m, err ? 'err' : ''); }
  function copyDiag() {
    const g = GROUPS ? Object.values(GROUPS) : [];
    const t = ['Session vue : ' + (HDR ? 'oui' : 'non') + ', écoles : ' + (SCHOOLS || '?') + ', année : ' + (YEAR || '?'),
      'Groupes lus : ' + g.length, 'Exemples : ' + g.filter((x) => / - /.test(x.nom)).slice(0, 15).map((x) => x.nom + ' #' + x.id).join(' | '),
      'Groupes cherchés : ' + [...new Set(ITEMS.map((x) => x.grp))].slice(0, 15).join(' | '),
      'Journal :', $('[data-f=log]').textContent, 'Appels :'].concat(DIAG).join('\n');
    const done = () => status('Diagnostic copié : colle-le à Claude.');
    try { navigator.clipboard.writeText(t).then(done, () => { $('[data-f=log]').textContent += '\n' + t; status('Copie bloquée : le diagnostic est dans le journal.'); }); } catch (e) { $('[data-f=log]').textContent += '\n' + t; }
  }
  function status(m) { ui(); $('[data-f=st]').textContent = m; }
  // plage par défaut = dates du CSV ; compte des lignes dans la plage
  function plage(reset) {
    let all = [];
    try { all = readItems($('[data-f=csv]').value); } catch (e) { $('[data-f=plage]').textContent = e.message; return; }
    const d = all.map((x) => x.iso).filter(Boolean).sort();
    if (reset && d.length) { $('[data-f=du]').value = d[0]; $('[data-f=au]').value = d[d.length - 1]; }
    const du = $('[data-f=du]').value, au = $('[data-f=au]').value;
    const n = all.filter((x) => x.iso && (!du || x.iso >= du) && (!au || x.iso <= au)).length;
    $('[data-f=plage]').textContent = all.length ? n + ' ligne(s) sur ' + all.length + ' dans la plage' : '';
  }

  let stopFlag = false;
  async function analyse() {
    stopFlag = false;
    $('[data-f=log]').textContent = ''; $('[data-f=res]').innerHTML = '';
    const du = $('[data-f=du]').value, au = $('[data-f=au]').value;
    if (!du || !au || au < du) throw new Error('choisis une plage de dates valide');
    ITEMS = readItems($('[data-f=csv]').value).filter((x) => !x.iso || (x.iso >= du && x.iso <= au));
    if (!ITEMS.length) throw new Error('aucune ligne dans cette plage');
    status('Lecture des groupes...');
    GROUPS = await loadGroups(du, au, log);
    if (stopFlag) { status('Analyse arrêtée. Rien n\'est créé.'); return; }
    log(Object.keys(GROUPS).length + ' groupe(s) lus dans GesPlanning');
    ITEMS.forEach((it) => {
      if (it.err) return;
      const g = findGroup(it.grp);
      if (!g) { it.err = 'groupe introuvable dans GesPlanning'; return; }
      it.gid = g.id; if (!it.nb && g.nb) { it.nb = g.nb; it.nbSrc = 'GesPlanning'; }
      if (!it.nb) it.err = 'nombre d\'étudiants inconnu';
      it.start = ms(it.iso, it.s); it.end = ms(it.iso, it.e);
      if (lsGet(KEY_DONE, {})[doneKey(it)]) it.err = 'déjà créé par ce script';
    });
    // contrôles et salles, créneau par créneau, du plus gros effectif au plus petit
    const ok = ITEMS.filter((x) => !x.err).sort((a, b) => a.start - b.start || b.nb - a.nb);
    const roomCache = {}; busyRooms = []; let warned = false;
    let k = 0;
    for (const it of ok) {
      if (stopFlag) {
        ok.filter((x) => !x.err && !x.rooms).forEach((x) => { x.err = 'non analysé (arrêté)'; });
        log('Analyse arrêtée : les lignes restantes ne sont pas vérifiées', 1);
        break;
      }
      status('Analyse ' + (++k) + ' / ' + ok.length + '...');
      try { const h = await busy(it.gid, it.start, it.end); if (h.length) { it.err = 'groupe déjà occupé : ' + h.slice(0, 2).join(', '); continue; } }
      catch (e) { it.warn = 'contrôle des réservations impossible (' + e.message + ')'; }
      const ck = it.start + '-' + it.end;
      if (!roomCache[ck]) roomCache[ck] = roomsOf(await api('POST', '/me/campus/availableRooms', { start_dates: [it.start], end_dates: [it.end] }));
      const R = roomCache[ck];
      if (!R.campusTrouve && !warned) { warned = true; log('Campus « ' + CONF.campus + ' » introuvable dans la réponse : toutes les salles libres sont proposées, vérifie le tableau.', 1); }
      // salles déjà prises par une ligne de ce lot qui chevauche
      const pris = new Set(busyRooms.filter((b) => b.s < it.end && it.start < b.e).map((b) => b.id));
      const libres = R.all.filter((r) => !pris.has(r.id));
      let pick = roomsByName(libres, it.salles);
      if (!pick && it.salles.length) {
        pick = roomsByName(libres, it.secours);
        if (pick) it.warn = (it.warn ? it.warn + ' ; ' : '') + it.salles.join(' + ') + ' pas libre : salle de secours';
      }
      if (!pick) {
        if (it.salles.length) it.warn = (it.warn ? it.warn + ' ; ' : '') + (it.salles.join(' + ') + (it.secours.length ? ' et ' + it.secours.join(' + ') : '')) + ' pas libres : choix automatique';
        if (R.rooms.length && !R.rooms.some((r) => r.cap) && !warned) { warned = true; log('GesPlanning ne donne pas la capacité des salles : indique une salle dans le CSV ou remplis « Capacités à la main » dans les Réglages.', 1); }
        pick = pickRooms(R.rooms.filter((r) => !pris.has(r.id)), it.nb);
      }
      if (!pick) { it.err = (it.salles.length ? 'salles du CSV pas libres, et ' : '') + 'pas assez de salles libres pour ' + it.nb + ' étudiants (' + CONF.ratio + ' places par étudiant)'; continue; }
      it.rooms = pick; pick.forEach((r) => busyRooms.push({ id: r.id, s: it.start, e: it.end }));
    }
    draw();
    const n = ITEMS.filter((x) => !x.err).length;
    status((stopFlag ? 'Arrêté. ' : '') + n + ' partiel(s) prêt(s), ' + (ITEMS.length - n) + ' à revoir. Rien n\'est encore créé.');
  }
  function draw() {
    const fr = (iso) => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '?';
    const sorted = ITEMS.slice().sort((a, b) => (a.iso + pad(a.s || 0)).localeCompare(b.iso + pad(b.s || 0)));
    $('[data-f=res]').innerHTML = '<table class="gx-table"><thead><tr>' +
      ['', 'Date', 'Horaire', 'Titre', 'Groupe', 'Étudiants', 'Salles (places / utilisables)', 'État'].map((h) => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' +
      sorted.map((it) => {
        const i = ITEMS.indexOf(it), ready = !it.err && !it.done;
        return '<tr class="' + (it.err ? 'is-err' : it.done ? 'is-done' : '') + '"><td><input type="checkbox" data-i="' + i + '"' + (ready ? ' checked' : ' disabled') + '></td>' +
          '<td>' + fr(it.iso) + '</td><td>' + (it.s != null ? hhmm(it.s) : '?') + ' - ' + (it.e != null ? hhmm(it.e) : '?') + '</td>' +
          '<td>' + esc(titleOf(it)) + '</td><td>' + esc(it.grp) + (it.gid ? ' <span class="gx-sub">#' + it.gid + '</span>' : '') + '</td>' +
          '<td>' + (it.nb || '?') + (it.nbSrc ? ' <span class="gx-sub">(' + it.nbSrc + ')</span>' : '') + '</td>' +
          '<td>' + (it.rooms ? it.rooms.map((r) => esc(r.nom) + ' (' + r.cap + ' / ' + r.u + ')').join('<br>') : '') + '</td>' +
          '<td>' + esc(it.done ? 'créé' : it.err || 'prêt') + (it.warn ? '<br><span class="gx-warn">' + esc(it.warn) + '</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  async function create() {
    stopFlag = false;
    const sel = [...panel.querySelectorAll('[data-i]:checked')].map((c) => ITEMS[+c.dataset.i]).filter((it) => it && !it.err && !it.done && it.rooms);
    if (!sel.length) throw new Error('rien à créer : lance d\'abord « Analyser »');
    if (!confirm('Créer ' + sel.length + ' partiel(s) dans GesPlanning ?')) return;
    let ok = 0;
    for (const it of sel) {
      if (stopFlag) { log('Création arrêtée : ' + (sel.length - ok) + ' ligne(s) non créée(s)', 1); break; }
      status('Création ' + (ok + 1) + ' / ' + sel.length + '...');
      const resa = { reservation_type: 4, state: 'PUBLISHED', is_async: false, student_group_modality_id: 1, reservation_user_infos: [], start_date: it.start, end_date: it.end,
        is_electronic_signature: false, rooms: it.rooms.map((r) => r.id), other_teachers: [], teacher_prestations: [], title: titleOf(it), student_group_id: it.gid };
      try {
        await api('POST', '/planning/reservationsGroups', { title: '', comment: '', comment_visible: false, start_date: it.start, end_date: it.end, reservations: [resa] });
        it.done = true; ok++;
        const d = lsGet(KEY_DONE, {}); d[doneKey(it)] = new Date().toISOString(); lsSet(KEY_DONE, d);
        log('Créé : ' + titleOf(it) + ' (' + it.grp + ')');
      } catch (e) { it.err = 'échec : ' + e.message; log(titleOf(it) + ' : ' + e.message, 1); }
      draw(); await sleep(300);
    }
    status((stopFlag ? 'Arrêté. ' : '') + ok + ' partiel(s) créé(s) sur ' + sel.length + '. Recharge le planning pour les voir.');
  }

  GX.onOpen(ui);
})();
});

// ===== Module : Export des signatures (outlook-signatures-csv.js) =====
GXCore.define({"id":"outlook-signatures-csv","name":"Export des signatures","group":"Outlook","desc":"CSV pour Auto Text Expander","match":["https://outlook.office.com/*","https://outlook.office365.com/*","https://outlook.live.com/*","https://outlook.cloud.microsoft/*"],"early":false}, function (GX) {
(function () {
  'use strict';

  // Raccourcis imposes (nom exact de la signature -> raccourci). Le reste est genere depuis le nom.
  const OVERRIDES = {
    'GENERAL AP': '/ap',
  };
  const PREFIX = '/';

  const EDIT_SEL = 'button[aria-label*="odifier" i], button[title*="odifier" i], button[aria-label*="edit" i], button[title*="edit" i], [role="button"][aria-label*="odifier" i], [role="button"][aria-label*="edit" i]';
  const DEL_SEL = 'button[aria-label*="upprimer" i], button[title*="upprimer" i], button[aria-label*="delete" i], button[title*="delete" i], [role="button"][aria-label*="upprimer" i], [role="button"][aria-label*="delete" i]';
  const CLOSE_RE = /^(annuler|ignorer|abandonner|cancel|discard|fermer|close|retour|back)/i;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const log = (...a) => console.log('[SigExport]', ...a);

  async function waitFor(fn, timeout = 6000, step = 150) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      const v = fn();
      if (v) return v;
      await sleep(step);
    }
    return null;
  }

  function rowOf(btn) {
    let el = btn;
    while (el.parentElement && el.parentElement.querySelectorAll(EDIT_SEL).length === 1) {
      el = el.parentElement;
    }
    return el;
  }

  function getRows() {
    const out = [];
    document.querySelectorAll(EDIT_SEL).forEach((btn) => {
      const row = rowOf(btn);
      if (!row.querySelector(DEL_SEL)) return;
      const name = (row.innerText || '').split('\n').map((s) => s.trim()).filter(Boolean)[0];
      if (name) out.push({ btn, name });
    });
    return out;
  }

  function visible(el) {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function findEditor() {
    const scope = document.querySelector('[role="dialog"]') || document;
    const list = [...scope.querySelectorAll('[contenteditable="true"], [contenteditable=""]')].filter(visible);
    return list.length ? list[list.length - 1] : null;
  }

  async function toDataUrl(src) {
    const res = await fetch(src, { credentials: 'include' });
    const blob = await res.blob();
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = reject;
      fr.readAsDataURL(blob);
    });
  }

  async function cleanHtml(editor) {
    const clone = editor.cloneNode(true);
    const origImgs = [...editor.querySelectorAll('img')];
    const cloneImgs = [...clone.querySelectorAll('img')];
    for (let i = 0; i < cloneImgs.length; i++) {
      const src = origImgs[i].currentSrc || origImgs[i].src || '';
      if (!src || src.startsWith('data:')) continue;
      try {
        cloneImgs[i].setAttribute('src', await toDataUrl(src));
      } catch (e) {
        log('Image non convertie (reste en lien) :', src.slice(0, 80), e);
      }
    }
    clone.removeAttribute('contenteditable');
    clone.querySelectorAll('[contenteditable]').forEach((n) => n.removeAttribute('contenteditable'));
    return clone.innerHTML.replace(/\s*\n\s*/g, '').trim();
  }

  function slug(name) {
    return name
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  const csvCell = (s) => '"' + String(s).replace(/"/g, '""') + '"';

  function download(rows) {
    const lines = ['shortcut,expanded,tags'];
    rows.forEach((r) => {
      lines.push([r.shortcut, r.expanded, r.tags].map(csvCell).join(','));
    });
    const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'signatures-text-expander.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function closeEditor(expectedCount) {
    const scope = document.querySelector('[role="dialog"]') || document;
    const btn = [...scope.querySelectorAll('button')].find((b) => {
      const t = (b.innerText || b.getAttribute('aria-label') || b.title || '').trim();
      return CLOSE_RE.test(t) && visible(b);
    });
    if (btn) {
      btn.click();
    } else {
      document.activeElement && document.activeElement.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true })
      );
    }
    // Eventuelle confirmation "ignorer les modifications"
    await sleep(400);
    const confirm = [...document.querySelectorAll('button')].find((b) =>
      /^(ignorer|abandonner|discard|oui|yes)/i.test((b.innerText || '').trim()) && visible(b)
    );
    if (confirm && !getRows().length) confirm.click();
    return waitFor(() => getRows().length >= expectedCount, 5000);
  }

  let stopFlag = false;
  async function run(statusEl) {
    stopFlag = false;
    const total = getRows().length;
    if (!total) {
      statusEl.textContent = 'Aucune signature trouvée. Ouvre Paramètres > Courrier > Rédiger et répondre, avec la liste des signatures visible.';
      return;
    }
    const results = [];
    for (let i = 0; i < total; i++) {
      if (stopFlag) {
        download(results);
        statusEl.textContent = `Arrêté : ${results.length} signature(s) exportée(s) dans le CSV partiel`;
        return;
      }
      const rows = getRows();
      if (rows.length < total) {
        log('Liste incomplete, arret a', i);
        break;
      }
      const { btn, name } = rows[i];
      statusEl.textContent = `Signature ${i + 1}/${total} : ${name}`;
      btn.click();
      const editor = await waitFor(() => {
        const e = findEditor();
        return e && e.innerHTML.trim().length > 0 ? e : null;
      }, 7000);
      if (!editor) {
        log('Editeur introuvable pour', name);
        results.push({ shortcut: OVERRIDES[name] || PREFIX + slug(name), expanded: '', tags: name.split(/\s+/)[0].toLowerCase() });
      } else {
        await sleep(300);
        const html = await cleanHtml(editor);
        results.push({
          shortcut: OVERRIDES[name] || PREFIX + slug(name),
          expanded: html,
          tags: name.split(/\s+/)[0].toLowerCase(),
        });
      }
      const back = await closeEditor(total);
      if (!back) {
        log('Retour a la liste impossible, arret.');
        statusEl.textContent = 'Impossible de revenir à la liste après « ' + name + ' ». Le CSV partiel est téléchargé.';
        download(results);
        return;
      }
      await sleep(300);
    }
    download(results);
    statusEl.textContent = `Terminé : ${results.length} signature(s) exportée(s)`;
  }

  const { body } = GX.panel({ title: 'Export des signatures' });
  body.innerHTML = '<div class="gx-section gx-hint">Ouvre Paramètres > Courrier > Rédiger et répondre, avec la liste des signatures visible. '
    + 'Le script ouvre chaque signature et télécharge un CSV shortcut, expanded, tags pour Auto Text Expander.</div>'
    + '<div class="gx-status" data-r="st">Prêt</div>'
    + '<div class="gx-actions"><button class="gx-btn is-primary" data-a="run">Exporter les signatures (CSV)</button>'
    + '<button class="gx-btn" data-a="stop">Stop</button></div>';
  const b = body.querySelector('[data-a="run"]');
  const s = body.querySelector('[data-r="st"]');
  body.querySelector('[data-a="stop"]').onclick = () => {
    if (!b.disabled) return;
    stopFlag = true;
    s.textContent = 'Arrêt demandé, fin de la signature en cours...';
  };
  b.onclick = async () => {
    b.disabled = true;
    try { await run(s); } catch (e) { console.error(e); s.textContent = 'Erreur : ' + e.message; }
    b.disabled = false;
  };
})();
});

// ===== Module : Restes vers « A ranger » (sharepoint-a-ranger.js) =====
GXCore.define({"id":"sharepoint-a-ranger","name":"Restes vers « A ranger »","group":"SharePoint","desc":"Déplace les fichiers restants sans rien écraser","match":["https://reseauges75.sharepoint.com/sites/GESEDUCTIVE/*"],"early":false}, function (GX) {
(function () {
  'use strict';
  if (window.top !== window.self) return;

  const WEB = '/sites/GESEDUCTIVE/Toulouse';
  const DEFAULT_ROOT = WEB + '/Documents partages/Campus TOULOUSE/Scolarité/26-27 Année scolaire/00- Docs Jessalynn AP/03 - EVALUATION - CC PARTIELS RATTRAPAGES';
  const DEST_NAME = 'A ranger';
  const WARN = '⚠ ';

  const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  const cleanPath = function (s) {
    s = String(s || '').trim();
    if (/^https?:\/\//i.test(s)) {
      try {
        const u = new URL(s);
        s = u.searchParams.get('id') || decodeURIComponent(u.pathname);
      } catch (e) {}
      s = s.replace(/^\/:[a-z]:\/[a-z]\//i, '/');
    }
    return s.replace(/\/+$/, '');
  };
  const odataStr = function (p) { return encodeURIComponent(String(p).replace(/'/g, "''")); };

  async function digest(ctx) {
    if (ctx.dg && Date.now() - ctx.dgT < 1500000) return ctx.dg;
    const r = await fetch(WEB + '/_api/contextinfo', {
      method: 'POST', credentials: 'same-origin', headers: { 'Accept': 'application/json;odata=nometadata' }
    });
    if (!r.ok) throw new Error('contextinfo ' + r.status);
    const j = await r.json();
    ctx.dg = j.FormDigestValue || (j.d && j.d.GetContextWebInformation && j.d.GetContextWebInformation.FormDigestValue);
    ctx.dgT = Date.now();
    if (!ctx.dg) throw new Error('jeton SharePoint introuvable');
    return ctx.dg;
  }

  async function spReq(method, url, ctx, body) {
    for (let a = 0; a < 5; a++) {
      const h = { 'Accept': 'application/json;odata=nometadata' };
      if (method !== 'GET') h['X-RequestDigest'] = await digest(ctx);
      const opt = { method: method, credentials: 'same-origin', headers: h };
      if (body) { h['Content-Type'] = 'application/json;odata=verbose'; h['Accept'] = 'application/json;odata=verbose'; opt.body = body; }
      const r = await fetch(url, opt);
      if (r.status === 429 || r.status === 503) { await sleep(2000 * (a + 1)); continue; }
      if (r.status === 403 && method !== 'GET') { ctx.dg = null; continue; }
      return r;
    }
    throw new Error('trop de tentatives');
  }

  async function listJson(path, what, ctx) {
    const r = await spReq('GET', WEB + "/_api/web/GetFolderByServerRelativeUrl('" + odataStr(path) + "')/" + what + '?$select=Name', ctx);
    if (!r.ok) throw new Error('lecture ' + what + ' ' + r.status);
    const j = await r.json();
    return j.value || (j.d && j.d.results) || [];
  }

  async function mkdir(path, ctx) {
    const r = await spReq('POST', WEB + "/_api/web/folders/add('" + odataStr(path) + "')", ctx);
    if (r.ok) return;
    const r2 = await spReq('POST', WEB + "/_api/web/folders/addUsingPath(decodedurl='" + odataStr(path) + "')", ctx);
    if (!r2.ok) throw new Error('création ' + r.status + '/' + r2.status);
  }

  async function errText(r) {
    try {
      const t = await r.text();
      try {
        const j = JSON.parse(t);
        const m = (j.error && j.error.message) || (j['odata.error'] && j['odata.error'].message) || '';
        return String(m && m.value ? m.value : (m || t)).slice(0, 220);
      } catch (e) { return t.slice(0, 220); }
    } catch (e) { return ''; }
  }

  // Ne remplace jamais un fichier existant (overwrite refusé)
  async function moveFile(src, dest, ctx) {
    const codes = [];
    const r = await spReq('POST', WEB + "/_api/web/GetFileByServerRelativeUrl('" + odataStr(src) + "')/moveto(newurl='" + odataStr(dest) + "',flags=0)", ctx);
    if (r.ok) return;
    codes.push(r.status);
    const why = await errText(r);
    if (r.status !== 404 && r.status !== 400) throw new Error('déplacement ' + r.status + ' ' + why);
    const r2 = await spReq('POST', WEB + "/_api/web/GetFileByServerRelativeUrl('" + odataStr(src) + "')/MoveToUsingPath(newurl='" + odataStr(dest) + "',moveoperations=0)", ctx);
    if (r2.ok) return;
    codes.push(r2.status);
    const o = location.origin;
    const body = JSON.stringify({
      srcPath: { __metadata: { type: 'SP.ResourcePath' }, DecodedUrl: o + src },
      destPath: { __metadata: { type: 'SP.ResourcePath' }, DecodedUrl: o + dest },
      options: { __metadata: { type: 'SP.MoveCopyOptions' }, KeepBoth: false, ResetAuthorAndCreatedOnCopy: false, ShouldBypassSharedLocks: false }
    });
    const r3 = await spReq('POST', WEB + '/_api/SP.MoveCopyUtil.MoveFileByPath(overwrite=@a1)?@a1=false', ctx, body);
    if (r3.ok) return;
    codes.push(r3.status);
    throw new Error('déplacement ' + codes.join('/') + ' | ' + ((await errText(r3)) || why));
  }

  async function scan(root, destPath, ctx, io) {
    const files = [];
    const stack = [root];
    let nd = 0;
    while (stack.length) {
      if (io.stopped()) break;
      const p = stack.pop();
      if (p.toLowerCase() === destPath.toLowerCase()) continue;
      const fo = await listJson(p, 'Folders', ctx);
      const fi = await listJson(p, 'Files', ctx);
      fo.forEach(function (x) { if (x.Name !== 'Forms') stack.push(p + '/' + x.Name); });
      fi.forEach(function (x) { files.push({ path: p + '/' + x.Name, rel: (p + '/' + x.Name).slice(root.length + 1), name: x.Name }); });
      nd++;
      if (nd % 10 === 0) io.say(nd + ' dossiers lus, ' + files.length + ' fichiers');
    }
    files.sort(function (a, b) { return a.rel < b.rel ? -1 : 1; });
    return files;
  }

  function uniqueName(name, taken) {
    const dot = name.lastIndexOf('.');
    const base = dot > 0 ? name.slice(0, dot) : name;
    const ext = dot > 0 ? name.slice(dot) : '';
    let n = name, i = 1;
    while (taken.has(n.toLowerCase())) { i++; n = base + ' (' + i + ')' + ext; }
    taken.add(n.toLowerCase());
    return n;
  }

  // Fenêtre de log commune
  const SID = 'deplacer-restes';
  const MAXLOG = 5000;
  let logLines = [];
  let stopFlag = false;
  let busy = false;
  let found = null;
  const store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const { root: ui, body } = GX.panel({ title: 'Restes vers « A ranger »' });
  body.innerHTML =
    '<div class="gx-section" data-r="form">'
    + '<label class="gx-field">Ancienne arborescence (source)<input data-r="oldroot" class="gx-code gx-full" type="text"></label>'
    + '<label class="gx-field">Dossier de destination<input data-r="dest" class="gx-code gx-full" type="text"></label>'
    + '</div>'
    + '<div class="gx-status" data-r="status">Prêt</div>'
    + '<div class="gx-log" data-r="log"></div>'
    + '<div class="gx-actions">'
    + '<button class="gx-btn" data-a="list">Lister</button>'
    + '<button class="gx-btn is-primary" data-a="move">Tout déplacer</button>'
    + '<button class="gx-btn" data-a="stop">Stop</button>'
    + '<span class="gx-spacer"></span><button class="gx-btn is-ghost" data-a="copy">Copier le log</button><button class="gx-btn is-ghost" data-a="clear">Vider</button></div>';
  const logBox = ui.querySelector('[data-r="log"]');
  const statusEl = ui.querySelector('[data-r="status"]');
  const oldEl = ui.querySelector('[data-r="oldroot"]');
  const destEl = ui.querySelector('[data-r="dest"]');
  oldEl.value = store.get('gesx_sp_old') || (store.get('gesx_sp_root') || DEFAULT_ROOT) + '/Ancienne arborescence';
  destEl.value = (store.get('gesx_sp_root') || DEFAULT_ROOT) + '/' + DEST_NAME;
  oldEl.addEventListener('change', function () { found = null; });
  destEl.addEventListener('change', function () { found = null; });

  const say = function (m) { statusEl.textContent = m; };
  const log = function (m, isErr) {
    const t = new Date().toLocaleTimeString('fr-FR');
    const line = '[' + t + '] ' + (isErr ? 'ERREUR ' : '') + m;
    logLines.push(line);
    if (logLines.length > MAXLOG) logLines.shift();
    GX.logLine(logBox, line, isErr ? 'err' : (m.indexOf(WARN) >= 0 ? 'warn' : ''));
    while (logBox.childNodes.length > MAXLOG) logBox.removeChild(logBox.firstChild);
    (isErr ? console.error : console.log)('[GES ' + SID + ']', isErr ? m : 'ligne de log');
  };
  const io = { log: log, say: say, stopped: function () { return stopFlag; } };

  async function doList() {
    if (busy) { say('Déjà en cours'); return null; }
    const src = cleanPath(oldEl.value);
    const dst = cleanPath(destEl.value);
    oldEl.value = src;
    destEl.value = dst;
    if (!src || !dst || dst.toLowerCase().indexOf(src.toLowerCase() + '/') === 0) { say('Destination invalide : elle ne doit pas être dans la source'); return null; }
    busy = true;
    stopFlag = false;
    log('Lecture de ' + src);
    say('Lecture en cours...');
    const ctx = { dg: null, dgT: 0 };
    try {
      const files = await scan(src, dst, ctx, io);
      found = { src: src, dst: dst, files: files };
      files.forEach(function (f) { log(f.rel); });
      log('Trouvés : ' + files.length + ' fichiers');
      say(files.length + ' fichiers à déplacer vers « ' + dst.split('/').pop() + ' ».\nClique sur Tout déplacer.');
    } catch (e) {
      log('Lecture : ' + e.message, true);
      say('Erreur : ' + e.message);
      found = null;
    }
    busy = false;
    return found;
  }

  async function doMove() {
    if (busy) { say('Déjà en cours'); return; }
    const f = found || await doList();
    if (!f || !f.files.length) { if (f) say('Rien à déplacer'); return; }
    busy = true;
    stopFlag = false;
    log('Début du déplacement vers ' + f.dst.split('/').pop());
    const ctx = { dg: null, dgT: 0 };
    const st = { moved: 0, errors: 0, renamed: 0 };
    try {
      const cut = f.dst.lastIndexOf('/');
      const parentKids = await listJson(f.dst.slice(0, cut), 'Folders', ctx);
      if (!parentKids.some(function (x) { return x.Name.toLowerCase() === f.dst.slice(cut + 1).toLowerCase(); })) {
        await mkdir(f.dst, ctx);
        log('Dossier créé : ' + f.dst.slice(cut + 1));
      }
      const taken = new Set();
      (await listJson(f.dst, 'Files', ctx)).forEach(function (x) { taken.add(x.Name.toLowerCase()); });
      for (let i = 0; i < f.files.length; i++) {
        if (stopFlag) break;
        const x = f.files[i];
        const nn = uniqueName(x.name, taken);
        try {
          await moveFile(x.path, f.dst + '/' + nn, ctx);
          st.moved++;
          if (nn !== x.name) { st.renamed++; log(WARN + 'Renommé pour éviter un doublon : ' + x.name + ' => ' + nn); }
          else log('Déplacé : ' + x.name);
        } catch (err) {
          st.errors++;
          log(x.rel + ' : ' + err.message, true);
        }
        if (i % 10 === 0) say('Déplacement : ' + (i + 1) + ' / ' + f.files.length);
      }
    } catch (e) {
      log('Arrêt sur erreur : ' + e.message, true);
    }
    busy = false;
    found = null;
    const recap = 'Déplacés : ' + st.moved + '\nRenommés (doublons) : ' + st.renamed + '\nErreurs : ' + st.errors + (stopFlag ? '\n(arrêté avant la fin)' : '');
    log('Terminé : ' + recap.replace(/\n/g, ' | '));
    say(recap);
  }

  ui.addEventListener('click', function (e) {
    const a = e.target.getAttribute && e.target.getAttribute('data-a');
    if (a === 'list') doList();
    if (a === 'move') doMove();
    if (a === 'stop') { stopFlag = true; say('Arrêt demandé...'); log('Arrêt demandé'); }
    if (a === 'copy') navigator.clipboard.writeText(logLines.join('\n')).then(function () { say('Log copié'); });
    if (a === 'clear') { logLines = []; logBox.textContent = ''; }
  });
})();
});

// ===== Module : Arborescence des évaluations (sharepoint-arbo-evaluations.js) =====
GXCore.define({"id":"sharepoint-arbo-evaluations","name":"Arborescence des évaluations","group":"SharePoint","desc":"Crée les dossiers depuis l'Excel de suivi","match":["https://reseauges75.sharepoint.com/sites/GESEDUCTIVE/*"],"early":false}, function (GX) {
(function () {
  'use strict';
  if (window.top !== window.self) return;

  // BEGIN-LOGIC
  const WEB = '/sites/GESEDUCTIVE/Toulouse';
  const DEFAULT_ROOT = WEB + '/Documents partages/Campus TOULOUSE/Scolarité/26-27 Année scolaire/00- Docs Jessalynn AP/03 - EVALUATION - CC PARTIELS RATTRAPAGES';
  const SHEET = 'Campus SKOLAE Toulouse';
  const WARN = '⚠ ';

  const strip = function (s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  const key = function (s) { return strip(s).toLowerCase().replace(/[^a-z0-9]/g, ''); };
  const words = function (s) { return strip(s).toLowerCase().replace(/\s+/g, ' ').trim(); };
  const clean = function (s) {
    return String(s == null ? '' : s).replace(/[\/\\:*?"<>|#%]/g, '').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '');
  };
  const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  function typeCode(raw, mod) {
    const t = words(raw);
    if (!t) return 'manque-type-partiel';
    if (/^ecrit jour dedie/.test(t)) return /online|en ligne/.test(t) ? 'ecrit-jour-dedie-en-ligne' : 'ecrit-jour-dedie';
    if (/^ecrit en seance/.test(t)) return 'ecrit-en-seance';
    if (/^en seance/.test(t)) return /soutenance/.test(words(mod)) ? 'soutenance-en-seance' : 'ecrit-en-seance';
    if (/^(soutenance|oral) en seance/.test(t)) return 'soutenance-en-seance';
    if (/^soutenance jour dedie/.test(t)) return 'soutenance-jour-dedie';
    if (/^pas de prof/.test(t)) return 'pas-de-prof';
    if (/^pas de partiel/.test(t) || t === 'nc' || t === 'x') return 'pas-de-partiel';
    return null;
  }

  function subFolders(code, bts, dcg, evalTxt) {
    let l;
    if (code === 'ecrit-jour-dedie' || code === 'ecrit-jour-dedie-en-ligne') {
      l = dcg ? ['sujet', 'bareme', 'correction', 'grille']
        : bts ? ['sujet', 'bareme', 'correction']
          : ['sujet', 'rattrapage', 'bareme', 'correction'];
    } else if (code === 'ecrit-en-seance') l = ['sujet', 'bareme', 'correction'];
    else if (code === 'soutenance-en-seance' || code === 'soutenance-jour-dedie') l = ['sujet', 'grille'];
    else if (code === 'dossier-projet') l = ['sujet', 'rendus', 'grille'];
    else l = ['sujet', 'rattrapage', 'bareme', 'correction', 'grille', 'grille-oral', 'rendus'];
    if (/soutenance/.test(evalTxt) && code.indexOf('soutenance') !== 0 && l.indexOf('grille-oral') < 0) l.push('grille-oral');
    return l;
  }

  function buildPlan(rows) {
    let hr = -1;
    for (let i = 0; i < Math.min(rows.length, 12); i++) {
      const ks = (rows[i] || []).map(key);
      if (ks.indexOf('promotion') >= 0 && ks.indexOf('intitulemodule') >= 0) { hr = i; break; }
    }
    if (hr < 0) hr = 3;
    const idx = {};
    (rows[hr] || []).forEach(function (h, i) { const k = key(h); if (k && idx[k] === undefined) idx[k] = i; });
    const col = function (names, fb) {
      for (let n = 0; n < names.length; n++) if (idx[names[n]] !== undefined) return idx[names[n]];
      return fb;
    };
    const C = {
      ecole: col(['ecole'], 0), promo: col(['promotion'], 1), trim: col(['trimestre'], 3),
      pre: col(['prenominter', 'prenom'], 4), nom: col(['nominter', 'nom'], 5),
      mod: col(['intitulemodule'], 7), ev: col(['evalfinale'], 9), typ: col(['typepartiel'], 11)
    };
    const groups = [];
    const byKey = {};
    let skipped = 0;
    const unknownTypes = {};
    for (let i = hr + 1; i < rows.length; i++) {
      const r = rows[i] || [];
      const cell = function (c) { return r[c] == null ? '' : String(r[c]); };
      const promoRaw = cell(C.promo).trim();
      const modRaw = cell(C.mod).trim();
      if (!promoRaw || !modRaw) {
        if (r.some(function (v) { return String(v == null ? '' : v).trim() !== ''; })) skipped++;
        continue;
      }
      const ecole = clean(cell(C.ecole));
      if (!ecole) { skipped++; continue; }
      let per = clean(cell(C.trim)).toUpperCase();
      const warns = [];
      if (!per) { per = 'sans-periode'; warns.push('période vide'); }
      const promo = clean(promoRaw).replace(/^(\d+)\s+/, '$1').replace(/\s+/g, '-');
      const mat = clean(modRaw);
      if (!mat || !promo) { skipped++; continue; }
      const bts = /BTS|DCG|ENGDE/i.test(promoRaw + ' ' + cell(C.ecole));
      const dcg = /DCG/i.test(promoRaw) || (/ENGDE/i.test(cell(C.ecole)) && !/BTS/i.test(promoRaw));
      if (bts && /^T/.test(per)) warns.push('période ' + per + ' pour un BTS ou DCG');
      if (!bts && /^S/.test(per)) warns.push('période ' + per + ' pour une promo hors BTS et DCG');
      let code = typeCode(cell(C.typ), modRaw);
      if (code === null) {
        unknownTypes[cell(C.typ)] = true;
        warns.push('type de partiel inconnu : ' + cell(C.typ).trim());
        code = 'manque-type-partiel';
      }
      const evalTxt = words(cell(C.ev));
      if (/dossier|projet/.test(evalTxt) && !/^ecrit/.test(code) && !/jour-dedie/.test(code) && code !== 'pas-de-prof' && code !== 'pas-de-partiel') {
        code = 'dossier-projet';
      }
      const pre = clean(cell(C.pre)).replace(/\s+/g, '-');
      const nom = clean(cell(C.nom)).replace(/\s+/g, '-');
      const interv = (pre || nom) ? [pre, nom].filter(Boolean).join('-') : 'intervenant-manquant';
      const gk = [ecole, per, promo, mat].join('|').toLowerCase();
      let g = byKey[gk];
      if (!g) {
        g = { ecole: ecole, per: per, promo: promo, mat: mat, intervs: [], codes: [], subs: [], warns: [] };
        byKey[gk] = g;
        groups.push(g);
      }
      if (!g.intervs.some(function (x) { return key(x) === key(interv); })) g.intervs.push(interv);
      g.codes.push(code);
      subFolders(code, bts, dcg, evalTxt).forEach(function (s) { if (g.subs.indexOf(s) < 0) g.subs.push(s); });
      warns.forEach(function (w) { if (g.warns.indexOf(w) < 0) g.warns.push(w); });
    }
    groups.forEach(function (g) {
      const real = g.intervs.filter(function (x) { return x !== 'intervenant-manquant'; });
      const iv = real.length ? real : ['intervenant-manquant'];
      const known = g.codes.filter(function (c) { return c !== 'manque-type-partiel'; });
      const code = known.length ? known[0] : 'manque-type-partiel';
      const diff = known.filter(function (c, i) { return known.indexOf(c) === i; });
      if (diff.length > 1) g.warns.push('types différents (' + diff.join(', ') + '), gardé : ' + code);
      g.code = code;
      g.name = g.per + ' - ' + g.mat + ' - ' + iv.join('+') + ' - ' + code;
      g.flag = /intervenant-manquant|manque-type-partiel|pas-de-prof|pas-de-partiel/.test(g.name);
    });
    groups.sort(function (a, b) {
      const x = [a.ecole, a.per, a.promo, a.name].join('\u0001').toLowerCase();
      const y = [b.ecole, b.per, b.promo, b.name].join('\u0001').toLowerCase();
      return x < y ? -1 : x > y ? 1 : 0;
    });
    return { entries: groups, skipped: skipped, unknownTypes: Object.keys(unknownTypes) };
  }

  function groupBy(list, fn) {
    const out = [];
    const pos = {};
    list.forEach(function (x) {
      const k = fn(x);
      if (pos[k] === undefined) { pos[k] = out.length; out.push([k, []]); }
      out[pos[k]][1].push(x);
    });
    return out;
  }

  function previewLines(plan) {
    const L = [];
    const E = plan.entries;
    const n1 = groupBy(E, function (e) { return e.ecole; });
    const n2 = groupBy(E, function (e) { return e.ecole + '/' + e.per; });
    const n3 = groupBy(E, function (e) { return e.ecole + '/' + e.per + '/' + e.promo; });
    const n5 = E.reduce(function (s, e) { return s + e.subs.length; }, 0);
    L.push('Niveau 1 écoles : ' + n1.length);
    L.push('Niveau 2 périodes : ' + n2.length);
    L.push('Niveau 3 promos : ' + n3.length);
    L.push('Niveau 4 matières : ' + E.length);
    L.push('Niveau 5 documents : ' + n5);
    if (plan.skipped) L.push('Lignes ignorées (promotion, module ou école vide) : ' + plan.skipped);
    groupBy(E, function (e) { return e.ecole; }).forEach(function (a) {
      L.push(a[0]);
      groupBy(a[1], function (e) { return e.per; }).forEach(function (b) {
        L.push('  ' + b[0]);
        groupBy(b[1], function (e) { return e.promo; }).forEach(function (c) {
          L.push('    ' + c[0]);
          c[1].forEach(function (e) {
            L.push((e.flag ? WARN : '') + '      ' + e.name + ' (' + e.subs.length + ')');
            e.warns.forEach(function (w) { L.push(WARN + '        ' + w); });
          });
        });
      });
    });
    return L;
  }

  // Accès SharePoint (REST, session de la page)
  const odataStr = function (p) { return encodeURIComponent(String(p).replace(/'/g, "''")); };

  async function digest(ctx) {
    if (ctx.dg && Date.now() - ctx.dgT < 1500000) return ctx.dg;
    const r = await fetch(WEB + '/_api/contextinfo', {
      method: 'POST', credentials: 'same-origin', headers: { 'Accept': 'application/json;odata=nometadata' }
    });
    if (!r.ok) throw new Error('contextinfo ' + r.status);
    const j = await r.json();
    ctx.dg = j.FormDigestValue || (j.d && j.d.GetContextWebInformation && j.d.GetContextWebInformation.FormDigestValue);
    ctx.dgT = Date.now();
    if (!ctx.dg) throw new Error('jeton SharePoint introuvable');
    return ctx.dg;
  }

  async function spReq(method, url, ctx) {
    for (let a = 0; a < 5; a++) {
      const h = { 'Accept': 'application/json;odata=nometadata' };
      if (method !== 'GET') h['X-RequestDigest'] = await digest(ctx);
      const r = await fetch(url, { method: method, credentials: 'same-origin', headers: h });
      if (r.status === 429 || r.status === 503) { await sleep(2000 * (a + 1)); continue; }
      if (r.status === 403 && method !== 'GET') { ctx.dg = null; continue; }
      return r;
    }
    throw new Error('trop de tentatives');
  }

  async function children(path, ctx) {
    const k = path.toLowerCase();
    if (ctx.cache[k]) return ctx.cache[k];
    const r = await spReq('GET', WEB + "/_api/web/GetFolderByServerRelativeUrl('" + odataStr(path) + "')/Folders?$select=Name", ctx);
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('lecture ' + r.status);
    const j = await r.json();
    const arr = j.value || (j.d && j.d.results) || [];
    const m = new Map();
    arr.forEach(function (x) { m.set(String(x.Name).toLowerCase(), x.Name); });
    ctx.cache[k] = m;
    return m;
  }

  async function mkdir(path, ctx) {
    const r = await spReq('POST', WEB + "/_api/web/folders/add('" + odataStr(path) + "')", ctx);
    if (r.ok) return;
    const r2 = await spReq('POST', WEB + "/_api/web/folders/addUsingPath(decodedurl='" + odataStr(path) + "')", ctx);
    if (!r2.ok) throw new Error('création ' + r.status + '/' + r2.status);
  }

  // Retourne true si le dossier vient d'être créé
  async function ensure(parent, name, ctx) {
    const kids = await children(parent, ctx);
    if (!kids) throw new Error('dossier parent introuvable : ' + parent);
    if (kids.has(name.toLowerCase())) { ctx.present++; return false; }
    await mkdir(parent + '/' + name, ctx);
    kids.set(name.toLowerCase(), name);
    ctx.cache[(parent + '/' + name).toLowerCase()] = new Map();
    ctx.created++;
    return true;
  }

  async function doEntry(promoPath, e, ctx, io) {
    const kids = await children(promoPath, ctx);
    let matName = e.name;
    if (!kids.has(e.name.toLowerCase())) {
      const pre = (e.per + ' - ' + e.mat + ' - ').toLowerCase();
      let found = null;
      kids.forEach(function (orig, low) { if (!found && low.indexOf(pre) === 0) found = orig; });
      if (found) {
        ctx.rename++;
        ctx.renames.push(found);
        io.log(WARN + 'À RENOMMER : actuel [' + found + '] attendu [' + e.name + ']');
        return;
      }
      await ensure(promoPath, e.name, ctx);
      io.log('+ ' + e.name);
    } else {
      ctx.present++;
      matName = kids.get(e.name.toLowerCase());
    }
    const matPath = promoPath + '/' + matName;
    for (let i = 0; i < e.subs.length; i++) await ensure(matPath, e.subs[i], ctx);
  }

  async function executeCreate(plan, root, io) {
    const ctx = { cache: {}, dg: null, dgT: 0, created: 0, present: 0, rename: 0, errors: 0, renames: [] };
    const rootKids = await children(root, ctx);
    if (!rootKids) {
      io.log('Dossier racine introuvable : ' + root, true);
      ctx.errors++;
      return ctx;
    }
    const tops = groupBy(plan.entries, function (e) { return e.ecole; });
    for (let a = 0; a < tops.length; a++) {
      if (io.stopped()) return ctx;
      const ecole = tops[a][0];
      const pEcole = root + '/' + ecole;
      try { await ensure(root, ecole, ctx); } catch (err) { ctx.errors++; io.log('École ' + ecole + ' : ' + err.message, true); continue; }
      const pers = groupBy(tops[a][1], function (e) { return e.per; });
      for (let b = 0; b < pers.length; b++) {
        const pPer = pEcole + '/' + pers[b][0];
        try { await ensure(pEcole, pers[b][0], ctx); } catch (err) { ctx.errors++; io.log(ecole + '/' + pers[b][0] + ' : ' + err.message, true); continue; }
        const promos = groupBy(pers[b][1], function (e) { return e.promo; });
        for (let c = 0; c < promos.length; c++) {
          if (io.stopped()) return ctx;
          const pPromo = pPer + '/' + promos[c][0];
          try { await ensure(pPer, promos[c][0], ctx); } catch (err) { ctx.errors++; io.log(ecole + '/' + pers[b][0] + '/' + promos[c][0] + ' : ' + err.message, true); continue; }
          io.log(ecole + ' / ' + pers[b][0] + ' / ' + promos[c][0] + ' : ' + promos[c][1].length + ' matière(s)');
          for (let d = 0; d < promos[c][1].length; d++) {
            if (io.stopped()) return ctx;
            const e = promos[c][1][d];
            try { await doEntry(pPromo, e, ctx, io); } catch (err) { ctx.errors++; io.log(e.name + ' : ' + err.message, true); }
          }
        }
      }
    }
    return ctx;
  }
  // END-LOGIC

  // Fenêtre de log commune
  const SID = 'arborescence-evaluations';
  const MAXLOG = 5000;
  let logLines = [];
  let stopFlag = false;
  let busy = false;
  const state = { rows: null, name: '' };
  const store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const { root: ui, body } = GX.panel({ title: 'Arborescence des évaluations' });
  body.innerHTML =
    '<div class="gx-section" data-r="form">'
    + '<label class="gx-field">Dossier racine<input data-r="root" class="gx-code gx-full" type="text"></label>'
    + '<div class="gx-row"><button class="gx-btn" data-a="file">Choisir l\'Excel</button>'
    + '<span data-r="fname" class="gx-grow gx-ellipsis gx-hint">Aucun fichier</span></div>'
    + '<input data-r="input" type="file" accept=".xlsx,.xlsm" hidden>'
    + '</div>'
    + '<div class="gx-status" data-r="status">Prêt</div>'
    + '<div class="gx-log" data-r="log"></div>'
    + '<div class="gx-actions">'
    + '<button class="gx-btn" data-a="preview">Aperçu</button>'
    + '<button class="gx-btn is-primary" data-a="create">Créer</button>'
    + '<button class="gx-btn" data-a="stop">Stop</button>'
    + '<span class="gx-spacer"></span><button class="gx-btn is-ghost" data-a="copy">Copier le log</button><button class="gx-btn is-ghost" data-a="clear">Vider</button></div>';
  const logBox = ui.querySelector('[data-r="log"]');
  const statusEl = ui.querySelector('[data-r="status"]');
  const rootEl = ui.querySelector('[data-r="root"]');
  const fnameEl = ui.querySelector('[data-r="fname"]');
  const inputEl = ui.querySelector('[data-r="input"]');
  rootEl.value = store.get('gesx_sp_root') || DEFAULT_ROOT;
  rootEl.addEventListener('change', function () { store.set('gesx_sp_root', rootEl.value.trim()); });

  const say = function (m) { statusEl.textContent = m; };
  const log = function (m, isErr) {
    const t = new Date().toLocaleTimeString('fr-FR');
    const line = '[' + t + '] ' + (isErr ? 'ERREUR ' : '') + m;
    logLines.push(line);
    if (logLines.length > MAXLOG) logLines.shift();
    GX.logLine(logBox, line, isErr ? 'err' : (m.indexOf(WARN) >= 0 ? 'warn' : ''));
    while (logBox.childNodes.length > MAXLOG) logBox.removeChild(logBox.firstChild);
    (isErr ? console.error : console.log)('[GES ' + SID + ']', isErr ? m : 'ligne de log');
  };

  function loadFile(f) {
    const fr = new FileReader();
    fr.onload = function () {
      try {
        const wb = XLSX.read(fr.result, { type: 'array' });
        const sn = wb.SheetNames.filter(function (n) { return key(n) === key(SHEET); })[0];
        if (!sn) { log('Feuille « ' + SHEET + ' » introuvable dans ' + f.name, true); say('Feuille introuvable'); return; }
        state.rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, defval: '', raw: true });
        state.name = f.name;
        fnameEl.textContent = f.name;
        log('Fichier chargé : ' + f.name + ' (' + state.rows.length + ' lignes)');
        say('Fichier chargé');
      } catch (e) { log('Lecture de l\'Excel : ' + e.message, true); say('Échec de lecture'); }
    };
    fr.readAsArrayBuffer(f);
  }
  inputEl.addEventListener('change', function () { if (inputEl.files[0]) loadFile(inputEl.files[0]); });

  function getPlan() {
    if (!state.rows) { say('Choisis d\'abord l\'Excel'); return null; }
    return buildPlan(state.rows);
  }

  function doPreview() {
    const plan = getPlan();
    if (!plan) return;
    log('Début de l\'aperçu');
    previewLines(plan).forEach(function (l) { log(l); });
    if (plan.unknownTypes.length) log(WARN + 'Types de partiel non reconnus : ' + plan.unknownTypes.join(' | '));
    log('Aperçu terminé : rien n\'a été créé');
    say(plan.entries.length + ' dossiers matière prévus. Rien n\'est créé.');
  }

  async function doCreate() {
    if (busy) { say('Déjà en cours'); return; }
    const plan = getPlan();
    if (!plan) return;
    const root = rootEl.value.trim().replace(/\/+$/, '');
    if (!root) { say('Dossier racine vide'); return; }
    store.set('gesx_sp_root', root);
    busy = true;
    stopFlag = false;
    log('Début de la création sous ' + root);
    say('Création en cours...');
    let ctx;
    try {
      ctx = await executeCreate(plan, root, { log: log, say: say, stopped: function () { return stopFlag; } });
    } catch (e) {
      log('Arrêt sur erreur : ' + e.message, true);
      busy = false;
      say('Erreur : ' + e.message);
      return;
    }
    busy = false;
    const recap = 'Dossiers créés : ' + ctx.created + '\nDéjà présents : ' + ctx.present
      + '\nÀ renommer : ' + ctx.rename + '\nErreurs : ' + ctx.errors + (stopFlag ? '\n(arrêté avant la fin)' : '');
    ctx.renames.forEach(function (n) { log(WARN + 'À renommer : ' + n); });
    log('Terminé : ' + recap.replace(/\n/g, ' | '));
    say(recap);
  }

  ui.addEventListener('click', function (e) {
    const a = e.target.getAttribute && e.target.getAttribute('data-a');
    if (a === 'file') inputEl.click();
    if (a === 'preview') doPreview();
    if (a === 'create') doCreate();
    if (a === 'stop') { stopFlag = true; say('Arrêt demandé...'); log('Arrêt demandé'); }
    if (a === 'copy') navigator.clipboard.writeText(logLines.join('\n')).then(function () { say('Log copié'); });
    if (a === 'clear') { logLines = []; logBox.textContent = ''; }
  });
})();
});

// ===== Module : Rangement de l'ancienne arborescence (sharepoint-rangement-ancienne-arbo.js) =====
GXCore.define({"id":"sharepoint-rangement-ancienne-arbo","name":"Rangement de l'ancienne arborescence","group":"SharePoint","desc":"Plan à valider, puis déplace et renomme","match":["https://reseauges75.sharepoint.com/sites/GESEDUCTIVE/*"],"early":false}, function (GX) {
(function () {
  'use strict';
  if (window.top !== window.self) return;

  // BEGIN-LOGIC
  const WEB = '/sites/GESEDUCTIVE/Toulouse';
  const DEFAULT_ROOT = WEB + '/Documents partages/Campus TOULOUSE/Scolarité/26-27 Année scolaire/00- Docs Jessalynn AP/03 - EVALUATION - CC PARTIELS RATTRAPAGES';
  const SHEET = 'Campus SKOLAE Toulouse';
  const WARN = '⚠ ';

  const strip = function (s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  const key = function (s) { return strip(s).toLowerCase().replace(/[^a-z0-9]/g, ''); };
  const words = function (s) { return strip(s).toLowerCase().replace(/\s+/g, ' ').trim(); };
  const clean = function (s) {
    return String(s == null ? '' : s).replace(/[\/\\:*?"<>|#%]/g, '').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '');
  };
  const cleanPath = function (s) {
    s = String(s || '').trim();
    if (/^https?:\/\//i.test(s)) {
      try {
        const u = new URL(s);
        s = u.searchParams.get('id') || decodeURIComponent(u.pathname);
      } catch (e) {}
      s = s.replace(/^\/:[a-z]:\/[a-z]\//i, '/');
    }
    return s.replace(/\/+$/, '');
  };
  const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  function typeCode(raw, mod) {
    const t = words(raw);
    if (!t) return 'manque-type-partiel';
    if (/^ecrit jour dedie/.test(t)) return /online|en ligne/.test(t) ? 'ecrit-jour-dedie-en-ligne' : 'ecrit-jour-dedie';
    if (/^ecrit en seance/.test(t)) return 'ecrit-en-seance';
    if (/^en seance/.test(t)) return /soutenance/.test(words(mod)) ? 'soutenance-en-seance' : 'ecrit-en-seance';
    if (/^(soutenance|oral) en seance/.test(t)) return 'soutenance-en-seance';
    if (/^soutenance jour dedie/.test(t)) return 'soutenance-jour-dedie';
    if (/^pas de prof/.test(t)) return 'pas-de-prof';
    if (/^pas de partiel/.test(t) || t === 'nc' || t === 'x') return 'pas-de-partiel';
    return null;
  }

  function subFolders(code, bts, dcg, evalTxt) {
    let l;
    if (code === 'ecrit-jour-dedie' || code === 'ecrit-jour-dedie-en-ligne') {
      l = dcg ? ['sujet', 'bareme', 'correction', 'grille']
        : bts ? ['sujet', 'bareme', 'correction']
          : ['sujet', 'rattrapage', 'bareme', 'correction'];
    } else if (code === 'ecrit-en-seance') l = ['sujet', 'bareme', 'correction'];
    else if (code === 'soutenance-en-seance' || code === 'soutenance-jour-dedie') l = ['sujet', 'grille'];
    else if (code === 'dossier-projet') l = ['sujet', 'rendus', 'grille'];
    else l = ['sujet', 'rattrapage', 'bareme', 'correction', 'grille', 'grille-oral', 'rendus'];
    if (/soutenance/.test(evalTxt) && code.indexOf('soutenance') !== 0 && l.indexOf('grille-oral') < 0) l.push('grille-oral');
    return l;
  }

  function buildPlan(rows) {
    let hr = -1;
    for (let i = 0; i < Math.min(rows.length, 12); i++) {
      const ks = (rows[i] || []).map(key);
      if (ks.indexOf('promotion') >= 0 && ks.indexOf('intitulemodule') >= 0) { hr = i; break; }
    }
    if (hr < 0) hr = 3;
    const idx = {};
    (rows[hr] || []).forEach(function (h, i) { const k = key(h); if (k && idx[k] === undefined) idx[k] = i; });
    const col = function (names, fb) {
      for (let n = 0; n < names.length; n++) if (idx[names[n]] !== undefined) return idx[names[n]];
      return fb;
    };
    const C = {
      ecole: col(['ecole'], 0), promo: col(['promotion'], 1), trim: col(['trimestre'], 3),
      pre: col(['prenominter', 'prenom'], 4), nom: col(['nominter', 'nom'], 5),
      mod: col(['intitulemodule'], 7), ev: col(['evalfinale'], 9), typ: col(['typepartiel'], 11)
    };
    const groups = [];
    const byKey = {};
    let skipped = 0;
    const unknownTypes = {};
    for (let i = hr + 1; i < rows.length; i++) {
      const r = rows[i] || [];
      const cell = function (c) { return r[c] == null ? '' : String(r[c]); };
      const promoRaw = cell(C.promo).trim();
      const modRaw = cell(C.mod).trim();
      if (!promoRaw || !modRaw) {
        if (r.some(function (v) { return String(v == null ? '' : v).trim() !== ''; })) skipped++;
        continue;
      }
      const ecole = clean(cell(C.ecole));
      if (!ecole) { skipped++; continue; }
      let per = clean(cell(C.trim)).toUpperCase();
      const warns = [];
      if (!per) { per = 'sans-periode'; warns.push('période vide'); }
      const promo = clean(promoRaw).replace(/^(\d+)\s+/, '$1').replace(/\s+/g, '-');
      const mat = clean(modRaw);
      if (!mat || !promo) { skipped++; continue; }
      const bts = /BTS|DCG|ENGDE/i.test(promoRaw + ' ' + cell(C.ecole));
      const dcg = /DCG/i.test(promoRaw) || (/ENGDE/i.test(cell(C.ecole)) && !/BTS/i.test(promoRaw));
      if (bts && /^T/.test(per)) warns.push('période ' + per + ' pour un BTS ou DCG');
      if (!bts && /^S/.test(per)) warns.push('période ' + per + ' pour une promo hors BTS et DCG');
      let code = typeCode(cell(C.typ), modRaw);
      if (code === null) {
        unknownTypes[cell(C.typ)] = true;
        warns.push('type de partiel inconnu : ' + cell(C.typ).trim());
        code = 'manque-type-partiel';
      }
      const evalTxt = words(cell(C.ev));
      if (/dossier|projet/.test(evalTxt) && !/^ecrit/.test(code) && !/jour-dedie/.test(code) && code !== 'pas-de-prof' && code !== 'pas-de-partiel') {
        code = 'dossier-projet';
      }
      const pre = clean(cell(C.pre)).replace(/\s+/g, '-');
      const nom = clean(cell(C.nom)).replace(/\s+/g, '-');
      const interv = (pre || nom) ? [pre, nom].filter(Boolean).join('-') : 'intervenant-manquant';
      const gk = [ecole, per, promo, mat].join('|').toLowerCase();
      let g = byKey[gk];
      if (!g) {
        g = { ecole: ecole, per: per, promo: promo, mat: mat, intervs: [], codes: [], subs: [], warns: [] };
        byKey[gk] = g;
        groups.push(g);
      }
      if (!g.intervs.some(function (x) { return key(x) === key(interv); })) g.intervs.push(interv);
      g.codes.push(code);
      subFolders(code, bts, dcg, evalTxt).forEach(function (s) { if (g.subs.indexOf(s) < 0) g.subs.push(s); });
      warns.forEach(function (w) { if (g.warns.indexOf(w) < 0) g.warns.push(w); });
    }
    groups.forEach(function (g) {
      const real = g.intervs.filter(function (x) { return x !== 'intervenant-manquant'; });
      const iv = real.length ? real : ['intervenant-manquant'];
      const known = g.codes.filter(function (c) { return c !== 'manque-type-partiel'; });
      const code = known.length ? known[0] : 'manque-type-partiel';
      const diff = known.filter(function (c, i) { return known.indexOf(c) === i; });
      if (diff.length > 1) g.warns.push('types différents (' + diff.join(', ') + '), gardé : ' + code);
      g.code = code;
      g.iv = iv.join('+');
      g.name = g.per + ' - ' + g.mat + ' - ' + iv.join('+') + ' - ' + code;
      g.flag = /intervenant-manquant|manque-type-partiel|pas-de-prof|pas-de-partiel/.test(g.name);
    });
    groups.sort(function (a, b) {
      const x = [a.ecole, a.per, a.promo, a.name].join('\u0001').toLowerCase();
      const y = [b.ecole, b.per, b.promo, b.name].join('\u0001').toLowerCase();
      return x < y ? -1 : x > y ? 1 : 0;
    });
    return { entries: groups, skipped: skipped, unknownTypes: Object.keys(unknownTypes) };
  }

  function groupBy(list, fn) {
    const out = [];
    const pos = {};
    list.forEach(function (x) {
      const k = fn(x);
      if (pos[k] === undefined) { pos[k] = out.length; out.push([k, []]); }
      out[pos[k]][1].push(x);
    });
    return out;
  }

  function previewLines(plan) {
    const L = [];
    const E = plan.entries;
    const n1 = groupBy(E, function (e) { return e.ecole; });
    const n2 = groupBy(E, function (e) { return e.ecole + '/' + e.per; });
    const n3 = groupBy(E, function (e) { return e.ecole + '/' + e.per + '/' + e.promo; });
    const n5 = E.reduce(function (s, e) { return s + e.subs.length; }, 0);
    L.push('Niveau 1 écoles : ' + n1.length);
    L.push('Niveau 2 périodes : ' + n2.length);
    L.push('Niveau 3 promos : ' + n3.length);
    L.push('Niveau 4 matières : ' + E.length);
    L.push('Niveau 5 documents : ' + n5);
    if (plan.skipped) L.push('Lignes ignorées (promotion, module ou école vide) : ' + plan.skipped);
    groupBy(E, function (e) { return e.ecole; }).forEach(function (a) {
      L.push(a[0]);
      groupBy(a[1], function (e) { return e.per; }).forEach(function (b) {
        L.push('  ' + b[0]);
        groupBy(b[1], function (e) { return e.promo; }).forEach(function (c) {
          L.push('    ' + c[0]);
          c[1].forEach(function (e) {
            L.push((e.flag ? WARN : '') + '      ' + e.name + ' (' + e.subs.length + ')');
            e.warns.forEach(function (w) { L.push(WARN + '        ' + w); });
          });
        });
      });
    });
    return L;
  }

  // Accès SharePoint (REST, session de la page)
  const odataStr = function (p) { return encodeURIComponent(String(p).replace(/'/g, "''")); };

  async function digest(ctx) {
    if (ctx.dg && Date.now() - ctx.dgT < 1500000) return ctx.dg;
    const r = await fetch(WEB + '/_api/contextinfo', {
      method: 'POST', credentials: 'same-origin', headers: { 'Accept': 'application/json;odata=nometadata' }
    });
    if (!r.ok) throw new Error('contextinfo ' + r.status);
    const j = await r.json();
    ctx.dg = j.FormDigestValue || (j.d && j.d.GetContextWebInformation && j.d.GetContextWebInformation.FormDigestValue);
    ctx.dgT = Date.now();
    if (!ctx.dg) throw new Error('jeton SharePoint introuvable');
    return ctx.dg;
  }

  async function spReq(method, url, ctx, body) {
    for (let a = 0; a < 5; a++) {
      const h = { 'Accept': 'application/json;odata=nometadata' };
      if (method !== 'GET') h['X-RequestDigest'] = await digest(ctx);
      const opt = { method: method, credentials: 'same-origin', headers: h };
      if (body) { h['Content-Type'] = 'application/json;odata=verbose'; h['Accept'] = 'application/json;odata=verbose'; opt.body = body; }
      const r = await fetch(url, opt);
      if (r.status === 429 || r.status === 503) { await sleep(2000 * (a + 1)); continue; }
      if (r.status === 403 && method !== 'GET') { ctx.dg = null; continue; }
      return r;
    }
    throw new Error('trop de tentatives');
  }

  async function children(path, ctx) {
    const k = path.toLowerCase();
    if (ctx.cache[k]) return ctx.cache[k];
    const r = await spReq('GET', WEB + "/_api/web/GetFolderByServerRelativeUrl('" + odataStr(path) + "')/Folders?$select=Name", ctx);
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('lecture ' + r.status);
    const j = await r.json();
    const arr = j.value || (j.d && j.d.results) || [];
    const m = new Map();
    arr.forEach(function (x) { m.set(String(x.Name).toLowerCase(), x.Name); });
    ctx.cache[k] = m;
    return m;
  }

  async function mkdir(path, ctx) {
    const r = await spReq('POST', WEB + "/_api/web/folders/add('" + odataStr(path) + "')", ctx);
    if (r.ok) return;
    const r2 = await spReq('POST', WEB + "/_api/web/folders/addUsingPath(decodedurl='" + odataStr(path) + "')", ctx);
    if (!r2.ok) throw new Error('création ' + r.status + '/' + r2.status);
  }

  // Retourne true si le dossier vient d'être créé
  async function ensure(parent, name, ctx) {
    const kids = await children(parent, ctx);
    if (!kids) throw new Error('dossier parent introuvable : ' + parent);
    if (kids.has(name.toLowerCase())) { ctx.present++; return false; }
    await mkdir(parent + '/' + name, ctx);
    kids.set(name.toLowerCase(), name);
    ctx.cache[(parent + '/' + name).toLowerCase()] = new Map();
    ctx.created++;
    return true;
  }

  async function doEntry(promoPath, e, ctx, io) {
    const kids = await children(promoPath, ctx);
    let matName = e.name;
    if (!kids.has(e.name.toLowerCase())) {
      const pre = (e.per + ' - ' + e.mat + ' - ').toLowerCase();
      let found = null;
      kids.forEach(function (orig, low) { if (!found && low.indexOf(pre) === 0) found = orig; });
      if (found) {
        ctx.rename++;
        ctx.renames.push(found);
        io.log(WARN + 'À RENOMMER : actuel [' + found + '] attendu [' + e.name + ']');
        return;
      }
      await ensure(promoPath, e.name, ctx);
      io.log('+ ' + e.name);
    } else {
      ctx.present++;
      matName = kids.get(e.name.toLowerCase());
    }
    const matPath = promoPath + '/' + matName;
    for (let i = 0; i < e.subs.length; i++) await ensure(matPath, e.subs[i], ctx);
  }

  async function executeCreate(plan, root, io) {
    const ctx = { cache: {}, dg: null, dgT: 0, created: 0, present: 0, rename: 0, errors: 0, renames: [] };
    const rootKids = await children(root, ctx);
    if (!rootKids) {
      io.log('Dossier racine introuvable : ' + root, true);
      ctx.errors++;
      return ctx;
    }
    const tops = groupBy(plan.entries, function (e) { return e.ecole; });
    for (let a = 0; a < tops.length; a++) {
      if (io.stopped()) return ctx;
      const ecole = tops[a][0];
      const pEcole = root + '/' + ecole;
      try { await ensure(root, ecole, ctx); } catch (err) { ctx.errors++; io.log('École ' + ecole + ' : ' + err.message, true); continue; }
      const pers = groupBy(tops[a][1], function (e) { return e.per; });
      for (let b = 0; b < pers.length; b++) {
        const pPer = pEcole + '/' + pers[b][0];
        try { await ensure(pEcole, pers[b][0], ctx); } catch (err) { ctx.errors++; io.log(ecole + '/' + pers[b][0] + ' : ' + err.message, true); continue; }
        const promos = groupBy(pers[b][1], function (e) { return e.promo; });
        for (let c = 0; c < promos.length; c++) {
          if (io.stopped()) return ctx;
          const pPromo = pPer + '/' + promos[c][0];
          try { await ensure(pPer, promos[c][0], ctx); } catch (err) { ctx.errors++; io.log(ecole + '/' + pers[b][0] + '/' + promos[c][0] + ' : ' + err.message, true); continue; }
          io.log(ecole + ' / ' + pers[b][0] + ' / ' + promos[c][0] + ' : ' + promos[c][1].length + ' matière(s)');
          for (let d = 0; d < promos[c][1].length; d++) {
            if (io.stopped()) return ctx;
            const e = promos[c][1][d];
            try { await doEntry(pPromo, e, ctx, io); } catch (err) { ctx.errors++; io.log(e.name + ' : ' + err.message, true); }
          }
        }
      }
    }
    return ctx;
  }
  // END-LOGIC

  // BEGIN-RANGER
  const STOP = { de: 1, du: 1, des: 1, la: 1, le: 1, les: 1, et: 1, en: 1, au: 1, aux: 1, pour: 1, sur: 1, un: 1, une: 1, avec: 1, dans: 1, par: 1, ou: 1 };
  const SCHOOLS = { esgi: 1, ppa: 1, efab: 1, engde: 1, isa: 1, maestris: 1 };
  const RANK = { 'H': 3, 'M': 2, 'L': 1, '-': 0 };
  const SKIP_EXT = /\.(msg|eml|url|lnk|ini|db|tmp)$/i;
  const camel = function (s) { return String(s == null ? '' : s).replace(/([a-zà-ÿ])([A-ZÀ-Ý])/g, '$1 $2'); };
  const tok = function (s) {
    return strip(camel(s)).toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length > 1 || /\d/.test(w); });
  };
  const tokEq = function (a, b) {
    if (a === b) return true;
    const m = Math.min(a.length, b.length);
    return m >= 4 && (a.indexOf(b) === 0 || b.indexOf(a) === 0);
  };
  const lev = function (a, b) {
    const d = [];
    for (let i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
      }
    }
    return d[a.length][b.length];
  };
  const nameEq = function (a, b) {
    if (a === b) return true;
    const m = Math.min(a.length, b.length);
    if (m < 5) return false;
    return lev(a, b) <= (m >= 7 ? 2 : 1);
  };
  const cap = function (conf, max) { return RANK[conf] > RANK[max] ? max : conf; };

  function prepare(entries) {
    entries.forEach(function (e) {
      e.mt = tok(e.mat).filter(function (w) { return !STOP[w] && !SCHOOLS[w] && !/^[ts][123]$/.test(w); });
      e.ivt = tok(e.iv.replace(/[-+]/g, ' ')).filter(function (w) { return w.length >= 3; });
      e.pk = key(e.promo);
      e.ek = key(e.ecole);
    });
  }

  function natureOf(text) {
    const t = ' ' + tok(text).join(' ') + ' ';
    const ratt = / rattrapages? /.test(t);
    let nature = null;
    if (/ grilles? /.test(t)) nature = / orale? /.test(t) ? 'grille-oral' : 'grille';
    else if (/ baremes? /.test(t)) nature = 'bareme';
    else if (/ (corrections?|corriges?|corr) /.test(t)) nature = 'correction';
    else if (/ rendus? /.test(t)) nature = 'rendus';
    else if (/ (sujets?|questions?|enonces?) /.test(t)) nature = 'sujet';
    else if (/ reponses? /.test(t)) nature = 'correction';
    else if (/ (partiels?|examens?|epreuves?|cc\d?|blanc) /.test(t)) nature = 'sujet';
    else if (/groupes? ?\d+/.test(t)) nature = 'rendus';
    if (!nature && ratt) nature = 'sujet';
    return nature ? { nature: nature, ratt: ratt } : null;
  }

  function matchFile(f, entries) {
    const row = { valider: 'NON', conf: '-', old: f.path, rel: f.rel, dir: '', name: '', promo: '', per: '', mat: '', type: '', label: '', note: '' };
    if (SKIP_EXT.test(f.name)) { row.note = 'e-mail ou raccourci ignoré'; return row; }
    if (/ notes /.test(' ' + tok(f.name.replace(/\.[^.]+$/, '')).join(' ') + ' ')) { row.note = 'fichier de notes ignoré'; return row; }
    const segs = f.rel.split('/');
    const base = segs[segs.length - 1].replace(/\.[^.]+$/, '');
    const folders = segs.slice(0, -1);
    const text = segs.join(' ');
    const sq = key(text);
    const all = tok(text);
    let info = natureOf(base);
    let fromFolder = false;
    let rattFolder = false;
    if (info && !info.ratt) {
      for (let i = folders.length - 1; i >= 0; i--) { const x = natureOf(folders[i]); if (x && x.ratt) { rattFolder = true; break; } }
    }
    for (let i = folders.length - 1; !info && i >= 0; i--) {
      info = natureOf(folders[i]);
      if (info) fromFolder = true;
    }
    if (/\.pbix$/i.test(f.name)) { info = { nature: 'rendus', ratt: false }; fromFolder = false; }
    const guessed = !info || (!fromFolder && /trame/.test(tok(base).join(' ')) && !natureOf(base));
    const nat = info ? info.nature : 'sujet';
    const ratt = info ? info.ratt : false;
    row.label = ratt ? (nat === 'sujet' ? 'sujet-rattrapage' : nat + '-rattrapage') : nat;
    let type = nat === 'sujet' && ratt ? 'rattrapage' : nat;
    let cand = entries.filter(function (e) { return sq.indexOf(e.pk) >= 0 || sq.indexOf(e.pk.charAt(0) + e.ek) >= 0; });
    const promoKnown = cand.length > 0;
    if (!cand.length) cand = entries;
    const ec = cand.filter(function (e) { return all.indexOf(e.ek) >= 0; });
    if (ec.length) cand = ec;
    const pt = all.filter(function (w, i) { return /^[ts][123]$/.test(w) && all.indexOf(w) === i; });
    if (pt.length === 1) {
      const c2 = cand.filter(function (e) { return e.per.toLowerCase() === pt[0]; });
      if (c2.length) cand = c2;
    }
    const scored = cand.map(function (e) {
      let inter = 0;
      e.mt.forEach(function (m) { if (all.some(function (c) { return tokEq(m, c); })) inter++; });
      const cov = e.mt.length ? inter / e.mt.length : 0;
      const bonus = e.ivt.some(function (n) { return all.some(function (c) { return nameEq(n, c); }); }) ? 0.4 : 0;
      return { e: e, inter: inter, cov: cov, bonus: bonus, score: cov + bonus };
    }).filter(function (s) { return s.inter > 0 || s.bonus > 0; }).sort(function (a, b) { return b.score - a.score || b.inter - a.inter; });
    const best = scored[0];
    if (!best) { row.note = 'sans correspondance'; return row; }
    const second = scored[1];
    const margin = best.score - (second ? second.score : 0);
    const solid = best.cov >= 0.3;
    const weakOk = promoKnown && (scored.length === 1 || best.bonus > 0) && best.inter > 0;
    if (!promoKnown && !(best.cov >= 0.8 && best.inter >= 2)) { row.note = 'sans correspondance'; return row; }
    if (!solid && !weakOk) { row.note = 'sans correspondance'; return row; }
    let conf = 'L';
    if (best.cov >= 0.8 && margin >= 0.15) conf = 'H';
    else if (best.cov >= 0.5 && margin >= 0.1) conf = 'M';
    const notes = [];
    if (!promoKnown) { conf = cap(conf, 'M'); notes.push('promo non détectée'); }
    if (guessed) { conf = cap(conf, 'M'); notes.push('type de document deviné'); }
    else if (fromFolder) { conf = cap(conf, 'M'); notes.push('type d\'après le dossier'); }
    if (rattFolder) { conf = cap(conf, 'M'); notes.push('rattrapage cité dans le dossier'); }
    const e = best.e;
    if (type === 'grille-oral' && e.subs.indexOf('grille-oral') < 0 && e.subs.indexOf('grille') >= 0) type = 'grille';
    if (e.subs.indexOf(type) < 0) { conf = cap(conf, 'M'); notes.push('dossier ' + type + ' à créer'); }
    row.type = type;
    row.conf = conf;
    row.valider = conf === 'H' ? 'OUI' : 'NON';
    row.entry = e;
    row.promo = e.promo;
    row.per = e.per;
    row.mat = e.mat;
    row.note = notes.join(', ');
    return row;
  }

  function buildName(e, label, ext, dirLen) {
    let mat = e.mat;
    const mk = function () { return [e.promo, e.per, mat, e.iv, label].join(' - ') + ext; };
    let n = mk();
    const max = Math.min(200, 395 - dirLen - 1);
    while (n.length > max && mat.length > 5) {
      mat = mat.slice(0, Math.max(5, mat.length - (n.length - max))).replace(/[. ]+$/, '');
      n = mk();
    }
    return n;
  }

  function buildRows(files, entries, root) {
    prepare(entries);
    const rows = files.map(function (f) { return matchFile(f, entries); });
    const dirOf = function (r) { const i = r.rel.lastIndexOf('/'); return i >= 0 ? r.rel.slice(0, i) : ''; };
    const byDir = {};
    rows.forEach(function (r) {
      if (!r.entry) return;
      const d = dirOf(r);
      byDir[d] = byDir[d] || {};
      byDir[d][r.entry.name] = (byDir[d][r.entry.name] || 0) + 1;
    });
    rows.forEach(function (r) {
      if (!r.entry) return;
      const m = byDir[dirOf(r)];
      let tot = 0, top = '', topN = 0;
      Object.keys(m).forEach(function (k) { tot += m[k]; if (m[k] > topN) { topN = m[k]; top = k; } });
      if (tot >= 3 && topN / tot >= 0.6 && r.entry.name !== top && r.conf !== 'H') {
        r.conf = cap(r.conf, 'L');
        r.valider = 'NON';
        r.note += (r.note ? ', ' : '') + 'diffère des fichiers du même dossier';
      }
    });
    const used = {};
    rows.forEach(function (r) {
      if (!r.entry) return;
      const e = r.entry;
      const m = /\.[A-Za-z0-9]{1,6}$/.exec(r.old);
      const ext = m ? m[0].toLowerCase() : '';
      r.dir = [root, e.ecole, e.per, e.promo, e.name, r.type].join('/');
      let n = buildName(e, r.label, ext, r.dir.length);
      let k = (r.dir + '/' + n).toLowerCase();
      let c = 1;
      while (used[k]) {
        c++;
        n = buildName(e, r.label, '', r.dir.length) + ' (' + c + ')' + ext;
        k = (r.dir + '/' + n).toLowerCase();
      }
      used[k] = true;
      r.name = n;
      delete r.entry;
    });
    const order = { 'H': 0, 'M': 1, 'L': 2, '-': 3 };
    rows.sort(function (a, b) { return order[a.conf] - order[b.conf] || (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0); });
    return rows;
  }

  async function listJson(path, what, ctx) {
    const r = await spReq('GET', WEB + "/_api/web/GetFolderByServerRelativeUrl('" + odataStr(path) + "')/" + what + '?$select=Name', ctx);
    if (!r.ok) throw new Error('lecture ' + what + ' ' + r.status);
    const j = await r.json();
    return j.value || (j.d && j.d.results) || [];
  }

  async function scanOld(root, ctx, io) {
    const files = [];
    const stack = [root];
    let nd = 0;
    while (stack.length) {
      if (io.stopped()) break;
      const p = stack.pop();
      const fo = await listJson(p, 'Folders', ctx);
      const fi = await listJson(p, 'Files', ctx);
      fo.forEach(function (x) { if (x.Name !== 'Forms') stack.push(p + '/' + x.Name); });
      fi.forEach(function (x) {
        if (/^(~\$|\.)/.test(x.Name)) return;
        files.push({ path: p + '/' + x.Name, rel: (p + '/' + x.Name).slice(root.length + 1), name: x.Name });
      });
      nd++;
      if (nd % 10 === 0) io.say(nd + ' dossiers lus, ' + files.length + ' fichiers');
    }
    return files;
  }

  async function analyse(plan, newRoot, oldRoot, io) {
    const ctx = { cache: {}, dg: null, dgT: 0 };
    const rootKids = await children(oldRoot, ctx);
    if (!rootKids) throw new Error('ancienne arborescence introuvable : ' + oldRoot);
    const files = await scanOld(oldRoot, ctx, io);
    return buildRows(files, plan.entries, newRoot);
  }

  const CSV_HEAD = ['valider', 'confiance', 'ancien chemin', 'nouveau dossier', 'nouveau nom', 'promo', 'periode', 'matiere', 'type', 'remarque'];
  function toCsv(rows) {
    const q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    const lines = [CSV_HEAD.map(q).join(';')];
    rows.forEach(function (r) {
      lines.push([r.valider, r.conf, r.old, r.dir, r.name, r.promo, r.per, r.mat, r.type, r.note].map(q).join(';'));
    });
    return '﻿' + lines.join('\r\n') + '\r\n';
  }

  function parseCsv(text) {
    text = text.replace(/^﻿/, '');
    const first = text.split(/\r?\n/)[0] || '';
    const sep = first.indexOf(';') >= 0 ? ';' : ',';
    const rows = [];
    let row = [], cur = '', inq = false;
    for (let i = 0; i < text.length; i++) {
      const c = text.charAt(i);
      if (inq) {
        if (c === '"') { if (text.charAt(i + 1) === '"') { cur += '"'; i++; } else inq = false; } else cur += c;
      } else if (c === '"') inq = true;
      else if (c === sep) { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text.charAt(i + 1) === '\n') i++;
        row.push(cur); cur = '';
        if (row.length > 1 || row[0] !== '') rows.push(row);
        row = [];
      } else cur += c;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    if (!rows.length) return [];
    const h = rows[0].map(key);
    const ix = function (n) { return h.indexOf(key(n)); };
    const I = { v: ix('valider'), c: ix('confiance'), o: ix('ancien chemin'), d: ix('nouveau dossier'), n: ix('nouveau nom'), t: ix('type'), r: ix('remarque') };
    if (I.v < 0 || I.o < 0 || I.d < 0 || I.n < 0) throw new Error('colonnes valider, ancien chemin, nouveau dossier ou nouveau nom introuvables');
    return rows.slice(1).map(function (r) {
      return { valider: r[I.v] || '', conf: I.c >= 0 ? r[I.c] : '', old: r[I.o] || '', dir: r[I.d] || '', name: r[I.n] || '', type: I.t >= 0 ? r[I.t] : '', note: I.r >= 0 ? r[I.r] : '' };
    });
  }

  async function errText(r) {
    try {
      const t = await r.text();
      try {
        const j = JSON.parse(t);
        const m = (j.error && j.error.message) || (j['odata.error'] && j['odata.error'].message) || '';
        return String(m && m.value ? m.value : (m || t)).slice(0, 220);
      } catch (e) { return t.slice(0, 220); }
    } catch (e) { return ''; }
  }

  async function moveFile(src, dest, ctx) {
    const codes = [];
    const r = await spReq('POST', WEB + "/_api/web/GetFileByServerRelativeUrl('" + odataStr(src) + "')/moveto(newurl='" + odataStr(dest) + "',flags=0)", ctx);
    if (r.ok) return;
    codes.push(r.status);
    const why = await errText(r);
    if (r.status !== 404 && r.status !== 400) throw new Error('déplacement ' + r.status + ' (nom déjà pris ?) ' + why);
    const r2 = await spReq('POST', WEB + "/_api/web/GetFileByServerRelativeUrl('" + odataStr(src) + "')/MoveToUsingPath(newurl='" + odataStr(dest) + "',moveoperations=0)", ctx);
    if (r2.ok) return;
    codes.push(r2.status);
    // Variante avec chemins dans le corps de la requête (URL courte, chemins absolus)
    const o = location.origin;
    const body = JSON.stringify({
      srcPath: { __metadata: { type: 'SP.ResourcePath' }, DecodedUrl: o + src },
      destPath: { __metadata: { type: 'SP.ResourcePath' }, DecodedUrl: o + dest },
      options: { __metadata: { type: 'SP.MoveCopyOptions' }, KeepBoth: false, ResetAuthorAndCreatedOnCopy: false, ShouldBypassSharedLocks: false }
    });
    const r3 = await spReq('POST', WEB + '/_api/SP.MoveCopyUtil.MoveFileByPath(overwrite=@a1)?@a1=false', ctx, body);
    if (r3.ok) return;
    codes.push(r3.status);
    const why3 = await errText(r3);
    let srcInfo = '';
    try {
      const c = await spReq('GET', WEB + "/_api/web/GetFileByServerRelativeUrl('" + odataStr(src) + "')?$select=Name", ctx);
      srcInfo = c.ok ? 'source présente' : 'source INTROUVABLE (' + c.status + ')';
    } catch (e) {}
    throw new Error('déplacement ' + codes.join('/') + ' | ' + srcInfo + ' | ' + (why3 || why) + ' | URL ' + (WEB + src + dest).length + ' car.');
  }

  async function executeMoves(rows, io) {
    const ctx = { cache: {}, dg: null, dgT: 0, created: 0, present: 0 };
    const st = { moved: 0, skipped: 0, errors: 0 };
    let consec = 0;
    for (let i = 0; i < rows.length; i++) {
      if (io.stopped()) break;
      const r = rows[i];
      if (!/^(oui|o|ok|x|1)$/i.test(String(r.valider).trim())) { st.skipped++; continue; }
      if (!r.old || !r.dir || !r.name) { st.skipped++; io.log('Ligne sans destination, ignorée : ' + (r.old || '').split('/').pop()); continue; }
      try {
        // SharePoint renvoie une liste vide (et non 404) pour un dossier absent :
        // on vérifie donc l'existence via le listing du parent, sur 2 niveaux.
        const c2 = r.dir.lastIndexOf('/');
        const c1 = r.dir.lastIndexOf('/', c2 - 1);
        await ensure(r.dir.slice(0, c1), r.dir.slice(c1 + 1, c2), ctx);
        if (await ensure(r.dir.slice(0, c2), r.dir.slice(c2 + 1), ctx)) io.log('+ dossier créé : ' + r.dir.slice(c1 + 1));
        await moveFile(r.old, r.dir + '/' + r.name, ctx);
        st.moved++; consec = 0;
        io.log('Déplacé : ' + r.old.split('/').pop() + ' => ' + r.name);
      } catch (err) {
        if (String(err.message).indexOf('source INTROUVABLE (404)') >= 0) {
          st.skipped++;
          io.log(WARN + 'Source absente (déjà déplacé ?) : ' + r.old.split('/').pop());
          continue;
        }
        st.errors++; consec++;
        io.log(r.old.split('/').pop() + ' : ' + err.message, true);
        if (consec >= 3 && st.moved === 0) { io.log('Arrêt automatique : 3 erreurs de suite sans aucun déplacement réussi. Copie le log et envoie-le moi.', true); break; }
      }
    }
    return st;
  }
  // END-RANGER

  // Fenêtre de log commune
  const SID = 'rangement-evaluations';
  const MAXLOG = 5000;
  let logLines = [];
  let stopFlag = false;
  let busy = false;
  const state = { rows: null, moves: null };
  const store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const { root: ui, body } = GX.panel({ title: 'Rangement de l\'ancienne arborescence' });
  body.innerHTML =
    '<div class="gx-section" data-r="form">'
    + '<label class="gx-field">Nouvelle arborescence (racine)<input data-r="newroot" class="gx-code gx-full" type="text"></label>'
    + '<label class="gx-field">Ancienne arborescence (à ranger)<input data-r="oldroot" class="gx-code gx-full" type="text"></label>'
    + '<div class="gx-row"><button class="gx-btn" data-a="file">Choisir l\'Excel</button>'
    + '<span data-r="fname" class="gx-grow gx-ellipsis gx-hint">Aucun fichier</span></div>'
    + '<input data-r="input" type="file" accept=".xlsx,.xlsm" hidden>'
    + '<input data-r="csvin" type="file" accept=".csv" hidden>'
    + '</div>'
    + '<div class="gx-status" data-r="status">Prêt</div>'
    + '<div class="gx-log" data-r="log"></div>'
    + '<div class="gx-actions">'
    + '<button class="gx-btn" data-a="analyse">1. Analyser</button>'
    + '<button class="gx-btn" data-a="csv">2. Télécharger le plan</button>'
    + '<button class="gx-btn" data-a="import">3. Importer le plan</button>'
    + '<button class="gx-btn is-primary" data-a="move">Déplacer (OUI)</button>'
    + '<button class="gx-btn" data-a="stop">Stop</button>'
    + '<span class="gx-spacer"></span><button class="gx-btn is-ghost" data-a="copy">Copier le log</button><button class="gx-btn is-ghost" data-a="clear">Vider</button></div>';
  const logBox = ui.querySelector('[data-r="log"]');
  const statusEl = ui.querySelector('[data-r="status"]');
  const newEl = ui.querySelector('[data-r="newroot"]');
  const oldEl = ui.querySelector('[data-r="oldroot"]');
  const fnameEl = ui.querySelector('[data-r="fname"]');
  const inputEl = ui.querySelector('[data-r="input"]');
  const csvEl = ui.querySelector('[data-r="csvin"]');
  newEl.value = store.get('gesx_sp_root') || DEFAULT_ROOT;
  oldEl.value = store.get('gesx_sp_old') || (newEl.value + '/Ancienne arborescence');
  newEl.addEventListener('change', function () { store.set('gesx_sp_root', newEl.value.trim()); });
  oldEl.addEventListener('change', function () { store.set('gesx_sp_old', oldEl.value.trim()); });

  const say = function (m) { statusEl.textContent = m; };
  const log = function (m, isErr) {
    const t = new Date().toLocaleTimeString('fr-FR');
    const line = '[' + t + '] ' + (isErr ? 'ERREUR ' : '') + m;
    logLines.push(line);
    if (logLines.length > MAXLOG) logLines.shift();
    GX.logLine(logBox, line, isErr ? 'err' : (m.indexOf(WARN) >= 0 ? 'warn' : ''));
    while (logBox.childNodes.length > MAXLOG) logBox.removeChild(logBox.firstChild);
    (isErr ? console.error : console.log)('[GES ' + SID + ']', isErr ? m : 'ligne de log');
  };
  const io = { log: log, say: say, stopped: function () { return stopFlag; } };

  function loadFile(f) {
    const fr = new FileReader();
    fr.onload = function () {
      try {
        const wb = XLSX.read(fr.result, { type: 'array' });
        const sn = wb.SheetNames.filter(function (n) { return key(n) === key(SHEET); })[0];
        if (!sn) { log('Feuille « ' + SHEET + ' » introuvable dans ' + f.name, true); say('Feuille introuvable'); return; }
        state.rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, defval: '', raw: true });
        fnameEl.textContent = f.name;
        log('Fichier chargé : ' + f.name + ' (' + state.rows.length + ' lignes)');
        say('Fichier chargé');
      } catch (e) { log('Lecture de l\'Excel : ' + e.message, true); say('Échec de lecture'); }
    };
    fr.readAsArrayBuffer(f);
  }
  inputEl.addEventListener('change', function () { if (inputEl.files[0]) loadFile(inputEl.files[0]); });

  csvEl.addEventListener('change', function () {
    const f = csvEl.files[0];
    if (!f) return;
    const fr = new FileReader();
    fr.onload = function () {
      try {
        state.moves = parseCsv(String(fr.result));
        const oui = state.moves.filter(function (r) { return /^(oui|o|ok|x|1)$/i.test(String(r.valider).trim()); }).length;
        log('Plan importé : ' + state.moves.length + ' lignes dont ' + oui + ' à déplacer');
        say('Plan importé : ' + oui + ' à déplacer');
      } catch (e) { log('Lecture du plan : ' + e.message, true); say('Plan illisible'); }
      csvEl.value = '';
    };
    fr.readAsText(f, 'utf-8');
  });

  async function doAnalyse() {
    if (busy) { say('Déjà en cours'); return; }
    if (!state.rows) { say('Choisis d\'abord l\'Excel'); return; }
    const plan = buildPlan(state.rows);
    const nr = cleanPath(newEl.value);
    const orr = cleanPath(oldEl.value);
    newEl.value = nr;
    oldEl.value = orr;
    store.set('gesx_sp_root', nr);
    store.set('gesx_sp_old', orr);
    busy = true;
    stopFlag = false;
    log('Début de l\'analyse de ' + orr);
    say('Lecture de l\'ancienne arborescence...');
    try {
      state.moves = await analyse(plan, nr, orr, io);
    } catch (e) {
      busy = false;
      log('Analyse : ' + e.message, true);
      say('Erreur : ' + e.message);
      return;
    }
    busy = false;
    const cnt = { 'H': 0, 'M': 0, 'L': 0, '-': 0 };
    state.moves.forEach(function (r) {
      cnt[r.conf]++;
      const dest = r.dir ? r.dir.slice(nr.length + 1) + '/' + r.name : '(aucune)';
      const rel = r.old.slice(orr.length + 1);
      log((r.conf === 'H' ? '' : WARN) + '[' + r.conf + '] ' + rel + ' => ' + dest + (r.note ? ' (' + r.note + ')' : ''));
    });
    const recap = state.moves.length + ' fichiers\nSûrs (H) : ' + cnt.H + '\nMoyens (M) : ' + cnt.M + '\nFaibles (L) : ' + cnt.L + '\nSans correspondance : ' + cnt['-'];
    log('Analyse terminée : ' + recap.replace(/\n/g, ' | '));
    say(recap + '\nTélécharge le plan, corrige les OUI et NON, puis importe-le ou clique sur Déplacer.');
  }

  function doCsv() {
    if (!state.moves || !state.moves.length) { say('Rien à télécharger, analyse d\'abord'); return; }
    const blob = new Blob([toCsv(state.moves)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'plan-rangement-evaluations.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    log('Plan téléchargé (' + state.moves.length + ' lignes)');
  }

  async function doMove() {
    if (busy) { say('Déjà en cours'); return; }
    if (!state.moves || !state.moves.length) { say('Analyse ou importe un plan d\'abord'); return; }
    busy = true;
    stopFlag = false;
    log('Début du déplacement');
    say('Déplacement en cours...');
    let st;
    try { st = await executeMoves(state.moves, io); }
    catch (e) { busy = false; log('Arrêt sur erreur : ' + e.message, true); say('Erreur : ' + e.message); return; }
    busy = false;
    const recap = 'Déplacés : ' + st.moved + '\nIgnorés (NON) : ' + st.skipped + '\nErreurs : ' + st.errors + (stopFlag ? '\n(arrêté avant la fin)' : '');
    log('Terminé : ' + recap.replace(/\n/g, ' | '));
    say(recap);
  }

  ui.addEventListener('click', function (e) {
    const a = e.target.getAttribute && e.target.getAttribute('data-a');
    if (a === 'file') inputEl.click();
    if (a === 'analyse') doAnalyse();
    if (a === 'csv') doCsv();
    if (a === 'import') csvEl.click();
    if (a === 'move') doMove();
    if (a === 'stop') { stopFlag = true; say('Arrêt demandé...'); log('Arrêt demandé'); }
    if (a === 'copy') navigator.clipboard.writeText(logLines.join('\n')).then(function () { say('Log copié'); });
    if (a === 'clear') { logLines = []; logBox.textContent = ''; }
  });
})();
});

GXCore.start();
})();
