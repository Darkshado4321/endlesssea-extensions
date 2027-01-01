// @manifest {"id": "dev.endlesssea.ext.frembed", "name": "Frembed", "version": 10, "versionName": "2.2.1", "apiVersion": 1, "languages": ["fr"], "types": ["MOVIE", "SERIES"], "permissions": ["INTERNET", "DOWNLOAD", "WEBVIEW"], "author": {"name": "Darkshado4321", "url": "https://github.com/Darkshado4321/endlesssea-extensions"}, "description": {"fr": "Films et séries en VF et VOSTFR depuis Frembed (29 000 films, 102 000 épisodes)", "en": "Movies and series in French from Frembed"}, "nsfw": false, "iconUrl": "https://raw.githubusercontent.com/Darkshado4321/endlesssea-extensions/main/icons/frembed.png", "sourceUrl": "https://frembed.rest"}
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
// FREMBED — https://frembed.rest
//
// Pas de HTML du tout : une API publique sans cle. Reconnue en direct
// le 12/12 :
//
//  GET /api/domain                        -> domaine actif du moment
//  GET /api/public/v1/movies?page=N       -> 29 782 films, 1490 pages
//  GET /api/public/v1/tv?page=N           -> 102 335 entrees d'episodes
//  GET /api/public/v1/tv/{tmdb}           -> tous les episodes d'une serie
//  GET /api/films?id={tmdb}&idType=tmdb   -> link1..link7 (+ variantes
//  GET /api/series?id={tmdb}&sa=&epi=        vostfr / vo)
//  GET /api/stream?...&server=linkN       -> REDIRIGE vers l'hebergeur reel
//
// Deux pieges, tous deux verifies :
//  1. /api/films et /api/series refusent l'acces direct
//     ("Access denied - Direct access restricted") : il FAUT un Referer.
//     Les points /api/public/v1/* n'en demandent pas.
//  2. /api/stream ne rend pas une adresse, il REDIRIGE. On suit la
//     redirection avec getFull et on lit finalUrl.
//
// Le catalogue de series est indexe par EPISODE : la meme serie revient
// autant de fois qu'elle a d'episodes. Il faut dedoublonner par tmdb,
// sinon la rubrique affiche vingt fois « Garfield ».
// =====================================================================

const BASE = "https://frembed.rest";
const TMDB_KEY = "f3d757824f08ea2cff45eb8f47ca3a1e";
const TMDB = "https://api.themoviedb.org/3";

/** Les serveurs proposes, avec la langue que chaque suffixe designe. */
const SERVER_FIELDS = [
  ["link1", "VF"], ["link2", "VF"], ["link3", "VF"], ["link4", "VF"],
  ["link5", "VF"], ["link6", "VF"], ["link7", "VF"],
  ["link1vostfr", "VOSTFR"], ["link2vostfr", "VOSTFR"], ["link3vostfr", "VOSTFR"],
  ["link4vostfr", "VOSTFR"], ["link5vostfr", "VOSTFR"], ["link6vostfr", "VOSTFR"],
  ["link7vostfr", "VOSTFR"],
  ["link1vo", "VO"], ["link2vo", "VO"], ["link3vo", "VO"],
  ["link4vo", "VO"], ["link5vo", "VO"], ["link6vo", "VO"], ["link7vo", "VO"],
];

/** Identifiant interne : "movie:550" ou "serie:1399". */
function makeId(kind, tmdb) {
  return kind + ":" + tmdb;
}

function parseId(raw) {
  const s = String(raw || "");
  const i = s.indexOf(":");
  if (i === -1) return null;
  const kind = s.slice(0, i);
  const tmdb = s.slice(i + 1).trim();
  if (!tmdb || (kind !== "movie" && kind !== "serie")) return null;
  return { kind: kind, tmdb: tmdb };
}

async function apiJson(path, withReferer) {
  const body = await ES.http.get(
    BASE + path,
    withReferer ? BASE + "/" : undefined
  );
  try {
    return JSON.parse(body);
  } catch (e) {
    ES.log("réponse non JSON sur " + path + " : " + String(body).slice(0, 80));
    return null;
  }
}

// ---------------------------------------------------------------------
const FREMBED_CATALOGS = [
  { key: "movies", title: "Films — derniers ajouts" },
  { key: "tv", title: "Séries — derniers ajouts" },
  { key: "popular-movies", title: "Films populaires", kind: "movie", route: "/movie/popular" },
  { key: "popular-tv", title: "Séries populaires", kind: "tv", route: "/tv/popular" },
  { key: "top-movies", title: "Films les mieux notés", kind: "movie", route: "/movie/top_rated" },
  { key: "action", title: "Action", kind: "movie", genre: 28 },
  { key: "animation", title: "Animation", kind: "movie", genre: 16 },
  { key: "science-fiction", title: "Science-fiction", kind: "movie", genre: 878 },
];

async function categories() {
  const hidden = new Set(String(typeof setting === "function" ? setting("hidden_catalogs", "") : "")
    .split(",").map((value) => value.trim()).filter(Boolean));
  return FREMBED_CATALOGS.filter((catalog) => !hidden.has(catalog.title))
    .map((catalog) => ({ key: catalog.key, title: catalog.title }));
}

/** Catalogue TMDB filtré par disponibilité réelle chez Frembed. */
async function curatedCatalog(catalog, page) {
  const route = catalog.route || ("/discover/" + catalog.kind);
  const genre = catalog.genre ? "&with_genres=" + catalog.genre : "";
  const sort = catalog.genre ? "&sort_by=popularity.desc" : "";
  let root = null;
  try {
    root = JSON.parse(await ES.http.get(
      TMDB + route + "?api_key=" + TMDB_KEY + "&language=fr-FR&page=" + page + genre + sort
    ));
  } catch (e) {
    ES.log("catalogue TMDB indisponible : " + catalog.key);
    return { items: [], page: page, hasNextPage: false };
  }
  const isSeries = catalog.kind === "tv";
  const items = [];
  // Huit vérifications au maximum : assez pour une rangée, sans transformer
  // l'ouverture de l'accueil en rafale réseau incontrôlée.
  for (const row of (root.results || []).slice(0, 8)) {
    const tmdb = String(row.id || "");
    if (!tmdb || !(await servedByFrembed(isSeries, tmdb))) continue;
    items.push({
      id: makeId(isSeries ? "serie" : "movie", tmdb),
      title: String(row.title || row.name || "").trim(),
      url: makeId(isSeries ? "serie" : "movie", tmdb),
      posterUrl: row.poster_path ? "https://image.tmdb.org/t/p/w500" + row.poster_path : null,
      type: isSeries ? "SERIES" : "MOVIE",
      year: ES.intOf(String(row.release_date || row.first_air_date || "").slice(0, 4), null),
      rating: Number(row.vote_average || 0) || null,
    });
  }
  return { items: items, page: page, hasNextPage: page < Number(root.total_pages || 0) };
}

async function getMainPage(page, category) {
  const curated = FREMBED_CATALOGS.find((catalog) => catalog.key === category && catalog.kind);
  if (curated) return curatedCatalog(curated, page);
  const isSeries = category === "tv";
  const root = await apiJson(
    "/api/public/v1/" + (isSeries ? "tv" : "movies") + "?page=" + page,
    false
  );
  const result = root && root.result;
  if (!result || !Array.isArray(result.items)) {
    return { items: [], page: page, hasNextPage: false };
  }

  const seen = new Set();
  const items = [];
  for (const it of result.items) {
    const tmdb = String(it.tmdb || "").trim();
    if (!tmdb) continue;
    // Les series reviennent une fois par episode : on ne garde que la
    // premiere occurrence de chaque tmdb.
    if (seen.has(tmdb)) continue;
    seen.add(tmdb);

    items.push({
      id: makeId(isSeries ? "serie" : "movie", tmdb),
      title: String(it.title || "").trim(),
      url: makeId(isSeries ? "serie" : "movie", tmdb),
      posterUrl: it.poster || null,
      type: isSeries ? "SERIES" : "MOVIE",
      year: ES.intOf(String(it.year || ""), null),
    });
  }

  const totalPages = ES.intOf(String(result.totalPages || ""), 0) || 0;
  return {
    items: items,
    page: page,
    hasNextPage: totalPages > 0 ? page < totalPages : items.length > 0,
  };
}

// ---------------------------------------------------------------------
/**
 * Recherche.
 *
 * L'API Frembed n'a PAS de recherche : le parametre `search=` est ignore
 * (verifie — meme total, memes 20 premiers titres). Mais tout son
 * catalogue est indexe par identifiant TMDB. On cherche donc dans TMDB,
 * puis on ne garde QUE les titres que Frembed sert reellement.
 *
 * Ce filtre est le coeur de l'affaire : sans lui, on proposerait des
 * titres qui n'ouvriraient sur rien.
 */
async function search(query, page, filters) {
  if (page > 1) return { items: [], page: page, hasNextPage: false };
  const q = String(query || "").trim();
  if (!q) return { items: [], page: page, hasNextPage: false };

  let root = null;
  try {
    root = JSON.parse(
      await ES.http.get(
        TMDB + "/search/multi?api_key=" + TMDB_KEY +
          "&language=fr-FR&query=" + encodeUrl(q)
      )
    );
  } catch (e) {
    ES.log("recherche TMDB en échec : " + e);
    return { items: [], page: page, hasNextPage: false };
  }

  const candidates = (root.results || [])
    .filter((r) => r && (r.media_type === "movie" || r.media_type === "tv"))
    .slice(0, 8);

  const items = [];
  for (const c of candidates) {
    const isSeries = c.media_type === "tv";
    const tmdb = String(c.id);
    if (!(await servedByFrembed(isSeries, tmdb))) continue;

    items.push({
      id: makeId(isSeries ? "serie" : "movie", tmdb),
      title: String(c.title || c.name || "").trim(),
      url: makeId(isSeries ? "serie" : "movie", tmdb),
      posterUrl: c.poster_path
        ? "https://image.tmdb.org/t/p/w500" + c.poster_path
        : null,
      type: isSeries ? "SERIES" : "MOVIE",
      year: ES.intOf(
        String(c.release_date || c.first_air_date || "").slice(0, 4),
        null
      ),
    });
  }

  return { items: items, page: page, hasNextPage: false };
}

/** Frembed a-t-il vraiment ce titre ? */
async function servedByFrembed(isSeries, tmdb) {
  try {
    if (isSeries) {
      const r = await apiJson("/api/public/v1/tv/" + tmdb, false);
      return !!(r && r.result && (r.result.items || []).length > 0);
    }
    const r = await apiJson("/api/films?id=" + tmdb + "&idType=tmdb", true);
    if (!r || r.error) return false;
    return SERVER_FIELDS.some(([field]) => r[field]);
  } catch (e) {
    return false;
  }
}

// ---------------------------------------------------------------------
async function load(url) {
  const ref = parseId(url);
  if (!ref) {
    ES.log("identifiant illisible : " + url);
    return null;
  }

  const isSeries = ref.kind === "serie";
  // TMDB fournit tout l'habillage ; Frembed ne sert que les liens.
  //
  // On interroge TMDB PAR IDENTIFIANT, pas par titre. ES.tmdb.enrich
  // cherche par titre et peut tomber a cote : sur « Preparing For War »
  // il rendait la fiche d'un documentaire sans aucun rapport. Comme
  // Frembed est deja indexe par tmdb, chercher serait absurde.
  const meta = await tmdbById(isSeries, ref.tmdb);

  const seasons = isSeries
    ? await seriesSeasons(ref.tmdb)
    : [
        {
          number: 1,
          episodes: [
            {
              id: ref.tmdb,
              number: 1,
              season: 1,
              title: "Film",
              data: ES.hex.encode(
                JSON.stringify({ kind: "movie", tmdb: ref.tmdb })
              ),
            },
          ],
        },
      ];

  return {
    id: url,
    url: url,
    title: (meta && meta.title) || (await titleHint(isSeries, ref.tmdb)),
    synopsis: (meta && meta.plot) || "",
    posterUrl: meta && meta.posterUrl,
    bannerUrl: meta && meta.bannerUrl,
    type: isSeries ? "SERIES" : "MOVIE",
    year: meta && meta.year,
    genres: (meta && meta.genres) || [],
    rating: meta && meta.score,
    trailerUrl: meta && meta.trailerUrl,
    characters: (meta && meta.actors) || [],
    seasons: seasons,
  };
}

/**
 * Fiche TMDB lue par identifiant, avec casting et bande-annonce.
 * Rend null sans jamais lever : une metadonnee absente ne doit pas
 * empecher de lire le film.
 */
async function tmdbById(isSeries, tmdb) {
  const kind = isSeries ? "tv" : "movie";
  try {
    const d = JSON.parse(
      await ES.http.get(
        TMDB + "/" + kind + "/" + tmdb + "?api_key=" + TMDB_KEY +
          "&language=fr-FR&append_to_response=credits,videos,external_ids"
      )
    );
    if (!d || d.success === false) return null;

    const vids = (d.videos || {}).results || [];
    const trailer = vids.find(
      (v) => v.site === "YouTube" && /trailer|teaser/i.test(v.type || "")
    );
    const date = d.release_date || d.first_air_date || "";

    return {
      title: d.title || d.name || null,
      plot: d.overview || null,
      posterUrl: d.poster_path
        ? "https://image.tmdb.org/t/p/w500" + d.poster_path
        : null,
      bannerUrl: d.backdrop_path
        ? "https://image.tmdb.org/t/p/w1280" + d.backdrop_path
        : null,
      year: ES.intOf(String(date).slice(0, 4), null),
      genres: (d.genres || []).map((g) => g.name).filter(Boolean),
      score: typeof d.vote_average === "number" ? d.vote_average : null,
      trailerUrl: trailer
        ? "https://www.youtube.com/watch?v=" + trailer.key
        : null,
      actors: ((d.credits || {}).cast || []).slice(0, 25).map((c) => ({
        name: c.name,
        role: c.character || "Acteur",
        imageUrl: c.profile_path
          ? "https://image.tmdb.org/t/p/w185" + c.profile_path
          : null,
      })),
    };
  } catch (e) {
    ES.log("fiche TMDB " + kind + "/" + tmdb + " illisible : " + e);
    return null;
  }
}

/** Titre tel que Frembed le connait — sert de requete pour TMDB. */
async function titleHint(isSeries, tmdb) {
  try {
    if (isSeries) {
      const r = await apiJson("/api/public/v1/tv/" + tmdb, false);
      const first = r && r.result && (r.result.items || [])[0];
      if (first && first.title) return String(first.title);
    } else {
      const r = await apiJson("/api/films?id=" + tmdb + "&idType=tmdb", true);
      if (r && r.title) return String(r.title);
    }
  } catch (e) {
    /* on retombe sur l'identifiant */
  }
  return "tmdb " + tmdb;
}

/** Saisons et episodes, reconstruits depuis la liste plate de l'API. */
async function seriesSeasons(tmdb) {
  const r = await apiJson("/api/public/v1/tv/" + tmdb, false);
  const rows = (r && r.result && r.result.items) || [];
  if (rows.length === 0) return [];

  const bySeason = new Map();
  for (const row of rows) {
    const sa = ES.intOf(String(row.sa || ""), 0) || 0;
    const epi = ES.intOf(String(row.epi || ""), 0) || 0;
    if (!sa || !epi) continue;
    if (!bySeason.has(sa)) bySeason.set(sa, new Map());
    const eps = bySeason.get(sa);
    // Une meme paire saison/episode peut revenir en VF et en VOSTFR :
    // un seul episode suffit, loadLinks ira chercher les deux langues.
    if (eps.has(epi)) continue;
    eps.set(epi, {
      id: tmdb + "_s" + sa + "e" + epi,
      number: epi,
      season: sa,
      title: "Épisode " + epi,
      data: ES.hex.encode(
        JSON.stringify({ kind: "serie", tmdb: tmdb, sa: sa, epi: epi })
      ),
    });
  }

  return [...bySeason.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([num, eps]) => ({
      number: num,
      name: "Saison " + num,
      episodes: [...eps.values()].sort((a, b) => a.number - b.number),
    }));
}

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
  if (!info.tmdb) return [];

  const isSeries = info.kind === "serie";
  const meta = isSeries
    ? await apiJson(
        "/api/series?id=" + info.tmdb + "&sa=" + info.sa + "&epi=" + info.epi +
          "&idType=tmdb",
        true
      )
    : await apiJson("/api/films?id=" + info.tmdb + "&idType=tmdb", true);

  if (!meta || meta.error) {
    ES.log("Frembed ne sert pas ce titre : " + JSON.stringify(meta || {}).slice(0, 80));
    return [];
  }

  const referer = isSeries
    ? BASE + "/embed/serie/" + info.tmdb + "?sa=" + info.sa + "&epi=" + info.epi
    : BASE + "/embed/movie/" + info.tmdb;

  const out = [];
  const seenHosts = new Set();

  // §vitesse : les serveurs etaient suivis L'UN APRES L'AUTRE — une redirection
  // (~0,9 s) puis l'hebergeur (~0,5 s) pour chacun. Par paquets de quatre, et on
  // s'arrete des qu'on a de quoi lire. Mesure le 2026-12-29 : c'etait le plus
  // gros poste de temps des fiches francaises.
  const champs = SERVER_FIELDS.filter(function (paire) { return meta[paire[0]]; });
  for (let debut = 0; debut < champs.length; debut += 4) {
    const lot = champs.slice(debut, debut + 4);
    const resultats = await Promise.all(lot.map(async function (paire) {
      const field = paire[0];
      const lang = paire[1];
      // /api/stream ne rend pas d'adresse : il redirige vers l'hebergeur.
      // getFull nous donne finalUrl apres redirection.
      let finalUrl = "";
      try {
        const res = await ES.http.getFull(ES.absUrl(BASE, String(meta[field])), referer);
        finalUrl = String((res && res.finalUrl) || "");
      } catch (e) {
        ES.log("serveur " + field + " injoignable : " + e);
        return { lang: lang, finalUrl: "", links: [] };
      }
      if (!finalUrl.startsWith("http")) return { lang: lang, finalUrl: "", links: [] };
      if (finalUrl.indexOf("frembed") !== -1 && finalUrl.indexOf("/e/") === -1) {
        // Rien ne s'est passe : on est reste sur Frembed.
        return { lang: lang, finalUrl: "", links: [] };
      }
      try {
        return { lang: lang, finalUrl: finalUrl, links: await ES.resolveAll([finalUrl], referer) };
      } catch (e) {
        return { lang: lang, finalUrl: finalUrl, links: [] };
      }
    }));
    for (const resultat of resultats) {
      if (!resultat.finalUrl || seenHosts.has(resultat.finalUrl)) continue;
      seenHosts.add(resultat.finalUrl);
      for (const l of resultat.links || []) {
        out.push(Object.assign({}, l, { audioLang: resultat.lang }));
      }
    }
    if (out.length >= 3) break;
  }

  if (out.length === 0) ES.log("aucun serveur exploitable pour " + info.tmdb);
  return out;
}


async function settings() {
  return [{
    key: "hidden_catalogs", title: "Catalogues masqués",
    summary: "Choisir les rubriques à ne pas afficher",
    type: "MULTI_LIST", defaultValue: "",
    options: FREMBED_CATALOGS.map((catalog) => catalog.title), category: "Catalogues",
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
