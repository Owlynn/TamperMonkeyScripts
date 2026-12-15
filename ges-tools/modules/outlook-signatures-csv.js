// ==GXModule==
// @id      outlook-signatures-csv
// @name    Export des signatures
// @group   Outlook
// @desc    CSV pour Auto Text Expander
// @match   https://outlook.office.com/*
// @match   https://outlook.office365.com/*
// @match   https://outlook.live.com/*
// @match   https://outlook.cloud.microsoft/*
// ==/GXModule==
(function () {
  'use strict';

  // Raccourcis imposes (nom exact de la signature -> raccourci). Le reste est genere depuis le nom.
  const OVERRIDES = {
    'GENERAL AP': '/ap',
  };
  const PREFIX = '/';

  const EDIT_SEL = 'button[aria-label*="odifier" i], button[title*="odifier" i], button[aria-label*="edit" i], button[title*="edit" i], [role="button"][aria-label*="odifier" i], [role="button"][aria-label*="edit" i]';
  const DEL_SEL = 'button[aria-label*="upprimer" i], button[title*="upprimer" i], button[aria-label*="delete" i], button[title*="delete" i], [role="button"][aria-label*="upprimer" i], [role="button"][aria-label*="delete" i]';
  const CLOSE_RE = /^(annuler|ignorer|abandonner|cancel|discard|fermer|close|retour|back)/i;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const log = (...a) => console.log('[SigExport]', ...a);

  async function waitFor(fn, timeout = 6000, step = 150) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      const v = fn();
      if (v) return v;
      await sleep(step);
    }
    return null;
  }

  function rowOf(btn) {
    let el = btn;
    while (el.parentElement && el.parentElement.querySelectorAll(EDIT_SEL).length === 1) {
      el = el.parentElement;
    }
    return el;
  }

  function getRows() {
    const out = [];
    document.querySelectorAll(EDIT_SEL).forEach((btn) => {
      const row = rowOf(btn);
      if (!row.querySelector(DEL_SEL)) return;
      const name = (row.innerText || '').split('\n').map((s) => s.trim()).filter(Boolean)[0];
      if (name) out.push({ btn, name });
    });
    return out;
  }

  function visible(el) {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function findEditor() {
    const scope = document.querySelector('[role="dialog"]') || document;
    const list = [...scope.querySelectorAll('[contenteditable="true"], [contenteditable=""]')].filter(visible);
    return list.length ? list[list.length - 1] : null;
  }

  async function toDataUrl(src) {
    const res = await fetch(src, { credentials: 'include' });
    const blob = await res.blob();
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = reject;
      fr.readAsDataURL(blob);
    });
  }

  async function cleanHtml(editor) {
    const clone = editor.cloneNode(true);
    const origImgs = [...editor.querySelectorAll('img')];
    const cloneImgs = [...clone.querySelectorAll('img')];
    for (let i = 0; i < cloneImgs.length; i++) {
      const src = origImgs[i].currentSrc || origImgs[i].src || '';
      if (!src || src.startsWith('data:')) continue;
      try {
        cloneImgs[i].setAttribute('src', await toDataUrl(src));
      } catch (e) {
        log('Image non convertie (reste en lien) :', src.slice(0, 80), e);
      }
    }
    clone.removeAttribute('contenteditable');
    clone.querySelectorAll('[contenteditable]').forEach((n) => n.removeAttribute('contenteditable'));
    return clone.innerHTML.replace(/\s*\n\s*/g, '').trim();
  }

  function slug(name) {
    return name
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  const csvCell = (s) => '"' + String(s).replace(/"/g, '""') + '"';

  function download(rows) {
    const lines = ['shortcut,expanded,tags'];
    rows.forEach((r) => {
      lines.push([r.shortcut, r.expanded, r.tags].map(csvCell).join(','));
    });
    const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'signatures-text-expander.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function closeEditor(expectedCount) {
    const scope = document.querySelector('[role="dialog"]') || document;
    const btn = [...scope.querySelectorAll('button')].find((b) => {
      const t = (b.innerText || b.getAttribute('aria-label') || b.title || '').trim();
      return CLOSE_RE.test(t) && visible(b);
    });
    if (btn) {
      btn.click();
    } else {
      document.activeElement && document.activeElement.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true })
      );
    }
    // Eventuelle confirmation "ignorer les modifications"
    await sleep(400);
    const confirm = [...document.querySelectorAll('button')].find((b) =>
      /^(ignorer|abandonner|discard|oui|yes)/i.test((b.innerText || '').trim()) && visible(b)
    );
    if (confirm && !getRows().length) confirm.click();
    return waitFor(() => getRows().length >= expectedCount, 5000);
  }

  let stopFlag = false;
  async function run(statusEl) {
    stopFlag = false;
    const total = getRows().length;
    if (!total) {
      statusEl.textContent = 'Aucune signature trouvée. Ouvre Paramètres > Courrier > Rédiger et répondre, avec la liste des signatures visible.';
      return;
    }
    const results = [];
    for (let i = 0; i < total; i++) {
      if (stopFlag) {
        download(results);
        statusEl.textContent = `Arrêté : ${results.length} signature(s) exportée(s) dans le CSV partiel`;
        return;
      }
      const rows = getRows();
      if (rows.length < total) {
        log('Liste incomplete, arret a', i);
        break;
      }
      const { btn, name } = rows[i];
      statusEl.textContent = `Signature ${i + 1}/${total} : ${name}`;
      btn.click();
      const editor = await waitFor(() => {
        const e = findEditor();
        return e && e.innerHTML.trim().length > 0 ? e : null;
      }, 7000);
      if (!editor) {
        log('Editeur introuvable pour', name);
        results.push({ shortcut: OVERRIDES[name] || PREFIX + slug(name), expanded: '', tags: name.split(/\s+/)[0].toLowerCase() });
      } else {
        await sleep(300);
        const html = await cleanHtml(editor);
        results.push({
          shortcut: OVERRIDES[name] || PREFIX + slug(name),
          expanded: html,
          tags: name.split(/\s+/)[0].toLowerCase(),
        });
      }
      const back = await closeEditor(total);
      if (!back) {
        log('Retour a la liste impossible, arret.');
        statusEl.textContent = 'Impossible de revenir à la liste après « ' + name + ' ». Le CSV partiel est téléchargé.';
        download(results);
        return;
      }
      await sleep(300);
    }
    download(results);
    statusEl.textContent = `Terminé : ${results.length} signature(s) exportée(s)`;
  }

  const { body } = GX.panel({ title: 'Export des signatures' });
  body.innerHTML = '<div class="gx-section gx-hint">Ouvre Paramètres > Courrier > Rédiger et répondre, avec la liste des signatures visible. '
    + 'Le script ouvre chaque signature et télécharge un CSV shortcut, expanded, tags pour Auto Text Expander.</div>'
    + '<div class="gx-status" data-r="st">Prêt</div>'
    + '<div class="gx-actions"><button class="gx-btn is-primary" data-a="run">Exporter les signatures (CSV)</button>'
    + '<button class="gx-btn" data-a="stop">Stop</button></div>';
  const b = body.querySelector('[data-a="run"]');
  const s = body.querySelector('[data-r="st"]');
  body.querySelector('[data-a="stop"]').onclick = () => {
    if (!b.disabled) return;
    stopFlag = true;
    s.textContent = 'Arrêt demandé, fin de la signature en cours...';
  };
  b.onclick = async () => {
    b.disabled = true;
    try { await run(s); } catch (e) { console.error(e); s.textContent = 'Erreur : ' + e.message; }
    b.disabled = false;
  };
})();