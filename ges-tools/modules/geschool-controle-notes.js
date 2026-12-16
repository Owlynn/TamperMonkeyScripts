// ==GXModule==
// @id      geschool-controle-notes
// @name    Contrôle des notes
// @group   Geschool
// @desc    CSV des notes de CC manquantes, avec reprise
// @match   https://geschool.reseau-ges.fr/application*
// ==/GXModule==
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