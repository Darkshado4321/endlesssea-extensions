#!/usr/bin/env node
/** Audit statique/exécutable des rubriques déclarées par les extensions JS. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

async function categoriesOf(file) {
  const context = {
    console,
    log: () => {},
    setting: (_key, fallback) => fallback,
    http: {}, html: {}, extractors: {},
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(file, "utf8"), context, { filename: file });
  const raw = await vm.runInContext(
    'typeof categories === "function" ? categories() : []',
    context,
  );
  return Array.from(raw || [], (row) => ({
    key: String(row.key || ""),
    title: String(row.title || ""),
  }));
}

(async () => {
  const files = fs.readdirSync("dist")
    .filter((name) => name.endsWith(".js") && name !== "extractors-pack.js")
    .sort();
  const rows = [];
  for (const name of files) {
    try {
      const categories = await categoriesOf(path.join("dist", name));
      rows.push({ name, categories, needsEnrichment: categories.length < 4 });
    } catch (error) {
      rows.push({ name, categories: [], needsEnrichment: true, error: String(error) });
    }
  }
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(rows, null, 2));
    return;
  }
  console.log("# Audit des catalogues\n");
  console.log("| Extension | Rubriques | État | Exemples |");
  console.log("|---|---:|---|---|");
  for (const row of rows) {
    const state = row.error ? "Erreur" : row.needsEnrichment ? "À enrichir" : "Correct";
    const examples = row.categories.slice(0, 5).map((c) => c.title).join(", ");
    console.log(`| ${row.name} | ${row.categories.length} | ${state} | ${examples} |`);
  }
  const poor = rows.filter((row) => row.needsEnrichment).map((row) => row.name);
  console.log(`\nPriorité suivante : ${poor.join(", ") || "aucune"}.`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
