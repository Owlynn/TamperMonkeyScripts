// ==GXModule==
// @id      gesplanning-export-groupes
// @name    Export des groupes
// @group   GESPlanning
// @desc    Toutes les écoles, tous les groupes, en CSV
// @match   https://planning.reseau-ges.fr/*
// ==/GXModule==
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