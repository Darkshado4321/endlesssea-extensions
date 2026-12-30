# État des lieux — les 483 entrées, verdict et motif

Document **engendré** par `work/milly/tools/etat_des_lieux.py` à partir de
`audit/verification-live.json` (le verdict) et de `audit/probe-*.json` (les
journaux de sonde). Rien n'est déduit sans trace : quand le motif n'est pas
dans les journaux, la ligne le dit.

Mesure du **2026-12-30**, canal v138, pack 1.12.0.

## Vue d'ensemble

| Verdict | Entrées | Ce que ça veut dire |
|---|---:|---|
| **OK** | 182 | catalogue + fiche + **flux mesuré** |
| **PARTIEL** | 147 | lisible (catalogue, recherche, fiche) mais **aucun flux** au moment de la sonde |
| **CASSÉ** | 116 | même le catalogue ne se lit plus |
| **BLOQUÉ** | 38 | accès refusé (géo, captcha, compte) |

## Par type de contenu (toutes entrées)

| Type déclaré | Entrées |
|---|---:|
| MOVIE | 337 |
| ANIME | 128 |
| SERIES | 7 |
| MOVIE / SERIES | 4 |
| MOVIE / SERIES / ANIME | 3 |
| ANIME / SERIES | 2 |
| ? | 1 |
| ANIME / MOVIE / SERIES | 1 |

## Les PARTIEL, par cause

| Cause | Sources |
|---|---:|
| aucun lecteur dans la page | 74 |
| lecteur absent ou sans flux sur le titre sonde | 36 |
| hébergeur hors pack, ou page sans lien exploitable | 20 |
| accès refusé (403) | 4 |
| page introuvable (404) | 4 |
| CASSÉ → PARTIEL | 3 |
| hébergeurs confiés au pack (Vidmoly, Filemoon, Voe) sans flux rendu | 1 |
| catalogue vide | 1 |
| Fiches derrière un défi Cloudflare Turnstile (challenges.cloudflare.com) | 1 |
| PARTIEL | 1 |
| hébergeurs confiés au pack (OkRu) sans flux rendu | 1 |
| hébergeurs confiés au pack (Vidara, LuluStream, DoodStream) sans flux rendu | 1 |

## Les PARTIEL, une par une

| Extension | slug | flux | motif relevé | hors périmètre image |
|---|---|---:|---|---|
| 123Movies | `123movies` | 0 | aucun lecteur dans la page | — |
| 1Movies | `1movies` | 0 | aucun lecteur dans la page | — |
| 1Waves | `1waves` | 0 | aucun lecteur dans la page | — |
| 7digital | `7digital` | 0 | aucun lecteur dans la page | — |
| ADKami | `adkami` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| ADN | `adn` | 0 | aucun lecteur dans la page | — |
| Aki | `aki` | 0 | aucun lecteur dans la page | — |
| AllMovieLand | `allmovieland` | 0 | CASSÉ → PARTIEL : catalogue de nouveau lisible (mesure du 2026-12-30) | — |
| Anichi | `anichi` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| AniKoto | `anikoto` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| AnimeCloud | `animecloud` | 0 | aucun lecteur dans la page | — |
| AnimeFreak | `animefreak` | 0 | aucun lecteur dans la page | — |
| AnimeHeaven | `animeheaven` | 0 | aucun lecteur dans la page | — |
| AnimeJoy | `animejoy` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| Animekhor | `animekhor` | 0 | aucun lecteur dans la page | — |
| AnimeLab | `animelab` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| AnimeNoSub | `animenosub` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| AnimeNova | `animenova` | 0 | aucun lecteur dans la page | — |
| AnimePlay | `animeplay` | 0 | aucun lecteur dans la page | — |
| Animesalt | `animesalt` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| AnimeStars | `animestars` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| AnimesUltra | `animesultra` | 0 | aucun lecteur dans la page | — |
| AnimeWorld | `animeworld` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| Anirex | `anirex` | 0 | aucun lecteur dans la page | — |
| AniWatch | `aniwatch` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| AniWaves | `aniwaves` | 0 | aucun lecteur dans la page | — |
| Aniworld | `aniworld` | 0 | hébergeurs confiés au pack (Vidmoly, Filemoon, Voe) sans flux rendu | — |
| AsuraScans | `asurascans` | 0 | lecteur absent ou sans flux sur le titre sonde | oui |
| AZMovies | `azmovies` | 0 | aucun lecteur dans la page | — |
| BanglaPlex | `banglaplex` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| Bflix | `bflix` | 0 | aucun lecteur dans la page | — |
| Cineb | `cineb` | 0 | aucun lecteur dans la page | — |
| Cinefreak | `cinefreak` | 0 | aucun lecteur dans la page | — |
| CinemaFlix | `cinemaflix` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| CineMaterial | `cinematerial` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| Cinetimes | `cinetimes` | 0 | catalogue vide | — |
| DocumentaryHeaven | `documentaryheaven` | 0 | aucun lecteur dans la page | — |
| DocumentaryNet | `documentarynet` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| DocumentaryWorld | `documentaryworld` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| Donghuastream | `donghuastream` | 0 | aucun lecteur dans la page | — |
| Dorcel | `dorcel` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| DramaCool | `dramacool` | 0 | aucun lecteur dans la page | — |
| E-Hentai | `ehentai` | 0 | hébergeur hors pack, ou page sans lien exploitable | oui |
| FamilyPorn | `familyporn` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| FilmsForAction | `filmsforaction` | 0 | aucun lecteur dans la page | — |
| FilmStreaming | `filmstreaming` | 0 | Fiches derrière un défi Cloudflare Turnstile (challenges.cloudflare.com) : le lecteur n'est pas accessible sans navigateur. Chef-lieu : sections /torrents-films/ et /torrents-series/. | — |
| FlameComics | `flamecomics` | 0 | lecteur absent ou sans flux sur le titre sonde | oui |
| Fmovies | `fmovies` | 0 | aucun lecteur dans la page | — |
| FourKHDHub | `fourkhdhub` | 0 | aucun lecteur dans la page | — |
| FreeDocumentaryVault | `freedocumentaryvault` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| Free Music Archive | `freemusicarchive` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| Frembed | `frembed` | 0 | accès refusé (403) | — |
| FullHDFilmizlesene | `fullhdfilmizlesene` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| Goojara | `goojara` | 0 | aucun lecteur dans la page | — |
| Happy2hub | `happy2hub` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| HDhub4u | `hdhub4u` | 0 | aucun lecteur dans la page | — |
| HentaiBee | `hentaibee` | 0 | page introuvable (404) | — |
| HentaiHaven | `hentaihaven` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| HentaiHub | `hentaihub` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| HentaiMama | `hentaimama` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| HentaiNest | `hentainest` | 0 | aucun lecteur dans la page | — |
| HentaiNexus | `hentainexus` | 0 | aucun lecteur dans la page | — |
| HentaiOcean | `hentaiocean` | 0 | aucun lecteur dans la page | — |
| HentaiRead | `hentairead` | 0 | aucun lecteur dans la page | — |
| HentaiSun | `hentaisun` | 0 | aucun lecteur dans la page | — |
| HentaiTube | `hentaitube` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| HiAnime | `hianime` | 0 | aucun lecteur dans la page | — |
| Hindmoviez | `hindmoviez` | 0 | aucun lecteur dans la page | — |
| Horny69 | `horny69` | 0 | accès refusé (403) | — |
| HStream | `hstream` | 0 | aucun lecteur dans la page | — |
| Idlix | `idlix` | 0 | aucun lecteur dans la page | — |
| IVI | `ivi` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| JavGuru | `javguru` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| JavMost | `javmost` | 0 | PARTIEL : instable — 522 le 30/12 au matin, 26 cartes le 30/12 après-midi | — |
| KissAnime | `kissanime` | 0 | aucun lecteur dans la page | — |
| KissAsian | `kissasian` | 0 | page introuvable (404) | — |
| Koreaye | `koreaye` | 0 | aucun lecteur dans la page | — |
| Latanime | `latanime` | 0 | aucun lecteur dans la page | — |
| LatestPornVideo | `latestpornvideo` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| LiveTV | `livetv` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| MangaBat | `mangabat` | 0 | lecteur absent ou sans flux sur le titre sonde | oui |
| MangaBox | `mangabox` | 0 | lecteur absent ou sans flux sur le titre sonde | oui |
| MangaFox | `mangafox` | 0 | lecteur absent ou sans flux sur le titre sonde | oui |
| MangaGo | `mangago` | 0 | lecteur absent ou sans flux sur le titre sonde | oui |
| MangaHere | `mangahere` | 0 | lecteur absent ou sans flux sur le titre sonde | oui |
| MangaHill | `mangahill` | 0 | lecteur absent ou sans flux sur le titre sonde | oui |
| MangaKalot | `mangakalot` | 0 | lecteur absent ou sans flux sur le titre sonde | oui |
| MangaKawaii | `mangakawaii` | 0 | aucun lecteur dans la page | oui |
| MangaOwl | `mangaowl` | 0 | lecteur absent ou sans flux sur le titre sonde | oui |
| MangaPark | `mangapark` | 0 | lecteur absent ou sans flux sur le titre sonde | oui |
| MangaTop | `mangatop` | 0 | lecteur absent ou sans flux sur le titre sonde | oui |
| MangaTown | `mangatown` | 0 | lecteur absent ou sans flux sur le titre sonde | oui |
| Megashare | `megashare` | 0 | aucun lecteur dans la page | — |
| Mmsvibex | `mmsvibex` | 0 | aucun lecteur dans la page | — |
| Molotov | `molotov` | 0 | aucun lecteur dans la page | — |
| Motchill | `motchill` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| Movies2Watch | `movies2watch` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| MoviesDrive | `moviesdrive` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| MoviesJoy | `moviesjoy` | 0 | aucun lecteur dans la page | — |
| MultiMovies | `multimovies` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| MusicBrainz | `musicbrainz` | 0 | aucun lecteur dans la page | — |
| MyAnimeList | `myanimelist` | 0 | lecteur absent ou sans flux sur le titre sonde | oui |
| MyAsianTV | `myasiantv` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| NetFapX | `netfapx` | 0 | aucun lecteur dans la page | — |
| Nkiri | `nkiri` | 0 | aucun lecteur dans la page | — |
| Nyaa | `nyaa` | 0 | aucun lecteur dans la page | — |
| Oneplay | `oneplay` | 0 | aucun lecteur dans la page | — |
| OnlyPorn | `onlyporn` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| Otakutsu | `otakutsu` | 0 | aucun lecteur dans la page | — |
| Papadustream | `papadustream` | 0 | page introuvable (404) | — |
| Pencurimovie | `pencurimovie` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| Penthouse | `penthouse` | 0 | aucun lecteur dans la page | — |
| PerfectGonzo | `perfectgonzo` | 0 | aucun lecteur dans la page | — |
| Pinkueiga | `pinkueiga` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| Plex | `plex` | 0 | CASSÉ → PARTIEL : 1 carte (mesure du 2026-12-30) | — |
| Pluto TV | `plutotv` | 0 | aucun lecteur dans la page | — |
| PornoKino | `pornokino` | 0 | aucun lecteur dans la page | — |
| PornWatch | `pornwatch` | 0 | aucun lecteur dans la page | — |
| PrimeWire | `primewire` | 0 | aucun lecteur dans la page | — |
| Private | `private` | 0 | aucun lecteur dans la page | — |
| Putlockers | `putlockers` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| Qobuz | `qobuz` | 0 | aucun lecteur dans la page | — |
| RareFilmm | `rarefilmm` | 0 | hébergeurs confiés au pack (OkRu) sans flux rendu | — |
| Reanime | `reanime` | 0 | aucun lecteur dans la page | — |
| Rezka | `rezka` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| RouVideo | `rouvideo` | 0 | aucun lecteur dans la page | — |
| ScanVF | `scanvf` | 0 | aucun lecteur dans la page | oui |
| Sex3 | `sex3` | 0 | accès refusé (403) | — |
| Sexfilm | `sexfilm` | 0 | hébergeur hors pack, ou page sans lien exploitable | — |
| SoundCloud | `soundcloud` | 0 | aucun lecteur dans la page | — |
| SportStream | `sportstream` | 0 | aucun lecteur dans la page | — |
| Spotify | `spotify` | 0 | aucun lecteur dans la page | — |
| Sxyprn | `sxyprn` | 0 | hébergeurs confiés au pack (Vidara, LuluStream, DoodStream) sans flux rendu | — |
| TheFlixer | `theflixer` | 0 | CASSÉ → PARTIEL : 22 cartes + recherche (mesure du 2026-12-30) | — |
| TopCartoons | `topcartoons` | 0 | aucun lecteur dans la page | — |
| TopDocumentaryFilms | `topdocumentaryfilms` | 0 | lecteur absent ou sans flux sur le titre sonde | — |
| TotalSportek | `totalsportek` | 0 | aucun lecteur dans la page | — |
| TurkPorno | `turkporno` | 0 | aucun lecteur dans la page | — |
| Vlxx | `vlxx` | 0 | aucun lecteur dans la page | — |
| Wiflix | `wiflix` | 0 | aucun lecteur dans la page | — |
| XChina | `xchina` | 0 | aucun lecteur dans la page | — |
| XFantazy | `xfantazy` | 0 | aucun lecteur dans la page | — |
| XNalgas | `xnalgas` | 0 | aucun lecteur dans la page | — |
| XRares | `xrares` | 0 | accès refusé (403) | — |
| XXXParodyHD | `xxxparodyhd` | 0 | page introuvable (404) | — |
| YMaal | `ymaal` | 0 | aucun lecteur dans la page | — |
| YTS | `yts` | 0 | aucun lecteur dans la page | — |

## Les CASSÉ (116)

| Extension | slug | motif relevé |
|---|---|---|
| Aflamk1 | `aflamk1` | catalogue vide |
| Anikage | `anikage` | catalogue vide |
| AniLight | `anilight` | catalogue vide |
| AnimeBinge | `animebinge` | catalogue vide |
| AnimeDekho | `animedekho` | catalogue vide |
| Animedubhindi | `animedubhindi` | motif non relevé dans les journaux |
| AnimeFLV | `animeflv` | catalogue vide |
| AnimeFox | `animefox` | motif non relevé dans les journaux |
| Animeko | `animeko` | catalogue vide |
| AnimePahe | `animepahe` | catalogue vide |
| AnimeSuge | `animesuge` | catalogue vide |
| AnimeVost | `animevost` | catalogue vide |
| AnimeVostFR | `animevostfr` | catalogue vide |
| AnimeWave | `animewave` | catalogue vide |
| AnimoFlix | `animoflix` | accès refusé (403) |
| AniPm | `anipm` | catalogue vide |
| AniSnatch | `anisnatch` | catalogue vide |
| AniStream | `anistream` | catalogue vide |
| Asianpinay | `asianpinay` | catalogue vide |
| Audius | `audius` | catalogue vide |
| Bandcamp | `bandcamp` | catalogue vide |
| BangBros | `bangbros` | catalogue vide |
| BapPhim | `bapphim` | catalogue vide |
| Brokestraightboys | `brokestraightboys` | catalogue vide |
| Cineby | `cineby` | catalogue vide |
| CineStream | `cinestream` | catalogue vide |
| CineZone | `cinezone` | catalogue vide |
| Comizy | `comizy` | motif non relevé dans les journaux |
| Desicinemas | `desicinemas` | catalogue vide |
| DigitalPlayground | `digitalplayground` | catalogue vide |
| Divicast | `divicast` | catalogue vide |
| DocumentaryArea | `documentaryarea` | catalogue vide |
| DocumentaryStorm | `documentarystorm` | catalogue vide |
| DocumentaryTube | `documentarytube` | page introuvable (404) |
| Domgrav | `domgrav` | page introuvable (404) |
| Dulo | `dulo` | catalogue vide |
| EffedUpMovies | `effedupmovies` | catalogue vide |
| eFilm | `efilm` | catalogue vide |
| Empire Streaming | `empirestreaming` | catalogue vide |
| EvilAngel | `evilangel` | catalogue vide |
| Pack extracteurs (canal Milly) | `extractors-pack-milly` | motif non relevé dans les journaux |
| Fapality | `fapality` | catalogue vide |
| Fivemovierulz | `fivemovierulz` | catalogue vide |
| Flemmix | `flemmix` | catalogue vide |
| FMovies24 | `fmovies24` | catalogue vide |
| FMTeam | `fmteam` | catalogue vide |
| FSOnline | `fsonline` | catalogue vide |
| GDrivePlayer | `gdriveplayer` | catalogue vide |
| Gotaku | `gotaku` | catalogue vide |
| GoWatch | `gowatch` | catalogue vide |
| HClips | `hclips` | catalogue vide |
| Hdmovie2 | `hdmovie2` | catalogue vide |
| HDToday | `hdtoday` | catalogue vide |
| HentaiCloud | `hentaicloud` | catalogue vide |
| HentaiMouse | `hentaimouse` | catalogue vide |
| HentaiTV | `hentaitv` | catalogue vide |
| HentaiWave | `hentaiwave` | catalogue vide |
| Hitomi | `hitomi` | motif non relevé dans les journaux |
| Hotmovs | `hotmovs` | catalogue vide |
| Hurawatch | `hurawatch` | catalogue vide |
| ixiporn | `ixiporn` | catalogue vide |
| Jamendo | `jamendo` | catalogue vide |
| JAVHd | `javhd` | catalogue vide |
| Javseen | `javseen` | page introuvable (404) |
| Kanopy | `kanopy` | catalogue vide |
| KickAssAnime | `kickassanime` | catalogue vide |
| KinkySpa | `kinkyspa` | catalogue vide |
| Kitsu | `kitsu` | motif non relevé dans les journaux |
| KRX18 | `krx18` | catalogue vide |
| Last.fm | `lastfm` | catalogue vide |
| LookMovie | `lookmovie` | catalogue vide |
| MangaFire | `mangafire` | motif non relevé dans les journaux |
| MangaGoat | `mangagoat` | motif non relevé dans les journaux |
| MangaPlus | `mangaplus` | motif non relevé dans les journaux |
| Mofos | `mofos` | catalogue vide |
| Moiflix | `moiflix` | catalogue vide |
| MuiFlix | `muiflix` | catalogue vide |
| MyFlixerz | `myflixerz` | catalogue vide |
| NubileFilms | `nubilefilms` | catalogue vide |
| NudeVista | `nudevista` | catalogue vide |
| ObejrzyjTo | `obejrzyjto` | catalogue vide |
| Ok.ru | `okru` | catalogue vide |
| OnePace | `onepace` | catalogue vide |
| Paradisehill | `paradisehill` | page introuvable (404) |
| PelisPlus | `pelisplus` | page introuvable (404) |
| Piratexplay | `piratexplay` | catalogue vide |
| Playboy | `playboy` | catalogue vide |
| PlayVids | `playvids` | catalogue vide |
| PMVHaven | `pmvhaven` | catalogue vide |
| Porngrey | `porngrey` | catalogue vide |
| Pornken | `pornken` | catalogue vide |
| PornL | `pornl` | catalogue vide |
| PornoLaba | `pornolaba` | catalogue vide |
| PornoTube | `pornotube` | catalogue vide |
| PornTube | `porntube` | catalogue vide |
| Purstream | `purstream` | catalogue vide |
| Rakuten TV | `rakutentv` | catalogue vide |
| RealityKings | `realitykings` | catalogue vide |
| RetroCrush | `retrocrush` | catalogue vide |
| Rusporn | `rusporn` | catalogue vide |
| SadisFlix | `sadisflix` | catalogue vide |
| ScanManga | `scanmanga` | motif non relevé dans les journaux |
| Senpai Stream | `senpaistream` | catalogue vide |
| Spicevids | `spicevids` | catalogue vide |
| SubsPlease | `subsplease` | catalogue vide |
| Tabooporn | `tabooporn` | catalogue vide |
| Tirexo | `tirexo` | catalogue vide |
| Toonstream | `toonstream` | page introuvable (404) |
| TubePornClassic | `tubepornclassic` | catalogue vide |
| Tubi | `tubi` | catalogue vide |
| Twistys | `twistys` | catalogue vide |
| Txxx | `txxx` | catalogue vide |
| VoirFilm | `voirfilm` | catalogue vide |
| WeebCentral | `weebcentral` | motif non relevé dans les journaux |
| Wicked | `wicked` | catalogue vide |
| ZoneTelechargement | `zonetelechargement` | catalogue vide |

## Les BLOQUÉ (38)

| Extension | slug | motif relevé |
|---|---|---|
| Allpornstream | `allpornstream` | motif non relevé dans les journaux |
| AnimeOnsen | `animeonsen` | motif non relevé dans les journaux |
| CamwhoresBay | `camwhoresbay` | motif non relevé dans les journaux |
| CosXPlay | `cosxplay` | motif non relevé dans les journaux |
| Discogs | `discogs` | motif non relevé dans les journaux |
| Fapix | `fapix` | motif non relevé dans les journaux |
| FlixTor | `flixtor` | motif non relevé dans les journaux |
| Gomovies | `gomovies` | motif non relevé dans les journaux |
| Hahomoe | `hahomoe` | motif non relevé dans les journaux |
| HanimeTV | `hanimetv` | motif non relevé dans les journaux |
| HdAbla | `hdabla` | motif non relevé dans les journaux |
| HDS Streaming | `hdsstreaming` | motif non relevé dans les journaux |
| HQCollect | `hqcollect` | motif non relevé dans les journaux |
| HQPorner | `hqporner` | accès refusé (403) |
| JavSB | `javsb` | motif non relevé dans les journaux |
| Kisskh | `kisskh` | motif non relevé dans les journaux |
| LayarKaca | `layarkaca` | motif non relevé dans les journaux |
| LelManga | `lelmanga` | motif non relevé dans les journaux |
| MangaDex | `mangadex` | motif non relevé dans les journaux |
| MangaStream | `mangastream` | motif non relevé dans les journaux |
| Movies123 | `movies123` | motif non relevé dans les journaux |
| MyFlixer | `myflixer` | motif non relevé dans les journaux |
| NaughtyAmerica | `naughtyamerica` | motif non relevé dans les journaux |
| NHentai | `nhentai` | motif non relevé dans les journaux |
| PerverZija | `perverzija` | motif non relevé dans les journaux |
| Porn36 | `porn36` | motif non relevé dans les journaux |
| Pornhoarder | `pornhoarder` | motif non relevé dans les journaux |
| Porntrex | `porntrex` | motif non relevé dans les journaux |
| RoPhim | `rophim` | motif non relevé dans les journaux |
| SexKing | `sexking` | motif non relevé dans les journaux |
| SpankBang | `spankbang` | motif non relevé dans les journaux |
| SupJav | `supjav` | motif non relevé dans les journaux |
| Tidal | `tidal` | motif non relevé dans les journaux |
| Topstreamfilm | `topstreamfilm` | accès refusé (403) |
| TV5MondePlus | `tv5mondeplus` | motif non relevé dans les journaux |
| UncutMaza | `uncutmaza` | motif non relevé dans les journaux |
| Whoreshub | `whoreshub` | motif non relevé dans les journaux |
| YPorn | `yporn` | motif non relevé dans les journaux |

## Les OK (182)

Elles ont rendu **au moins un flux** à la dernière mesure.

| Extension | slug | flux |
|---|---|---:|
| 18EU | `18eu` | 1 |
| 4Tube | `4tube` | 1 |
| Aagmaal | `aagmaal` | 1 |
| ABC | `abc` | 2 |
| AdultTube | `adulttube` | 1 |
| Al4a | `al4a` | 4 |
| AllClassicPorn | `allclassicporn` | 1 |
| AnimeAV1 | `animeav1` | 1 |
| AnimeGG | `animegg` | 2 |
| AnimeIdHentai | `animeidhentai` | 1 |
| AnimeKai | `animekai` | 2 |
| Anime-Sama | `animesama` | 1 |
| Animexin | `animexin` | 1 |
| AnySex | `anysex` | 6 |
| BadTv | `badtv` | 1 |
| Beeg | `beeg` | 1 |
| BigPorn | `bigporn` | 4 |
| BlogDePelis | `blogdepelis` | 1 |
| Brazzers | `brazzers` | 12 |
| BrazzPW | `brazzpw` | 1 |
| Chikianimation | `chikianimation` | 2 |
| Coflix | `coflix` | 2 |
| CornHub | `cornhub` | 1 |
| CpasMieux | `cpasmieux` | 1 |
| Cumlouder | `cumlouder` | 1 |
| DaddyLive | `daddylive` | 1 |
| DaftSex | `daftsex` | 1 |
| Desihub | `desihub` | 2 |
| Desisins | `desisins` | 1 |
| DirtyShip | `dirtyship` | 1 |
| Doeda | `doeda` | 1 |
| DrTuber | `drtuber` | 12 |
| DudeFilms | `dudefilms` | 2 |
| EFukt | `efukt` | 1 |
| ePawg | `epawg` | 4 |
| EPorner | `eporner` | 5 |
| EroticMV | `eroticmv` | 1 |
| EroticTube | `erotictube` | 12 |
| Evooli | `evooli` | 1 |
| FapGoat | `fapgoat` | 15 |
| Freeporno | `freeporno` | 1 |
| FreePornSex | `freepornsex` | 1 |
| FreePornVideos | `freepornvideos` | 4 |
| FreeTube18 | `freetube18` | 1 |
| FreeUsePorn | `freeuseporn` | 7 |
| FreeVideo | `freevideo` | 12 |
| French-Stream | `frenchstream` | 1 |
| FullPorner | `fullporner` | 1 |
| Fulltube | `fulltube` | 12 |
| FXPrnHD | `fxprnhd` | 2 |
| Fyptt | `fyptt` | 1 |
| GFsVids | `gfsvids` | 1 |
| HD21 | `hd21` | 8 |
| HD-EasyPorn | `hdeasyporn` | 5 |
| HDSS (French-Stream) | `hdss` | 2 |
| HeavyR | `heavyr` | 3 |
| Hellporno | `hellporno` | 3 |
| HentaiBear | `hentaibear` | 12 |
| HentaiCity | `hentaicity` | 3 |
| HentaiDude | `hentaidude` | 1 |
| HentaiFox | `hentaifox` | 1 |
| HentaiKing | `hentaiking` | 1 |
| HentaiLand | `hentailand` | 2 |
| HentaiMoon | `hentaimoon` | 9 |
| HentaiPlay | `hentaiplay` | 1 |
| HentaiPro | `hentaipro` | 4 |
| HentaiStream | `hentaistream` | 4 |
| HentaiVideo | `hentaivideo` | 1 |
| Hentai VostFR | `hentaivostfr` | 1 |
| HentaiWorld | `hentaiworld` | 2 |
| HiWebXSeries | `hiwebxseries` | 2 |
| HobyBuchanon | `hobybuchanon` | 2 |
| Hustler | `hustler` | 1 |
| Iceporn | `iceporn` | 12 |
| InternetChicks | `internetchicks` | 2 |
| Javtiful | `javtiful` | 1 |
| Javx | `javx` | 3 |
| JizzBunker | `jizzbunker` | 3 |
| JulesJordan | `julesjordan` | 3 |
| JustWatch | `justwatch` | 1 |
| Kalite18 | `kalite18` | 4 |
| Kopeda | `kopeda` | 1 |
| KoreanPornMovie | `koreanpornmovie` | 2 |
| LetMeJerk | `letmejerk` | 2 |
| M6+ | `m6plus` | 2 |
| Ma Playlist TV | `ma-playlist-tv` | 1 |
| Maheir | `maheir` | 1 |
| Mangoporn | `mangoporn` | 4 |
| Max | `maxporn` | 3 |
| Megakino | `megakino` | 10 |
| MegaTube | `megatube` | 12 |
| MilfNut | `milfnut` | 1 |
| MissAV | `missav` | 1 |
| MovieBox | `moviebox` | 1 |
| MovieWeb | `movieweb` | 5 |
| Movix | `movix` | 1 |
| NekoSama | `nekosama` | 1 |
| NetPorn | `netporn` | 1 |
| NoodleMagazine | `noodlemagazine` | 12 |
| Notmik | `notmik` | 1 |
| Onlyjerk | `onlyjerk` | 2 |
| OnScreens | `onscreens` | 1 |
| Oploverz | `oploverz` | 2 |
| OppaiStream | `oppaistream` | 1 |
| Papystreaming | `papystreaming` | 1 |
| PerfectGirls | `perfectgirls` | 6 |
| PhimMoi | `phimmoi` | 1 |
| Pimpbunny | `pimpbunny` | 6 |
| Pinoymoviepedia | `pinoymoviepedia` | 1 |
| Porn00 | `porn00` | 8 |
| Porn300 | `porn300` | 1 |
| PornBimbo | `pornbimbo` | 15 |
| Porn.com | `porncom` | 4 |
| PornDig | `porndig` | 8 |
| PornDroid | `porndroid` | 1 |
| Porneec | `porneec` | 1 |
| PornFlip | `pornflip` | 4 |
| PornGo | `porngo` | 1 |
| PornHat | `pornhat` | 6 |
| PornHD3x | `pornhd3x` | 1 |
| Pornhub | `pornhub` | 12 |
| PornKai | `pornkai` | 12 |
| Pornmz | `pornmz` | 1 |
| Pornobae | `pornobae` | 1 |
| PornoFlix | `pornoflix` | 1 |
| PornoHub | `pornohub` | 1 |
| PornoKing | `pornoking` | 1 |
| PornoLand | `pornoland` | 7 |
| PornOne | `pornone` | 12 |
| Pornslash | `pornslash` | 12 |
| PornTop | `porntop` | 1 |
| Porntotal | `porntotal` | 12 |
| PornVideos | `pornvideos` | 2 |
| PornZone | `pornzone` | 4 |
| Redgifs | `redgifs` | 2 |
| RedPorn | `redporn` | 3 |
| RedTube | `redtube` | 12 |
| RoshyTv | `roshytv` | 3 |
| Rule34video | `rule34video` | 12 |
| Samehadaku | `samehadaku` | 1 |
| SerieStreaming | `seriestreaming` | 1 |
| SexHD | `sexhd` | 4 |
| SexTB | `sextb` | 1 |
| SexTube | `sextube` | 1 |
| SexTv | `sextv` | 5 |
| SexU | `sexu` | 1 |
| SexVid | `sexvid` | 3 |
| ShesFreaky | `shesfreaky` | 1 |
| SunPorno | `sunporno` | 2 |
| Taboodaddy | `taboodaddy` | 1 |
| ThePornBang | `thepornbang` | 4 |
| Thumbzilla | `thumbzilla` | 12 |
| ToonTales | `toontales` | 1 |
| TrendyPorn | `trendyporn` | 1 |
| Tube8 | `tube8` | 13 |
| TubeGalore | `tubegalore` | 3 |
| Uncut99 | `uncut99` | 1 |
| UnderHentai | `underhentai` | 1 |
| UnusualPornX | `unusualpornx` | 16 |
| VegaMovies | `vegamovies` | 1 |
| VideoPorn | `videoporn` | 1 |
| VoirAnime | `voiranime` | 2 |
| VostFree | `vostfree` | 1 |
| WatchHentai | `watchhentai` | 1 |
| WatchPorn | `watchporn` | 6 |
| WookaFR | `wookafr` | 2 |
| XalaFlix (Purstream) | `xalaflix` | 1 |
| XHamster | `xhamster` | 2 |
| Xmaza | `xmaza` | 1 |
| XMoviesForYou | `xmoviesforyou` | 3 |
| XNXX | `xnxx` | 2 |
| Xozilla | `xozilla` | 7 |
| Xpaja | `xpaja` | 1 |
| XVideos | `xvideos` | 3 |
| XXXVideos | `xxxvideos` | 1 |
| YesMovies | `yesmovies` | 1 |
| Yesporn | `yesporn` | 9 |
| Yespornplease | `yespornplease` | 5 |
| YouJizz | `youjizz` | 18 |
| Youperv | `youperv` | 1 |
| YouPorn | `youporn` | 12 |
| ZDKSerials | `zdkserials` | 1 |

## Sources hors périmètre vidéo

29 sources image par page (scans, galeries, bases de données) sont
publiées dans le canal mais **volontairement absentes du paquet vidéo** :
elles n'ont aucun flux à donner. Liste et motif dans `HORS-PERIMETRE-VIDEO.md`.

