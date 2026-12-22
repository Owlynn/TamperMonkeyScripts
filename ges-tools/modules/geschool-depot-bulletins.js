// ==GXModule==
// @id      geschool-depot-bulletins
// @name    Dépôt des bulletins
// @group   Geschool
// @desc    Dépose chaque PDF d'un dossier dans les Documents (Scolarité) de l'étudiant
// @match   https://geschool.reseau-ges.fr/application*
// ==/GXModule==
(function () {
  'use strict';

  const TOP_CAPS = ['Année Scolaire', 'Ecole', 'Promotion', 'Semestre', 'Session',
    'Option / Filière', 'Classe / Groupe', 'Spécialisation'];

  const ECOLES = ['ESGI-TOULOUSE', 'EFAB-TOULOUSE', 'ENGDE TOULOUSE', 'ISA-TOULOUSE',
    'MAESTRIS-BTS-TOULOUSE', 'PPA-SPORT-TOULOUSE', 'PPA-TOULOUSE'];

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

  // Résultats de la recherche étudiant : liste déroulante du champ (aria-owns) ou éléments .search-item
  const getItems = () => {
    const si = mainSearch && mainSearch.isConnected ? mainSearch : null;
    let els = [...document.querySelectorAll('.search-item')].filter(visible);
    if (!els.length && si) {
      const l = document.getElementById(si.getAttribute('aria-owns') || '');
      if (l && visible(l)) els = [...l.querySelectorAll('.search-item, [class*="combo-list-item"], [role="option"]')].filter(visible);
    }
    if (!els.length) els = [...document.querySelectorAll('.x-combo-list-item, [role="option"]')].filter(e => visible(e) && !ui.contains(e));
    return els.map(el => {
      const c = [...el.querySelectorAll('td')].map(td => td.textContent.trim());
      const text = el.textContent.replace(/\s+/g, ' ').trim();
      const m = text.match(/N°\s*(\d+)/);
      return { el: el, num: m ? m[1] : (c[0] || '').replace(/\D/g, ''), name: c[1] || text, text: text, classe: c[5] || '' };
    });
  };
  // Barre de recherche étudiant de la page principale : jamais un champ d'une fenêtre (filtres de Documents…)
  let mainSearch = null;
  const searchBox = () => {
    if (mainSearch && mainSearch.isConnected && visible(mainSearch)) return mainSearch;
    const excl = topInputs();
    const all = [...document.querySelectorAll('input.x-form-text:not([readonly])')]
      .filter(i => visible(i) && !excl.includes(i))
      .sort((a, b) => b.offsetWidth - a.offsetWidth);
    // La recherche étudiant de l'Accueil est un champ sans étiquette (x-hide-label) ;
    // jamais un champ de barre d'outils (filtre de Documents) ni d'une fenêtre.
    const ok = all.filter(i => !i.closest('.x-window') && !i.closest('.x-toolbar'));
    const found = ok.find(i => i.closest('.x-form-item.x-hide-label')) || ok[0] || null;
    if (found) mainSearch = found;
    return found;
  };
  const typeIn = (si, v) => {
    si.focus(); si.value = v;
    si.dispatchEvent(new Event('input', { bubbles: true }));
    ['keydown', 'keypress', 'keyup'].forEach(t =>
      si.dispatchEvent(new KeyboardEvent(t, { bubbles: true, key: 'a', keyCode: 65 })));
  };
  // Frappe « réelle », lettre par lettre (keyCode renseigné), pour que la liste déroulante s'ouvre
  const key = (el, type, ch) => {
    const code = ch.toUpperCase().charCodeAt(0);
    const ev = new KeyboardEvent(type, { bubbles: true, cancelable: true, key: ch });
    const kc = type === 'keypress' ? ch.charCodeAt(0) : code;
    ['keyCode', 'which'].forEach(k => Object.defineProperty(ev, k, { get: () => kc }));
    Object.defineProperty(ev, 'charCode', { get: () => (type === 'keypress' ? ch.charCodeAt(0) : 0) });
    el.dispatchEvent(ev);
  };
  async function typeReal(si, text) {
    si.focus();
    for (const ch of text) {
      key(si, 'keydown', ch);
      key(si, 'keypress', ch);
      si.value += ch;
      si.dispatchEvent(new Event('input', { bubbles: true }));
      key(si, 'keyup', ch);
      await sleep(60);
    }
  }
  const hasFam = (item, w) => (' ' + flat(item.text) + ' ').includes(' ' + flat(w.fam) + ' ');
  // Petit bouton-icône posé à côté de la barre de recherche (celui qu'on clique à la main avant de chercher)
  // Icônes proches du champ, de la plus proche à la plus éloignée
  const searchIconBtns = si => {
    const box = si.closest('.x-column-inner') || si.closest('.x-column-layout-ct');
    if (!box) return [];
    const r = si.getBoundingClientRect();
    const d = b => { const q = b.getBoundingClientRect(); return Math.abs(q.left + q.width / 2 - (r.left + r.width / 2)) + Math.abs(q.top - r.top) * 3; };
    return [...box.querySelectorAll('.x-icon-btn')].filter(visible).sort((a, b) => d(a) - d(b));
  };
  let goodIcon = null;
  // Clique l'icône qui vide la recherche (celle qu'on clique à la main) ; la retient une fois trouvée
  async function clearSearch(si) {
    if (goodIcon && goodIcon.isConnected && visible(goodIcon)) {
      fire(goodIcon, CLICK, true);
      await waitFor(() => !si.value, 1500);
      if (!si.value) return true;
    }
    for (const b of searchIconBtns(si).slice(0, 2)) {
      fire(b, CLICK, true);
      if (await waitFor(() => !si.value && !si.readOnly, 1500)) { goodIcon = b; return true; }
    }
    return !si.value;
  }
  async function search(w, ms) {
    const same = () => getItems().filter(i => hasFam(i, w));
    for (let k = 0; k < 3; k++) {
      const si = await waitFor(searchBox, 4000);
      if (!si) throw new Error('champ de recherche introuvable');
      // comme à la main : d'abord l'icône qui vide la recherche, ENSUITE le nom, tapé lettre par lettre
      if (si.value && !await clearSearch(si)) log('L\'icône n\'a pas vidé la recherche (« ' + si.value + ' »)', 'warn');
      else if (!si.value && k > 0) await clearSearch(si);
      fire(si, ['mousedown', 'mouseup', 'click'], true);
      await sleep(300);
      if (si.value) si.value = '';
      await typeReal(si, w.fam);
      if (await waitFor(() => same().length, k ? 6000 : ms)) return same();
    }
    return null;
  }
  // Choisit la bonne fiche parmi les résultats ; refuse plutôt que de risquer la mauvaise.
  function choose(items, w) {
    const full = [flat(w.fam + ' ' + w.pre), flat(w.pre + ' ' + w.fam)];
    const exact = w.pre ? items.filter(i => full.some(f => (' ' + flat(i.text) + ' ').includes(' ' + f + ' '))) : [];
    if (exact.length === 1) return { it: exact[0], warn: '' };
    if (exact.length > 1) throw new Error(exact.length + ' homonymes exacts, à déposer à la main');
    if (items.length === 1) {
      const first = norm(w.pre).split(' ')[0];
      if (!w.pre) return { it: items[0], warn: ' (prénom non vérifié)' };
      if (first && norm(items[0].text).includes(first)) return { it: items[0], warn: ' (prénom un peu différent : ' + items[0].name + ')' };
      throw new Error('seul résultat « ' + items[0].name + ' » : prénom différent, à vérifier à la main');
    }
    throw new Error(items.length + ' étudiants « ' + w.fam + ' » : ' + items.map(i => i.name).join(', '));
  }

  async function openStudent(w) {
    clearSession();
    const ecole = $('ecole').value;
    say('Sélection ' + ecole + '...');
    await selectIn(topCombo('Ecole'), ecole, 'Ecole');
    await selectSemestre($('sem').value);
    say('Recherche de ' + w.fam + '...');
    const m = await search(w, 10000);
    if (!m) {
      const seen = getItems().map(i => i.text).slice(0, 5);
      throw new Error('étudiant introuvable dans ' + ecole + (seen.length ? ' (résultats vus : ' + seen.join(' | ') + ')' : ' (aucun résultat affiché)'));
    }
    const { it, warn } = choose(m, w);
    const who = (w.fam + ' ' + w.pre).trim();
    // la fiche est ouverte quand l'onglet « Etudiant : NOM … » apparaît (ou la tuile Documents)
    const opened = () => studentTabs().some(li => flat(li.textContent).includes(flat(w.fam))) || findDocsTile();
    fire(it.el, CLICK, true);
    if (!await waitFor(opened, 6000)) {
      const inner = it.el.querySelector('td, div, span') || it.el;
      fire(inner, ['mousedown', 'mouseup', 'click', 'dblclick'], true);
      if (!await waitFor(opened, 6000)) throw new Error('clic sur « ' + it.text.slice(0, 60) + ' » sans effet : fiche non ouverte');
    }
    await sleep(800);
    return { name: who, warn };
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
  // Onglet principal « Etudiant : NOM Prénom » (à côté d'« Accueil ») : on le ferme avec sa croix,
  // ce qui ramène à l'Accueil et à la barre de recherche étudiant.
  const studentTabs = () => [...document.querySelectorAll('li')]
    .filter(li => visible(li) && /^etudiant\s*:/.test(norm(li.textContent)));
  async function closeStudentTabs() {
    for (let k = 0; k < 8; k++) {
      const li = studentTabs().pop();
      if (!li) return true;
      const x = li.querySelector('.x-tab-strip-close') || [...li.querySelectorAll('a')].find(a => !a.textContent.trim());
      if (!x) return false;
      fire(x, CLICK, true);
      if (!await waitFor(() => !li.isConnected || !visible(li), 3000)) return false;
      await sleep(400);
    }
    return !studentTabs().length;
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
    if (!await closeStudentTabs()) log('L\'onglet « Etudiant : … » n\'a pas pu être fermé automatiquement', 'warn');
    mainSearch = null;
    await waitFor(searchBox, 4000);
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
