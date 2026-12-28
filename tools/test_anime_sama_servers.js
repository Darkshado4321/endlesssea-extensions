#!/usr/bin/env node
const fs = require("fs");
const vm = require("vm");
const assert = require("assert");

const context = {
  console,
  setting: (_key, fallback) => fallback,
  http: {},
  html: {},
  extractors: {},
};
vm.createContext(context);
vm.runInContext(fs.readFileSync("dist/anime-sama.js", "utf8"), context);

const matrix = vm.runInContext(`parseEpisodesMatrix(String.raw\`
  var eps1 = ["lien:1", "", "lien:3"];
  var eps2 = ["lien:4", "lien:5", "lien:6"];
\`)`, context);
assert.deepStrictEqual(JSON.parse(JSON.stringify(matrix)), [
  ["lien:1", "lien:4"],
  ["lien:5"],
  ["lien:3", "lien:6"],
]);

const hosts = vm.runInContext(`extractEpisodeHosts(String.raw\`
  <script>var epsMeta = {"1":["ansembed.net"],"4":["uqload.vc"]};</script>
\`)`, context);
assert.deepStrictEqual(JSON.parse(JSON.stringify(hosts)), {
  1: ["ansembed.net"],
  4: ["uqload.vc"],
});
assert.strictEqual(vm.runInContext(`hostDisplayName("https://uqload.vc/e/x")`, context), "Uqload");
assert.strictEqual(vm.runInContext(`hostDisplayName("https://derricknationtop.com/e/x")`, context), "VOE");
assert.strictEqual(vm.runInContext(`hostDisplayName("https://vidhigh-play.com/e/x")`, context), "Smoothpre");
assert.strictEqual(vm.runInContext(`isDeadHost("https://embed4me.com/e/x")`, context), true);
console.log("Anime-Sama servers: sparse episode slots and metadata OK.");
