// ==UserScript==
// @name         SharePoint - Rangement de l'ancienne arborescence des évaluations
// @namespace    https://github.com/Owlynn/TamperMonkeyScripts
// @version      1.0.0
// @description  Rapproche les anciens fichiers d'évaluations de la nouvelle arborescence, propose un plan à valider, puis déplace et renomme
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
  const B = 'padding:5px 8px;border:0;border-radius:6px;color:#fff;cursor:pointer;font:12px sans-serif;';
  const IN = 'width:100%;box-sizing:border-box;color:#000;font:11px monospace;margin-bottom:4px';
  const ui = document.createElement('div');
  ui.id = 'gesx-panel-' + SID;
  ui.style.cssText = 'position:fixed;bottom:16px;right:16px;width:380px;z-index:2147483647;background:#1e1b2e;color:#eee;'
    + 'font:12px/1.4 monospace;border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,.5);overflow:hidden';
  ui.innerHTML =
    '<div style="display:flex;align-items:center;gap:6px;padding:8px 10px;background:#6b4fbb;color:#fff;font:bold 13px sans-serif">'
    + '<span style="flex:1">Rangement de l\'ancienne arborescence</span>'
    + '<button data-a="min" style="all:unset;cursor:pointer;padding:0 6px">_</button></div>'
    + '<div data-r="body">'
    + '<div style="padding:6px 10px;background:#2b2742;font:12px sans-serif">'
    + '<div>Nouvelle arborescence (racine)</div><input data-r="newroot" type="text" style="' + IN + '">'
    + '<div>Ancienne arborescence (à ranger)</div><input data-r="oldroot" type="text" style="' + IN + '">'
    + '<div style="margin-top:4px;display:flex;align-items:center;gap:6px">'
    + '<button data-a="file" style="' + B + 'background:#6b4fbb">Choisir l\'Excel</button>'
    + '<span data-r="fname" style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Aucun fichier</span></div>'
    + '<input data-r="input" type="file" accept=".xlsx,.xlsm" style="display:none">'
    + '<input data-r="csvin" type="file" accept=".csv" style="display:none"></div>'
    + '<div data-r="status" style="padding:6px 10px;background:#2b2742;font-weight:bold;white-space:pre-wrap;user-select:text;max-height:90px;overflow:auto">Prêt</div>'
    + '<div data-r="log" style="height:180px;overflow:auto;padding:6px 10px;white-space:pre-wrap;user-select:text"></div>'
    + '<div style="display:flex;flex-wrap:wrap;gap:6px;padding:8px 10px;background:#2b2742">'
    + '<button data-a="analyse" style="' + B + 'background:#6b4fbb">Analyser</button>'
    + '<button data-a="csv" style="' + B + 'background:#6b4fbb">Télécharger le plan</button>'
    + '<button data-a="import" style="' + B + 'background:#6b4fbb">Importer le plan</button>'
    + '<button data-a="move" style="' + B + 'background:#6b4fbb">Déplacer (OUI)</button>'
    + '<button data-a="stop" style="' + B + 'background:#444">Stop</button>'
    + '<button data-a="copy" style="' + B + 'background:#444">Copier le log</button>'
    + '<button data-a="clear" style="' + B + 'background:#444">Vider</button></div></div>';
  document.body.appendChild(ui);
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
    const d = document.createElement('div');
    d.textContent = line;
    if (isErr) d.style.color = '#ff6b6b';
    else if (m.indexOf(WARN) >= 0) d.style.color = '#ffa94d';
    logBox.appendChild(d);
    while (logBox.childNodes.length > MAXLOG) logBox.removeChild(logBox.firstChild);
    logBox.scrollTop = logBox.scrollHeight;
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
    if (a === 'min') {
      const b = ui.querySelector('[data-r="body"]');
      b.style.display = b.style.display === 'none' ? '' : 'none';
    }
  });
})();
