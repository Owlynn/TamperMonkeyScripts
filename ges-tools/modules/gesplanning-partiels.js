// ==GXModule==
// @id      gesplanning-partiels
// @name    Planifier les partiels
// @group   GESPlanning
// @desc    Crée les partiels depuis le CSV de Suivi Scolarité
// @match   https://planning.reseau-ges.fr/*
// @early
// ==/GXModule==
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
