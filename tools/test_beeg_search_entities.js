#!/usr/bin/env node
const fs = require("fs");
const vm = require("vm");
const assert = require("assert");

const tags = [
  { tg_slug: "alice", tg_name: "Alice", tg_videos_count: 12, is_person: true },
  { tg_slug: "studio-x", tg_name: "Studio X", tg_videos_count: 5, is_owner: true },
  { tg_slug: "comedy", tg_name: "Comedy", tg_videos_count: 9 },
  { tg_slug: "empty", tg_name: "Empty", tg_videos_count: 0 },
];
const context = {
  console,
  log: () => {},
  setting: (_key, fallback) => fallback,
  http: {
    websocketOnce: async () => JSON.stringify([JSON.stringify(tags)]),
  },
};
vm.createContext(context);
vm.runInContext(fs.readFileSync("dist/beeg.js", "utf8"), context);

(async () => {
  const result = await vm.runInContext('search("ali", 1, {})', context);
  assert.strictEqual(result.hasNextPage, false);
  assert.strictEqual(result.items.length, 3);
  assert.deepStrictEqual(
    Array.from(result.items, (item) => item.resultKind).sort(),
    ["GENRE", "PERFORMER", "STUDIO"],
  );
  assert.ok(result.items.every((item) => item.actionQuery.startsWith("tag:")));
  assert.ok(result.items.every((item) => !item.url.includes("undefined")));
  console.log("Beeg search entities: OK");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
