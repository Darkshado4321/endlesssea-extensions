// @manifest {"id": "dev.endlesssea.ext.animesama", "name": "Anime-Sama", "version": 20, "versionName": "2.2.1", "apiVersion": 1, "languages": ["fr"], "types": ["ANIME", "MOVIE"], "permissions": ["INTERNET", "DOWNLOAD", "WEBVIEW"], "author": {"name": "Darkshado4321", "url": "https://github.com/Darkshado4321/endlesssea-extensions"}, "description": {"fr": "Catalogue complet d'animes et films d'animation en VOSTFR et VF depuis Anime-Sama, enrichi par AniList", "en": "Full anime and animated movie catalogue in French from Anime-Sama, enriched with AniList"}, "nsfw": false, "iconUrl": "https://raw.githubusercontent.com/Darkshado4321/endlesssea-extensions/main/icons/anime-sama.png", "sourceUrl": "https://anime-sama.tv"}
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
// Anime-Sama — portage en script de AnimeSamaExtension.kt (1202 lignes).
//
// Correspondance :
//   HttpHelper      -> ES.http
//   Jsoup           -> ES.doc
//   MiniJson        -> JSON natif
//   HexCodec        -> ES.hex
//   PlayerResolver  -> ES.resolveAll  (pont natif `extractors`)
//
// NON PORTE (comme pour cpasmieux, voir README) :
//   - MovixAnimeFallback      : comblait les saisons dont episodes.js est vide
//   - TmdbMultiSourceResolver : flux de secours par identifiant TMDB
// Ces deux replis dependent de services tiers ; ils seront portes une fois
// le socle des 26 sources en place.
// =====================================================================

// Le 14/12/2026 anime-sama.to a cesse de servir le site : TOUTES les
// adresses, accueil comme catalogue, rendaient la meme page de 9659 octets
// (« Anime-Sama demenage sur anime-sama.tv »). Le catalogue repondait donc
// 200 avec zero fiche, ce qui ressemble a un gabarit casse alors que le
// domaine avait simplement change. Le reglage « base_url » permet de
// suivre le prochain deplacement sans republier l'extension.
const DEFAULT_BASE = "https://anime-sama.tv";

function base() {
  const custom = String(setting("base_url", DEFAULT_BASE) || "").trim().replace(/\/+$/, "");
  return custom.startsWith("https://") ? custom : DEFAULT_BASE;
}

const SLUG_RE = /\/catalogue\/([^/?#]+)/i;
const YEAR_RE = /\b(19\d{2}|20\d{2})\b/;
const PANNEAU_RE = /panneauAnime\(\s*["']([^"']+)["']\s*,\s*["']([^"']+)["']\s*\)/g;
const EPS_VAR_RE = /var\s+(eps\d+)\s*=\s*\[([\s\S]*?)\]\s*;/g;
// Une entree de tableau est soit une adresse complete (ancien gabarit),
// soit un repere `lien:178866` (depuis le 12/11/2026).
const ENTRY_IN_ARRAY_RE = /['"]((?:https?:\/\/|lien:)[^'"]+)['"]/g;
const NEW_SPF_RE = /newSPF?\(\s*["']([^"']+)["']\s*\)/g;
const YOUTUBE_ID_RE = /(?:embed\/|v=|youtu\.be\/)([A-Za-z0-9_-]{11})/;
const SAISON_NUM_RE = /saison\s*(\d+)/i;

/** Retire commentaires de bloc et de ligne d'un fragment de JavaScript. */
function stripJsComments(src) {
  return String(src || "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
}

function slugOf(href) {
  const m = SLUG_RE.exec(String(href || ""));
  return m ? m[1] : null;
}

function firstHttp() {
  for (let i = 0; i < arguments.length; i++) {
    const v = String(arguments[i] || "").trim();
    if (v.startsWith("http")) return v;
  }
  return null;
}

// ---------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------

const ANIMESAMA_CATALOGS = [
    { key: "recent", title: "Derniers Épisodes Ajoutés" },
    { key: "vostfr", title: "Anime en VOSTFR" },
    { key: "vf", title: "Anime en VF" },
    { key: "vastfr", title: "Autres Langues (VA / VOSTEN)" },
    { key: "vcn", title: "Donghua (VCN / Chinois)" },
    { key: "films", title: "Films Anime" },
    { key: "classiques", title: "Les Classiques" },
    { key: "encours", title: "En Cours" },
    { key: "planning", title: "Planning Simulcast" },
  ];

async function categories() {
  const hidden = new Set(String(typeof setting === "function" ? setting("hidden_catalogs", "") : "")
    .split(",").map((value) => value.trim()).filter(Boolean));
  return ANIMESAMA_CATALOGS.filter((catalog) => !hidden.has(catalog.title))
    .map((catalog) => ({ key: catalog.key, title: catalog.title }));
}

const CARD_SELECTOR =
  "#list_catalog div.as-carte, div.as-carte, #list_catalog div.catalog-card, div.shrink-0.catalog-card";

async function getMainPage(page, category) {
  const B = base();
  const p = Math.max(1, page || 1);
  const cat = category || "recent";

  if (cat === "recent" || cat === "main" || cat === "") {
    if (p > 1) return await cataloguePage(B, B + "/catalogue/?type%5B%5D=Anime&page=" + p, p);
    const body = await ES.http.get(B + "/", B + "/");
    const d = ES.doc(body, B);
    // Le conteneur d'accueil peut manquer selon le gabarit : on retombe
    // alors sur la page entiere plutot que de rendre une liste vide.
    const scope = d.first("#containerAjoutsAnimes");
    const cards = scope
      ? scope.select("div.as-carte, div.shrink-0.catalog-card, div.anime-card-premium")
      : d.select("div.as-carte, div.shrink-0.catalog-card, div.anime-card-premium");
    const items = dedupe(cards.map((c) => parseHomeCard(c, B)).filter(Boolean));
    ES.log("accueil : " + items.length + " fiche(s)");
    return { items: items, page: 1, hasNextPage: true };
  }

  if (cat === "classiques") {
    if (p === 1) {
      const body = await ES.http.get(B + "/", B + "/");
      const scope = ES.doc(body, B).first("#containerClassiques");
      const items = scope
        ? dedupe(
            scope
              .select("div.as-carte, div.shrink-0.catalog-card, div.catalog-card")
              .map((c) => parseHomeCard(c, B))
              .filter(Boolean)
          )
        : [];
      if (items.length > 0) return { items: items, page: 1, hasNextPage: true };
    }
    return await cataloguePage(
      B,
      B + "/catalogue/?type%5B%5D=Anime&current%5B%5D=Termin%C3%A9&page=" + p,
      p
    );
  }

  if (cat === "planning") {
    if (p > 1) return { items: [], page: p, hasNextPage: false };
    const body = await ES.http.get(B + "/planning/", B + "/");
    const items = dedupe(
      ES.doc(body, B)
        .select(
          "div.as-carte.as-carte-anime, div.as-carte[data-cat=oeuvre], div.anime-card-premium.Anime, div.planning-card.Anime"
        )
        .map((c) => parseHomeCard(c, B))
        .filter(Boolean)
    );
    return { items: items, page: 1, hasNextPage: false };
  }

  const CATALOGUE_URLS = {
    vostfr: "?type%5B%5D=Anime&langue%5B%5D=VOSTFR",
    vf: "?type%5B%5D=Anime&langue%5B%5D=VF",
    vastfr: "?type%5B%5D=Anime&langue%5B%5D=VASTFR",
    autres_langues: "?type%5B%5D=Anime&langue%5B%5D=VASTFR",
    vcn: "?type%5B%5D=Anime&langue%5B%5D=VCN",
    films: "?type%5B%5D=Film",
    encours: "?type%5B%5D=Anime&current%5B%5D=En+cours",
  };
  const suffix = CATALOGUE_URLS[cat] || "?type%5B%5D=Anime";
  return await cataloguePage(B, B + "/catalogue/" + suffix + "&page=" + p, p);
}

async function cataloguePage(B, url, p) {
  const body = await ES.http.get(url, B + "/catalogue/");
  const d = ES.doc(body, B);
  const items = dedupe(d.select(CARD_SELECTOR).map((c) => parseCatalogueCard(c, B)).filter(Boolean));
  const hasNext = d.first("#list_pagination a:contains(" + (p + 1) + ")") !== null || items.length >= 24;
  ES.log("catalogue : " + items.length + " fiche(s) pour " + body.length + "o");
  return { items: items, page: p, hasNextPage: hasNext };
}

function dedupe(items) {
  const seen = new Set();
  const out = [];
  for (const it of items) {
    if (!it || seen.has(it.id)) continue;
    seen.add(it.id);
    out.push(it);
  }
  return out;
}

function parseHomeCard(card, B) {
  const classes = card.attr("class") || "";
  if (/Scans/.test(classes) && !/Anime/.test(classes) && !/Film/.test(classes)) return null;
  // Badges du nouveau gabarit : scan et webtoon n'ont pas de video.
  if (!card.first(".as-badge-anime, .as-badge-film") && card.first(".as-badge-scan, .as-badge-webtoon")) {
    return null;
  }

  const href = (card.attr("data-url") || "").trim() || (card.first("a[href*=/catalogue/]")?.attr("href") || "").trim();
  const slug = slugOf(href);
  if (!slug) return null;

  const titleEl = card.first(".as-carte-titre");
  const title =
    (card.attr("data-nom") || "").trim() ||
    (titleEl?.attr("title") || "").trim() ||
    (card.first(".as-carte-titre, .card-title, h2, h3")?.text || "").trim();
  if (!title) return null;

  const img = card.first("img");
  const poster = firstHttp(card.attr("data-img"), img?.attr("src"), img?.attr("data-src"));

  const flagText = card
    .select(".as-drapeau img, .lang-flag")
    .map((e) => e.attr("title") || e.attr("alt") || "")
    .join(",")
    .toUpperCase();
  const badgeText = (flagText + " " + (card.text || "")).toUpperCase();
  const langs = [];
  if (badgeText.includes("VF")) langs.push("VF");
  if (badgeText.includes("VOSTFR")) langs.push("VOSTFR");
  if (langs.length === 0) langs.push("VOSTFR");

  return {
    id: slug,
    title: title,
    url: B + "/catalogue/" + slug,
    posterUrl: poster,
    type: /\/film\//i.test(href) ? "MOVIE" : "ANIME",
    audioLangs: langs,
  };
}

function parseCatalogueCard(card, B) {
  const href = (card.attr("data-url") || "").trim() || (card.first("a[href*=/catalogue/]")?.attr("href") || "").trim();
  const slug = slugOf(href);
  if (!slug) return null;

  const titleEl = card.first(".as-carte-titre");
  const title =
    (card.attr("data-nom") || "").trim() ||
    (titleEl?.attr("title") || "").trim() ||
    (card.first("h2.card-title, .card-title, .as-carte-titre, h3")?.text || "").trim();
  if (!title) return null;

  const altRaw = (card.first("p.alternate-titles")?.text || "").trim();
  const altTitles = altRaw.split(",").map((s) => s.trim()).filter(Boolean);

  let typesText = card.select(".as-badge").map((e) => (e.text || "").trim()).join(",");
  let langsText = card
    .select(".as-drapeau img")
    .map((e) => (e.attr("title") || e.attr("alt") || "").trim())
    .join(",");
  let genres = card.select("span.genre-tag, .ak-genre-tag").map((e) => (e.text || "").trim()).filter(Boolean);

  for (const row of card.select("div.info-row")) {
    const label = ((row.first(".info-label")?.text) || "").trim().toLowerCase();
    const value = ((row.first(".info-value")?.text) || "").trim();
    if (label.includes("type")) typesText = value;
    else if (label.includes("langue")) {
      const flags = row
        .select(".lang-flag")
        .map((e) => (e.attr("title") || "").trim())
        .filter(Boolean);
      langsText = flags.length > 0 ? flags.join(",") : value;
    } else if (label.includes("genre") && genres.length === 0) {
      genres = value.split(",").map((s) => s.trim()).filter(Boolean);
    }
  }

  // Les fiches purement manga ou scan n'ont aucune video : on les ecarte.
  const lowerTypes = typesText.toLowerCase();
  if (typesText && !lowerTypes.includes("anime") && !lowerTypes.includes("film")) return null;

  const upper = langsText.toUpperCase();
  const parts = upper.split(",").map((s) => s.trim());
  const langs = [];
  if (upper.includes("VF") || parts.includes("FR") || upper.includes("VQC") || parts.includes("QC")) langs.push("VF");
  if (upper.includes("VOSTFR") || parts.includes("JP")) langs.push("VOSTFR");
  if (
    upper.includes("VASTFR") || upper.includes("VKR") || upper.includes("VCN") ||
    upper.includes("VJ") || upper.includes("VAR") ||
    parts.some((p) => ["EN", "CN", "KR", "AR", "VA"].includes(p))
  ) {
    langs.push("VO");
  }
  if (langs.length === 0) langs.push("VOSTFR");

  const img = card.first("img");
  const poster = firstHttp(card.attr("data-img"), img?.attr("src"), img?.attr("data-src"));
  const isMovieOnly = lowerTypes.includes("film") && !lowerTypes.includes("anime");

  return {
    id: slug,
    title: title,
    altTitles: altTitles,
    url: B + "/catalogue/" + slug,
    posterUrl: poster,
    type: isMovieOnly ? "MOVIE" : "ANIME",
    audioLangs: [...new Set(langs)],
    genres: genres,
  };
}

// ---------------------------------------------------------------------
// Recherche
// ---------------------------------------------------------------------

async function search(query, page, filters) {
  const B = base();
  const p = Math.max(1, page || 1);
  const q = String(query || "").trim();
  const f = filters || {};
  const types = f.types || [];

  const params = [];
  if (q) params.push("search=" + encodeUrl(q));
  // Passer a la fois Anime et Film revient a un ET cote serveur : on ne
  // restreint donc le type que si l'utilisateur a demande Film seul.
  if (types.length === 1 && types.includes("MOVIE")) params.push("type%5B%5D=Film");
  else if (!q) params.push("type%5B%5D=Anime");
  for (const lang of f.languages || []) {
    const u = String(lang).toUpperCase();
    if (u === "VF" || u === "VOSTFR") params.push("langue%5B%5D=" + u);
  }
  for (const g of f.genres || []) {
    if (g) params.push("genre%5B%5D=" + encodeUrl(g));
  }
  params.push("page=" + p);

  const body = await ES.http.get(B + "/catalogue/?" + params.join("&"), B + "/catalogue/");
  let items = dedupe(
    ES.doc(body, B).select(CARD_SELECTOR).map((c) => parseCatalogueCard(c, B)).filter(Boolean)
  );

  // Repli sur la recherche instantanee si le catalogue n'a rien rendu.
  if (items.length === 0 && q && p === 1) {
    try {
      const ajax = await ES.http.postForm(
        B + "/template-php/defaut/fetch.php",
        { query: q },
        B + "/catalogue/",
        { "X-Requested-With": "XMLHttpRequest" }
      );
      if (ajax && ajax.trim()) {
        items = dedupe(
          ES.doc(ajax, B)
            .select("a[href*=/catalogue/]")
            .map((a) => {
              const slug = slugOf(a.attr("href"));
              if (!slug) return null;
              const title = ((a.first("h3, .card-title")?.text) || a.text || "").trim();
              if (!title) return null;
              const alt = ((a.first("p")?.text) || "").trim();
              return {
                id: slug,
                title: title,
                altTitles: alt.split(",").map((s) => s.trim()).filter(Boolean),
                url: B + "/catalogue/" + slug,
                posterUrl: firstHttp(a.first("img")?.attr("src")),
                type: "ANIME",
                audioLangs: ["VOSTFR", "VF"],
              };
            })
            .filter(Boolean)
        );
      }
    } catch (e) {
      ES.log("recherche instantanee indisponible");
    }
  }

  return { items: items, page: p, hasNextPage: items.length >= 24 };
}

// ---------------------------------------------------------------------
// Fiche
// ---------------------------------------------------------------------

/**
 * Les panneaux `panneauAnime("nom", "chemin")` declarent saisons, films et
 * OAV. Certains sont en commentaire HTML : les saisons reellement presentes
 * y figurent parfois (saison2..saison7), on ne jette donc que ce qui ne
 * ressemble pas a une saison.
 */
function extractActivePanels(rawHtml) {
  const seen = new Set();
  const out = [];
  const scripts = ES.doc(rawHtml, "").select("script");

  for (const script of scripts) {
    const raw = script.innerHtml || "";
    if (!raw.includes("panneauAnime")) continue;
    const uncommented = stripJsComments(
      raw.replace(/<!--[\s\S]*?-->/g, (m) => {
        const inner = m.slice(4, -3);
        return /saison\d+/i.test(inner) ? inner : "";
      })
    );
    PANNEAU_RE.lastIndex = 0;
    let m;
    while ((m = PANNEAU_RE.exec(uncommented)) !== null) {
      const name = m[1].trim();
      const rel = m[2].trim().replace(/^\/+|\/+$/g, "");
      if (!rel || name.toLowerCase() === "nom" || rel.toLowerCase() === "url") continue;
      if (/scan|saisonx/i.test(rel)) continue;
      const folder = rel.split("/")[0];
      if (!seen.has(folder)) {
        seen.add(folder);
        out.push({ name: name, folder: folder });
      }
    }
  }
  return out;
}

/**
 * `episodes.js` declare un tableau par serveur (`var eps1 = [...]`). Chaque
 * tableau est indexe par episode : on transpose pour obtenir la liste des
 * lecteurs de chaque episode.
 */
function parseEpisodeArray(raw) {
  // Les cases vides sont significatives : eps3[10] vide veut dire que ce
  // serveur n'a pas l'épisode 11. Les supprimer décale tous les épisodes
  // suivants et associe alors le mauvais lecteur au mauvais épisode.
  try {
    const parsed = JSON.parse("[" + raw + "]");
    if (Array.isArray(parsed)) return parsed.map((value) => String(value || "").trim());
  } catch (e) {
    // Anciennes pages avec virgule finale ou littéraux JS : repli tolérant.
  }
  const values = [];
  const quoted = /["']([^"']*)["']/g;
  let match;
  while ((match = quoted.exec(raw)) !== null) values.push(match[1].trim());
  return values;
}

function parseEpisodesMatrix(jsBody) {
  const clean = stripJsComments(jsBody);
  const serverArrays = [];
  let maxEpisodes = 0;

  EPS_VAR_RE.lastIndex = 0;
  let m;
  while ((m = EPS_VAR_RE.exec(clean)) !== null) {
    const urls = parseEpisodeArray(m[2]);
    if (urls.some(Boolean)) {
      serverArrays.push(urls);
      if (urls.length > maxEpisodes) maxEpisodes = urls.length;
    }
  }
  if (maxEpisodes === 0) return [];

  const result = [];
  for (let i = 0; i < maxEpisodes; i++) {
    const set = new Set();
    for (const srv of serverArrays) {
      const u = (srv[i] || "").trim();
      if (!u) continue;
      if (u.startsWith("lien:")) set.add(u);
      else if (u.startsWith("http") && !isDeadHost(u)) set.add(u);
    }
    result.push([...set]);
  }
  return result;
}

function extractEpisodeHosts(body) {
  const m = /var\s+epsMeta\s*=\s*(\{[\s\S]*?\})\s*;/.exec(body || "");
  if (!m) return {};
  try {
    const parsed = JSON.parse(m[1]);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (e) {
    return {};
  }
}

function isDeadHost(url) {
  return /oneupload\.to|(?:^|\/\/)(?:lpayer\.)?embed4me\.com/i.test(url);
}

function hostDisplayName(url) {
  const l = String(url || "").toLowerCase();
  if (l.includes("ansembed.")) return "Ansembed";
  if (l.includes("vidmoly.")) return "Vidmoly";
  if (/smoothpre\.|movearnpre\.|dingtezuni\.|callistanise\.|minochinos\.|vidhide|earnvids\.|dintezuvio\.|vidhigh-play\./.test(l)) {
    return "Smoothpre";
  }
  if (l.includes("sendvid.")) return "Sendvid";
  if (l.includes("sibnet.ru")) return "Sibnet";
  if (l.includes("vk.com") || l.includes("vkvideo.ru")) return "VK Video";
  if (l.includes("uqload.")) return "Uqload";
  if (
    /voe\.|jeremyparticipantanything\.|teresapoliticallearn\.|megankiddifference\.|johnfullwonder\.|jamesbornmain\.|jamespatterncamera\.|dianaavoidthey\.|christopheruntilpoint\.|lukecomparetwo\.|derricknationtop\.|shanelocaldog\.|susanexpectcare\.|claireguessthousand\.|shannoncoldalready\./.test(l)
  ) {
    return "VOE";
  }
  const h = /^https?:\/\/([^/]+)/i.exec(l);
  if (!h) return "Lecteur";
  const name = h[1].replace(/^www\./, "").split(".")[0];
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : "Lecteur";
}

// Regroupement des dossiers de langue en sections de doublage, comme
// EpisodeSections.kt cote application. vf1 et vf2 fusionnent dans VF pour
// que les animes a double doublage n'affichent qu'une seule pastille.
const SECTION_SPECS = [
  { id: "vostfr", badge: "VOSTFR", folders: ["vostfr"] },
  { id: "vf", badge: "VF", folders: ["vf", "vf1", "vf2"] },
  { id: "vfq", badge: "VFQ", folders: ["vqc"] },
  { id: "vosten", badge: "VOSTEN", folders: ["va"] },
  { id: "vosta", badge: "VOSTA", folders: ["var"] },
  { id: "vostkr", badge: "VOSTKR", folders: ["vkr"] },
  { id: "vostcn", badge: "VOSTCN", folders: ["vcn"] },
  { id: "vo", badge: "VO", folders: ["vj"] },
];

function audioLangOf(folder) {
  const f = String(folder).toLowerCase();
  if (["vf", "vf1", "vf2", "vqc", "vfq"].includes(f)) return "VF";
  if (f === "vostfr") return "VOSTFR";
  return "VO";
}

/**
 * PROTOCOLE DU 12/11/2026 — a lire avant toute modification.
 *
 * Anime-Sama ne sert plus `<langue>/episodes.js` (404 desormais) et les
 * tableaux `var epsN` ne contiennent plus d'adresses mais des reperes
 * `lien:178866`. L'adresse reelle est demandee a
 *     /api/lien.php?j=<jeton>&l=<numero>   ->   {"u":"https://..."}
 * ou le jeton `epsJeton` est publie dans la page de la saison et expire au
 * bout de 24 h. C'est ce changement qui avait tue l'extension compilee.
 *
 * On lit donc la page de saison, d'ou l'on tire a la fois les tableaux et
 * le jeton. Les reperes ne sont PAS resolus ici : une fiche ferait des
 * centaines d'appels. Ils sont resolus a la lecture, dans loadLinks, avec
 * un jeton frais.
 */
async function fetchSeasonPage(B, slug, folder, lang) {
  const url = B + "/catalogue/" + slug + "/" + folder + "/" + lang + "/";
  try {
    const res = await ES.http.getFull(url, B + "/catalogue/" + slug + "/");
    if (res.code >= 200 && res.code < 300 && res.body.includes("var eps")) {
      return { url: url, body: res.body };
    }
  } catch (e) {
    /* dossier de langue absent : cas normal */
  }
  return null;
}

function extractJeton(body) {
  const m = /epsJeton\s*=\s*["']([^"']+)["']/.exec(body || "");
  return m ? m[1] : "";
}

async function loadPanelSeason(B, slug, title, seasonNumber, totalPanels, panel, posterUrl, acc) {
  const folder = panel.folder;
  const isFilmOrSpecial = /film|oav/i.test(folder);

  // Toutes les variantes réellement proposées par Anime-Sama sont sondées.
  // L'ancien plafond (langues rares seulement si <= 3 panneaux) masquait VA,
  // VQC, VOSTA, VOSTKR, VOSTCN et VO sur les séries longues.
  const wanted = ["vostfr", "vf", "vqc", "va", "vkr", "vcn", "var", "vj"];
  const pages = await Promise.all(wanted.map((l) => fetchSeasonPage(B, slug, folder, l)));

  const langPages = {};
  wanted.forEach((l, i) => {
    if (pages[i]) langPages[l] = pages[i];
  });

  // Double doublage (Dandadan par exemple) : vf1 et vf2 remplacent vf.
  if (!langPages.vf) {
    const dual = await Promise.all([
      fetchSeasonPage(B, slug, folder, "vf1"),
      fetchSeasonPage(B, slug, folder, "vf2"),
    ]);
    if (dual[0]) langPages.vf1 = dual[0];
    if (dual[1]) langPages.vf2 = dual[1];
  }

  // Titres propres des films et OAV, declares par newSPF("...") dans la
  // page deja telechargee : plus besoin d'une requete supplementaire.
  const specialTitles = [];
  if (isFilmOrSpecial && langPages.vostfr) {
    const clean = stripJsComments(langPages.vostfr.body);
    NEW_SPF_RE.lastIndex = 0;
    let m;
    while ((m = NEW_SPF_RE.exec(clean)) !== null) specialTitles.push(m[1].trim());
  }

  // epIdx -> { langFolder: [entrees] }  (adresse complete ou repere lien:)
  const epLangUrls = new Map();
  for (const lang of Object.keys(langPages)) {
    const matrix = parseEpisodesMatrix(langPages[lang].body);
    const markerHosts = extractEpisodeHosts(langPages[lang].body);
    matrix.forEach((urls, epIdx) => {
      if (urls.length === 0) return;
      acc.langs.add(audioLangOf(lang));
      for (const u of urls) {
        const hosts = u.startsWith("lien:")
          ? (markerHosts[u.slice(5)] || [])
          : [u];
        for (const host of hosts) {
          const normalized = String(host || "").trim();
          if (!normalized || normalized === "2") continue;
          const asUrl = normalized.startsWith("http") ? normalized : "https://" + normalized;
          if (isDeadHost(asUrl)) continue;
          const n = hostDisplayName(asUrl);
          acc.servers.set(n.toLowerCase(), { id: n.toLowerCase(), name: n });
        }
      }
      if (!epLangUrls.has(epIdx)) epLangUrls.set(epIdx, {});
      epLangUrls.get(epIdx)[lang] = urls;
    });
  }

  const episodes = [];
  for (const epIdx of [...epLangUrls.keys()].sort((a, b) => a - b)) {
    const epNum = epIdx + 1;
    const perLang = epLangUrls.get(epIdx);
    const customTitle = specialTitles[epIdx];

    for (const spec of SECTION_SPECS) {
      const sectionUrls = {};
      let firstFolder = spec.folders[0];
      let empty = true;
      for (const f of spec.folders) {
        const list = perLang[f];
        if (list && list.length > 0) {
          if (empty) firstFolder = f;
          empty = false;
          sectionUrls[f] = list;
        }
      }
      if (empty) continue;

      const epTitle = customTitle
        ? "Ép. " + epNum + " — " + customTitle + " [" + spec.badge + "]"
        : isFilmOrSpecial
          ? panel.name + " " + epNum + " [" + spec.badge + "]"
          : "Épisode " + epNum + " [" + spec.badge + "]";

      episodes.push({
        id: slug + "_" + folder + "_e" + epNum + "_" + spec.id,
        number: epNum,
        season: seasonNumber,
        title: epTitle,
        thumbnailUrl: posterUrl,
        data: ES.hex.encode(
          JSON.stringify({
            referer: B + "/catalogue/" + slug + "/" + folder + "/" + firstFolder + "/",
            primaryLang: firstFolder,
            title: title,
            season: seasonNumber,
            episode: epNum,
            langs: sectionUrls,
            // Page par langue : un jeton frais y sera relu a la lecture,
            // celui d'aujourd'hui expirant au bout de 24 h.
            pages: Object.fromEntries(
              Object.keys(sectionUrls).map((f) => [f, (langPages[f] || {}).url || ""])
            ),
          })
        ),
      });
    }
  }

  return { number: seasonNumber, name: panel.name, episodes: episodes };
}

async function load(url) {
  const B = base();
  const slug = slugOf(url) || String(url).replace(/\/+$/, "").split("/").pop();
  const detailUrl = B + "/catalogue/" + slug;

  // Barre oblique finale obligatoire : sans elle le site repond par une
  // redirection 301, soit un aller-retour reseau inutile a chaque fiche.
  const body = await ES.http.get(detailUrl + "/", B + "/catalogue/");
  const d = ES.doc(body, detailUrl + "/");

  const title =
    ((d.first("#titreOeuvre")?.text) || "").trim() ||
    slug.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());

  const altRaw = ((d.first("#titreAlter")?.text) || "").trim();
  const altTitles = altRaw.split(/[,/]/).map((s) => s.trim()).filter((s) => s && s !== title);

  const posterUrl =
    firstHttp(d.first("meta[property=og:image]")?.attr("content")) ||
    firstHttp(d.first("img#coverOeuvre")?.attr("src"));

  const synopsis =
    ((d.first("#synopsisText")?.text) || "").trim() ||
    ((d.first("meta[name=description]")?.attr("content")) || "").trim() ||
    null;

  let genres = d.select(".genre-pill").map((e) => (e.text || "").trim()).filter(Boolean);
  if (genres.length === 0) {
    genres = d
      .select("h2:contains(Genres) + a, a.text-gray-300")
      .map((e) => (e.text || "").trim())
      .join(",")
      // Decouper sur le tiret coupait "Science-fiction" en deux faux genres.
      // Seule la virgule separe ici.
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  // Le menu du site repete les genres (liens de navigation + pastilles) et la
  // casse varie d'une page a l'autre : on dedoublonne sans tenir compte de la
  // casse, puis on plafonne, une fiche n'ayant pas 16 genres utiles.
  const seenGenre = new Set();
  genres = genres
    .filter((g) => {
      const k = g.toLowerCase();
      if (seenGenre.has(k)) return false;
      seenGenre.add(k);
      return true;
    })
    .slice(0, 6);

  let status = "UNKNOWN";
  let year = null;
  for (const card of d.select("div.info-card")) {
    const label = ((card.first(".info-label")?.text) || "").trim().toLowerCase();
    const value = ((card.first(".info-value")?.text) || "").trim();
    if (label.includes("état") || label.includes("etat") || label.includes("statut")) {
      const v = value.toLowerCase();
      if (v.includes("en cours")) status = "ONGOING";
      else if (v.includes("termin")) status = "COMPLETED";
      else if (v.includes("bientôt") || v.includes("prochain")) status = "UPCOMING";
      else if (v.includes("pause")) status = "HIATUS";
    } else if (label.includes("année") || label.includes("annee") || label.includes("sortie")) {
      const m = YEAR_RE.exec(value);
      if (m) year = parseInt(m[1], 10);
    }
  }

  let trailerUrl = null;
  const rawTrailer = firstHttp(d.first("iframe#bandeannonce")?.attr("src"));
  const ytFromPage = YOUTUBE_ID_RE.exec(rawTrailer || body);
  if (ytFromPage) trailerUrl = "https://www.youtube.com/watch?v=" + ytFromPage[1];
  else if (rawTrailer) trailerUrl = rawTrailer;

  const panels = extractActivePanels(body);
  const acc = { langs: new Set(), servers: new Map() };

  // Les panneaux et AniList partent en parallele : une fiche a souvent
  // 5 a 10 panneaux, chacun declenchant jusqu'a 8 requetes.
  const [rawSeasons, anilist] = await Promise.all([
    Promise.all(
      panels.map((panel, idx) => {
        const explicit =
          (SAISON_NUM_RE.exec(panel.folder) || SAISON_NUM_RE.exec(panel.name) || [])[1];
        const num = explicit ? parseInt(explicit, 10) : idx + 1;
        return loadPanelSeason(B, slug, title, num, panels.length, panel, posterUrl, acc);
      })
    ),
    fetchAniList([title].concat(altTitles)),
  ]);

  // Saisons numerotees d'abord, puis films et OAV ; renumerotation
  // sequentielle pour que l'affichage commence toujours a Saison 1.
  const NUMBERED = /^Saison\s*(\d+)$/i;
  const seen = new Set();
  const seasons = rawSeasons
    .filter((s) => s.episodes.length > 0)
    .filter((s) => {
      const k = (s.name || "s_" + s.number).trim().toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort((a, b) => {
      const ma = NUMBERED.exec((a.name || "").trim());
      const mb = NUMBERED.exec((b.name || "").trim());
      if (!!ma !== !!mb) return ma ? -1 : 1;
      const na = ma ? parseInt(ma[1], 10) : a.number;
      const nb = mb ? parseInt(mb[1], 10) : b.number;
      return na - nb;
    })
    .map((s, idx) => ({
      number: idx + 1,
      name: s.name,
      episodes: s.episodes.map((e) => ({ ...e, season: idx + 1 })),
    }));

  if (acc.langs.size === 0) acc.langs.add("VOSTFR");
  const totalEpisodes = seasons.reduce((n, s) => n + s.episodes.length, 0);
  const isMovieOnly = seasons.length === 1 && /film/i.test(seasons[0].name || "");

  ES.log("fiche " + slug + " : " + seasons.length + " saison(s), " + totalEpisodes + " episode(s)");

  return {
    id: slug,
    url: detailUrl,
    title: title,
    altTitles: altTitles,
    synopsis: synopsis,
    posterUrl: posterUrl,
    bannerUrl: anilist?.bannerUrl || null,
    type: isMovieOnly ? "MOVIE" : "ANIME",
    year: year || anilist?.year || null,
    status: status !== "UNKNOWN" ? status : anilist?.status || "UNKNOWN",
    genres: genres,
    episodeCount: totalEpisodes || null,
    seasons: seasons,
    servers: [...acc.servers.values()],
    languages: [...acc.langs],
    trailerUrl: trailerUrl || anilist?.trailerUrl || null,
    rating: anilist?.rating ?? null,
    ratingCount: anilist?.popularity ?? null,
    characters: anilist?.characters || [],
  };
}

// ---------------------------------------------------------------------
// AniList — note, banniere, bande-annonce, personnages et doubleurs
// ---------------------------------------------------------------------

const ANILIST_QUERY = [
  "query ($search: String) {",
  "  Media(search: $search, type: ANIME) {",
  "    id idMal averageScore popularity bannerImage seasonYear duration status",
  "    trailer { id site }",
  "    characters(sort: [ROLE, RELEVANCE], perPage: 16) {",
  "      edges { role node { name { full } image { large } }",
  "        voiceActors(language: JAPANESE, sort: [RELEVANCE]) { name { full } } }",
  "    }",
  "  }",
  "}",
].join("\n");

const ANILIST_STATUS = {
  RELEASING: "ONGOING",
  FINISHED: "COMPLETED",
  NOT_YET_RELEASED: "UPCOMING",
  HIATUS: "HIATUS",
  CANCELLED: "CANCELLED",
};

async function fetchAniList(candidates) {
  const list = [...new Set(candidates.map((c) => String(c || "").trim()).filter(Boolean))].slice(0, 2);
  for (const candidate of list) {
    let media;
    try {
      const raw = await ES.http.postJson("https://graphql.anilist.co", {
        query: ANILIST_QUERY,
        variables: { search: candidate },
      });
      media = JSON.parse(raw)?.data?.Media;
    } catch (e) {
      continue;
    }
    if (!media) continue;

    const score = media.averageScore;
    const trailer = media.trailer;
    const characters = [];
    for (const edge of media.characters?.edges || []) {
      const name = (edge?.node?.name?.full || "").trim();
      if (!name) continue;
      const role = { MAIN: "Principal", SUPPORTING: "Secondaire" }[String(edge.role || "").toUpperCase()] || "Personnage";
      const va = (edge.voiceActors?.[0]?.name?.full || "").trim();
      characters.push({
        name: name,
        role: role,
        imageUrl: firstHttp(edge?.node?.image?.large),
        voiceActor: va || null,
        voiceActorLang: va ? "JA" : null,
      });
    }

    return {
      bannerUrl: firstHttp(media.bannerImage),
      year: media.seasonYear || null,
      durationMin: media.duration || null,
      status: ANILIST_STATUS[String(media.status || "").toUpperCase()] || "UNKNOWN",
      rating: score > 0 ? Math.round(score) / 10 : null,
      popularity: media.popularity || null,
      trailerUrl:
        String(trailer?.site || "").toLowerCase() === "youtube" && trailer?.id
          ? "https://www.youtube.com/watch?v=" + trailer.id
          : null,
      characters: characters,
    };
  }
  return null;
}

// ---------------------------------------------------------------------
// Lecture
// ---------------------------------------------------------------------

async function loadLinks(payloadJson) {
  const req = JSON.parse(payloadJson);

  let obj;
  try {
    obj = JSON.parse(ES.hex.decode(req.data || ""));
  } catch (e) {
    ES.log("charge utile d'episode illisible");
    return [];
  }

  const referer = obj.referer || base() + "/";
  const primary = String(obj.primaryLang || "vostfr").toLowerCase();
  const langs = obj.langs || {};

  // La langue principale de la section passe en premier : c'est elle que
  // l'utilisateur a choisie en appuyant sur la pastille.
  const folders = Object.keys(langs).sort((a, b) => {
    const pa = a.toLowerCase() === primary ? 0 : 1;
    const pb = b.toLowerCase() === primary ? 0 : 1;
    return pa - pb;
  });

  const pages = obj.pages || {};

  const groups = await Promise.all(
    folders.map(async (folder) => {
      const entries = (langs[folder] || []).map(String).filter(Boolean);
      if (entries.length === 0) return [];
      const urls = await resolveEntries(entries, pages[folder] || referer);
      if (urls.length === 0) return [];
      const links = await ES.resolveAll(urls, referer);
      const audio = audioLangOf(folder);
      const tag = LANG_TAGS[folder.toLowerCase()] || folder.toUpperCase();
      return links.map((l) => ({
        ...l,
        audioLang: l.audioLang && l.audioLang !== "UNKNOWN" ? l.audioLang : audio,
        server: l.server ? l.server + " · " + tag : tag,
      }));
    })
  );

  const seen = new Set();
  const out = [];
  for (const link of groups.flat()) {
    if (!link || !link.url || seen.has(link.url)) continue;
    seen.add(link.url);
    out.push(link);
  }
  ES.log("lecture : " + out.length + " lien(s)");
  return out;
}

/**
 * Transforme les reperes `lien:178866` en adresses de lecteur.
 *
 * Le jeton est relu dans la page de la saison a CHAQUE lecture : celui
 * memorise au chargement de la fiche peut avoir plus de 24 h et l'API
 * repondrait alors {"erreur":"expire"}. Une seule requete de page suffit
 * pour tous les lecteurs d'un episode.
 */
async function resolveEntries(entries, pageUrl) {
  const direct = entries.filter((e) => e.startsWith("http"));
  const markers = entries.filter((e) => e.startsWith("lien:"));
  if (markers.length === 0) return direct;

  let jeton = "";
  try {
    jeton = extractJeton(await ES.http.get(pageUrl, pageUrl));
  } catch (e) {
    ES.log("page de saison injoignable : " + pageUrl);
  }
  if (!jeton) {
    ES.log("jeton absent, " + markers.length + " lecteur(s) ignore(s)");
    return direct;
  }

  const origin = ES.http.originOf(pageUrl) || base();
  const resolved = await Promise.all(
    markers.map(async (m) => {
      try {
        const raw = await ES.http.get(
          origin + "/api/lien.php?j=" + encodeUrl(jeton) + "&l=" + encodeUrl(m.slice(5)),
          pageUrl,
          { "X-Requested-With": "XMLHttpRequest", Accept: "application/json, */*" }
        );
        const u = JSON.parse(raw)?.u;
        return typeof u === "string" && u.startsWith("http") && !isDeadHost(u) ? u : null;
      } catch (e) {
        return null;
      }
    })
  );

  return [...new Set(direct.concat(resolved.filter(Boolean)))];
}

const LANG_TAGS = {
  vqc: "VFQ",
  va: "VOSTEN",
  var: "VOSTA",
  vkr: "VOSTKR",
  vcn: "VOSTCN",
  vj: "VO",
};

async function settings() {
  return [
    {
      key: "base_url",
      title: "Domaine Anime-Sama",
      summary: "Domaine actif d'Anime-Sama (par défaut " + DEFAULT_BASE + ")",
      type: "TEXT",
      defaultValue: DEFAULT_BASE,
    },
    {
      key: "hidden_catalogs", title: "Catalogues masqués",
      summary: "Choisir les rubriques à ne pas afficher",
      type: "MULTI_LIST", defaultValue: "",
      options: ANIMESAMA_CATALOGS.map((catalog) => catalog.title), category: "Catalogues",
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
