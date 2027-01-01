#!/usr/bin/env node
"use strict";

const fs = require("fs");
const vm = require("vm");
const source = fs.readFileSync("dist/extractors-pack.js", "utf8");
const declared = JSON.parse(source.match(/^\/\/ @extractors (.+)$/m)[1]);
const manifest = JSON.parse(source.match(/^\/\/ @manifest (.+)$/m)[1]);
const hostsOf = (name) => declared.find((row) => row.name === name).hosts;
let mode = "";
const context = {
  console,
  log() {},
  html: { select() { return "[]"; } },
  settings: { get() { return ""; } },
  extractors: { resolve() { return "[]"; } },
  http: {
    async getFull(url) {
      let body = "";
      if (mode === "vtbe") body = '<script>sources:[{file:"https://vtbe.cdn/master.m3u8"}]</script>';
      if (mode === "generic") body = '<video><source src="https://cdn.example/video-720.mp4" type="video/mp4"></video>';
      if (mode === "gofile-config") body = "appdata.wt = 'website-token';";
      if (mode === "gofile-content") body = JSON.stringify({ data: { children: { a: { type: "file", name: "Film 1080p.mp4", link: "https://gofile.cdn/film.mp4" } } } });
      if (url.includes("config.js")) mode = "gofile-config";
      if (url.includes("/contents/")) mode = "gofile-content";
      if (mode === "gofile-config") body = "appdata.wt = 'website-token';";
      if (mode === "gofile-content") body = JSON.stringify({ data: { children: { a: { type: "file", name: "Film 1080p.mp4", link: "https://gofile.cdn/film.mp4" } } } });
      return JSON.stringify({ code: 200, finalUrl: url, headers: {}, body });
    },
    async post(url) {
      if (url.includes("/accounts")) return JSON.stringify({ data: { token: "account-token" } });
      if (url.includes("/api/video/stream/get")) return JSON.stringify({ result: { original: { file: "https://lare.cdn/master.m3u8", type: "hls", label: "1080p" } } });
      return "{}";
    },
    async get() { return ""; },
  },
};
context.globalThis = context;
vm.createContext(context);
vm.runInContext(source, context, { filename: "extractors-pack.js" });

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

(async () => {
  assert(declared.length === 45, `45 extractors expected, got ${declared.length}`);
  assert(manifest.capabilities.downloads === true, "extractor pack must advertise download support");
  assert(typeof context.resolveExtractor === "function", "shared resolver is not exported");
  assert(hostsOf("Uqload").includes("uqload.vc"), "Uqload .vc alias missing");
  assert(hostsOf("Voe").includes("derricknationtop.com"), "current VOE aliases missing");
  assert(hostsOf("Smoothpre").includes("vidhigh-play.com"), "current Smoothpre aliases missing");

  // Every descriptor is callable: a broken name/handler must not make the
  // shared download registry throw and hide the other servers.
  mode = "empty";
  for (const row of declared) {
    const result = await context.resolveExtractor(row.name, row.mainUrl + "/e/test", "https://source.example/");
    assert(Array.isArray(result), `${row.name} did not return a link array`);
  }

  // Hosts handled by the common packed-player path must all yield a direct
  // downloadable file from ordinary <video>/<source> markup.
  mode = "generic";
  for (const name of ["Uqload", "Vidoza", "StreamWish", "Filelions", "LuluStream", "Upstream", "SuperVideo", "Vidzy", "Vidara", "Smoothpre", "FSvid", "Lecteur"]) {
    const result = await context.resolveExtractor(name, "https://generic.example/e/test", "https://source.example/");
    assert(result.some((link) => /\.mp4(?:$|\?)/i.test(link.url)), `${name} generic download fixture failed`);
  }

  mode = "vtbe";
  let links = await context.resolveExtractor("Vtbe", "https://vtbe.to/e/abc", null);
  assert(links.length === 1 && links[0].url === "https://vtbe.cdn/master.m3u8", "Vtbe fixture failed");

  mode = "streamlare";
  links = await context.resolveExtractor("Streamlare", "https://streamlare.com/e/abc", null);
  assert(links.length === 1 && links[0].streamType === "HLS", "Streamlare API fixture failed");

  mode = "gofile";
  links = await context.resolveExtractor("Gofile", "https://gofile.io/d/Folder99", null);
  assert(links.length === 1 && links[0].headers.Cookie === "accountToken=account-token", "Gofile fixture failed");

  console.log("Pack extracteurs: fixtures Vtbe, Streamlare et Gofile valides.");
})().catch((error) => {
  console.error(error.stack || error);
  process.exit(1);
});
