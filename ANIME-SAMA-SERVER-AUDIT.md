# Audit des serveurs Anime-Sama

Vérification directe réalisée le 4 octobre 2026 sur `anime-sama.tv`.

## Périmètre

- 48 fiches prises depuis le catalogue public.
- 50 pages saison/langue actives inspectées.
- Variantes rencontrées dans cet échantillon : 39 VOSTFR, 9 VF et 2 VA.
- Les métadonnées `epsMeta` ont été utilisées pour compter les lecteurs sans résoudre ni télécharger les vidéos.

## Résultats utiles

Hôtes actifs les plus présents dans l'échantillon :

| Hôte déclaré | Occurrences | Extracteur attendu |
|---|---:|---|
| ansembed.net | 703 | AnsEmbed |
| uqload.vc | 619 | Uqload |
| voe.sx | 366 | VOE |
| sendvid.com | 226 | SendVid |
| megankiddifference.com | 178 | VOE |
| derricknationtop.com | 97 | VOE |
| vk.com | 60 | VK Video |
| minochinos.com | 56 | Smoothpre |
| teresapoliticallearn.com | 24 | VOE |
| dingtezuni.com | 20 | Smoothpre |
| vidhigh-play.com | 6 | Smoothpre |

Des alias VOE moins fréquents ont également été observés : `shanelocaldog.com`, `claireguessthousand.com`, `jamespatterncamera.com`, `susanexpectcare.com` et `shannoncoldalready.com`.

`oneupload.to` et `embed4me.com` sont encore déclarés par certaines anciennes entrées mais restent exclus de l'annonce des serveurs : ils sont connus comme lecteurs morts/non exploitables.

## Défauts confirmés et corrigés

1. Les cases vides des tableaux `epsN` étaient supprimées. Tous les lecteurs placés après une case vide étaient donc décalés vers le mauvais épisode.
2. L'extension ignorait `epsMeta`. Comme les nouvelles entrées sont des identifiants `lien:…`, la fiche ne pouvait annoncer la majorité des serveurs disponibles.
3. `uqload.vc` et plusieurs domaines jetables VOE/Smoothpre actifs n'étaient pas inscrits dans les extracteurs natifs.
4. Les langues rares n'étaient sondées que pour les œuvres ayant au plus trois panneaux. Elles disparaissaient donc des longues séries.

Les tableaux conservent maintenant leurs positions, `epsMeta` alimente la liste des serveurs, tous les dossiers de langue connus sont vérifiés et les alias observés sont couverts par les extracteurs natifs.

## Vérification de la chaîne téléchargeable

Un identifiant actif de l'échantillon a été résolu via `/api/lien.php` vers AnsEmbed. La page AnsEmbed correspondante expose bien un manifeste HLS `.m3u8`. Après passage par l'extracteur natif, ce type de lien est classé `HLS` et donc accepté par le moteur de téléchargement Endless Sea. Les pages d'embed ne doivent plus être présentées comme non téléchargeables simplement parce que leur URL initiale n'est pas encore le manifeste vidéo.
