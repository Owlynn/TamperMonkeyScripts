// ==UserScript==
// @name         Geschool syllabus par intervenant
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
  const TOP_CAPS = ['Année Scolaire', 'Ecole', 'Promotion', 'Semestre', 'Session',
    'Option / Filière', 'Classe / Groupe', 'Spécialisation'];
  const FILTRE = 'Intervenants avec cours';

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
  const B = 'padding:5px 8px;border:0;border-radius:6px;color:#fff;cursor:pointer;font:12px sans-serif;';
  const ui = document.createElement('div');
  ui.id = 'gesx-panel-' + SID;
  ui.style.cssText = 'position:fixed;bottom:16px;right:16px;width:380px;z-index:2147483647;background:#1e1b2e;color:#eee;'
    + 'font:12px/1.4 monospace;border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,.5);overflow:hidden';
  ui.innerHTML =
    '<div style="display:flex;align-items:center;gap:6px;padding:8px 10px;background:#6b4fbb;color:#fff;font:bold 13px sans-serif">'
    + '<span style="flex:1">Syllabus par intervenant</span>'
    + '<button data-a="min" style="all:unset;cursor:pointer;padding:0 6px">_</button></div>'
    + '<div data-r="body">'
    + '<div data-r="form" style="padding:6px 10px;background:#2b2742;font:12px sans-serif">'
    + 'Année <input class="an" type="text" size="9" style="color:#000" value="' + defAnnee + '"> '
    + 'Semestre <select style="color:#000"><option value="1">1</option><option value="2">2</option></select>'
    + '<div class="ec" style="margin-top:4px"></div></div>'
    + '<div data-r="status" style="padding:6px 10px;background:#2b2742;font-weight:bold;white-space:pre-wrap;user-select:text;max-height:90px;overflow:auto">Prêt</div>'
    + '<div data-r="log" style="height:180px;overflow:auto;padding:6px 10px;white-space:pre-wrap;user-select:text"></div>'
    + '<div style="display:flex;flex-wrap:wrap;gap:6px;padding:8px 10px;background:#2b2742">'
    + '<button data-a="run" style="' + B + 'background:#6b4fbb">Lancer</button>'
    + '<button data-a="stop" style="' + B + 'background:#444">Stop</button>'
    + '<button data-a="csv" style="' + B + 'background:#444">Télécharger CSV</button>'
    + '<button data-a="copy" style="' + B + 'background:#444">Copier le log</button>'
    + '<button data-a="clear" style="' + B + 'background:#444">Vider</button></div></div>';
  document.body.appendChild(ui);
  const inAn = ui.querySelector('.an'), selSem = ui.querySelector('select');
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
    (isErr ? console.error : console.log)('[GES syllabus]', m);
  };
  ECOLES.forEach(e => {
    const l = document.createElement('label');
    l.style.display = 'block';
    l.innerHTML = '<input type="checkbox" checked> ' + e[0];
    boxEc.appendChild(l);
  });
  const checks = () => [...boxEc.querySelectorAll('input')];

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
    const csv = '﻿' + [HEAD].concat(data).map(r => r.map(esc).join(';')).join('\r\n');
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
    if (a === 'min') {
      const b = ui.querySelector('[data-r="body"]');
      b.style.display = b.style.display === 'none' ? '' : 'none';
    }
  });
})();
