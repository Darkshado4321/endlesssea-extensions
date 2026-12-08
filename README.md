# Endless Sea — dépôt d'extensions

Dépôt officiel des extensions `.esx` d'Endless Sea : l'index, les modules compilés et leurs icônes.

## Ajouter ce dépôt

Dans Endless Sea : **Paramètres → Dépôts → Ajouter**, puis colle cette adresse :

```
https://raw.githubusercontent.com/Darkshado4321/endlesssea-extensions/main/index.json
```

L'application lit l'index, affiche le catalogue et installe ou met à jour chaque extension à la demande.

## Contenu

**26 extensions** · version d'index **196** · 12 réservées aux adultes.

| Extension | Identifiant | Version | Langues | Types |
|---|---|---|---|---|
| ADKami 🔞 | `dev.endlesssea.ext.adkami` | 1.5.6 | fr | ANIME, SERIES |
| Afterdark | `dev.endlesssea.ext.afterdark` | 1.5.6 | fr | MOVIE, SERIES |
| Anime-Sama | `dev.endlesssea.ext.animesama` | 1.5.6 | fr | ANIME, MOVIE |
| AnimoFlix | `dev.endlesssea.ext.animoflix` | 1.5.6 | fr | ANIME, MOVIE |
| Coflix | `dev.endlesssea.ext.coflix` | 1.5.6 | fr | MOVIE, SERIES, ANIME |
| CpasMieux | `dev.endlesssea.ext.cpasmieux` | 1.5.6 | fr | MOVIE, SERIES, ANIME |
| Eporner 4K (NSFW) 🔞 | `dev.endlesssea.ext.eporner` | 1.5.6 | fr, en | MOVIE |
| Frembed | `dev.endlesssea.ext.frembed` | 1.5.6 | fr | MOVIE, SERIES, ANIME |
| French-Stream | `dev.endlesssea.ext.frenchstream` | 1.5.6 | fr | MOVIE, SERIES, ANIME |
| HDSS (French-Stream) | `dev.endlesssea.ext.hdss` | 1.5.6 | fr | MOVIE, SERIES |
| HentaiVostFR (NSFW) 🔞 | `dev.endlesssea.ext.hentaivostfr` | 1.5.6 | fr | ANIME |
| HQPorner (NSFW) 🔞 | `dev.endlesssea.ext.hqporner` | 1.5.6 | en, fr | MOVIE |
| MissAV JAV (NSFW) 🔞 | `dev.endlesssea.ext.missav` | 1.5.6 | en, fr | MOVIE |
| MovieBox | `dev.endlesssea.ext.moviebox` | 1.5.6 | fr | MOVIE, SERIES, ANIME |
| Movix | `dev.endlesssea.ext.movix` | 1.5.6 | fr | MOVIE, SERIES, ANIME |
| MuiFlix (Cinepulse) | `dev.endlesssea.ext.muiflix` | 1.5.6 | fr | MOVIE, SERIES, ANIME |
| Noodlemagazine (NSFW) 🔞 | `dev.endlesssea.ext.noodlemagazine` | 1.5.6 | en, fr | MOVIE |
| Pornhub (NSFW) 🔞 | `dev.endlesssea.ext.pornhub` | 1.5.6 | en, fr | MOVIE |
| PornOne (NSFW) 🔞 | `dev.endlesssea.ext.pornone` | 1.5.6 | en, fr | MOVIE |
| TrendyPorn (NSFW) 🔞 | `dev.endlesssea.ext.trendyporn` | 1.5.6 | en, fr | MOVIE |
| Vostfree | `dev.endlesssea.ext.vostfree` | 1.5.6 | fr | ANIME, MOVIE |
| WatchHentai (NSFW) 🔞 | `dev.endlesssea.ext.watchhentai` | 1.5.6 | fr, en | ANIME |
| Wiflix (Flemmix) | `dev.endlesssea.ext.wiflix` | 1.5.6 | fr | MOVIE, SERIES |
| XalaFlix (Purstream) | `dev.endlesssea.ext.xalaflix` | 1.5.6 | fr | MOVIE, SERIES, ANIME |
| xHamster (NSFW) 🔞 | `dev.endlesssea.ext.xhamster` | 1.5.6 | en, fr | MOVIE |
| xVideos (NSFW) 🔞 | `dev.endlesssea.ext.xvideos` | 1.5.6 | en, fr | MOVIE |

## Organisation

| Chemin | Contenu |
|---|---|
| `index.json` | catalogue lu par l'application |
| `dist/<id>.esx` | module compilé |
| `icons/<id>.png` | icône 512×512 |

Chaque entrée de l'index porte la taille et l'empreinte SHA-256 de son `.esx` : l'application refuse un fichier qui ne correspond pas.

## Signaler une extension cassée

Les sites changent de domaine ou de lecteur sans prévenir. Ouvre une *issue* en précisant l'extension, ce que tu faisais et le message affiché.

## Licence

GPL-3.0.
