// ==UserScript==
// @name         Geschool controle des notes
// @match        https://geschool.reseau-ges.fr/application*
// @grant        none
// ==/UserScript==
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

  const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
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
  const B = 'padding:5px 8px;border:0;border-radius:6px;color:#fff;cursor:pointer;font:12px sans-serif;';
  const ui = document.createElement('div');
  ui.id = 'gesx-panel-' + SID;
  ui.style.cssText = 'position:fixed;bottom:16px;right:16px;width:380px;z-index:2147483647;background:#1e1b2e;color:#eee;'
    + 'font:12px/1.4 monospace;border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,.5);overflow:hidden';
  ui.innerHTML =
    '<div style="display:flex;align-items:center;gap:6px;padding:8px 10px;background:#6b4fbb;color:#fff;font:bold 13px sans-serif">'
    + '<span style="flex:1">Contrôle des notes</span>'
    + '<button data-a="min" style="all:unset;cursor:pointer;padding:0 6px">_</button></div>'
    + '<div data-r="body">'
    + '<div data-r="form" style="padding:6px 10px;background:#2b2742;font:12px sans-serif">'
    + 'Année <input class="an" type="text" size="9" style="color:#000" value="' + defAnnee + '"> '
    + 'Semestre <select style="color:#000"><option value="1">1</option><option value="2">2</option></select><br>'
    + 'Promotion contient <input class="fp" type="text" size="10" style="color:#000" placeholder="(toutes)"><br>'
    + 'Classe contient <input class="fc" type="text" size="10" style="color:#000" placeholder="(toutes)">'
    + '<div class="ec" style="margin-top:4px"></div></div>'
    + '<div data-r="status" style="padding:6px 10px;background:#2b2742;font-weight:bold;white-space:pre-wrap;user-select:text;max-height:90px;overflow:auto">Prêt</div>'
    + '<div data-r="log" style="height:180px;overflow:auto;padding:6px 10px;white-space:pre-wrap;user-select:text"></div>'
    + '<div style="display:flex;flex-wrap:wrap;gap:6px;padding:8px 10px;background:#2b2742">'
    + '<button data-a="run" style="' + B + 'background:#6b4fbb">Lancer / reprendre</button>'
    + '<button data-a="stop" style="' + B + 'background:#444">Stop</button>'
    + '<button data-a="reset" style="' + B + 'background:#444">Recommencer</button>'
    + '<button data-a="csv" style="' + B + 'background:#444">Télécharger CSV</button>'
    + '<button data-a="copy" style="' + B + 'background:#444">Copier le log</button>'
    + '<button data-a="clear" style="' + B + 'background:#444">Vider</button></div></div>';
  document.body.appendChild(ui);
  const inAn = ui.querySelector('.an'), selSem = ui.querySelector('select');
  const inPromo = ui.querySelector('.fp'), inClasse = ui.querySelector('.fc');
  const boxEc = ui.querySelector('.ec');
  const logBox = ui.querySelector('[data-r="log"]'), statusEl = ui.querySelector('[data-r="status"]');
  logBox.textContent = logLines.join('\n');
  logBox.scrollTop = logBox.scrollHeight;
  const say = m => { statusEl.textContent = m; };
  const log = (m, isErr) => {
    const t = new Date().toLocaleTimeString('fr-FR');
    logLines.push('[' + t + '] ' + (isErr ? 'ERREUR ' : '') + m);
    if (logLines.length > 300) logLines.shift();
    ss.set('gesx_log_' + SID, JSON.stringify(logLines));
    logBox.textContent = logLines.join('\n');
    logBox.scrollTop = logBox.scrollHeight;
    (isErr ? console.error : console.log)('[GES notes]', m);
  };
  ECOLES.forEach(e => {
    const l = document.createElement('label');
    l.style.display = 'block';
    l.innerHTML = '<input type="checkbox" checked> ' + e[0];
    boxEc.appendChild(l);
  });
  const checks = () => [...boxEc.querySelectorAll('input')];

  let busy = false, stopFlag = false;
  const HEAD = ['École', 'Promotion', 'Classe', 'Matière', 'Nb étudiants', 'Nb colonnes CC', 'Détail notes saisies',
    'CC sans note', 'Statut'];
  const SKEY = 'gesx_state_' + SID;
  let state = null;
  const loadState = () => { try { return JSON.parse(ss.get(SKEY) || 'null'); } catch (e) { return null; } };
  const saveState = () => { if (state) ss.set(SKEY, JSON.stringify(state)); };
  const dataAll = () => state ? Object.keys(state.res).reduce((a, k) => a.concat(state.res[k]), []) : [];
  const nbDone = st => Object.keys(st.done).filter(k => k.indexOf('C|') === 0).length;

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
    const cell = id && row.querySelector('.x-grid3-td-' + id);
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
      return c && c.textContent.replace(/ /g, '').trim() !== '';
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

  async function collectClasse(ecole, promo, cls, sem, annee) {
    const out = [];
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
    let pb = 0;
    for (let k = 0; k < names.length; k++) {
      if (stopFlag) break;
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
        out.push([ecole, promo, cls, names[k], r.n, r.cc.length, detail, vides, s]);
      } catch (err) {
        pb++;
        out.push([ecole, promo, cls, names[k], '', '', '', '', 'ERREUR : ' + err.message]);
        log(cls + ' / ' + names[k] + ' : ' + err.message, true);
        console.log('Geschool notes, erreur', ecole, promo, cls, names[k], err);
      }
    }
    log(ecole + ' / ' + promo + ' / ' + cls + ' : ' + names.length + ' matières, ' + pb + ' à signaler');
    return { mat: names.length, pb: pb, out: out, complete: !stopFlag };
  }

  const esc = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  function downloadCsv(annee, sem) {
    const data = dataAll();
    if (!data.length) { say('Rien à télécharger pour le moment.'); return; }
    const csv = '﻿' + [HEAD].concat(data).map(r => r.map(esc).join(';')).join('\r\n');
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
    const old = loadState();
    if (old && JSON.stringify(old.params) === JSON.stringify(params)) {
      state = old;
      log('Reprise : ' + nbDone(state) + ' classe(s) déjà faite(s)');
    } else {
      if (old) log('Paramètres différents de la sauvegarde : nouveau départ');
      state = { params: params, done: {}, res: {}, running: true, tries: 0 };
    }
    state.running = true;
    if (!auto) state.tries = 0;
    saveState();
    busy = true; stopFlag = false;
    log('Début : ' + annee + ', semestre ' + sem + ', ' + todo.length + ' école(s)');
    const res = [];
    for (const e of todo) {
      if (stopFlag) { res.push(e[0] + ' : non traitée (arrêt)'); continue; }
      if (state.done['S|' + e[0]]) { res.push(e[0] + ' : déjà traitée (sauvegarde)'); continue; }
      let nbCl = 0, nbMat = 0, nbPb = 0, nbErr = 0;
      try {
        say(e[0] + ' : lecture des promotions...');
        await selectIn(topCombo('Année Scolaire'), annee, 'Année Scolaire');
        await selectIn(topCombo('Ecole'), e[0], 'Ecole');
        await sleep(1500);
        let promos = await listOptions(topCombo('Promotion'), 'Promotion');
        if (!promos.length) throw new Error('liste des promotions vide');
        if (fp) promos = promos.filter(p => flat(p).includes(fp));
        log(e[0] + ' : ' + promos.length + ' promotion(s)');
        for (const promo of promos) {
          if (stopFlag) break;
          const pk = 'P|' + e[0] + '|' + promo;
          if (state.done[pk]) { log(promo + ' : déjà faite (sauvegarde)'); continue; }
          try {
            say(e[0] + ' / ' + promo + ' : lecture des classes...');
            await setFilters(e[0], promo, sem, annee);
            await sleep(700);
            let classes = await listOptions(topCombo('Classe / Groupe'), 'Classe / Groupe');
            if (fc) classes = classes.filter(c => flat(c).includes(fc));
            log(promo + ' : ' + classes.length + ' classe(s)');
            if (!classes.length) {
              state.res['E|' + e[0] + '|' + promo] = [[e[0], promo, '', '', '', '', '', '', 'Aucune classe']];
              state.done[pk] = 1;
              saveState();
              continue;
            }
            let allOk = true;
            for (const cls of classes) {
              if (stopFlag) { allOk = false; break; }
              const ck = 'C|' + e[0] + '|' + promo + '|' + cls;
              if (state.done[ck]) { continue; }
              try {
                const s2 = await collectClasse(e[0], promo, cls, sem, annee);
                state.res[ck] = s2.out;
                if (s2.complete) { state.done[ck] = 1; state.tries = 0; } else { allOk = false; }
                saveState();
                nbCl++; nbMat += s2.mat; nbPb += s2.pb;
              } catch (err) {
                allOk = false;
                nbErr++;
                state.res[ck] = [[e[0], promo, cls, '', '', '', '', '', 'ERREUR classe : ' + err.message]];
                saveState();
                log(promo + ' / ' + cls + ' : ' + err.message, true);
                console.log('Geschool notes, erreur classe', e[0], promo, cls, err);
              }
            }
            if (allOk) { state.done[pk] = 1; saveState(); }
          } catch (err) {
            nbErr++;
            state.res['E|' + e[0] + '|' + promo] = [[e[0], promo, '', '', '', '', '', '', 'ERREUR promotion : ' + err.message]];
            saveState();
            log(e[0] + ' / ' + promo + ' : ' + err.message, true);
            console.log('Geschool notes, erreur promotion', e[0], promo, err);
          }
        }
        if (!stopFlag && promos.every(p => state.done['P|' + e[0] + '|' + p])) { state.done['S|' + e[0]] = 1; saveState(); }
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
      if (busy) { say('Arrête d\'abord (Stop), puis Recommencer.'); return; }
      state = null; ss.set(SKEY, '');
      log('Sauvegarde effacée : le prochain lancement repart du début');
      say('Sauvegarde effacée.');
    }
    if (a === 'stop') { stopFlag = true; say('Arrêt demandé, le CSV partiel sera généré...'); log('Arrêt demandé'); }
    if (a === 'csv') downloadCsv(inAn.value.trim(), selSem.value);
    if (a === 'copy') navigator.clipboard.writeText(logLines.join('\n')).then(() => say('Log copié'));
    if (a === 'clear') { logLines = []; ss.set('gesx_log_' + SID, '[]'); logBox.textContent = ''; }
    if (a === 'min') {
      const b = ui.querySelector('[data-r="body"]');
      b.style.display = b.style.display === 'none' ? '' : 'none';
    }
  });
  // Reprise automatique apres rechargement de la page ou reconnexion
  const st0 = loadState();
  if (st0) {
    log('Sauvegarde trouvée : ' + nbDone(st0) + ' classe(s) faite(s)' + (st0.running ? ' (traitement interrompu)' : ''));
    if (st0.running && (st0.tries || 0) < 5) {
      inAn.value = st0.params.annee; selSem.value = st0.params.sem;
      inPromo.value = st0.params.fp; inClasse.value = st0.params.fc;
      checks().forEach((c, i) => { c.checked = st0.params.ecoles.indexOf(ECOLES[i][0]) >= 0; });
      st0.tries = (st0.tries || 0) + 1;
      ss.set(SKEY, JSON.stringify(st0));
      log('Reprise automatique (essai ' + st0.tries + '/5), attente de la barre du haut...');
      (async () => {
        const ok = await waitFor(() => topCombo('Année Scolaire'), 300000);
        if (!ok) { log('Barre du haut introuvable : reconnecte-toi puis clique sur Lancer / reprendre', true); return; }
        await sleep(3000);
        run(true);
      })();
    }
  }
})();
