// @manifest {"id": "dev.endlesssea.ext.coflix", "name": "Coflix", "version": 18, "versionName": "2.1.1", "apiVersion": 1, "languages": ["fr"], "types": ["MOVIE", "SERIES", "ANIME"], "permissions": ["INTERNET", "DOWNLOAD", "WEBVIEW"], "author": {"name": "Darkshado4321", "url": "https://github.com/Darkshado4321/endlesssea-extensions"}, "description": {"fr": "Films, series et animes en VF et VOSTFR depuis Coflix, en lecture directe MP4", "en": "Movies, series and anime in French from Coflix, direct MP4 playback"}, "nsfw": false, "iconUrl": "https://raw.githubusercontent.com/Darkshado4321/endlesssea-extensions/main/icons/coflix.png", "sourceUrl": "https://coflix.cards"}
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
// Coflix — portage en script de CoflixExtension.kt
//
// Pourquoi cette source en pilote : ses liens de lecture sont des MP4
// DIRECTS construits par l'extension elle-meme. Elle ne depend donc
// PAS du pont `extractors`, ce qui permet de valider le moteur de
// script sans dependre d'une extension compilee tierce.
//
// Correspondance avec la version Kotlin :
//   SiteMirrors.resolve  -> ES.mirrors.resolve
//   HttpHelper.get/postJson -> ES.http.get / ES.http.postJson
//   Jsoup.parse + select -> ES.doc(...).select(...)
//   MiniJson             -> JSON natif
//   HexCodec             -> ES.hex
// =====================================================================

const MIRRORS = [
  "https://coflix.cards",
  "https://coflix.pro",
  "https://coflix.bio",
  "https://coflix.cx",
];

let baseUrl = MIRRORS[0];

async function ensureBase() {
  baseUrl = await ES.mirrors.resolve("coflix", MIRRORS, "m-card");
  return baseUrl;
}

function hostOf() {
  return baseUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "");
}

const YEAR_RE = /\b(19\d{2}|20\d{2})\b/;
const VIDEO_SRC_RE = /<video[^>]+src="([^"]+)"/;
const SEASON_LINK_RE = /\/saison\/(\d+)(?:["/])/;

// ---------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------
const COFLIX_CATALOGS = [
    { key: "films", title: "Films" },
    { key: "series", title: "Séries" },
    { key: "animes", title: "Animes" },
    { key: "films-action", title: "Films — Action" },
    { key: "films-comedie", title: "Films — Comédie" },
    { key: "films-horreur", title: "Films — Horreur" },
    { key: "films-francais", title: "Films français" },
    { key: "series-action", title: "Séries — Action" },
  ];

async function categories() {
  const hidden = new Set(String(typeof setting === "function" ? setting("hidden_catalogs", "") : "")
    .split(",").map((value) => value.trim()).filter(Boolean));
  return COFLIX_CATALOGS.filter((catalog) => !hidden.has(catalog.title))
    .map((catalog) => ({ key: catalog.key, title: catalog.title }));
}

const CATEGORY_PATHS = {
  films: "/films",
  main: "/films",
  "": "/films",
  series: "/series",
  animes: "/films/anime",
  "films-action": "/films/action",
  "films-comedie": "/films/comique",
  "films-horreur": "/films/horreur",
  "films-francais": "/films/francais",
  "series-action": "/series/action",
};

async function getMainPage(page, category) {
  await ensureBase();
  // Le site rend tout le catalogue d'une section en une seule page
  // (300+ cartes) : il n'y a plus de pagination serveur.
  if (page > 1) return { items: [], page: page, hasNextPage: false };

  const path = CATEGORY_PATHS[category] || "/films";
  // getOrChallenge, pas get : coflix est derriere Cloudflare et un 403
  // rendu en silence donnait un catalogue vide sans le moindre message.
  const body = await ES.http.getOrChallenge(baseUrl + path, baseUrl + "/");
  return { items: parseCards(body), page: 1, hasNextPage: false };
}

function parseCards(body) {
  const seen = new Set();
  const out = [];
  const d = ES.doc(body, baseUrl);

  for (const card of d.select("a.m-card, a[class*=m-card]")) {
    const href = (card.attr("href") || "").trim().split("?")[0];
    if (!href) continue;

    const isSeries = href.indexOf("/series/") >= 0;
    if (!isSeries && href.indexOf("/films/") < 0) continue;

    const full = href.startsWith("http") ? href : baseUrl + href;
    if (seen.has(full)) continue;
    seen.add(full);

    // La 1re <span> du bloc texte porte le titre propre ; l'attribut
    // alt vaut « <titre> Streaming VF », on le nettoie en secours.
    let title = (card.first(".m-card__media span")?.text || "").trim();
    if (!title) {
      const img = card.first("img");
      title = (img?.attr("alt") || "")
        .replace(/\s+streaming\s+(vf|vostfr|gratuit).*$/i, "")
        .trim();
    }
    if (!title) continue;

    const img = card.first("img");
    const posterRaw = (img?.attr("src") || "").trim();
    const poster = posterRaw.startsWith("http") ? posterRaw : null;

    const meta = (card.attr("data-meta") || "").trim();
    const year = ES.intOf(ES.firstMatch(YEAR_RE, meta), null);

    const noteRaw = (card.first(".m-card__media b")?.text || "").trim().replace(",", ".");
    const note = parseFloat(noteRaw);

    out.push({
      id: full,
      title: title,
      url: full,
      posterUrl: poster,
      type: isSeries ? "SERIES" : "MOVIE",
      year: year,
      rating: Number.isFinite(note) && note > 0 ? note : null,
    });
  }
  return out;
}

// ---------------------------------------------------------------------
// Recherche — POST JSON sur /search-route
// ---------------------------------------------------------------------
async function search(query, page, filters) {
  await ensureBase();
  const q = String(query || "").trim();
  if (!q) return await getMainPage(page, "films");
  if (page > 1) return { items: [], page: page, hasNextPage: false };

  let body = "";
  try {
    body = await ES.http.postJson(
      baseUrl + "/search-route",
      { host: hostOf(), locale: "fr", searchTerm: q },
      baseUrl + "/",
      { Origin: baseUrl }
    );
  } catch (e) {
    // Ne jamais avaler une demande de verification : c'est elle
    // qui declenche le WebView. L'avaler rend un ecran vide.
    if (ES.http.isChallenge(e)) throw e;
    ES.log("recherche coflix en echec : " + e);
    return { items: [], page: 1, hasNextPage: false };
  }

  let root;
  try {
    root = JSON.parse(body);
  } catch (e) {
    // Ne jamais avaler une demande de verification : c'est elle
    // qui declenche le WebView. L'avaler rend un ecran vide.
    if (ES.http.isChallenge(e)) throw e;
    ES.log("reponse de recherche illisible");
    return { items: [], page: 1, hasNextPage: false };
  }

  const items = [];
  for (const m of root.data || []) {
    const slug = String(m.slug || "").trim();
    const title = String(m.title || "").trim();
    if (!slug || !title) continue;

    const isSeries = String(m.type || "").toLowerCase() === "serie";
    const url = baseUrl + "/" + (isSeries ? "series" : "films") + "/" + slug;
    const posterPath = String(m.poster_path || "").trim();
    const poster = posterPath.startsWith("/")
      ? "https://image.tmdb.org/t/p/w342" + posterPath
      : null;
    const year = ES.intOf(String(m.release_date || "").substring(0, 4), null);
    const note = typeof m.vote_average === "number" ? m.vote_average : null;
    const tmdb = typeof m.tmdb_id === "number" ? m.tmdb_id : null;

    items.push({
      id: url,
      title: title,
      url: tmdb != null ? url + "#tmdb=" + tmdb : url,
      posterUrl: poster,
      type: isSeries ? "SERIES" : "MOVIE",
      year: year,
      rating: note && note > 0 ? note : null,
    });
  }

  const wanted = (filters && filters.types) || [];
  const filtered = wanted.length === 0 ? items : items.filter((i) => wanted.includes(i.type));
  return { items: filtered, page: 1, hasNextPage: false };
}

// ---------------------------------------------------------------------
// Fiche
// ---------------------------------------------------------------------

/** « 1 h 59 min » / « 0h 59m 03s » -> secondes. */
function parseDurationSeconds(text) {
  const s = String(text || "");
  let m = /(\d+)h\s*(\d+)m(?:\s*(\d+)s)?/.exec(s);
  if (m) {
    const total = (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
    if (total > 0) return total;
  }
  m = /(?:(\d+)\s*h)?\s*(\d+)\s*min(?:\s*(\d+)\s*s)?/i.exec(s);
  if (m) {
    const total = (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
    if (total > 0) return total;
  }
  return 0;
}

function paneText(d, pane) {
  return (d.first("[data-m-pane=" + pane + "]")?.text || "").trim();
}

async function load(url) {
  await ensureBase();

  let cleanUrl = String(url || "").split("#")[0];
  if (!cleanUrl.startsWith("http")) {
    cleanUrl = baseUrl + "/" + cleanUrl.replace(/^\/+/, "");
  }
  const isSeries = cleanUrl.indexOf("/series/") >= 0;
  const slug = cleanUrl.replace(/\/+$/, "").split("/").pop();

  const body = await ES.http.getOrChallenge(cleanUrl, baseUrl + "/");
  const d = ES.doc(body, baseUrl);

  let title = (d.first("h1")?.text || "").trim();
  if (!title) {
    title = slug.replace(/-/g, " ");
    title = title.charAt(0).toUpperCase() + title.slice(1);
  }

  const detailsText = paneText(d, "details");
  const aboutText = paneText(d, "about").replace(/^Intrigue/, "").trim();
  const synopsis = aboutText || d.attr("meta[name=description]", "content").trim() || null;

  const year = ES.intOf(ES.firstMatch(YEAR_RE, detailsText), null);
  const durationSec = parseDurationSeconds(detailsText);

  const genres = splitList(
    ES.firstMatch(/Genre\s+([^\n]{3,120}?)\s+(?:Sortie|Durée|Pays)/, detailsText)
  );
  const studios = splitList(
    ES.firstMatch(/Studio\s+([^\n]{3,160}?)\s+(?:Où regarder|Langue|$)/, detailsText)
  );

  const posterRaw = d.attr("meta[property=og:image]", "content").trim();
  const poster = posterRaw.startsWith("http") ? posterRaw : null;

  const characters = [];
  const seenNames = new Set();
  for (const el of d.select("[data-m-pane=cast] li, [data-m-pane=cast] a")) {
    const name = ((el.first("span, b, strong")?.text || el.text) || "").trim();
    if (!name || name.length < 2) continue;
    if (name.toLowerCase() === "la distribution") continue;
    if (seenNames.has(name)) continue;
    seenNames.add(name);
    const photo = el.first("img")?.attr("src") || "";
    characters.push({
      name: name,
      role: "Acteur",
      imageUrl: photo.startsWith("http") ? photo : null,
    });
    if (characters.length >= 30) break;
  }

  let seasons;
  if (!isSeries) {
    // --- Film : un seul « episode », le MP4 est deja dans la page ---
    const directSrc = (ES.firstMatch(VIDEO_SRC_RE, body) || "").replace(/&amp;/g, "&");
    const payload = {
      slug: slug,
      s: 0,
      e: 0,
      d: durationSec,
      url: directSrc,
      page: cleanUrl,
      title: title,
    };
    seasons = [
      {
        number: 1,
        name: "Film",
        episodes: [
          {
            id: cleanUrl,
            number: 1,
            title: title,
            durationMs: durationSec > 0 ? durationSec * 1000 : null,
            data: ES.hex.encode(JSON.stringify(payload)),
          },
        ],
      },
    ];
  } else {
    // --- Serie : une page par saison, listant ses episodes ---
    let seasonNums = [
      ...new Set(
        d
          .select("a[href*=/saison/]")
          .map((a) => ES.intOf(ES.firstMatch(SEASON_LINK_RE, a.attr("href") + '"'), null))
          .filter((n) => n != null)
      ),
    ].sort((a, b) => a - b);
    if (seasonNums.length === 0) seasonNums = [1];

    // Les saisons sont chargees en parallele, comme dans la version Kotlin.
    const fetched = await Promise.all(
      seasonNums.map(async (sNum) => {
        try {
          const sBody = await ES.http.getOrChallenge(cleanUrl + "/saison/" + sNum, cleanUrl);
          return { sNum: sNum, body: sBody };
        } catch (e) {
          // Ne jamais avaler une demande de verification : c'est elle
          // qui declenche le WebView. L'avaler rend un ecran vide.
          if (ES.http.isChallenge(e)) throw e;
          return { sNum: sNum, body: "" };
        }
      })
    );

    seasons = [];
    for (const { sNum, body: sBody } of fetched) {
      if (!sBody) continue;
      const epNums = [
        ...new Set(
          ES.allMatches(new RegExp("/saison/" + sNum + "/episode/(\\d+)", "g"), sBody).map((n) =>
            parseInt(n, 10)
          )
        ),
      ].sort((a, b) => a - b);
      if (epNums.length === 0) continue;

      seasons.push({
        number: sNum,
        name: "Saison " + sNum,
        episodes: epNums.map((epNum) => {
          const pageUrl = cleanUrl + "/saison/" + sNum + "/episode/" + epNum;
          const payload = {
            slug: slug,
            s: sNum,
            e: epNum,
            d: 0,
            url: "",
            page: pageUrl,
            title: title,
          };
          return {
            id: pageUrl,
            number: epNum,
            season: sNum,
            title: "Épisode " + epNum,
            data: ES.hex.encode(JSON.stringify(payload)),
          };
        }),
      });
    }
    seasons.sort((a, b) => a.number - b.number);
  }

  return {
    id: cleanUrl,
    url: cleanUrl,
    title: title,
    synopsis: synopsis,
    posterUrl: poster,
    bannerUrl: poster,
    type: isSeries ? "SERIES" : "MOVIE",
    year: year,
    status: isSeries ? "ONGOING" : "COMPLETED",
    genres: genres,
    studios: studios,
    durationMin: durationSec > 0 ? Math.floor(durationSec / 60) : null,
    seasons: seasons,
    characters: characters,
  };
}

function splitList(raw) {
  if (!raw) return [];
  return String(raw)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

// ---------------------------------------------------------------------
// Liens de lecture — MP4 direct, pas d'hebergeur tiers
// ---------------------------------------------------------------------
async function loadLinks(payloadJson) {
  await ensureBase();

  const req = JSON.parse(payloadJson);
  let obj;
  try {
    obj = JSON.parse(ES.hex.decode(req.data || ""));
  } catch (e) {
    // Ne jamais avaler une demande de verification : c'est elle
    // qui declenche le WebView. L'avaler rend un ecran vide.
    if (ES.http.isChallenge(e)) throw e;
    ES.log("charge utile d'episode illisible");
    return [];
  }

  const slug = obj.slug;
  if (!slug) return [];

  const season = obj.s || 0;
  const episode = obj.e || 0;
  const pageUrl = obj.page || "";
  const title = obj.title || slug;
  let duration = obj.d || 0;
  let directUrl = obj.url || "";

  // Pas de MP4 connu (cas des episodes) : on lit la page pour recuperer
  // la balise <video> ou, a defaut, la duree affichee par le lecteur.
  if (!directUrl && pageUrl) {
    let body = "";
    try {
      body = await ES.http.getOrChallenge(pageUrl, baseUrl + "/");
    } catch (e) {
      // Ne jamais avaler une demande de verification : c'est elle
      // qui declenche le WebView. L'avaler rend un ecran vide.
      if (ES.http.isChallenge(e)) throw e;
      ES.log("page d'episode injoignable : " + pageUrl);
    }
    const found = ES.firstMatch(VIDEO_SRC_RE, body);
    if (found) directUrl = found.replace(/&amp;/g, "&");

    if (duration <= 0 && body) {
      const runtime =
        ES.firstMatch(/runtime&quot;:\[0,&quot;([^&]+)&quot;]/, body) ||
        ES.firstMatch(/"runtime":\[0,"([^"]+)"]/, body) ||
        ES.firstMatch(/Durée\s+([0-9hmins \u00a0]{4,20})/, ES.doc(body, baseUrl).text(""));
      duration = runtime ? parseDurationSeconds(runtime) : 0;
    }
  }

  const headers = {
    Referer: pageUrl || baseUrl + "/",
    Origin: baseUrl,
    "User-Agent": ES.UA,
  };

  const out = [];

  if (directUrl.startsWith("http")) {
    out.push({
      url: directUrl,
      streamType: "DIRECT_FILE",
      quality: directUrl.indexOf("q=720") >= 0 ? "Q720" : "Q1080",
      server: "Coflix Direct (MP4)",
      headers: headers,
      audioLang: "VF",
    });
  }

  // URL VOD : /vod-movie/v1/<slug>.mp4?d=<duree>&q=<res>
  // (+ &s=&e= pour une serie). Le parametre `d` est obligatoire.
  if (duration > 0) {
    const encTitle = encodeUrl(String(title).replace(/ /g, "-"));
    const epPart = season > 0 ? "&s=" + season + "&e=" + episode : "";
    for (const [q, qual] of [[1080, "Q1080"], [720, "Q720"]]) {
      const built =
        baseUrl + "/vod-movie/v1/" + slug + ".mp4?d=" + duration + "&q=" + q + epPart + "&title=" + encTitle;
      if (!out.some((l) => l.url === built)) {
        out.push({
          url: built,
          streamType: "DIRECT_FILE",
          quality: qual,
          server: "Coflix VOD (" + q + "p)",
          headers: headers,
          audioLang: "VF",
        });
      }
    }
  }

  return out;
}


async function settings() {
  return [
    {
      key: "hidden_catalogs", title: "Catalogues masqués",
      summary: "Choisir les rubriques à ne pas afficher",
      type: "MULTI_LIST", defaultValue: "",
      options: COFLIX_CATALOGS.map((catalog) => catalog.title), category: "Catalogues",
    }
  ];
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
