// ==GXModule==
// @id      geschool-export-absences
// @name    Export absences
// @group   Geschool
// @desc    Lance l'export des absences école par école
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

  const { root: ui, body } = GX.panel({ title: 'Export absences' });
  body.innerHTML = '<div class="gx-section"><div class="gx-row">'
    + '<label class="gx-field">Semestre <select><option value="1">1</option><option value="2">2</option></select></label>'
    + '<label class="gx-field">Début <input data-r="debut" type="text" value="07/09/' + today.getFullYear() + '" size="10" placeholder="jj/mm/aaaa"></label></div>'
    + '<div class="ec"></div></div>'
    + '<div class="gx-status" data-r="st">Prêt</div>'
    + '<div class="gx-actions"><button class="gx-btn is-primary" data-a="run">Lancer</button><button class="gx-btn" data-a="stop">Stop</button></div>';
  const selSem = body.querySelector('select'), inDebut = body.querySelector('[data-r="debut"]');
  const boxEc = body.querySelector('.ec'), st = body.querySelector('[data-r="st"]');
  const bRun = body.querySelector('[data-a="run"]'), bStop = body.querySelector('[data-a="stop"]');
  const say = m => { st.textContent = m; };
  const checks = GX.checkList(boxEc, ECOLES.map(e => e[0]));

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
      say(res.join('\n'));
    }
    const r = 'Terminé. Semestre ' + sem + ', du ' + debut + ' au ' + todayStr + '.\n' + res.join('\n');
    say(r); console.log(r);
    busy = false;
  }

  bRun.onclick = run;
  bStop.onclick = () => { stopFlag = true; say('Arrêt demandé, fin de l\'école en cours...'); };
})();