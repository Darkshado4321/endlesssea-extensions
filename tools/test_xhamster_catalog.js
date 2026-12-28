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
if (manifest.id !== 'dev.endlesssea.ext.xhamster' || manifest.nsfw !== true || manifest.version !== 7) {
  throw new Error('identité ou classement 18+ xHamster invalide');
}
if (!Array.isArray(manifest.permissions) || !manifest.permissions.includes('INTERNET')) {
  throw new Error('permission réseau xHamster absente');
}

const context = {
  console,
  URL,
  encodeUrl: encodeURIComponent,
  fixtureBody: '',
  http: {
    async getFull(url) {
      return JSON.stringify({ code: 200, finalUrl: url, headers: {}, body: context.fixtureBody });
    },
    async get() {
      throw new Error('le repli brut ne doit pas être appelé pour une réponse 200');
    },
  },
};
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
  for (const required of ['newest', 'best', 'trending', 'amateur', 'couples', 'mature']) {
    if (!keys.includes(required)) throw new Error(`rubrique ${required} absente`);
  }
  if (new Set(keys).size !== keys.length) throw new Error('rubriques xHamster dupliquées');

  const paths = [
    vm.runInContext('pathFor("newest", 1)', context),
    vm.runInContext('pathFor("best", 2)', context),
    vm.runInContext('pathFor("trending", 3)', context),
    vm.runInContext('pathFor("amateur", 2)', context),
    vm.runInContext('pathFor("unknown", 1)', context),
  ];
  const expected = ['/newest', '/best/2', '/trending/3', '/categories/amateur/2', '/newest'];
  if (JSON.stringify(paths) !== JSON.stringify(expected)) {
    throw new Error(`pagination xHamster invalide: ${JSON.stringify(paths)}`);
  }

  const canonical = [
    vm.runInContext('canonicalVideoUrl("https://www.xhamster.com/videos/example-123?ref=home")', context),
    vm.runInContext('canonicalVideoUrl("/videos/relative-456")', context),
    vm.runInContext('canonicalVideoUrl("https://xhamster.com/creators/videos/not-a-video")', context),
  ];
  const expectedCanonical = [
    'https://xhamster.com/videos/example-123',
    'https://xhamster.com/videos/relative-456',
    '',
  ];
  if (JSON.stringify(canonical) !== JSON.stringify(expectedCanonical)) {
    throw new Error(`canonisation xHamster invalide: ${JSON.stringify(canonical)}`);
  }

  // Les pages réelles peuvent sérialiser les URL avec des slashs JSON
  // échappés. Le lecteur doit retrouver le manifeste complet et sa query
  // signée, pas seulement les URL écrites littéralement dans le HTML.
  context.fixtureBody = String.raw`{"source":"https:\/\/cdn.xhcdn.com\/master.m3u8?token=a&amp;expires=9"}`;
  const encoded = vm.runInContext(
    'ES.hex.encode(JSON.stringify({ pageUrl: "https://xhamster.com/videos/example-123" }))',
    context,
  );
  context.fixturePayload = JSON.stringify({ data: encoded });
  const links = await vm.runInContext('loadLinks(fixturePayload)', context);
  if (links.length !== 1 || links[0].streamType !== 'HLS' || links[0].url !== 'https://cdn.xhcdn.com/master.m3u8?token=a&expires=9') {
    throw new Error(`extraction HLS xHamster invalide: ${JSON.stringify(links)}`);
  }

  console.log(`xHamster catalog contract: ${categories.length} rubriques, pagination, identités et HLS OK.`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
