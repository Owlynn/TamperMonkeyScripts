// ==UserScript==
// @name         SharePoint - Déplacer les fichiers restants vers « A ranger »
// @namespace    https://github.com/Owlynn/TamperMonkeyScripts
// @version      1.0.0
// @description  Déplace tous les fichiers restants de l'ancienne arborescence des évaluations dans un seul dossier « A ranger » à la racine, sans rien écraser
// @match        https://reseauges75.sharepoint.com/sites/GESEDUCTIVE/*
// @grant        none
// ==/UserScript==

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
  const B = 'padding:5px 8px;border:0;border-radius:6px;color:#fff;cursor:pointer;font:12px sans-serif;';
  const IN = 'width:100%;box-sizing:border-box;color:#000;font:11px monospace;margin-bottom:4px';
  const ui = document.createElement('div');
  ui.id = 'gesx-panel-' + SID;
  ui.style.cssText = 'position:fixed;bottom:16px;right:16px;width:380px;z-index:2147483647;background:#1e1b2e;color:#eee;'
    + 'font:12px/1.4 monospace;border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,.5);overflow:hidden';
  ui.innerHTML =
    '<div style="display:flex;align-items:center;gap:6px;padding:8px 10px;background:#6b4fbb;color:#fff;font:bold 13px sans-serif">'
    + '<span style="flex:1">Déplacer les restes vers « A ranger »</span>'
    + '<button data-a="min" style="all:unset;cursor:pointer;padding:0 6px">_</button></div>'
    + '<div data-r="body">'
    + '<div style="padding:6px 10px;background:#2b2742;font:12px sans-serif">'
    + '<div>Ancienne arborescence (source)</div><input data-r="oldroot" type="text" style="' + IN + '">'
    + '<div>Dossier de destination</div><input data-r="dest" type="text" style="' + IN + '"></div>'
    + '<div data-r="status" style="padding:6px 10px;background:#2b2742;font-weight:bold;white-space:pre-wrap;user-select:text;max-height:90px;overflow:auto">Prêt</div>'
    + '<div data-r="log" style="height:180px;overflow:auto;padding:6px 10px;white-space:pre-wrap;user-select:text"></div>'
    + '<div style="display:flex;flex-wrap:wrap;gap:6px;padding:8px 10px;background:#2b2742">'
    + '<button data-a="list" style="' + B + 'background:#6b4fbb">Lister</button>'
    + '<button data-a="move" style="' + B + 'background:#6b4fbb">Tout déplacer</button>'
    + '<button data-a="stop" style="' + B + 'background:#444">Stop</button>'
    + '<button data-a="copy" style="' + B + 'background:#444">Copier le log</button>'
    + '<button data-a="clear" style="' + B + 'background:#444">Vider</button></div></div>';
  document.body.appendChild(ui);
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
    if (a === 'min') {
      const b = ui.querySelector('[data-r="body"]');
      b.style.display = b.style.display === 'none' ? '' : 'none';
    }
  });
})();
