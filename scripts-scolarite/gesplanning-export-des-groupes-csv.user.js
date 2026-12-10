// ==UserScript==
// @name         GESPlanning - Export des groupes en CSV
// @namespace    jay.gesplanning
// @version      1.1
// @description  Coche toutes les écoles, déplie tous les groupes et exporte la liste en CSV, avec fenêtre de suivi
// @match        https://planning.reseau-ges.fr/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const SEP = ';';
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

  function buildPanel() {
    panel = document.createElement('div');
    panel.id = 'gesx-panel';
    panel.style.cssText =
      'position:fixed;bottom:16px;right:16px;width:380px;z-index:2147483647;background:#1e1b2e;color:#eee;' +
      'font:12px/1.4 monospace;border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,.5);overflow:hidden';
    panel.innerHTML =
      '<div style="display:flex;align-items:center;gap:6px;padding:8px 10px;background:#6b4fbb;color:#fff;font:bold 13px sans-serif">' +
      '<span style="flex:1">Export groupes GES</span>' +
      '<button data-a="min" style="all:unset;cursor:pointer;padding:0 6px">_</button></div>' +
      '<div data-r="body"><div data-r="status" style="padding:6px 10px;background:#2b2742;font-weight:bold">Prêt</div>' +
      '<div data-r="log" style="height:180px;overflow:auto;padding:6px 10px;white-space:pre-wrap"></div>' +
      '<div style="display:flex;gap:6px;padding:8px 10px;background:#2b2742">' +
      '<button data-a="run" style="flex:1;padding:6px;border:0;border-radius:6px;background:#6b4fbb;color:#fff;cursor:pointer">Lancer</button>' +
      '<button data-a="copy" style="padding:6px;border:0;border-radius:6px;background:#444;color:#fff;cursor:pointer">Copier le log</button>' +
      '<button data-a="clear" style="padding:6px;border:0;border-radius:6px;background:#444;color:#fff;cursor:pointer">Vider</button></div></div>';
    logBox = panel.querySelector('[data-r="log"]');
    statusEl = panel.querySelector('[data-r="status"]');
    runBtn = panel.querySelector('[data-a="run"]');
    panel.addEventListener('click', (e) => {
      const a = e.target.getAttribute && e.target.getAttribute('data-a');
      if (a === 'run') { ss.set(KEY_TRIES, '0'); run(); }
      if (a === 'copy') navigator.clipboard.writeText(logLines.join('\n')).then(() => setStatus('Log copié'));
      if (a === 'clear') { logLines = []; ss.set(KEY_LOG, '[]'); logBox.textContent = ''; }
      if (a === 'min') {
        const b = panel.querySelector('[data-r="body"]');
        b.style.display = b.style.display === 'none' ? '' : 'none';
      }
    });
    logBox.textContent = logLines.join('\n');
    logBox.scrollTop = logBox.scrollHeight;
    document.documentElement.appendChild(panel);
  }

  function ensurePanel() {
    if (!panel || !document.documentElement.contains(panel)) buildPanel();
  }
  new MutationObserver(ensurePanel).observe(document.documentElement, { childList: true, subtree: true });

  function log(msg, isErr) {
    const t = new Date().toLocaleTimeString('fr-FR');
    const line = '[' + t + '] ' + (isErr ? 'ERREUR ' : '') + msg;
    logLines.push(line);
    if (logLines.length > 300) logLines.shift();
    ss.set(KEY_LOG, JSON.stringify(logLines));
    ensurePanel();
    logBox.textContent = logLines.join('\n');
    logBox.scrollTop = logBox.scrollHeight;
    (isErr ? console.error : console.log)('[GES export]', msg);
  }
  function setStatus(s) { ensurePanel(); statusEl.textContent = s; }

  window.addEventListener('error', (e) => log('JS : ' + e.message, true));
  window.addEventListener('unhandledrejection', (e) => log('Promesse rejetée : ' + (e.reason && e.reason.message || e.reason), true));
  window.addEventListener('beforeunload', () => {
    if (ss.get(KEY_RUN)) {
      logLines.push('[' + new Date().toLocaleTimeString('fr-FR') + '] La page se recharge...');
      ss.set(KEY_LOG, JSON.stringify(logLines));
    }
  });

  // ---------- Étapes ----------
  async function checkAllSchools() {
    let clicked = 0;
    for (let i = 0; i < 60; i++) {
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

  async function expandAll() {
    for (let pass = 1; pass <= 15; pass++) {
      const t = [...document.querySelectorAll(ROW_SEL + ' a.ui-treetable-toggler')].filter(
        (a) => a.style.visibility !== 'hidden' && a.querySelector('i.fa-chevron-circle-right')
      );
      if (!t.length) { log('Dépliage terminé'); return; }
      log('Dépliage passe ' + pass + ' : ' + t.length + ' groupes');
      t.forEach((a) => a.click());
      await sleep(700);
    }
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
    ss.set(KEY_RUN, '1');
    runBtn && (runBtn.disabled = true);
    try {
      log('Début');
      await checkAllSchools();
      setStatus('Chargement des groupes...');
      const c = await waitStable();
      log('Lignes chargées : ' + c);
      if (!c) { log('Aucune ligne de groupe trouvée', true); return; }
      setStatus('Dépliage...');
      await expandAll();
      await waitStable();
      setStatus('Export...');
      const data = readRows();
      log('Groupes lus : ' + data.rows.length);
      const d = new Date().toISOString().slice(0, 10);
      download(toCsv(data), 'groupes-gesplanning-' + d + '.csv');
      log('CSV téléchargé');
      setStatus('Terminé : ' + data.rows.length + ' groupes');
    } catch (e) {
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
      setTimeout(run, 2000);
    } else {
      ss.del(KEY_RUN);
      log('Trop de rechargements, arrêt. Clique sur Lancer.', true);
    }
  }
})();
