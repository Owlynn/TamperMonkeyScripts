// ==UserScript==
// @name         Geschool saisie suivi
// @match        https://geschool.reseau-ges.fr/application*
// @grant        none
// ==/UserScript==
(function () {
  'use strict';

  const TYPE_MAP = {
    'Envoi du mail de désistement': 'Désistement',
    'Courrier de désistement reçu et transmis aux CRE': 'Désistement',
    'Désistement': 'Désistement',
    "Ne s'est pas présenté à la convocation": 'autres',
    'Convocation AP': 'convocation directeur',
    'Convocation RP': 'convocation directeur',
    'Convocation conseil de discipline': 'convocation conseil de discipline',
    "Convocation aux CRE aide à la recherche d'alternance": 'autres',
    'Mail alerte absences': 'suivi absences école',
    'Entretien / appel / message': 'rdv étudiant : suivi cursus',
  };

  const SEMESTRE = ['Semestre 1', 'S1', '1'];
  const TOP_CAPS = ['Année Scolaire', 'Ecole', 'Promotion', 'Semestre', 'Session',
    'Option / Filière', 'Classe / Groupe', 'Spécialisation'];

  const ECOLES = ['ESGI-TOULOUSE', 'EFAB-TOULOUSE', 'ENGDE TOULOUSE', 'ISA-TOULOUSE',
    'MAESTRIS-BTS-TOULOUSE', 'PPA-SPORT-TOULOUSE', 'PPA-TOULOUSE'];

  const TRI = [
    ['ESGI-TOULOUSE','BCH_SE1_000_ALT','1ESGI'], ['ESGI-TOULOUSE','BCH_SE1_000_INI','1ESGI'],
    ['ESGI-TOULOUSE','BCH_SE2_000_ALT','2ESGI'], ['ESGI-TOULOUSE','BCH_SE2_000_INI','2ESGI'],
    ['ESGI-TOULOUSE','BCH_SE3_000_ALT','3ESGI'], ['ESGI-TOULOUSE','BCH_SE3_000_INI','3ESGI'],
    ['ESGI-TOULOUSE','MAS_SE1_000_ALT','4ESGI'], ['ESGI-TOULOUSE','MAS_SE1_000_INI','4ESGI'],
    ['ESGI-TOULOUSE','MAS_SE2_000_ALT','5ESGI'], ['ESGI-TOULOUSE','MAS_SE2_000_INI','5ESGI'],
    ['EFAB-TOULOUSE','BCH_SE1_000_ALT','1EFAB'], ['EFAB-TOULOUSE','BCH_SE1_000_INI','1EFAB'],
    ['EFAB-TOULOUSE','BCH_SE2_000_ALT','2EFAB'], ['EFAB-TOULOUSE','BCH_SE2_000_INI','2EFAB'],
    ['EFAB-TOULOUSE','BCH_SE3_000_ALT','3EFAB'], ['EFAB-TOULOUSE','BCH_SE3_000_INI','3EFAB'],
    ['EFAB-TOULOUSE','BTS_SE1_000_ALT','1BTS PI'], ['EFAB-TOULOUSE','BTS_SE1_000_INI','1BTS PI'],
    ['EFAB-TOULOUSE','BTS_SE2_000_ALT','2BTS PI'], ['EFAB-TOULOUSE','BTS_SE2_000_INI','2BTS PI'],
    ['EFAB-TOULOUSE','MAS_SE1_000_ALT','4EFAB'], ['EFAB-TOULOUSE','MAS_SE1_000_INI','4EFAB'],
    ['EFAB-TOULOUSE','MAS_SE2_000_ALT','5EFAB'], ['EFAB-TOULOUSE','MAS_SE2_000_INI','5EFAB'],
    ['ENGDE TOULOUSE','NV6_SE1_000_ALT','1ENGDE DCG'], ['ISA-TOULOUSE','BCH_SE3_000_ALT','3ISA'],
    ['ISA-TOULOUSE','BCH_SE3_000_INI','3ISA'], ['ISA-TOULOUSE','BTS_SE1_000_ALT','1BTS ISA'],
    ['ISA-TOULOUSE','BTS_SE1_000_INI','1BTS ISA'], ['ISA-TOULOUSE','BTS_SE2_000_ALT','2BTS ISA'],
    ['ISA-TOULOUSE','BTS_SE2_000_INI','2BTS ISA'], ['ISA-TOULOUSE','MAS_SE1_000_ALT','4ISA'],
    ['ISA-TOULOUSE','MAS_SE1_000_INI','4ISA'], ['ISA-TOULOUSE','MAS_SE2_000_ALT','5ISA'],
    ['ISA-TOULOUSE','MAS_SE2_000_INI','5ISA'], ['MAESTRIS-BTS-TOULOUSE','BTS_SE1_000_ALT','1BTS ERA'],
    ['MAESTRIS-BTS-TOULOUSE','BTS_SE1_000_INI','1BTS ERA'],
    ['MAESTRIS-BTS-TOULOUSE','BTS_SE2_000_ALT','2BTS ERA'],
    ['MAESTRIS-BTS-TOULOUSE','BTS_SE2_000_INI','2BTS ERA'], ['PPA-SPORT-TOULOUSE','BCH_SE1_000_ALT','1PPA SPORT'],
    ['PPA-SPORT-TOULOUSE','BCH_SE1_000_INI','1PPA SPORT'], ['PPA-SPORT-TOULOUSE','BCH_SE2_000_ALT','2PPA SPORT'],
    ['PPA-SPORT-TOULOUSE','BCH_SE2_000_INI','2PPA SPORT'], ['PPA-SPORT-TOULOUSE','BCH_SE3_000_ALT','3PPA SPORT'],
    ['PPA-SPORT-TOULOUSE','BCH_SE3_000_INI','3PPA SPORT'], ['PPA-SPORT-TOULOUSE','MAS_SE1_000_ALT','4PPA SPORT'],
    ['PPA-SPORT-TOULOUSE','MAS_SE1_000_INI','4PPA SPORT'], ['PPA-SPORT-TOULOUSE','MAS_SE2_000_ALT','5PPA SPORT'],
    ['PPA-SPORT-TOULOUSE','MAS_SE2_000_INI','5PPA SPORT'], ['PPA-SPORT-TOULOUSE','NV5_SE1_000_ALT','NV5 PPA'],
    ['PPA-TOULOUSE','BCH_SE1_000_ALT','1PPA'], ['PPA-TOULOUSE','BCH_SE1_000_INI','1PPA'],
    ['PPA-TOULOUSE','BCH_SE2_000_ALT','2PPA'], ['PPA-TOULOUSE','BCH_SE2_000_INI','2PPA'],
    ['PPA-TOULOUSE','BCH_SE3_000_ALT','3PPA'], ['PPA-TOULOUSE','BCH_SE3_000_INI','3PPA'],
    ['PPA-TOULOUSE','MAS_SE1_000_ALT','4PPA'], ['PPA-TOULOUSE','MAS_SE1_000_INI','4PPA'],
    ['PPA-TOULOUSE','MAS_SE2_000_ALT','5PPA'], ['PPA-TOULOUSE','MAS_SE2_000_INI','5PPA'],
    ['PPA-TOULOUSE','NV5_SE1_000_ALT','NV5 PPA'], ['PPA-TOULOUSE','NV5_SE2_000_ALT','NV5 PPA'],
  ];

  const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
  const flat = s => norm(s).replace(/[-_]/g, ' ');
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

  // ---------- Fenetre ----------
  const SID = 'saisie';
  const ss = {
    get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} },
  };
  let logLines = [];
  try { logLines = JSON.parse(ss.get('gesx_log_' + SID) || '[]'); } catch (e) {}
  const B = 'padding:5px 8px;border:0;border-radius:6px;color:#fff;cursor:pointer;font:12px sans-serif;';
  const ui = document.createElement('div');
  ui.id = 'gesx-panel-' + SID;
  ui.style.cssText = 'position:fixed;bottom:16px;left:16px;width:380px;z-index:2147483647;background:#1e1b2e;color:#eee;'
    + 'font:12px/1.4 monospace;border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,.5);overflow:hidden';
  ui.innerHTML =
    '<div style="display:flex;align-items:center;gap:6px;padding:8px 10px;background:#6b4fbb;color:#fff;font:bold 13px sans-serif">'
    + '<span style="flex:1">' + 'Saisie suivi GES' + '</span>'
    + '<button data-a="min" style="all:unset;cursor:pointer;padding:0 6px">_</button></div>'
    + '<div data-r="body">'
    + '<div data-r="form" style="padding:6px 10px;background:#2b2742;font:12px sans-serif">' + '<textarea rows=\"3\" style=\"width:100%;box-sizing:border-box;color:#000\" placeholder=\"Colle ta todo ici\"></textarea><label style=\"display:block\"><input type=\"checkbox\" checked> choisir école et trigramme</label><label style=\"display:block\"><input type=\"checkbox\" checked> valider et enchaîner automatiquement</label><label style=\"display:block\"><input type=\"checkbox\" checked> ignorer si déjà présent</label>' + '</div>'
    + '<div data-r="status" style="padding:6px 10px;background:#2b2742;font-weight:bold;white-space:pre-wrap;user-select:text;max-height:90px;overflow:auto">Prêt</div>'
    + '<div data-r="log" style="height:180px;overflow:auto;padding:6px 10px;white-space:pre-wrap;user-select:text"></div>'
    + '<div style="display:flex;flex-wrap:wrap;gap:6px;padding:8px 10px;background:#2b2742">' + '<button data-a="load" style="' + B + 'background:#6b4fbb">Charger</button>'
    + '<button data-a="run" style="' + B + 'background:#6b4fbb">Lancer</button>'
    + '<button data-a="skip" style="' + B + 'background:#444">Passer</button>'
    + '<button data-a="back" style="' + B + 'background:#444">Retour</button>'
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
  const ta = ui.querySelector('textarea');
  const [chk, chkVal, chkDup] = ui.querySelectorAll('input[type="checkbox"]');
  const say = m => {
    statusEl.textContent = m;
    if (/^(Validé|Rempli|Terminé|Arrêté|Arrêt|Déjà)/.test(m) || m.indexOf('\nIgnorées') >= 0) log(m);
  };


  let queue = [], idx = 0, busy = false, lastEcole = '', stopFlag = false;
  const cur = () => queue[idx];
  const show = () => {
    if (!queue.length) { say('Aucune entrée reconnue'); return; }
    const c = cur();
    say(c ? (idx + 1) + '/' + queue.length + ' : ' + c.libelle + ' | ' + (c.classe || 'classe ?')
      + ' | ' + (c.date || 'date du jour') : 'Liste terminée');
  };

  function parse(text) {
    const L = text.split('\n'), out = [];
    for (let i = 0; i < L.length; i++) {
      const a = L[i].trim().match(/^-\s+(.+?)\s*\(([^)]*)\)\s*(?:·\s*N.{0,2}\s*[ée]tudiant\s+(\d+))?\s*$/i);
      if (!a || norm(a[2]).split(',')[0].trim() !== 'a faire') continue;
      const parts = a[1].split(' : ');
      const libelle = parts[0].trim(), name = parts.slice(1).join(' : ').trim();
      const nx = (L[i + 1] || '').trim();
      const b = nx.match(/^(.+?)\s*·\s*(\d{2}\/\d{2}\/\d{4})\s+-\s+([\s\S]+)$/);
      if (!a[3] && !b) continue;
      if (!a[3] && !name) continue;
      out.push({
        libelle: libelle, name: name, todoName: name, num: a[3] || '',
        classe: b ? b[1].trim() : '', date: b ? b[2] : '',
        comment: b ? b[3].trim() : libelle + (nx && !/^-\s/.test(nx) ? ' : ' + nx : ''),
        warn: '',
      });
    }
    return out;
  }

  const candidates = classe => {
    const c = flat(classe);
    const rows = TRI.filter(r => { const p = flat(r[2]); return c === p || c.startsWith(p + ' '); });
    const best = Math.max(0, ...rows.map(r => r[2].length));
    return rows.filter(r => r[2].length === best);
  };

  const nameVariants = name => {
    const t = name.split(/\s+/);
    let i = 0;
    while (i < t.length - 1 && t[i] === t[i].toUpperCase()) i++;
    const nom = t.slice(0, i).join(' '), pre = t.slice(i).join(' ');
    return [norm(nom + ' ' + pre), norm(pre + ' ' + nom)];
  };
  const familyName = name => {
    const t = name.split(/\s+/);
    let i = 0;
    while (i < t.length - 1 && t[i] === t[i].toUpperCase()) i++;
    return t.slice(0, i).join(' ') || t[0];
  };
  const screenText = () => {
    ui.style.display = 'none';
    const s = norm(document.body.innerText);
    ui.style.display = '';
    return s;
  };
  const screenHasAny = (names, num) => {
    const s = screenText();
    if (names.some(n => n && nameVariants(n).some(v => s.includes(v)))) return 'nom';
    if (num && s.includes(num)) return 'num';
    return '';
  };

  const stripDate = s => norm(s).replace(/^\d{2}\/\d{2}\/\d{4}\s*-\s*/, '');
  const suiviRows = () => [...document.querySelectorAll('.x-grid3-row')]
    .filter(r => r.querySelector('.x-grid3-col-gal_comments') && visible(r));
  const existing = e => {
    const want = stripDate(e.comment);
    if (!want) return null;
    return suiviRows().find(r => {
      const c = stripDate(r.querySelector('.x-grid3-col-gal_comments').textContent);
      const dc = r.querySelector('.x-grid3-col-gal_crea_date');
      const d = dc ? dc.textContent.trim() : '';
      return c && (c === want || c.includes(want)) && (!e.date || d === e.date);
    });
  };

  const findQuick = () => [...document.querySelectorAll('.quick-action')]
    .find(d => /^suivi ges$/i.test(d.textContent.trim()) && visible(d));
  const findAjouter = () => [...document.querySelectorAll('button')]
    .find(b => b.textContent.trim() === 'Ajouter' && visible(b));
  const findValider = () => [...document.querySelectorAll('button')]
    .find(b => norm(b.textContent) === 'valider' && visible(b));
  const findForm = () => {
    const l = [...document.querySelectorAll('label.x-form-item-label')]
      .find(l => l.textContent.trim() === 'Date suivi' && visible(l));
    return l && l.closest('form');
  };
  async function closeForm() {
    if (!findForm()) return true;
    const b = [...document.querySelectorAll('button')].find(b =>
      ['annuler', 'fermer', 'close', 'cancel'].includes(norm(b.textContent)) && visible(b));
    const x = [...document.querySelectorAll('.x-tool-close')].filter(visible).pop();
    const t = b || x;
    if (t) fire(t, ['mouseover', 'mousedown', 'mouseup', 'click']);
    return !!(await waitFor(() => !findForm(), 3000));
  }
  const topCombo = cap => {
    const c = [...document.querySelectorAll('div')].find(d => !d.children.length && d.textContent.trim() === cap && visible(d));
    const box = c && c.parentElement && c.parentElement.parentElement;
    return box && box.querySelector('.x-form-field-wrap');
  };
  const topInputs = () => TOP_CAPS.map(c => topCombo(c)).filter(Boolean)
    .map(w => w.querySelector('input')).filter(Boolean);
  const promoValue = () => {
    const w = topCombo('Promotion'), i = w && w.querySelector('input');
    return i && i.value && !i.classList.contains('x-form-empty-field') ? i.value : '';
  };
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
      if (!opt) {
        if (k < 2) { fire(trig, ['click']); await sleep(500); await waitFor(() => !optsOf(input).length, 1500); }
      }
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

  async function selectSemestre() {
    let last = null;
    for (const w of SEMESTRE) {
      try { await selectIn(topCombo('Semestre'), w, 'Semestre'); return; }
      catch (err) { last = err; await sleep(300); }
    }
    throw last;
  }

  async function pick(form, label, wanted) {
    const item = [...form.querySelectorAll('.x-form-item')].find(i =>
      norm(i.querySelector('label') && i.querySelector('label').textContent) === norm(label));
    if (!item) throw new Error('champ introuvable : ' + label);
    await selectIn(item.querySelector('.x-form-field-wrap'), wanted, label);
  }

  const getItems = () => [...document.querySelectorAll('.search-item')].filter(visible).map(el => {
    const c = [...el.querySelectorAll('td')].map(td => td.textContent.trim());
    return { el: el, num: (c[0] || '').replace(/\D/g, ''), name: c[1] || '', classe: c[5] || '' };
  });
  const searchBox = () => {
    const excl = topInputs();
    return [...document.querySelectorAll('input.x-form-text:not([readonly])')]
      .filter(i => visible(i) && !excl.includes(i) && !ui.contains(i))
      .sort((a, b) => b.offsetWidth - a.offsetWidth)[0];
  };
  const typeIn = (si, v) => {
    si.focus(); si.value = v;
    si.dispatchEvent(new Event('input', { bubbles: true }));
    ['keydown', 'keypress', 'keyup'].forEach(t =>
      si.dispatchEvent(new KeyboardEvent(t, { bubbles: true, key: 'a', keyCode: 65 })));
  };
  async function search(e, ms) {
    const si = searchBox();
    if (!si) throw new Error('champ de recherche introuvable');
    typeIn(si, '');
    await sleep(300);
    typeIn(si, e.num || familyName(e.name));
    const same = () => getItems().filter(i => e.num ? i.num === e.num : norm(i.name) === norm(e.name));
    return (await waitFor(() => same().length, ms)) ? same() : null;
  }

  async function openStudent(e, auto) {
    clearSession();
    let attempts = [{ ecole: null, code: null }];
    if (auto) {
      const c = e.classe ? candidates(e.classe) : [];
      attempts = (c.length ? c.map(r => ({ ecole: r[0], code: r[1] })) : ECOLES.map(x => ({ ecole: x, code: null })))
        .sort((a, b) => (b.ecole === lastEcole) - (a.ecole === lastEcole));
    }
    const tried = [];
    let m = null;
    for (const t of attempts) {
      const label = t.ecole ? t.ecole + (t.code ? ' / ' + t.code : '') : 'sélection actuelle';
      if (t.ecole) {
        say('Sélection ' + label + '...');
        await selectIn(topCombo('Ecole'), t.ecole, 'Ecole');
        if (t.code) await selectIn(topCombo('Promotion'), t.code, 'Promotion');
      }
      say('Semestre 1...');
      await selectSemestre();
      say('Recherche ' + (e.num ? 'du N° ' + e.num : 'de ' + familyName(e.name)) + ' (' + label + ')...');
      m = await search(e, attempts.length > 1 ? 6000 : 10000);
      if (m) { lastEcole = t.ecole || lastEcole; break; }
      tried.push(label);
    }
    if (!m) throw new Error('étudiant introuvable (essayé : ' + tried.join(', ')
      + '). Promotion sélectionnée : ' + (promoValue() || 'aucune'));
    if (m.length > 1) {
      const c = m.filter(i => norm(i.classe).includes(norm(e.classe)));
      if (!e.classe || c.length !== 1) throw new Error(m.length + ' homonymes, choisis à la main');
      m = c;
    }
    const it = m[0];
    e.name = it.name;
    fire(it.el, ['mouseover', 'mousedown', 'mouseup', 'click']);
    const closed = await waitFor(() => !getItems().length, 4000);
    await sleep(800);
    const names = [it.name, e.todoName];
    const ok = await waitFor(() => screenHasAny(names, e.num), 8000);
    e.warn = '';
    if (!ok) {
      if (closed && findQuick()) e.warn = ' Attention : nom non vérifié à l\'écran.';
      else throw new Error("nom non retrouvé à l'écran après sélection (liste fermée : " + (closed ? 'oui' : 'non')
        + ", tuile Suivi GES : " + (findQuick() ? 'oui' : 'non') + ")");
    }
  }

  async function fill(form, e) {
    if (e.date) setText(form.querySelector('input[name="creadate"]'), e.date);
    await pick(form, 'Activité', 'Pédagogie');
    const entry = Object.entries(TYPE_MAP).find(([k]) => norm(k) === norm(e.libelle));
    await pick(form, 'Type', (entry && entry[1]) || '@@');
    await pick(form, 'Suite', 'Aucune');
    await pick(form, 'Etat', 'Effectué');
    await pick(form, 'Public', 'Étudiant inscrit');
    setText(form.querySelector('textarea'), e.comment);
  }

  async function runOne(e) {
    await openStudent(e, chk.checked);
    say('Ouverture du suivi...');
    const quick = await waitFor(findQuick, 8000);
    if (!quick) throw new Error("tuile « Suivi GES » introuvable à l'écran");
    fire(quick, ['mouseover', 'mousedown', 'mouseup', 'click'], true);
    let add = await waitFor(findAjouter, 3000);
    if (!add) {
      fire(quick, ['mousedown', 'mouseup', 'click', 'mousedown', 'mouseup', 'click', 'dblclick'], true);
      add = await waitFor(findAjouter, 5000);
    }
    if (!add) {
      const img = quick.querySelector('img');
      if (img) fire(img, ['mousedown', 'mouseup', 'click']);
      add = await waitFor(findAjouter, 5000);
    }
    if (!add) throw new Error("« Ajouter » introuvable (Suivi GES ne s'est pas ouvert ?)");
    if (chkDup.checked) {
      say('Contrôle des doublons...');
      await waitFor(() => suiviRows().length, 2000);
      await sleep(700);
      if (existing(e)) return 'dup';
    }
    await sleep(300);
    fire(add, ['mouseover', 'mousedown', 'mouseup', 'click']);
    const form = await waitFor(findForm, 8000);
    if (!form) throw new Error('fenêtre Suivi Ges introuvable');
    await sleep(800);
    say('Remplissage...');
    await fill(form, e);
    const who = e.name + (e.classe ? ' (' + e.classe + ')' : '');
    if (!chkVal.checked) {
      say('Rempli pour ' + who + '. Vérifie que la fiche est la sienne, puis Valider. Ensuite Lancer pour la suivante.' + e.warn);
      return false;
    }
    say('Validation...');
    await sleep(400);
    const val = findValider();
    if (!val) throw new Error('bouton « Valider » introuvable, formulaire rempli pour ' + who);
    fire(val, ['mouseover', 'mousedown', 'mouseup', 'click']);
    if (!await waitFor(() => !findForm(), 8000))
      throw new Error('la fenêtre est restée ouverte après Valider (champ obligatoire manquant ?), pour ' + who);
    say('Validé ' + (idx + 1) + '/' + queue.length + ' : ' + who + '.' + e.warn);
    return true;
  }

  async function run() {
    if (busy) return;
    if (!cur()) { show(); return; }
    if (findForm()) { say('Valide ou ferme la fenêtre Suivi Ges ouverte, puis relance.'); return; }
    busy = true; stopFlag = false;
    const total = queue.length;
    let done = 0;
    const skipped = [], dups = [];
    const lab = e => (e.num || e.todoName || e.libelle);
    const recap = head => head + ' ' + done + ' validée(s) sur ' + total + ', '
      + dups.length + ' déjà présente(s), ' + skipped.length + ' ignorée(s).'
      + (skipped.length ? '\nIgnorées :\n' + skipped.join('\n') : '')
      + (dups.length ? '\nDéjà présentes :\n' + dups.join('\n') : '')
      + (idx < total ? '\nRestantes : ' + (total - idx) + ' (reprendre avec Lancer).' : '');
    try {
      while (cur() && !stopFlag) {
        const e = cur();
        try {
          const r = await runOne(e);
          if (r === 'dup') {
            dups.push((idx + 1) + ' : ' + lab(e));
            idx++;
            if (!chkVal.checked) { say('Déjà présent dans Suivi GES : ' + lab(e) + '. Rien ajouté.'); break; }
            await sleep(500);
            continue;
          }
          idx++;
          if (!r) break;
          done++;
          await sleep(1000);
        } catch (err) {
          if (!chkVal.checked) throw err;
          skipped.push((idx + 1) + ' : ' + lab(e) + ' : ' + String(err.message).slice(0, 80));
          console.log('Geschool saisie, ignorée', idx + 1, e, err.message);
          log('Ignorée ' + (idx + 1) + ' : ' + lab(e) + ' : ' + err.message, true);
          idx++;
          if (!await closeForm()) throw new Error('impossible de fermer la fenêtre Suivi Ges ouverte, ferme-la à la main puis relance');
          await sleep(500);
        }
      }
      if (chkVal.checked) { const r = recap(stopFlag ? 'Arrêté.' : 'Terminé.'); say(r); console.log(r); }
    } catch (err) { const r = recap('Arrêt (' + err.message + ').'); say(r); console.log(r); }
    busy = false;
  }

  ui.addEventListener('click', e => {
    const a = e.target.getAttribute && e.target.getAttribute('data-a');
    if (a === 'load') { queue = parse(ta.value); idx = 0; ta.value = ''; log(queue.length + ' entrée(s) chargée(s)'); show(); }
    if (a === 'run') run();
    if (a === 'skip') { idx++; show(); }
    if (a === 'back') { idx = Math.max(0, idx - 1); show(); }
    if (a === 'stop') { stopFlag = true; say('Arrêt demandé, fin de l\'entrée en cours...'); log('Arrêt demandé'); }
    if (a === 'copy') navigator.clipboard.writeText(logLines.join('\n')).then(() => say('Log copié'));
    if (a === 'clear') { logLines = []; ss.set('gesx_log_' + SID, '[]'); logBox.textContent = ''; }
    if (a === 'min') {
      const b = ui.querySelector('[data-r="body"]');
      b.style.display = b.style.display === 'none' ? '' : 'none';
    }
  });
})();
