# À faire — ce qu'il reste à améliorer, par ordre de rendement

**État au 2026-12-30, canal v139** (pack 1.13.0).
Compagnons dans ce dossier : `ETAT-DES-LIEUX.md` (les 483 entrées et leur motif),
`LIMITES-APPLICATION.md` (ce que le bac à sable ne permet pas),
`a-faire.csv` (les 301 sources non-OK, une ligne chacune, avec l'action proposée).

## Où on en est

| Verdict | Entrées |
|---|---:|
| OK (catalogue + fiche + flux mesuré) | **182** |
| PARTIEL (lisible, aucun flux) | **147** |
| CASSÉ (le site lui-même est en panne) | **116** |
| BLOQUÉ (géo, captcha, compte) | **38** |

Dernière passe : **WatchNow / MyUpload décodé** (`myupload.us/embed/<id>` →
`watchnow*.space`, jeton de session lu dans la page, `master.m3u8?t=<jeton>`) →
**Desisins PARTIEL → OK, 1 flux**.

---

## P1 — Réparer les 3 extracteurs qui existent déjà mais ne rendent rien

| Source | Constat | Action | Effort |
|---|---|---|---|
| `aniworld` | hôtes Vidmoly/Filemoon/Voe **couverts par le pack**, 0 flux ; l'extension lève `CaptchaRequired` sur la page de serveurs | distinguer « captcha sur la page de liens » de « captcha sur le flux » : tenter les serveurs un par un et garder ceux qui répondent | M |
| `rarefilmm` | hôte couvert, 0 flux | relire la fiche : le lecteur est peut-être dans un `<source>` ou un JSON | S |
| `sxyprn` | hôte couvert, 0 flux | vérifier le Referer exigé par l'hébergeur | S |

**Gain attendu : jusqu'à 3 sources OK.** Ce sont les seules où le travail est
borné (l'hôte est connu, il ne reste qu'à trouver pourquoi il ne rend rien).

## P2 — Les 17 « boucles auto-embed »

17 extensions renvoient **leur propre page** comme lecteur : le moteur la
retélécharge pour rien et le diagnostic devient faux (« 1 lecteur » qui est la
fiche elle-même). Liste dans `a-faire.csv` (colonne `action`).

- Action : dans le ramassage, **écarter toute adresse dont l'hôte est celui du
  site** quand on cherche un lecteur.
- Gain : aucun flux de plus, mais **17 diagnostics justes** et un aller-retour
  HTTP en moins par fiche.

## P3 — Écrire un extracteur pour un hôte encore inconnu (12 sources)

| Source | Lecteur vu | Faisabilité mesurée |
|---|---|---|
| `putlockers` | `moviesapi.to` | **DNS ne résout plus** au dernier test → à re-tester avant tout |
| `movies2watch` | `vidy.st`, `vidcore.io`, `vidsrc.sh` | `vidcore.io` = couche `_protection/v3/…` (chiffrée) ; `vidsrc.sh` = redirection publicitaire ; **faible espoir** |
| `banglaplex` | `plextream.work` → `abyssplayer.com` | abyssplayer déjà écarté (protégé) |
| `dorcel` | `contentnotif.dorcel.com` | DRM : **impossible** |
| `familyporn` | `watchstreamhd.com` | déjà écarté par le passé (vide) |
| `horny69` | `octastream.online` | **à tester** : ce n'est pas encore dans nos échecs |
| `latestpornvideo` | `playmogo.com`, `apiguinee.org` | playmogo = Turnstile ; apiguinee **à tester** |
| `livetv` | `livetv954.me` | **à tester** (direct, souvent m3u8 nu) |
| `rezka` | `api.datavex.ws` | API privée, probablement signée |
| `sexfilm` | `filmcdm.top`, `my3cloud.com`, `eurolive.com` | my3cloud déjà écarté |
| `aniwatch` | `mfw09.org`, `ntwwju5fb.org`, `playmogo.com` | attestation ECDSA + Turnstile : **impossible** (documenté) |
| `anirex` | `127.0.0.1:8080` | adresse bidon dans le JS du site : **rien à faire** |

**Vraiment testables : `octastream.online`, `apiguinee.org`, `livetv954.me`,
`moviesapi.to` (si DNS revient).** Soit 4 candidats, gain attendu 0 à 4 sources.

## P4 — Trier les 116 CASSÉ (travail de propreté, pas de code)

116 sources sont cassées **chez elles** (domaine mort, catalogue vide, 404).
Deux options, à trancher :

1. **les retirer du canal** (moins de bruit pour l'utilisateur, moins de sondes) ;
2. **les garder** avec leur motif visible (le canal reste un annuaire complet).

Recommandation : les garder **mais** les marquer `broken`, et re-sonder une fois
par mois au lieu de chaque passe. Le fichier `a-faire.csv` donne déjà le motif.

## P5 — Outillage : rendre tout ça rejouable en une commande

| À faire | Pourquoi |
|---|---|
| `make check` = `rebuild_dist` + `validate_milly` + sonde de non-régression des 20 OK les plus fragiles | aujourd'hui c'est une liste de commandes tapées à la main (voir `RAPPORT`, section « Commandes ») |
| re-sonde planifiée (cron) des PARTIEL, écriture automatique dans `verification-live.json` | les verdicts périmés ont coûté **6 erreurs** détectées en passe Z, **3** en AB |
| test unitaire du déchiffreur AES MegaPlay **contre `openssl`** dans le dépôt | il a été vérifié une fois, à la main |
| `etat_des_lieux.py` et `a_faire.py` déjà écrits : les brancher dans `build_livraison.py` | cette passe les a écrits, il reste à les automatiser à chaque livraison |
| sonde de **durée** par extension | une fiche qui met 30 s est un bug d'expérience utilisateur, pas seulement de flux |

## P6 — Côté application (ce que l'utilisateur voit)

- **afficher le motif** de non-fonctionnement à côté de chaque source
  (`a-faire.csv` et `ETAT-DES-LIEUX.md` le fournissent déjà, source par source) ;
- **marquer « instable »** (aujourd'hui `hdss`, `javmost` alternent 404/200 selon
  l'heure) plutôt que de laisser l'utilisateur croire à une panne de l'app ;
- **filtrer / trier par verdict** : proposer par défaut les 182 OK ;
- **prévenir quand un flux expire** : les jetons WatchNow/Uqload/Dood sont liés à
  l'IP et à une heure — un flux qui « marchait hier » n'est pas un bug.

## P7 — À ne pas refaire (échecs mesurés, avec la raison)

| Piste | Pourquoi c'est clos |
|---|---|
| `voe.sx` | **403** (902 o) sans navigateur complet |
| `playmogo.com` | Cloudflare **Turnstile** |
| `mfw09.org` / `ntwwju5fb.org` (AniWatch) | **attestation ECDSA** du nonce + détection `__playwright|__puppeteer` |
| `aniworld` (serveurs animés) | `CaptchaRequired` |
| `jav.guru` | chaîne décodée (token hexadécimal inversé) → `maxstream.org` qui répond **« Video pages disabled »** |
| `maxstream.org` | XFileSharing avec pages vidéo désactivées |
| `abyssplayer.com`, `kokoflix`, `my3cloud`, `vidy.st`, `watchstreamhd.com`, `sxyprn` (déjà sondés) | lecteurs protégés ou vides |
| `vidsrc.sh` | redirection publicitaire, pas de lecteur |
| `vidcore.io` | couche `_protection/v3` chiffrée |
| `cinetimes`, `voirfilm`/`voirserie` | bases de données TMDB, **aucun lecteur** (bande-annonce YouTube + liens commerciaux) |
| `adkami` | ne propose qu'une redirection **Crunchyroll** (pas de redirection commerciale, par consigne) |
| `wiflix` | aucune requête vidéo pour un visiteur anonyme |
| CDNVideoHub (`plapi.cdnvideohub.com`) | `200` mais `items: []` quel que soit le paramètre |
| HiAnime | page 100 % JS, l'identifiant d'épisode n'est pas dans le HTML |

## P8 — Cadence proposée

1. **Une fois par semaine** : re-sonde des 147 PARTIEL + des 20 OK fragiles →
   `verification-live.json` mis à jour, écarts expliqués (comme en passe Z/AB).
2. **À chaque passage** : au maximum **une famille** traitée jusqu'au bout
   (FR, anime, 18+, séries US), avec avant/après mesuré et contrôle de causalité.
3. **À chaque livraison** : `ETAT-DES-LIEUX.md` et `a-faire.csv` régénérés,
   rapport mis à jour, zip du canal et du paquet vidéo.
4. **Règle de conduite** : pas de verdict relevé sans `debug_one` **et**
   `live_probe`; pas de gain annoncé sans test de causalité (garde désactivée).

## Définition de « fini »

On peut considérer la chasse terminée quand :

- les **182 OK** ne bougent plus d'une passe à l'autre (aucune régression) ;
- les **147 PARTIEL** ont tous un motif écrit (c'est fait : `ETAT-DES-LIEUX.md`) ;
- les **4 candidats testables** de la P3 ont été tranchés (oui/non, avec preuve) ;
- les **3 extracteurs de la P1** rendent un flux ou sont déclarés impossibles.
