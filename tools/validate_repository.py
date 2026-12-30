#!/usr/bin/env python3
"""Valide l'index publié et ses scripts sans accès réseau."""
from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / "index.json"
STABLE_INDEX = ROOT / "index.stable.json"
FULL_INDEX = ROOT / "index.full.json"
REQUIRED = {
    "id", "name", "version", "versionName", "apiVersion", "minAppVersion",
    "kind", "apkUrl", "size", "sha256", "languages", "types", "description",
    "nsfw", "sourceUrl",
}
ALLOWED_TYPES = {"MOVIE", "SERIES", "ANIME", "LIVE", "MUSIC", "PACK", "OTHER"}


def fail(message: str) -> None:
    errors.append(message)


def local_asset(url: str) -> Path | None:
    path = urlsplit(url).path
    marker = "/main/"
    if marker not in path:
        return None
    relative = path.split(marker, 1)[1]
    candidate = (ROOT / relative).resolve()
    return candidate if candidate.is_relative_to(ROOT) else None


errors: list[str] = []
data = json.loads(INDEX.read_text(encoding="utf-8"))
version = data.get("version")
entries = data.get("extensions")
if not isinstance(version, int) or version < 1:
    fail("index.version doit être un entier positif")
if data.get("channel") not in {"STABLE", "FULL"}:
    fail("index.channel doit valoir STABLE ou FULL sur la branche main")
if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(data.get("verifiedAt", ""))):
    fail("index.verifiedAt doit être une date ISO YYYY-MM-DD")
if not isinstance(entries, list) or not entries:
    fail("index.extensions doit être une liste non vide")
    entries = []

# Le catalogue complet préserve aussi les sources partielles, bloquées ou
# temporairement en panne. Les contrôles structurels, tailles et empreintes
# s'appliquent à toutes ; les exigences de parseur spécifique ne concernent
# que le sous-ensemble effectivement validé dans index.stable.json.
stable_data = json.loads(STABLE_INDEX.read_text(encoding="utf-8")) if STABLE_INDEX.is_file() else data
stable_ids = {
    entry.get("id") for entry in stable_data.get("extensions", [])
    if isinstance(entry, dict) and isinstance(entry.get("id"), str)
}

seen_ids: set[str] = set()
referenced_scripts: set[Path] = set()
detail_fingerprints: dict[str, list[str]] = {}
for position, entry in enumerate(entries, 1):
    label = entry.get("id") or f"entrée #{position}"
    missing = sorted(REQUIRED - entry.keys())
    if missing:
        fail(f"{label}: champs manquants: {', '.join(missing)}")
    ext_id = entry.get("id")
    if not isinstance(ext_id, str) or not ext_id.startswith("dev.endlesssea."):
        fail(f"{label}: identifiant invalide")
    elif ext_id in seen_ids:
        fail(f"{label}: identifiant dupliqué")
    else:
        seen_ids.add(ext_id)
    if entry.get("kind") != "JS":
        fail(f"{label}: kind doit valoir JS")
    if not isinstance(entry.get("version"), int) or entry.get("version", 0) < 1:
        fail(f"{label}: version invalide")
    if not isinstance(entry.get("versionName"), str) or not entry.get("versionName"):
        fail(f"{label}: versionName manquante")
    if not isinstance(entry.get("nsfw"), bool):
        fail(f"{label}: nsfw doit être booléen")
    if not isinstance(entry.get("languages"), list) or not entry.get("languages"):
        fail(f"{label}: languages doit être une liste non vide")
    types = entry.get("types")
    if not isinstance(types, list) or any(t not in ALLOWED_TYPES for t in types):
        fail(f"{label}: types invalides: {types!r}")
    source_url = entry.get("sourceUrl", "")
    parsed_source = urlsplit(source_url)
    allowed_schemes = {"https"} if ext_id in stable_ids else {"http", "https"}
    if parsed_source.scheme not in allowed_schemes or not parsed_source.hostname:
        fail(f"{label}: sourceUrl invalide")

    script = local_asset(str(entry.get("apkUrl", "")))
    if script is None or script.parent != ROOT / "dist" or script.suffix != ".js":
        fail(f"{label}: apkUrl ne vise pas dist/*.js sur la branche main")
        continue
    referenced_scripts.add(script)
    if not script.is_file():
        fail(f"{label}: script absent: {script.relative_to(ROOT)}")
        continue
    payload = script.read_bytes()
    if entry.get("size") != len(payload):
        fail(f"{label}: size={entry.get('size')} mais fichier={len(payload)}")
    actual_hash = hashlib.sha256(payload).hexdigest()
    if entry.get("sha256") != actual_hash:
        fail(f"{label}: sha256 ne correspond pas au script publié")

    # Une source du canal stable doit être un véritable adaptateur du site,
    # pas une configuration générique copiée sur des centaines de domaines.
    if types and ext_id in stable_ids:
        text = payload.decode("utf-8", errors="replace")
        for exported in ("categories", "getMainPage", "search", "load", "loadLinks"):
            if not re.search(rf"async function {exported}\s*\(", text):
                fail(f"{label}: fonction obligatoire absente: {exported}")
        categories_match = re.search(
            r"async function categories\s*\([^)]*\)\s*\{([\s\S]*?)\n\}", text,
        )
        # Certaines extensions rendent une constante CATEGORIES pour éviter de
        # recréer les objets. On compte donc les clés déclarées dans le script,
        # tout en exigeant bien la fonction publique ci-dessus.
        category_count = len(re.findall(r"\bkey\s*:", text)) if categories_match else 0
        if category_count < 2:
            fail(f"{label}: au moins 2 catalogues propres au site sont requis")
        details_match = re.search(
            r"async function load\([^)]*\)\s*\{([\s\S]*?)(?=\nasync function loadLinks\()",
            text,
        )
        if not details_match or len(details_match.group(1).strip()) < 600:
            fail(f"{label}: parseur de fiche spécifique trop court ou absent")
        else:
            normalized = re.sub(r"\s+", " ", details_match.group(1)).strip()
            fingerprint = hashlib.sha256(normalized.encode("utf-8")).hexdigest()
            detail_fingerprints.setdefault(fingerprint, []).append(str(label))

# Le canal principal peut volontairement rester petit. Les scripts historiques
# ne sont pas des orphelins s'ils sont conservés dans le catalogue FULL séparé,
# qui n'est jamais présenté comme une validation de fonctionnement.
archived_scripts: set[Path] = set()
if FULL_INDEX.is_file():
    full_data = json.loads(FULL_INDEX.read_text(encoding="utf-8"))
    for archived in full_data.get("extensions", []):
        if isinstance(archived, dict):
            script = local_asset(str(archived.get("apkUrl", "")))
            if script is not None:
                archived_scripts.add(script)
all_scripts = set((ROOT / "dist").glob("*.js"))
for orphan in sorted(all_scripts - referenced_scripts - archived_scripts):
    fail(f"script orphelin absent des catalogues: {orphan.relative_to(ROOT)}")
for same_details in detail_fingerprints.values():
    if len(same_details) > 1:
        fail("parseur de fiche générique dupliqué entre : " + ", ".join(same_details))

# Le pack doit revendiquer ses domaines. Sans @extractors, l'application le
# charge comme un unique repli générique : les fonctions spécialisées
# (DoodStream, Streamlare, Gofile...) ne sont alors jamais appelées.
pack = ROOT / "dist" / "extractors-pack.js"
if pack.is_file():
    source = pack.read_text(encoding="utf-8")
    extractor_lines = re.findall(r"^\s*//\s*@extractors\s+(\[.+\])\s*$", source, re.MULTILINE)
    if len(extractor_lines) > 1:
        fail(f"extractors-pack.js: {len(extractor_lines)} lignes @extractors concurrentes")
    match = re.search(r"^\s*//\s*@extractors\s+(\[.+\])\s*$", source, re.MULTILINE)
    if not match:
        fail("extractors-pack.js: ligne @extractors absente")
    else:
        try:
            descriptors = json.loads(match.group(1))
        except json.JSONDecodeError as exc:
            fail(f"extractors-pack.js: @extractors invalide: {exc}")
            descriptors = []
        names = [item.get("name") for item in descriptors if isinstance(item, dict)]
        hosts = [host for item in descriptors if isinstance(item, dict) for host in item.get("hosts", [])]
        if len(descriptors) != 44:
            fail(f"extractors-pack.js: 44 extracteurs attendus, {len(descriptors)} trouvés")
        if len(names) != len(set(names)):
            fail("extractors-pack.js: noms d'extracteurs dupliqués")
        if len(hosts) != len(set(hosts)):
            fail("extractors-pack.js: domaines revendiqués en double")
        for required in ("DoodStream", "Voe", "Streamlare", "Gofile", "Krakenfiles", "GXPlayer"):
            if required not in names:
                fail(f"extractors-pack.js: extracteur requis absent: {required}")

if errors:
    print("Index d'extensions invalide :")
    for error in errors:
        print(f"- {error}")
    raise SystemExit(1)
print(f"Index v{version} valide : {len(entries)} entrées, tailles et SHA-256 conformes.")
