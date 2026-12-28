#!/usr/bin/env node
'use strict';

// Contrat local du catalogue xHamster. Aucun appel réseau et aucun contenu
// n'est téléchargé : on vérifie que le paquet publié expose encore ses
// rubriques, sa pagination et les points d'entrée attendus par Endless Sea.
const fs = require('fs');
const vm = require('vm');

const file = 'dist/xhamster.js';
const code = fs.readFileSync(file, 'utf8');
const manifestLine = code.split('\n').find((line) => line.startsWith('// @manifest '));
if (!manifestLine) throw new Error('manifest xHamster absent');
const manifest = JSON.parse(manifestLine.slice('// @manifest '.length));
if (manifest.id !== 'dev.endlesssea.ext.xhamster' || manifest.nsfw !== true) {
  throw new Error('identité ou classement 18+ xHamster invalide');
}
if (!Array.isArray(manifest.permissions) || !manifest.permissions.includes('INTERNET')) {
  throw new Error('permission réseau xHamster absente');
}

const context = { console, URL, encodeUrl: encodeURIComponent };
vm.createContext(context);
vm.runInContext(code, context, { filename: file, timeout: 3000 });

for (const entry of ['categories', 'getMainPage', 'search', 'load', 'loadLinks']) {
  if (vm.runInContext(`typeof ${entry}`, context) !== 'function') {
    throw new Error(`point d'entrée ${entry} absent`);
  }
}

(async () => {
  const categories = await vm.runInContext('categories()', context);
  const keys = categories.map((row) => row.key);
  for (const required of ['newest', 'best', 'trending']) {
    if (!keys.includes(required)) throw new Error(`rubrique ${required} absente`);
  }
  if (new Set(keys).size !== keys.length) throw new Error('rubriques xHamster dupliquées');

  const paths = [
    vm.runInContext('pathFor("newest", 1)', context),
    vm.runInContext('pathFor("best", 2)', context),
    vm.runInContext('pathFor("trending", 3)', context),
  ];
  const expected = ['/newest', '/best/2', '/trending/3'];
  if (JSON.stringify(paths) !== JSON.stringify(expected)) {
    throw new Error(`pagination xHamster invalide: ${JSON.stringify(paths)}`);
  }

  console.log(`xHamster catalog contract: ${categories.length} rubriques, pagination et exports OK.`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
