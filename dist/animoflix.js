// @manifest {"id": "dev.endlesssea.ext.animoflix", "name": "AnimoFlix", "version": 17, "versionName": "2.2.1", "apiVersion": 1, "languages": ["fr"], "types": ["ANIME", "SERIES"], "permissions": ["INTERNET", "DOWNLOAD", "WEBVIEW"], "author": {"name": "Darkshado4321", "url": "https://github.com/Darkshado4321/endlesssea-extensions"}, "description": {"fr": "Animes en VF et VOSTFR depuis AnimoFlix", "en": "Anime in French and subtitled from AnimoFlix"}, "nsfw": false, "iconUrl": "https://raw.githubusercontent.com/Darkshado4321/endlesssea-extensions/main/icons/animoflix.png", "sourceUrl": "https://animoflix.to"}
function isChallenge(e) {
  return /verification required|CaptchaRequired|captcha/i.test(
    String((e && e.message) || e || "")
  );
}
// ---- genere par build.sh, ne pas editer a la main ----
// =====================================================================
// es-runtime.js — bibliotheque partagee des sources Endless Sea en script
//
// Remplace, cote JavaScript, les utilitaires de `shared/SharedExtractors.kt`
// dont les sources compilees dependaient :
//
//   MiniJson   -> JSON natif (gratuit en JS)
//   HexCodec   -> ES.hex.encode / ES.hex.decode
//   HttpHelper -> ES.http.get / postForm / postJson
//   SiteMirrors-> ES.mirrors.resolve
//   PlayerResolver.resolveUrl -> ES.resolveEmbed  (pont natif `extractors`)
//
// Ce fichier est concatene en tete de chaque source par `build.sh`.
// Il ne doit JAMAIS faire d'appel reseau au chargement.
// =====================================================================

const ES = (function () {
  // ATTENTION — cette chaine doit rester IDENTIQUE a
  // HttpClients.USER_AGENT (core/net/HttpClients.kt:20).
  //
  // Deux raisons, verifiees dans le code de l'application :
  //
  // 1. Elle est de toute facon imposee. L'intercepteur de
  //    HttpClients.baseBuilder() (l.89-95) fait `.header("User-Agent", ua)`,
  //    ce qui REMPLACE l'en-tete pose par l'extension. Annoncer ici un
  //    Chrome Windows etait donc un mensonge : le reseau voyait un Chrome
  //    Android. Les extensions qui adaptent leur analyse a l'agent — vostfree
  //    sert deux gabarits differents — etaient trompees par ES.UA.
  //
  // 2. Cloudflare lie son cookie `cf_clearance` a l'agent. L'ecran de
  //    resolution (CaptchaActivity.kt:120) ouvre son WebView avec
  //    HttpClients.USER_AGENT. Si les requetes suivantes annoncaient un autre
  //    agent, le cookie obtenu serait refuse et la resolution tournerait en
  //    boucle jusqu'a abandon.
  const CHROME_UA =
    "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 " +
    "(KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36 EndlessSea/0.33";

  // ---------------------------------------------------------------
  // En-tetes : HttpHelper posait systematiquement l'UA Chrome et le
  // Referer. On reproduit ce comportement, sinon beaucoup de sites
  // renvoient 403.
  // ---------------------------------------------------------------
  function headers(referer, extra) {
    const h = { "User-Agent": CHROME_UA };
    if (referer) h["Referer"] = referer;
    if (extra) for (const k in extra) h[k] = extra[k];
    return h;
  }

  const httpApi = {
    ua: CHROME_UA,

    /**
     * Toujours via `getFull` : le pont `http.get` LEVE une exception sur un
     * 403 ou un 503 Cloudflare. Une extension compilee utilisait
     * HttpHelper.get, qui rend la reponse quel que soit le code et laisse
     * l'extension decider. Passer par `http.get` ici faisait donc echouer
     * tout un catalogue sur un simple ecran d'attente Cloudflare, sans
     * message. On rend le corps dans tous les cas.
     */
    async get(url, referer, extra) {
      const res = await this.getFull(url, referer, extra);
      const body = res.body || "";
      // Trace SYSTEMATIQUE : un 403 Cloudflare rend desormais un corps au lieu
      // de lever, donc un catalogue vide ressemble a un succes. Sans le code
      // et la taille recue, impossible de distinguer un blocage reseau d'un
      // selecteur mort. console.log est route vers Diagnostics depuis 2.0.4.
      log("GET " + (res.code || 0) + " " + body.length + "o " + url);
      return body;
    },

    /**
     * Comme `get`, mais ARME le WebView anti-Cloudflare quand le site
     * sert un defi.
     *
     * Pourquoi cette voie separee existe : `get` passe par `getFull`,
     * qui rend le corps quel que soit le code. C'est volontaire (voir
     * le commentaire ci-dessus), mais cela a un effet de bord : le pont
     * natif ne leve plus `CaptchaRequired`, donc `withCaptchaRetry` ne
     * se declenche jamais et l'ecran de resolution ne s'ouvre pas. Un
     * site derriere « Just a moment… » rend alors un catalogue vide en
     * silence.
     *
     * Ici on rend d'abord la main a `getFull` pour inspecter la reponse.
     * Si elle ressemble a un defi Cloudflare, on REJOUE la requete par
     * le pont brut `http.get`, qui lui leve bien l'exception attendue —
     * l'application ouvre alors le WebView, l'utilisateur passe le defi,
     * et le cookie obtenu sert aux appels suivants.
     *
     * A n'utiliser que sur les sites connus pour etre proteges : la
     * requete est jouee deux fois dans le pire des cas.
     */
    /**
     * Vrai quand l'erreur est une demande de verification humaine.
     *
     * Une extension NE DOIT PAS avaler cette erreur-la. Les try/catch qui
     * entourent un chargement de catalogue sont la pour survivre a un site
     * qui change de gabarit ; s'ils attrapent aussi le defi Cloudflare, le
     * WebView de verification ne s'ouvre jamais et l'utilisateur ne voit
     * qu'un catalogue vide. Constate sur l'appareil avec hqporner :
     * « catalogue indisponible : SourceException$CaptchaRequired ».
     */
    isChallenge(e) {
      return /verification required|CaptchaRequired/i.test(String((e && e.message) || e || ""));
    },

    async getOrChallenge(url, referer, extra) {
      const res = await this.getFull(url, referer, extra);
      const body = res.body || "";
      const code = res.code || 0;
      log("GET " + code + " " + body.length + "o " + url);

      // On escalade sur TOUT 403/503, pas seulement sur un defi reconnu.
      //
      // Raison, constatee sur coflix : le blocage renvoie une page
      // « 403 Access denied » de 1680 octets SANS aucun des marqueurs
      // Cloudflare (ni « just a moment », ni __cf_chl, ni l'en-tete
      // cf-mitigated) — c'est un refus par adresse IP ou par agent, pas
      // un defi JavaScript. L'ancienne condition ne le reconnaissait pas,
      // rendait ce corps de refus comme s'il s'agissait de la page, et
      // l'utilisateur voyait un catalogue vide sans le moindre message.
      //
      // Passer par le pont brut est le bon reflexe dans les deux cas : il
      // leve CaptchaRequired sur 403, ce qui ouvre le WebView. Celui-ci
      // resout le defi quand c'en est un, et dans le cas d'un refus pur
      // il etablit une vraie session de navigateur (cookies + agent reels)
      // qui passe souvent la ou la requete nue echoue. S'il echoue aussi,
      // l'utilisateur recoit une erreur explicite au lieu du silence.
      //
      // C'est d'ailleurs la politique du pont natif lui-meme
      // (JsProviderEngine.kt:401-420), qui leve sur TOUT 403.
      const isChallenge =
        /just a moment|cf-browser-verification|__cf_chl|challenge-platform|cf-mitigated/i.test(
          body
        );
      if (code !== 403 && code !== 503) return body;

      log(
        (isChallenge ? "défi Cloudflare" : "refus HTTP " + code) +
          " sur " + url + " — passage par le WebView"
      );
      // Le pont brut leve CaptchaRequired sur 403/503+cloudflare.
      return await http.get(url, JSON.stringify(headers(referer, extra)));
    },

    /** Reponse complete { code, finalUrl, headers, body }. */
    async getFull(url, referer, extra) {
      const raw = await http.getFull(url, JSON.stringify(headers(referer, extra)));
      try {
        return JSON.parse(raw);
      } catch (e) {
        return { code: 0, finalUrl: url, headers: {}, body: "" };
      }
    },

    /** Equivalent de HttpHelper.postForm (application/x-www-form-urlencoded). */
    async postForm(url, form, referer, extra) {
      const parts = [];
      for (const k in form) {
        parts.push(encodeUrl(k) + "=" + encodeUrl(String(form[k] ?? "")));
      }
      const h = headers(referer, extra);
      h["Content-Type"] = "application/x-www-form-urlencoded; charset=UTF-8";
      return await http.post(url, parts.join("&"), JSON.stringify(h));
    },

    /** Equivalent de HttpHelper.postJson. */
    async postJson(url, bodyObj, referer, extra) {
      const h = headers(referer, extra);
      h["Content-Type"] = "application/json; charset=UTF-8";
      h["Accept"] = "application/json, text/plain, */*";
      const body = typeof bodyObj === "string" ? bodyObj : JSON.stringify(bodyObj);
      return await http.post(url, body, JSON.stringify(h));
    },

    originOf(url) {
      const m = /^(https?:\/\/[^/]+)/i.exec(String(url || ""));
      return m ? m[1] : "";
    },

    hostOf(url) {
      const m = /^https?:\/\/([^/]+)/i.exec(String(url || ""));
      return m ? m[1] : "";
    },
  };

  // ---------------------------------------------------------------
  // HexCodec — les sources encodaient leur charge utile d'episode en
  // hexadecimal pour la faire transiter dans Episode.data.
  // ---------------------------------------------------------------
  const hex = {
    encode(str) {
      let out = "";
      const s = String(str ?? "");
      for (let i = 0; i < s.length; i++) {
        const code = s.charCodeAt(i);
        if (code < 0x80) {
          out += code.toString(16).padStart(2, "0");
        } else {
          // Les caracteres non-ASCII passent par un echappement \uXXXX
          // avant encodage, pour rester sur un alphabet hexa pur.
          const esc = "\\u" + code.toString(16).padStart(4, "0");
          for (let j = 0; j < esc.length; j++) {
            out += esc.charCodeAt(j).toString(16).padStart(2, "0");
          }
        }
      }
      return out;
    },

    decode(hexStr) {
      const s = String(hexStr ?? "");
      let out = "";
      for (let i = 0; i + 1 < s.length; i += 2) {
        out += String.fromCharCode(parseInt(s.substring(i, i + 2), 16));
      }
      return out.replace(/\\u([0-9a-fA-F]{4})/g, (_, g) =>
        String.fromCharCode(parseInt(g, 16))
      );
    },
  };

  // ---------------------------------------------------------------
  // Analyse HTML.
  //
  // ATTENTION PERFORMANCE : le pont natif `html.select(rawHtml, css)`
  // re-analyse la page ENTIERE a chaque appel. Sur une fiche de 500 Ko
  // lue 30 fois, cela represente 30 analyses completes.
  //
  // Parade appliquee ici : on fait UN seul `select` large, et toute
  // la lecture suivante se fait sur les objets deja extraits
  // (text / attrs / href / src), ou sur le fragment `html` de
  // l'element, qui est minuscule.
  // ---------------------------------------------------------------
  function wrap(raw, baseUrl) {
    if (!raw) return null;
    const el = raw;
    el.attr = (name) => (el.attrs && el.attrs[name] != null ? String(el.attrs[name]) : "");
    // Sous-selection : on ne re-analyse que le fragment de cet element.
    el.select = (css) => ES.doc(el.html || "", baseUrl).select(css);
    el.first = (css) => ES.doc(el.html || "", baseUrl).first(css);
    return el;
  }

  function doc(rawHtml, baseUrl) {
    const src = String(rawHtml ?? "");
    const base = baseUrl || "";
    return {
      raw: src,
      select(css) {
        let arr;
        try {
          arr = JSON.parse(html.select(src, css, base));
        } catch (e) {
          arr = [];
        }
        return arr.map((e) => wrap(e, base));
      },
      first(css) {
        let obj;
        try {
          obj = JSON.parse(html.selectFirst(src, css, base));
        } catch (e) {
          obj = null;
        }
        return obj ? wrap(obj, base) : null;
      },
      text(css) {
        return html.text(src, css || "");
      },
      attr(css, name) {
        return html.attr(src, css, name, base);
      },
    };
  }

  // ---------------------------------------------------------------
  // SiteMirrors — teste les domaines de secours dans l'ordre et
  // memorise celui qui repond. Les sources francaises changent de
  // domaine regulierement ; sans ce mecanisme elles meurent.
  // ---------------------------------------------------------------
  const MIN_BODY = 1500;
  const mirrorCache = {};

  const mirrors = {
    async resolve(key, candidates, marker, path) {
      if (mirrorCache[key]) return mirrorCache[key];
      const p = path || "/";
      for (const candidate of candidates) {
        const base = String(candidate).replace(/\/+$/, "");
        try {
          const res = await httpApi.getFull(base + p, base + "/");
          const ok =
            res.code >= 200 &&
            res.code <= 299 &&
            (res.body || "").length >= MIN_BODY &&
            (!marker || res.body.toLowerCase().indexOf(String(marker).toLowerCase()) >= 0);
          if (ok) {
            mirrorCache[key] = base;
            return base;
          }
        } catch (e) {
          // domaine mort : on essaie le suivant
        }
      }
      // Rien n'a repondu : on renvoie le premier sans le memoriser,
      // pour retenter au prochain appel.
      return String(candidates[0]).replace(/\/+$/, "");
    },

    forget(key) {
      delete mirrorCache[key];
    },
  };

  // ---------------------------------------------------------------
  // Pont vers les extracteurs d'hebergeurs natifs (uqload, voe,
  // filemoon, sibnet...). Remplace PlayerResolver.resolveUrl.
  //
  // PREREQUIS : au moins une extension compilee fournissant des
  // extracteurs doit etre installee, sinon ceci renvoie une liste vide.
  // ---------------------------------------------------------------
  async function resolveEmbed(url, referer) {
    if (!url) return [];
    try {
      return JSON.parse(await extractors.resolve(String(url), referer || null)) || [];
    } catch (e) {
      ES.log("resolveEmbed a echoue pour " + url + " : " + e);
      return [];
    }
  }

  async function resolveAll(urls, referer) {
    // Une chaine seule est acceptee autant qu'un tableau. Sans cela
    // `resolveAll("https://…")` levait « .filter is not a function », erreur
    // avalee par le `try/catch` des extensions : aucun serveur, aucun message.
    const list = Array.isArray(urls) ? urls : urls ? [urls] : [];
    const uniq = [...new Set(list.filter(Boolean))];
    const lists = await Promise.all(uniq.map((u) => resolveEmbed(u, referer)));
    const out = [];
    const seen = new Set();
    for (const list of lists) {
      for (const link of list) {
        if (link && link.url && !seen.has(link.url)) {
          seen.add(link.url);
          out.push(link);
        }
      }
    }
    return out;
  }

  // ---------------------------------------------------------------
  // TmdbEnricher — complete une fiche maigre (affiche, synopsis, note,
  // distribution, bande-annonce) a partir de TMDB.
  // ---------------------------------------------------------------
  const TMDB_KEY = "f3d757824f08ea2cff45eb8f47ca3a1e";
  const TMDB_BASE = "https://api.themoviedb.org/3";
  const IMG = "https://image.tmdb.org/t/p/";

  const tmdb = {
    async enrich(title, isSeries, year) {
      const kind = isSeries ? "tv" : "movie";
      const q = encodeUrl(String(title || "").trim());
      if (!q) return null;

      try {
        const yearParam = year
          ? (isSeries ? "&first_air_date_year=" : "&year=") + year
          : "";
        let body = await httpApi.get(
          TMDB_BASE + "/search/" + kind + "?api_key=" + TMDB_KEY + "&language=fr-FR&query=" + q + yearParam
        );
        let root = JSON.parse(body);
        // Le filtre par annee est parfois trop strict : on retente sans.
        if (!root.results || root.results.length === 0) {
          if (!yearParam) return null;
          body = await httpApi.get(
            TMDB_BASE + "/search/" + kind + "?api_key=" + TMDB_KEY + "&language=fr-FR&query=" + q
          );
          root = JSON.parse(body);
        }
        const hit = (root.results || [])[0];
        if (!hit) return null;

        const detail = JSON.parse(
          await httpApi.get(
            TMDB_BASE + "/" + kind + "/" + hit.id + "?api_key=" + TMDB_KEY +
              "&language=fr-FR&append_to_response=credits,videos,external_ids"
          )
        );

        const trailer = ((detail.videos || {}).results || []).find(
          (v) => v.site === "YouTube" && /trailer|teaser/i.test(v.type || "")
        );
        const date = detail.release_date || detail.first_air_date || "";

        return {
          tmdbId: detail.id,
          imdbId: (detail.external_ids || {}).imdb_id || null,
          title: detail.title || detail.name || null,
          plot: detail.overview || null,
          posterUrl: detail.poster_path ? IMG + "w500" + detail.poster_path : null,
          bannerUrl: detail.backdrop_path ? IMG + "w1280" + detail.backdrop_path : null,
          year: ES.intOf(String(date).substring(0, 4), null),
          genres: (detail.genres || []).map((g) => g.name).filter(Boolean),
          score: typeof detail.vote_average === "number" ? detail.vote_average : null,
          popularity: typeof detail.vote_count === "number" ? detail.vote_count : null,
          trailerUrl: trailer ? "https://www.youtube.com/watch?v=" + trailer.key : null,
          actors: ((detail.credits || {}).cast || []).slice(0, 25).map((c) => ({
            name: c.name,
            role: c.character || "Acteur",
            imageUrl: c.profile_path ? IMG + "w185" + c.profile_path : null,
          })),
        };
      } catch (e) {
        ES.log("enrichissement TMDB en echec pour « " + title + " » : " + e);
        return null;
      }
    },
  };

  // ---------------------------------------------------------------
  // Petits utilitaires repris des sources compilees.
  // ---------------------------------------------------------------
  function absUrl(base, raw) {
    const s = String(raw ?? "").trim();
    if (!s) return "";
    if (/^https?:\/\//i.test(s)) return s;
    if (s.startsWith("//")) return "https:" + s;
    if (s.startsWith("/")) return String(base).replace(/\/+$/, "") + s;
    return String(base).replace(/\/+$/, "") + "/" + s;
  }

  function intOf(v, fallback) {
    const n = parseInt(String(v ?? "").replace(/[^\d-]/g, ""), 10);
    return Number.isFinite(n) ? n : fallback;
  }

  function firstMatch(re, text, group) {
    const m = re.exec(String(text ?? ""));
    return m ? m[group == null ? 1 : group] : null;
  }

  function allMatches(re, text, group) {
    const g = group == null ? 1 : group;
    const out = [];
    let m;
    const rx = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    while ((m = rx.exec(String(text ?? ""))) !== null) out.push(m[g]);
    return out;
  }

  const QUALITIES = ["Q360", "Q480", "Q720", "Q1080", "Q1440", "Q4K", "UNKNOWN"];

  // Hauteurs de l'enum Kotlin `Quality` (Dtos.kt:13). On ne peut PAS y
  // ajouter Q240 ou Q144 : le nom serait inconnu cote natif.
  const QUALITY_PIXELS = {
    Q360: 360, Q480: 480, Q720: 720, Q1440: 1440, Q1080: 1080, Q4K: 2160,
  };

  /**
   * Reproduit `Quality.fromLabel` : on retient la valeur la PLUS PROCHE
   * en nombre de lignes, au lieu de n'accepter que des correspondances
   * exactes.
   *
   * L'ancienne version rendait UNKNOWN des que le libelle sortait de la
   * liste — un flux 240p ou 144p devenait donc « ? ». Trier les serveurs
   * sur ce libelle placait alors le 240p devant le 1080p.
   */
  function quality(label) {
    const s = String(label ?? "");
    if (/2160|4k/i.test(s)) return "Q4K";

    // On vise une hauteur de video : 3 ou 4 chiffres suivis d'un « p »,
    // sinon le premier nombre plausible. Sans cette precaution, un
    // horodatage ou un identifiant dans l'adresse serait pris pour une
    // definition.
    const m = s.match(/(\d{3,4})\s*p\b/i) || s.match(/\b(\d{3,4})\b/);
    if (!m) return "UNKNOWN";

    const px = parseInt(m[1], 10);
    if (!Number.isFinite(px) || px < 100 || px > 4320) return "UNKNOWN";

    let best = "UNKNOWN";
    let gap = Infinity;
    for (const k in QUALITY_PIXELS) {
      const d = Math.abs(QUALITY_PIXELS[k] - px);
      if (d < gap) {
        gap = d;
        best = k;
      }
    }
    return best;
  }

  function log(msg) {
    try {
      console.log("[es] " + msg);
    } catch (e) {
      /* console absente */
    }
  }

  return {
    UA: CHROME_UA,
    http: httpApi,
    hex,
    doc,
    mirrors,
    tmdb,
    resolveEmbed,
    resolveAll,
    absUrl,
    intOf,
    firstMatch,
    allMatches,
    quality,
    QUALITIES,
    log,
  };
})();


// =====================================================================
// ANIMOFLIX — https://animoflix.to
//
// Structure reconnue en direct (12/12) :
//  - catalogue   : /catalogue/?page=N, 25 cartes par page, liens /anime/<slug>/
//  - recherche   : /search-autocomplete.php?q= rend du JSON, sans Cloudflare.
//                  C'est la voie rapide : pas d'analyse HTML du tout.
//  - affiche     : /covers/<slug>.webp, deductible du slug seul.
//  - fiche       : /anime/<slug>/ puis des SECTIONS (saison-1, vostfr,
//                  sans-fillers, kai...). Chaque section liste ses episodes
//                  sous /anime/<slug>/<section>/<langue>/episode-N/.
//  - lecteurs    : select#epLecteurSelect > option[value], avec
//                  data-raw-host pour nommer le serveur.
//
// Le site melange donc DEUX axes : la section (decoupage editorial) et la
// langue (vf / vostfr). On expose les sections comme des "saisons", ce qui
// est la seule facon honnete de les rendre dans un modele saison/episode.
// =====================================================================

const BASE = "https://animoflix.to";

/** Sections connues, dans l'ordre ou on souhaite les presenter. */
const SECTION_LABELS = {
  "saison-1": "Saison 1",
  "sans-fillers": "Sans fillers",
  "avec-fillers": "Avec fillers",
  kai: "Kai",
  vostfr: "VOSTFR",
  vf: "VF",
  film: "Films",
  films: "Films",
  oav: "OAV",
  special: "Speciaux",
  specials: "Speciaux",
};

function coverFor(slug) {
  return BASE + "/covers/" + slug + ".webp";
}

function animeUrl(slug) {
  return BASE + "/anime/" + slug + "/";
}

/** Extrait le slug de n'importe quelle adresse /anime/<slug>/... */
function slugOf(url) {
  const m = String(url || "").match(/\/anime\/([^/?#]+)/);
  return m ? m[1] : "";
}

// ---------------------------------------------------------------------
// 1. Rubriques
// ---------------------------------------------------------------------
const ANIMOFLIX_CATALOGS = [
  { key: "catalogue", title: "Catalogue" },
  { key: "nouveautes", title: "Derniers épisodes" },
  { key: "ongoing", title: "En cours" },
  { key: "vf", title: "Version française" },
  { key: "vostfr", title: "VOSTFR" },
  { key: "films", title: "Films" },
  { key: "series", title: "Séries" },
];

async function categories() {
  const hidden = new Set(String(typeof setting === "function" ? setting("hidden_catalogs", "") : "")
    .split(",").map((value) => value.trim()).filter(Boolean));
  return ANIMOFLIX_CATALOGS.filter((catalog) => !hidden.has(catalog.title))
    .map((catalog) => ({ key: catalog.key, title: catalog.title }));
}

// ---------------------------------------------------------------------
// 2. Contenu d'une rubrique
// ---------------------------------------------------------------------
function matchesCatalogMetadata(anchor, category) {
  if (category === "catalogue" || category === "nouveautes") return true;
  const text = String(anchor.text || "").replace(/\s+/g, " ").toLowerCase();
  if (category === "ongoing") return text.indexOf("en cours") !== -1;
  if (category === "vostfr") return text.indexOf("vostfr") !== -1;
  if (category === "vf") return /(^|[^a-z])vf([^a-z]|$)/i.test(text);
  if (category === "films") return /type\s*film/i.test(text);
  if (category === "series") return /type\s*s[ée]rie/i.test(text);
  return true;
}

async function getMainPage(page, category) {
  const url =
    category === "nouveautes" && page === 1
      ? BASE + "/"
      : BASE + "/catalogue/?page=" + page;

  const body = await ES.http.get(url, BASE + "/");
  const seen = new Set();
  const items = [];

  for (const a of ES.doc(body, BASE).select('a[href*="/anime/"]')) {
    if (!matchesCatalogMetadata(a, category)) continue;
    const slug = slugOf(a.href);
    // On ne garde que les liens de fiche : /anime/<slug>/ et rien de plus.
    // Les liens d'episode pointent plus profond et feraient des doublons.
    if (!slug || seen.has(slug)) continue;
    const rest = String(a.href).split("/anime/" + slug)[1] || "";
    if (rest.replace(/\//g, "").length > 0) continue;

    const title = (a.first("img")?.attr("alt") || a.text || "").trim();
    if (!title) continue;
    seen.add(slug);
    items.push({
      id: animeUrl(slug),
      title: title,
      url: animeUrl(slug),
      posterUrl: a.first("img")?.attr("src") || coverFor(slug),
      type: "ANIME",
    });
  }

  return { items: items, page: page, hasNextPage: items.length > 0 };
}

// ---------------------------------------------------------------------
// 3. Recherche — endpoint JSON, bien plus sur que l'analyse HTML
// ---------------------------------------------------------------------
async function search(query, page, filters) {
  if (page > 1) return { items: [], page: page, hasNextPage: false };

  const body = await ES.http.get(
    BASE + "/search-autocomplete.php?q=" + encodeUrl(query),
    BASE + "/"
  );

  let rows = [];
  try {
    rows = JSON.parse(body) || [];
  } catch (e) {
    ES.log("recherche : reponse non JSON (" + String(body).slice(0, 60) + ")");
    return { items: [], page: page, hasNextPage: false };
  }

  const items = rows
    .filter((r) => r && r.slug)
    .map((r) => ({
      id: animeUrl(r.slug),
      title: String(r.title || r.slug).trim(),
      // title2 porte les titres alternatifs, separes par des virgules.
      altTitles: String(r.title2 || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      url: animeUrl(r.slug),
      posterUrl: r.cover ? BASE + "/covers/" + r.cover : coverFor(r.slug),
      type: "ANIME",
    }));

  return { items: items, page: page, hasNextPage: false };
}

// ---------------------------------------------------------------------
// 4. Fiche detaillee
// ---------------------------------------------------------------------
async function load(url) {
  const slug = slugOf(url);
  if (!slug) return null;

  const pageUrl = animeUrl(slug);
  const body = await ES.http.get(pageUrl, BASE + "/");
  const d = ES.doc(body, BASE);

  const title = (d.first("h1")?.text || "")
    .replace(/\s*-\s*Tous les épisodes.*$/i, "")
    .trim();

  const synopsis = (
    d.first('meta[property="og:description"]')?.attr("content") ||
    d.first('meta[name="description"]')?.attr("content") ||
    ""
  ).trim();

  // Genres : pastilles de la fiche, avec repli sur le JSON-LD. Deux voies
  // parce que la mise en page change plus souvent que les donnees
  // structurees, et l'inverse arrive aussi.
  let genres = d
    .select(".hero-genres .genre-pill")
    .map((e) => (e.text || "").trim())
    .filter(Boolean);
  if (genres.length === 0) {
    const ld = ES.firstMatch(/"genre"\s*:\s*\[([^\]]*)\]/, body);
    if (ld) {
      genres = ld
        .split(",")
        .map((s) => s.replace(/^\s*"|"\s*$/g, "").trim())
        .filter(Boolean);
    }
  }

  // Les sections sont les liens /anime/<slug>/<section>/ d'un seul segment.
  const sections = [];
  const seenSection = new Set();
  for (const a of d.select('a[href*="/anime/' + slug + '/"]')) {
    const rest = String(a.href).split("/anime/" + slug + "/")[1] || "";
    const parts = rest.split("/").filter(Boolean);
    if (parts.length !== 1) continue;
    const sec = parts[0];
    // "scan" n'est pas de la video : on l'ecarte au lieu de proposer une
    // saison qui ne lira jamais rien.
    if (sec === "scan" || seenSection.has(sec)) continue;
    seenSection.add(sec);
    sections.push(sec);
  }
  if (sections.length === 0) sections.push("vostfr");

  const seasons = [];
  let number = 0;
  for (const sec of sections) {
    number++;
    const episodes = await fetchSectionEpisodes(slug, sec, number);
    if (episodes.length === 0) continue;
    seasons.push({
      number: number,
      name: SECTION_LABELS[sec] || sec.replace(/-/g, " "),
      episodes: episodes,
    });
  }

  return {
    id: pageUrl,
    url: pageUrl,
    title: title || slug.replace(/-/g, " "),
    synopsis: synopsis,
    posterUrl:
      d.first('meta[property="og:image"]')?.attr("content") || coverFor(slug),
    bannerUrl: d.first('meta[property="og:image"]')?.attr("content") || null,
    type: "ANIME",
    genres: genres,
    status: null,
    seasons: seasons,
  };
}

/**
 * Episodes d'une section. Le site publie VF et VOSTFR cote a cote dans la
 * meme page ; on fusionne par numero et on retient les deux adresses, pour
 * que le choix de langue reste possible au moment de la lecture.
 */
async function fetchSectionEpisodes(slug, section, seasonNumber) {
  const url = BASE + "/anime/" + slug + "/" + section + "/";
  let body = "";
  try {
    body = await ES.http.get(url, animeUrl(slug));
  } catch (e) {
    ES.log("section illisible " + section + " : " + e);
    return [];
  }

  const byNumber = new Map();
  for (const a of ES.doc(body, BASE).select('a[href*="/episode-"]')) {
    const href = String(a.href || "");
    if (href.indexOf("/anime/" + slug + "/" + section + "/") === -1) continue;
    const m = href.match(/\/(vf|vostfr)\/episode-(\d+)/i);
    if (!m) continue;
    const lang = m[1].toLowerCase();
    const num = parseInt(m[2], 10);
    if (!num) continue;

    const entry = byNumber.get(num) || { number: num, vf: null, vostfr: null };
    if (lang === "vf") entry.vf = href;
    else entry.vostfr = href;
    byNumber.set(num, entry);
  }

  return [...byNumber.values()]
    .sort((a, b) => a.number - b.number)
    .map((e) => ({
      id: slug + "/" + section + "/" + e.number,
      number: e.number,
      season: seasonNumber,
      title: "Épisode " + e.number,
      data: ES.hex.encode(
        JSON.stringify({ vf: e.vf, vostfr: e.vostfr, slug: slug })
      ),
    }));
}

// ---------------------------------------------------------------------
// 5. Liens de lecture
// ---------------------------------------------------------------------
async function loadLinks(payloadJson) {
  const req = JSON.parse(payloadJson);
  let info = {};
  try {
    info = JSON.parse(ES.hex.decode(req.data || "")) || {};
  } catch (e) {
    ES.log("charge utile illisible : " + e);
    return [];
  }

  // On tente les deux langues : l'application regroupe ensuite les pistes
  // par langue audio, donc proposer les deux est un gain, pas un bruit.
  const pages = [];
  if (info.vostfr) pages.push({ url: info.vostfr, lang: "VOSTFR" });
  if (info.vf) pages.push({ url: info.vf, lang: "VF" });
  if (pages.length === 0) return [];

  const out = [];
  // §vitesse : VOSTFR et VF etaient demandees L'UNE APRES L'AUTRE. Les deux
  // pages se chargent maintenant ensemble : deux langues pour le prix d'une.
  const parLangue = await Promise.all(pages.map(async function (page) {
    let body = "";
    try {
      body = await ES.http.get(page.url, animeUrl(info.slug || ""));
    } catch (e) {
      ES.log("page d'episode illisible : " + e);
      return [];
    }

    const d = ES.doc(body, BASE);
    const embeds = [];

    // Voie principale : le selecteur de lecteur de la page.
    for (const opt of d.select("select#epLecteurSelect option[value]")) {
      const v = opt.attr("value") || "";
      if (v.startsWith("http")) {
        embeds.push({ url: v, host: opt.attr("data-raw-host") || "" });
      }
    }

    // Replis : iframe, puis la balise og:video. Utile si le site change son
    // selecteur — on degrade au lieu de ne rien rendre.
    if (embeds.length === 0) {
      for (const f of d.select("iframe[src]")) {
        const v = f.attr("src") || "";
        if (v.startsWith("http")) embeds.push({ url: v, host: "" });
      }
      const og = d.first('meta[property="og:video"]')?.attr("content") || "";
      if (og.startsWith("http")) embeds.push({ url: og, host: "" });
    }

    if (embeds.length === 0) {
      ES.log("aucun lecteur trouvé sur " + page.url);
      return [];
    }

    const urls = [...new Set(embeds.map((e) => e.url))];
    const links = await ES.resolveAll(urls, page.url);
    return links.map((link) =>
      Object.assign({}, link, {
        audioLang: page.lang === "VF" ? "VF" : "VOSTFR",
      })
    );
  }));
  for (const liens of parLangue) {
    for (const link of liens || []) out.push(link);
  }

  return out;
}


async function settings() {
  return [{
    key: "hidden_catalogs", title: "Catalogues masqués",
    summary: "Choisir les rubriques à ne pas afficher",
    type: "MULTI_LIST", defaultValue: "",
    options: ANIMOFLIX_CATALOGS.map((catalog) => catalog.title), category: "Catalogues",
  }];
}

// =====================================================================
// EXPORT GLOBAL EXPLICITE — ne pas retirer.
//
// Si le moteur evalue ce fichier comme un MODULE, les declarations de
// haut niveau restent locales au module : `typeof getMainPage` vaut
// alors "undefined" cote hote, et JsProviderEngine retombe
// silencieusement sur son repli vide (succes, 0 resultat, aucune
// erreur). Verifie dans un vrai QuickJS :
//   global -> function   |   module -> undefined
// Ces affectations rendent le script correct dans les DEUX modes.
// =====================================================================
try { globalThis.categories = categories; } catch (e) {}
try { globalThis.getMainPage = getMainPage; } catch (e) {}
try { globalThis.search = search; } catch (e) {}
try { globalThis.load = load; } catch (e) {}
try { globalThis.loadLinks = loadLinks; } catch (e) {}
try { globalThis.settings = settings; } catch (e) {}
try { globalThis.resolveExtractor = resolveExtractor; } catch (e) {}
try { globalThis.ES = ES; } catch (e) {}
