#!/usr/bin/env node
/*
  Assemble les modules en un seul userscript Tampermonkey.

  Normalement lancé tout seul par GitHub (.github/workflows/build-ges-tools.yml) à chaque modification.
  Utilisation à la main (facultatif) :  node build.js
  Résultat :     dist/ges-tools.user.js  (à installer dans Tampermonkey)

  Chaque module est un fichier de modules/ qui commence par un bloc :
    // ==GXModule==
    // @id      identifiant-unique
    // @name    Nom affiché dans le menu
    // @group   Geschool | GESPlanning | SharePoint | Outlook ...
    // @desc    Une phrase (facultatif)
    // @match   https://exemple.fr/*      (plusieurs lignes possibles)
    // @early                             (facultatif : démarre avant le chargement de la page)
    // @xlsx                              (facultatif : a besoin de la bibliothèque SheetJS)
    // ==/GXModule==
  Le reste du fichier est le code du module. Il reçoit l'objet GX (voir core/gx.js).
  Pour ajouter un script : créer un fichier dans modules/, puis relancer node build.js.
*/
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
// Tampermonkey ne met à jour que si @version augmente : on ajoute un numéro qui monte à chaque build.
const stamp = process.env.GITHUB_RUN_NUMBER || new Date().toISOString().replace(/\D/g, '').slice(0, 12);
const version = pkg.version + '.' + stamp;

function parseModule(file) {
  const src = fs.readFileSync(file, 'utf8');
  const m = src.match(/\/\/\s*==GXModule==([\s\S]*?)\/\/\s*==\/GXModule==\s*\n?/);
  if (!m) throw new Error(path.basename(file) + ' : bloc ==GXModule== manquant');
  const meta = { match: [], early: false, xlsx: false };
  m[1].split('\n').forEach((line) => {
    const t = line.match(/^\s*\/\/\s*@(\S+)\s*(.*)$/);
    if (!t) return;
    const [, k, v] = t;
    if (k === 'match') meta.match.push(v.trim());
    else if (k === 'early' || k === 'xlsx') meta[k] = true;
    else meta[k] = v.trim();
  });
  ['id', 'name', 'group'].forEach((k) => { if (!meta[k]) throw new Error(path.basename(file) + ' : @' + k + ' manquant'); });
  if (!meta.match.length) throw new Error(path.basename(file) + ' : aucun @match');
  return { meta, code: src.slice(m.index + m[0].length), file };
}

const files = fs.readdirSync(path.join(ROOT, 'modules')).filter((f) => f.endsWith('.js')).sort();
const mods = files.map((f) => parseModule(path.join(ROOT, 'modules', f)));
const ids = new Set();
mods.forEach((x) => { if (ids.has(x.meta.id)) throw new Error('@id en double : ' + x.meta.id); ids.add(x.meta.id); });

const matches = [...new Set(mods.flatMap((x) => x.meta.match))];
const needXlsx = mods.some((x) => x.meta.xlsx);
const css = fs.readFileSync(path.join(ROOT, 'core', 'ui.css'), 'utf8');
const core = fs.readFileSync(path.join(ROOT, 'core', 'gx.js'), 'utf8');

const pad = (k) => ('@' + k).padEnd(13);
const header = ['// ==UserScript==',
  '// ' + pad('name') + pkg.displayName,
  '// ' + pad('namespace') + 'jay.ges-tools',
  '// ' + pad('version') + version,
  '// ' + pad('description') + pkg.description,
  ...matches.map((u) => '// ' + pad('match') + u),
  ...(needXlsx ? ['// ' + pad('require') + XLSX_URL] : []),
  ...(pkg.updateURL ? ['// ' + pad('updateURL') + pkg.updateURL, '// ' + pad('downloadURL') + pkg.updateURL] : []),
  '// ' + pad('run-at') + 'document-start',
  '// ' + pad('grant') + 'none',
  '// ==/UserScript==',
  '// Fichier généré par build.js le ' + new Date().toISOString().slice(0, 10) + ' : modifier les fichiers de modules/ et core/, pas celui-ci.',
  ''].join('\n');

const body = mods.map((x) => {
  const meta = { id: x.meta.id, name: x.meta.name, group: x.meta.group, desc: x.meta.desc || '', match: x.meta.match, early: x.meta.early };
  return '\n// ===== Module : ' + x.meta.name + ' (' + path.basename(x.file) + ') =====\n'
    + 'GXCore.define(' + JSON.stringify(meta) + ', function (GX) {\n' + x.code.replace(/\s+$/, '') + '\n});\n';
}).join('');

const out = header + '(function () {\n\'use strict\';\nconst GX_CSS = ' + JSON.stringify(css) + ';\n'
  + core + body + '\nGXCore.start();\n})();\n';

fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
const dest = path.join(ROOT, 'dist', 'ges-tools.user.js');
fs.writeFileSync(dest, out);
console.log('Version ' + version);
console.log('OK : ' + mods.length + ' module(s) -> ' + path.relative(ROOT, dest) + ' (' + Math.round(out.length / 1024) + ' Ko)');
mods.forEach((x) => console.log('  - [' + x.meta.group + '] ' + x.meta.name));
