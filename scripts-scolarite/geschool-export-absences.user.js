// ==UserScript==
// @name         Geschool export absences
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

  const today = new Date();
  const p2 = n => (n < 10 ? '0' : '') + n;
  const todayStr = p2(today.getDate()) + '/' + p2(today.getMonth() + 1) + '/' + today.getFullYear();

  // ---------- Fenetre ----------
  const SID = 'absences';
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
    + '<span style="flex:1">' + 'Export absences' + '</span>'
    + '<button data-a="min" style="all:unset;cursor:pointer;padding:0 6px">_</button></div>'
    + '<div data-r="body">'
    + '<div data-r="form" style="padding:6px 10px;background:#2b2742;font:12px sans-serif">' + 'Semestre <select style=\"color:#000\"><option value=\"1\">1</option><option value=\"2\">2</option></select> Début <input type=\"text\" style=\"color:#000\" value=\"07/09/' + today.getFullYear() + '\" size=\"10\" placeholder=\"jj/mm/aaaa\"><div class=\"ec\" style=\"margin-top:4px\"></div>' + '</div>'
    + '<div data-r="status" style="padding:6px 10px;background:#2b2742;font-weight:bold;white-space:pre-wrap;user-select:text;max-height:90px;overflow:auto">Prêt</div>'
    + '<div data-r="log" style="height:180px;overflow:auto;padding:6px 10px;white-space:pre-wrap;user-select:text"></div>'
    + '<div style="display:flex;flex-wrap:wrap;gap:6px;padding:8px 10px;background:#2b2742">' + '<button data-a="run" style="' + B + 'background:#6b4fbb">Lancer</button>'
    + '<button data-a="stop" style="' + B + 'background:#444">Stop</button>'
    + '<button data-a="copy" style="' + B + 'background:#444">Copier le log</button>'
    + '<button data-a="clear" style="' + B + 'background:#444">Vider</button>' + '</div></div>';
  document.body.appendChild(ui);
  const logBox = ui.querySelector('[data-r="log"]'), statusEl = ui.querySelector('[data-r="status"]');
  logBox.textContent = logLines.join('\n');
  logBox.scrollTop = logBox.scrollHeight;
  const log = (m, isErr) => {
    const t = new Date().toLocaleTimeString('fr-FR');
    logLines.push('[' + t + '] ' + (isErr ? 'ERREUR ' : '') + m);
    if (logLines.length > 300) logLines.shift();
    ss.set('gesx_log_' + SID, JSON.stringify(logLines));
    logBox.textContent = logLines.join('\n');
    logBox.scrollTop = logBox.scrollHeight;
    (isErr ? console.error : console.log)('[GES ' + SID + ']', m);
  };
  const say = m => { statusEl.textContent = m; };
  const selSem = ui.querySelector('select'), inDebut = ui.querySelector('input');
  const boxEc = ui.querySelector('.ec');

  ECOLES.forEach(e => {
    const l = document.createElement('label');
    l.style.display = 'block';
    l.innerHTML = '<input type="checkbox" checked> ' + e[0];
    boxEc.appendChild(l);
  });
  const checks = () => [...boxEc.querySelectorAll('input')];

  let busy = false, stopFlag = false;

  const topCombo = cap => {
    const c = [...document.querySelectorAll('div')].find(d => !d.children.length && d.textContent.trim() === cap && visible(d));
    const box = c && c.parentElement && c.parentElement.parentElement;
    return box && box.querySelector('.x-form-field-wrap');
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
  const itemByLabel = start => [...document.querySelectorAll('.x-form-item')].find(i => {
    const l = i.querySelector('label');
    return l && visible(l) && norm(l.textContent).startsWith(norm(start));
  });
  const findBtn = txt => [...document.querySelectorAll('button')]
    .filter(b => norm(b.textContent) === norm(txt) && visible(b)).pop();
  const nbRows = () => [...document.querySelectorAll('.x-grid3-row')].filter(visible).length;

  async function closeModal() {
    const b = findBtn('Annuler');
    if (b) { clickAll(b); await sleep(500); }
  }
  async function closeTab() {
    const t = textEl('Total absences étudiants');
    const li = t && t.closest('li');
    const x = li && li.querySelector('.x-tab-strip-close');
    if (x) { clickAll(x); await sleep(800); }
  }

  async function exportEcole(ecole, code, sem, debut) {
    const m = debut.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    const ys = +m[3], ms = +m[2];
    const start = ms >= 8 ? ys : ys - 1;
    const annee = start + '-' + (start + 1);

    say(ecole + ' : sélection...');
    await selectIn(topCombo('Année Scolaire'), annee, 'Année Scolaire');
    await selectIn(topCombo('Ecole'), ecole, 'Ecole');
    await selectIn(topCombo('Promotion'), code, 'Promotion');
    await selectIn(topCombo('Semestre'), 'Semestre ' + sem, 'Semestre');

    say(ecole + ' : ouverture de Total absences...');
    let item = textEl('Total absences étudiants');
    if (!item) {
      const req = textEl(['Requêtes', 'Requête']);
      if (!req) throw new Error('onglet « Requêtes » introuvable');
      clickAll(req);
      item = await waitFor(() => textEl('Total absences étudiants'), 5000);
      if (!item) throw new Error('« Total absences étudiants » introuvable après clic sur Requêtes');
    }
    clickAll(item);
    const fd = await waitFor(() => itemByLabel('Date de début'), 8000);
    if (!fd) throw new Error('fenêtre Paramètres introuvable');
    await sleep(500);

    say(ecole + ' : paramètres...');
    setText(itemByLabel('Date de début').querySelector('input'), debut);
    setText(itemByLabel('Date de fin').querySelector('input'), todayStr);
    await selectIn(itemByLabel('Absences sur').querySelector('.x-form-field-wrap'), 'Semestre sélectionné', 'Absences sur');
    await sleep(300);
    const val = findBtn('Valider');
    if (!val) throw new Error('bouton Valider introuvable');
    clickAll(val);
    if (!await waitFor(() => !itemByLabel('Date de début'), 8000)) throw new Error('la fenêtre Paramètres est restée ouverte');

    say(ecole + ' : chargement de la liste...');
    if (!await waitFor(() => textEl('Abs. non justifiées'), 25000)) throw new Error('liste des absences non affichée');
    await sleep(1000);
    const n = nbRows();

    const exp = findBtn('Exporter');
    if (!exp) throw new Error('bouton Exporter introuvable');
    clickAll(exp);
    await sleep(3000);
    await closeTab();
    return n;
  }

  async function run() {
    if (busy) return;
    const debut = inDebut.value.trim();
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(debut)) { say('Date de début invalide (jj/mm/aaaa).'); return; }
    const sem = selSem.value;
    const todo = ECOLES.filter((e, i) => checks()[i].checked);
    if (!todo.length) { say('Aucune école cochée.'); return; }
    busy = true; stopFlag = false;
    log('Début');
    const res = [];
    for (const e of todo) {
      if (stopFlag) { res.push(e[0] + ' : non traitée (arrêt)'); continue; }
      try {
        const n = await exportEcole(e[0], e[1], sem, debut);
        res.push(e[0] + ' : export lancé (' + n + ' lignes affichées)');
      } catch (err) {
        res.push(e[0] + ' : ÉCHEC : ' + err.message);
        console.log('Geschool export, échec', e[0], err);
        await closeModal();
      }
      log(res[res.length - 1]);
      say(res.join('\n'));
    }
    const r = 'Terminé. Semestre ' + sem + ', du ' + debut + ' au ' + todayStr + '.\n' + res.join('\n');
    say(r); console.log(r);
    log('Terminé');
    busy = false;
  }

  ui.addEventListener('click', e => {
    const a = e.target.getAttribute && e.target.getAttribute('data-a');
    if (a === 'run') run();
    if (a === 'stop') { stopFlag = true; say('Arrêt demandé, fin de l\'école en cours...'); log('Arrêt demandé'); }
    if (a === 'copy') navigator.clipboard.writeText(logLines.join('\n')).then(() => say('Log copié'));
    if (a === 'clear') { logLines = []; ss.set('gesx_log_' + SID, '[]'); logBox.textContent = ''; }
    if (a === 'min') {
      const b = ui.querySelector('[data-r="body"]');
      b.style.display = b.style.display === 'none' ? '' : 'none';
    }
  });
})();
