// ==GXModule==
// @id      geschool-export-desistes
// @name    Export désistés
// @group   Geschool
// @desc    Lance l'export des désistés école par école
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
  const visibleOpts = () => [...document.querySelectorAll('[class*="combo-list-item"],[role="option"]')].filter(visible);
  const optsOf = input => {
    const l = document.getElementById(input.getAttribute('aria-owns'));
    const a = l && visible(l) ? [...l.children].filter(c => c.textContent.trim()) : [];
    return a.length ? a : visibleOpts();
  };

  const today = new Date();
  const schoolStart = today.getMonth() + 1 >= 8 ? today.getFullYear() : today.getFullYear() - 1;
  const annee = schoolStart + '-' + (schoolStart + 1);

  const { root: ui, body } = GX.panel({ title: 'Export désistés (' + annee + ')' });
  body.innerHTML = '<div class="gx-section"><div class="gx-row">'
    + '<label class="gx-field">Semestre <select><option value="1">1</option><option value="2">2</option></select></label></div>'
    + '<div class="ec"></div></div>'
    + '<div class="gx-status" data-r="st">Prêt</div>'
    + '<div class="gx-actions"><button class="gx-btn is-primary" data-a="run">Lancer</button><button class="gx-btn" data-a="stop">Stop</button></div>';
  const selSem = body.querySelector('select');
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
  const findBtn = txt => [...document.querySelectorAll('button')]
    .filter(b => norm(b.textContent) === norm(txt) && visible(b)).pop();
  const rowsSig = () => [...document.querySelectorAll('.x-grid3-row')].filter(visible)
    .map(r => r.textContent).join('|');
  const nbRows = () => [...document.querySelectorAll('.x-grid3-row')].filter(visible).length;
  const findRadio = () => [...document.querySelectorAll('input[type="radio"]')].find(i => {
    const l = i.parentElement && i.parentElement.querySelector('label');
    return l && visible(l) && norm(l.textContent) === 'etudiants desistes';
  });

  async function closeListTab() {
    const li = document.querySelector('li.x-tab-strip-active');
    if (!li || !norm(li.textContent).includes('liste des etudiants')) return;
    const x = li.querySelector('.x-tab-strip-close');
    if (x) { clickAll(x); await sleep(800); }
  }

  async function exportEcole(ecole, code, sem) {
    say(ecole + ' : sélection des filtres...');
    await selectIn(topCombo('Année Scolaire'), annee, 'Année Scolaire');
    await selectIn(topCombo('Ecole'), ecole, 'Ecole');
    await selectIn(topCombo('Promotion'), code, 'Promotion');
    await selectIn(topCombo('Semestre'), 'Semestre ' + sem, 'Semestre');

    say(ecole + ' : ouverture de Liste des étudiants...');
    let item = textEl('Liste des étudiants');
    if (!item) {
      const sai = textEl('Saisie');
      if (!sai) throw new Error('onglet « Saisie » introuvable');
      clickAll(sai);
      item = await waitFor(() => textEl('Liste des étudiants'), 5000);
      if (!item) throw new Error('« Liste des étudiants » introuvable après clic sur Saisie');
    }
    clickAll(item);

    say(ecole + ' : sélection des étudiants désistés...');
    const radio = await waitFor(findRadio, 12000);
    if (!radio) throw new Error('case « Etudiants désistés » introuvable');
    await sleep(1500);
    const before = rowsSig();
    if (!radio.checked) {
      clickAll(radio.parentElement.querySelector('label'));
      await sleep(400);
      if (!radio.checked) { radio.click(); await sleep(400); }
    }
    if (!radio.checked) throw new Error('case « Etudiants désistés » non cochée');
    await waitFor(() => rowsSig() !== before, 5000);
    await sleep(2000);
    const n = nbRows();

    const exp = findBtn('Exporter');
    if (!exp) throw new Error('bouton Exporter introuvable');
    clickAll(exp);
    await sleep(3000);
    await closeListTab();
    return n;
  }

  async function run() {
    if (busy) return;
    const sem = selSem.value;
    const todo = ECOLES.filter((e, i) => checks()[i].checked);
    if (!todo.length) { say('Aucune école cochée.'); return; }
    busy = true; stopFlag = false;
    const res = [];
    for (const e of todo) {
      if (stopFlag) { res.push(e[0] + ' : non traitée (arrêt)'); continue; }
      try {
        const n = await exportEcole(e[0], e[1], sem);
        res.push(e[0] + ' : export lancé (' + n + ' lignes affichées)');
      } catch (err) {
        res.push(e[0] + ' : ÉCHEC : ' + err.message);
        console.log('Geschool export désistés, échec', e[0], err);
      }
      say(res.join('\n'));
    }
    const r = 'Terminé. Semestre ' + sem + ', ' + annee + '.\n' + res.join('\n');
    say(r); console.log(r);
    busy = false;
  }

  bRun.onclick = run;
  bStop.onclick = () => { stopFlag = true; say('Arrêt demandé, fin de l\'école en cours...'); };
})();