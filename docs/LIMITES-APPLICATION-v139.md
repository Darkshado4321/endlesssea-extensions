# Limites de l'application — ce que le canal ne peut pas faire, et pourquoi

**Mesuré le 2026-12-30** (canal v138, 483 entrées). Chaque limite ci-dessous est
adossée à une observation faite pendant les passes W à AD, pas à une supposition.
Les chiffres viennent de `audit/verification-live.json` et de `ETAT-DES-LIEUX.md`.

---

## 1. Le bac à sable des extensions n'exécute pas de JavaScript de page

Une extension reçoit du **texte** et rend des **adresses**. Elle ne peut pas
exécuter le script du site.

| Ce qui est disponible | Ce qui ne l'est pas |
|---|---|
| `http.get`, `http.getFull`, `http.post`, `http.postFull` | pas de `HEAD`, pas de WebSocket, pas de flux en continu |
| `html.select` (sélecteurs type jQuery) | pas de DOM vivant, pas de `onclick` |
| `setting`, `encodeUrl`/`decodeUrl`, `base64Url*` | pas d'`atob` / `btoa` |
| `crypto.getRandomValues` | **pas de `crypto.subtle`** (aucun AES, aucun ECDSA natif) |
| `extractors.resolve` (le pack) | pas de module natif, pas de binaire |

**Conséquences mesurées**

- **MegaPlay** (AnimeKai) : le flux est en AES-256-CBC. Sans `crypto.subtle`, il a
  fallu **réécrire l'AES en JavaScript pur** dans le pack (tables GF(2⁸), base64url
  à la main). Ça marche — mais c'est 120 lignes pour un déchiffrement qui tiendrait
  en 3 avec WebCrypto.
- **AniWatch** (`mfw09.org`, `ntwwju5fb.org`) : le lecteur exige une **attestation**
  — paire de clés éphémère, signature du `nonce` serveur, `public_key` renvoyée.
  Signer en ECDSA P-256 sans WebCrypto supposerait de réécrire la courbe entière.
  **Piste close** pour cette raison précise.
- Les pages construites côté client (**HiAnime**, **Wiflix**, **VidCore**) ne
  laissent aucune adresse de lecteur dans le HTML : le bac à sable n'a rien à lire.
  Prouvé au banc Playwright : le navigateur, lui, déclenche des requêtes que le
  simple HTTP ne voit jamais.

## 2. Aucun navigateur : captcha, Cloudflare, anti-robot

| Site | Ce qui est renvoyé à une requête simple |
|---|---|
| `voe.sx/e/<id>` | **403**, 902 octets |
| `playmogo.com/e/<id>` | page **Cloudflare Turnstile** |
| `aniworld.bbflix.stream` | `CaptchaRequired: serveurs protégés` |
| `vidcore.io` | couche `_protection/v3/…/manifest.vfm` + sections chiffrées |
| `dailymotion`, `ok.ru`, `plex`, `tubi` | page applicative, flux derrière compte ou DRM |

Un captcha **est** la limite : il n'y a pas de « contournement propre » à écrire
dans une extension. Ces sources restent BLOQUÉ/PARTIEL, avec le motif consigné.

## 3. Pas de session persistante

Les cookies ne sont **pas** gérés par le canal : une extension qui en a besoin les
recopie à la main dans un en-tête (`asGet(url, referer, cookie)` pour Anime-Sama).
Il n'y a pas de bocal partagé entre appels, donc :

- pas de site qui demande une **connexion** (Private, PerfectGonzo, Dorcel, Plex…) ;
- pas de jeton lié à une **session** qu'il faudrait renouveler ;
- les jetons **liés à l'IP** (Uqload, DoodStream) fonctionnent parce qu'ils sont
  courts — mais expirent en quelques heures, d'où des flux qui « marchent puis non ».

## 4. Formats : MP4 / HLS seulement

`directLinksFrom` n'accepte que `.mp4`, `.webm`, `.m3u8`. Le **DASH** (`.mpd`) est
explicitement écarté. Une source qui n'offre que du DASH ou du DRM Widevine ne
donnera jamais de flux lisible, même avec un extracteur parfait.

C'est ce qui condamne les plateformes payantes (Plex, Tubi, Kanopy, Rakuten TV…)
et une bonne part des 74 PARTIEL « aucun lecteur dans la page ».

## 5. Le canal lit du texte, pas des octets

`http.getFull` rend `body` en **chaîne**. Aucune extension ne peut analyser un
fichier binaire (en-têtes MP4, init segments). Toute logique qui demanderait de
lire des octets est hors de portée.

C'est la raison de la **garde moteur** ajoutée en v137 : une URL qui *est* déjà un
fichier vidéo n'est plus téléchargée comme une page (le fichier Porn300 pèse
**87 Mo**) — on la rend telle quelle.

## 6. Les domaines tournent, le code ne tourne pas avec eux

Beaucoup de lecteurs changent de domaine toutes les quelques semaines :
`mfw09.org`, `ntwwju5fb.org`, `maxstream.org`, `frembed.blog/cv/lol/rest/top/xyz`,
`vidmoly.biz/net/to/sx`, `uqload.vc`…

- quand le lecteur expose une **API** (Frembed), une liste de domaines dans le pack
  suffit (v136 : Hdss réparé) ;
- quand le domaine tourne **sans API** (AniWatch), il n'y a rien à écrire : deviner
  le domaine du jour n'est pas une stratégie.

## 7. Limites de périmètre assumées

- **Pas de manga / d'image par image** (consigne produit) : 29 sources sorties du
  paquet vidéo, listées dans `HORS-PERIMETRE-VIDEO.md`.
- **Pas de redirection vers un service commercial** (consigne) : quand un site ne
  propose qu'un lien Crunchyroll (Adkami), le verdict reste PARTIEL et le motif est
  écrit — on ne remplace pas un site par un autre.
- **Pas de géo-contournement** : les 38 BLOQUÉ le sont par blocage régional, captcha
  ou compte obligatoire ; on ne proxifie pas.

## 8. Ce que l'application fait très bien (à l'inverse)

Pour être juste, la même architecture est excellente là où les sites sont simple :

- HTML statique + liens d'épisodes → Anime-Sama, NekoSama, VostFree, Coflix,
  CpasMieux, FrenchStream… (les 181 OK) ;
- **API JSON publique** → MangaKawaii-like, NekoSama (`search.json`), HdHub4u
  (Typesense), Frembed (`/api/films`), MegaPlay (`/stream/getSources`) ;
- **obfuscation légère mais décodable** → c'est le terrain de jeu idéal : le
  déchiffrement AES de MegaPlay ou le `links[]` de Frembed se font en quelques
  dizaines de lignes, sans navigateur.

## 9. Conclusion honnête

| Barrière | Franchissable dans le canal ? |
|---|---|
| HTML à parser, liens à suivre | **oui** |
| API JSON, même cachée derrière un en-tête | **oui** (MegaPlay : `X-Requested-With`) |
| Chiffrement symétrique simple | **oui**, en réécrivant l'AES en JS pur |
| Pages construites par JavaScript | **non** (pas de moteur JS) |
| Captcha / Turnstile | **non** |
| Attestation signée (ECDSA) | **non** (pas de WebCrypto) |
| Compte, DRM, DASH, géo-blocage | **non** |

Sur les 483 entrées : **181 OK**, **148 PARTIEL** dont **131 sans flux à donner**
(le site n'en met pas, ou n'en met que derrière un lecteur inaccessible),
**116 CASSÉ** (le site lui-même est en panne), **38 BLOQUÉ**.
Autrement dit : le canal a récupéré à peu près tout ce qui était récupérable sans
navigateur ni compte — le reste demande des capacités que le bac à sable n'a pas.
