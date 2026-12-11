// ==UserScript==
// @name         SharePoint - Arborescence des évaluations 2026-2027
// @namespace    https://github.com/Owlynn/TamperMonkeyScripts
// @version      1.0.0
// @description  Crée les dossiers d'évaluations (école, période, promo, matière, documents) dans SharePoint à partir de l'Excel de suivi
// @match        https://reseauges75.sharepoint.com/sites/GESEDUCTIVE/*
// @require      https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js
// @grant        none
// ==/UserScript==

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
  const B = 'padding:5px 8px;border:0;border-radius:6px;color:#fff;cursor:pointer;font:12px sans-serif;';
  const ui = document.createElement('div');
  ui.id = 'gesx-panel-' + SID;
  ui.style.cssText = 'position:fixed;bottom:16px;right:16px;width:380px;z-index:2147483647;background:#1e1b2e;color:#eee;'
    + 'font:12px/1.4 monospace;border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,.5);overflow:hidden';
  ui.innerHTML =
    '<div style="display:flex;align-items:center;gap:6px;padding:8px 10px;background:#6b4fbb;color:#fff;font:bold 13px sans-serif">'
    + '<span style="flex:1">Arborescence des évaluations</span>'
    + '<button data-a="min" style="all:unset;cursor:pointer;padding:0 6px">_</button></div>'
    + '<div data-r="body">'
    + '<div data-r="form" style="padding:6px 10px;background:#2b2742;font:12px sans-serif">'
    + '<div style="margin-bottom:4px">Dossier racine</div>'
    + '<input data-r="root" type="text" style="width:100%;box-sizing:border-box;color:#000;font:11px monospace">'
    + '<div style="margin-top:6px;display:flex;align-items:center;gap:6px">'
    + '<button data-a="file" style="' + B + 'background:#6b4fbb">Choisir l\'Excel</button>'
    + '<span data-r="fname" style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Aucun fichier</span></div>'
    + '<input data-r="input" type="file" accept=".xlsx,.xlsm" style="display:none"></div>'
    + '<div data-r="status" style="padding:6px 10px;background:#2b2742;font-weight:bold;white-space:pre-wrap;user-select:text;max-height:90px;overflow:auto">Prêt</div>'
    + '<div data-r="log" style="height:180px;overflow:auto;padding:6px 10px;white-space:pre-wrap;user-select:text"></div>'
    + '<div style="display:flex;flex-wrap:wrap;gap:6px;padding:8px 10px;background:#2b2742">'
    + '<button data-a="preview" style="' + B + 'background:#6b4fbb">Aperçu</button>'
    + '<button data-a="create" style="' + B + 'background:#6b4fbb">Créer</button>'
    + '<button data-a="stop" style="' + B + 'background:#444">Stop</button>'
    + '<button data-a="copy" style="' + B + 'background:#444">Copier le log</button>'
    + '<button data-a="clear" style="' + B + 'background:#444">Vider</button></div></div>';
  document.body.appendChild(ui);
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
    const d = document.createElement('div');
    d.textContent = line;
    if (isErr) d.style.color = '#ff6b6b';
    else if (m.indexOf(WARN) >= 0) d.style.color = '#ffa94d';
    logBox.appendChild(d);
    while (logBox.childNodes.length > MAXLOG) logBox.removeChild(logBox.firstChild);
    logBox.scrollTop = logBox.scrollHeight;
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
    const root = cleanPath(rootEl.value);
    rootEl.value = root;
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
    if (a === 'min') {
      const b = ui.querySelector('[data-r="body"]');
      b.style.display = b.style.display === 'none' ? '' : 'none';
    }
  });
})();
