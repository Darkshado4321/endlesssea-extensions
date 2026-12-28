#!/usr/bin/env python3
"""Crée un brouillon d'extension Endless Sea sans masquer le travail propre au site."""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


def slugify(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--name", required=True)
    parser.add_argument("--base", required=True, help="URL HTTPS du site")
    parser.add_argument("--id", dest="extension_id")
    parser.add_argument("--lang", default="fr")
    parser.add_argument("--types", default="MOVIE,SERIES")
    parser.add_argument("--nsfw", action="store_true")
    parser.add_argument("--search", choices=("HTML", "API", "WEBSOCKET"), default="HTML")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()

    parsed = urlsplit(args.base)
    if parsed.scheme != "https" or not parsed.hostname:
        parser.error("--base doit être une URL HTTPS complète")
    slug = slugify(args.name)
    ext_id = args.extension_id or f"dev.endlesssea.ext.{slug.replace('-', '')}"
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,127}", ext_id):
        parser.error("identifiant invalide")
    types = [x.strip().upper() for x in args.types.split(",") if x.strip()]
    if not types or any(x not in {"MOVIE", "SERIES", "ANIME"} for x in types):
        parser.error("--types accepte MOVIE,SERIES,ANIME")

    out_dir = ROOT / "drafts" / slug
    if out_dir.exists() and not args.force:
        parser.error(f"{out_dir.relative_to(ROOT)} existe déjà (utiliser --force)")
    out_dir.mkdir(parents=True, exist_ok=True)

    manifest = {
        "id": ext_id,
        "name": args.name,
        "version": 1,
        "versionName": "0.1.0",
        "apiVersion": 1,
        "languages": [args.lang],
        "types": types,
        "permissions": ["INTERNET", "DOWNLOAD"] + (["WEBSOCKET"] if args.search == "WEBSOCKET" else []),
        "networkHosts": [],
        "author": {"name": "À compléter"},
        "description": {args.lang: f"Extension {args.name} — brouillon non publié"},
        "nsfw": args.nsfw,
        "sourceUrl": args.base.rstrip("/"),
    }
    marker = "// @manifest " + json.dumps(manifest, ensure_ascii=False, separators=(",", ":"))
    script = f'''{marker}
// BROUILLON : ne pas publier avant catalogue, recherche, fiche et lecture réels.
const BASE = {json.dumps(args.base.rstrip('/'))};

async function categories() {{
  // Remplacer par les vraies rubriques et routes de CE site.
  return [
    {{ key: "recent", title: "Nouveautés" }},
    {{ key: "popular", title: "Populaires" }},
  ];
}}

async function getMainPage(page, category) {{
  throw new Error("TODO {args.name}: implémenter le catalogue propre au site");
}}

async function search(query, page, filters) {{
  // Mode détecté pendant la création : {args.search}.
  throw new Error("TODO {args.name}: reproduire la recherche réelle du site");
}}

async function load(url) {{
  // Extraire uniquement les champs réellement fournis : titre, synopsis,
  // affiche, genres, année, statut, saisons et épisodes.
  throw new Error("TODO {args.name}: implémenter la fiche spécifique");
}}

async function loadLinks(payloadJson) {{
  throw new Error("TODO {args.name}: résoudre les lecteurs et leurs en-têtes");
}}

async function settings() {{
  return [
    {{
      key: "base_url", title: "Domaine {args.name}", type: "TEXT",
      defaultValue: BASE, category: "Réseau",
    }},
  ];
}}

try {{ globalThis.categories = categories; }} catch (e) {{}}
try {{ globalThis.getMainPage = getMainPage; }} catch (e) {{}}
try {{ globalThis.search = search; }} catch (e) {{}}
try {{ globalThis.load = load; }} catch (e) {{}}
try {{ globalThis.loadLinks = loadLinks; }} catch (e) {{}}
try {{ globalThis.settings = settings; }} catch (e) {{}}
'''
    (out_dir / f"{slug}.js").write_text(script, "utf-8")
    profile = {
        "name": args.name,
        "baseUrl": args.base.rstrip("/"),
        "searchTransport": args.search,
        "catalogsVerified": False,
        "detailsVerified": False,
        "playbackVerified": False,
        "notes": [
            "Documenter les routes et sélecteurs observés.",
            "Déclarer chaque hôte secondaire dans networkHosts.",
            "Ne jamais promouvoir sur la seule base d'un HTTP 200.",
        ],
    }
    (out_dir / "site-profile.json").write_text(
        json.dumps(profile, ensure_ascii=False, indent=2) + "\n", "utf-8"
    )
    (out_dir / "README.md").write_text(
        f"# {args.name}\n\nBrouillon généré. Compléter l'adaptateur propre au site, puis le faire passer par la CI stable.\n",
        "utf-8",
    )
    print(out_dir.relative_to(ROOT))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
