// @manifest {"id": "dev.endlesssea.ext.muiflix", "name": "MuiFlix", "version": 6, "versionName": "2.0.1", "apiVersion": 1, "languages": ["fr"], "types": ["MOVIE", "SERIES", "ANIME"], "permissions": ["INTERNET", "DOWNLOAD", "WEBVIEW"], "author": {"name": "Darkshado4321", "url": "https://github.com/Darkshado4321/endlesssea-extensions"}, "description": {"fr": "Films, séries et animes en VF et VOSTFR depuis MuiFlix", "en": "Movies, series and anime in French from MuiFlix"}, "nsfw": false, "iconUrl": "https://raw.githubusercontent.com/Darkshado4321/endlesssea-extensions/main/icons/muiflix.png", "sourceUrl": "https://muiflix.org"}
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
// MUIFLIX — https://muiflix.org
//
// Reconnu en direct le 12/12 :
//  - rubriques : /movies/, /series/, /newest, /most-watched, /added
//  - cartes    : div.item > a.poster (lien .../ep-NNNN) et a.name
//  - fiche     : /film/<slug> ; les episodes sont des liens .../ep-NNNN
//  - lecteurs  : GET /ajax/episode/player?episode_id=NNNN
//                (en-tete X-Requested-With obligatoire) -> JSON
//                { status, message: [ { server_name, server_link,
//                                       version } ] }
//
// Particularite : une partie des `server_link` passe par fsprotect.link.
// Le jeton `t=` est un base64 de « url:<base64>|<hote>|<horodatage>|<signature> ».
// On decode les deux couches pour retrouver l'adresse reelle de
// l'hebergeur. Sans ca, on enverrait fsprotect.link aux extracteurs,
// qui ne sauraient pas quoi en faire.
// =====================================================================

const BASE = "https://muiflix.org";

/** Miroirs connus, au cas ou le domaine principal tombe. */
const MIRRORS = [
  "https://muiflix.org",
  "https://senpai-stream.co.im",
  "https://cinepulse.vip",
];

/**
 * Decode un lien protege par fsprotect.
 * Rend l'adresse d'origine telle quelle si elle n'est pas protegee.
 */
function deprotect(link) {
  const raw = String(link || "").trim();
  if (!raw) return null;
  if (raw.indexOf("fsprotect") === -1 && raw.indexOf("/protect/") === -1) {
    return raw;
  }

  const token = ES.firstMatch(/[?&]t=([^&]+)/, raw);
  if (!token) return raw;

  const outer = b64(token);
  if (!outer) return null;

  // « url:<base64>|<hote>|<horodatage>|<signature> »
  const i = outer.indexOf("url:");
  if (i === -1) return null;
  const payload = outer.slice(i + 4).split("|")[0];
  if (!payload) return null;

  const inner = b64(payload);
  return inner && inner.indexOf("http") === 0 ? inner : null;
}

/** Base64 tolerant : variante URL et remplissage absent. */
function b64(s) {
  try {
    let t = String(s || "").replace(/-/g, "+").replace(/_/g, "/");
    const pad = (4 - (t.length % 4)) % 4;
    t += "=".repeat(pad);
    return atob(t);
  } catch (e) {
    return null;
  }
}

function cardsFrom(body) {
  const seen = new Set();
  const items = [];

  for (const card of ES.doc(body, BASE).select("div.item")) {
    const nameLink = card.first("a.name");
    const poster = card.first("a.poster");
    const a = nameLink || poster;
    if (!a || !a.href) continue;

    // L'adresse de fiche est celle SANS /ep- : a.name la porte deja,
    // a.poster pointe directement sur un episode.
    const url = String(a.href).split("/ep-")[0];
    if (!url || url.indexOf("/film/") === -1 || seen.has(url)) continue;
    seen.add(url);

    const img = card.first("img");
    const title = (
      nameLink?.text ||
      a.attr("data-jp") ||
      img?.attr("alt") ||
      ""
    ).trim();
    if (!title) continue;

    const version = (card.first("div.version")?.text || "").trim();

    items.push({
      id: url,
      title: title,
      url: url,
      posterUrl: img?.attr("src") || null,
      type: "MOVIE",
      audioLangs: version ? [/vostfr/i.test(version) ? "VOSTFR" : "VF"] : [],
    });
  }

  return items;
}

// ---------------------------------------------------------------------
async function categories() {
  return [
    { key: "movies", title: "Films" },
    { key: "series", title: "Séries" },
    { key: "newest", title: "Nouveautés" },
    { key: "most-watched", title: "Les plus vus" },
  ];
}

async function getMainPage(page, category) {
  const path =
    category === "series"
      ? "/series/"
      : category === "newest"
        ? "/newest"
        : category === "most-watched"
          ? "/most-watched"
          : "/movies/";

  const url = BASE + path + (page > 1 ? "?page=" + page : "");
  const body = await ES.http.get(url, BASE + "/");
  const items = cardsFrom(body);

  if (category === "series") {
    for (const it of items) it.type = "SERIES";
  }

  return { items: items, page: page, hasNextPage: items.length > 0 };
}

async function search(query, page, filters) {
  const url =
    BASE + "/filter?keyword=" + encodeUrl(query) + (page > 1 ? "&page=" + page : "");
  let body = "";
  try {
    body = await ES.http.get(url, BASE + "/");
  } catch (e) {
    ES.log("recherche en échec : " + e);
    return { items: [], page: page, hasNextPage: false };
  }

  const items = cardsFrom(body);
  return { items: items, page: page, hasNextPage: items.length > 0 };
}

// ---------------------------------------------------------------------
async function load(url) {
  const pageUrl = String(url).split("/ep-")[0];
  const body = await ES.http.get(pageUrl, BASE + "/");
  const d = ES.doc(body, BASE);

  const title = (
    d.first("h1.title")?.text ||
    d.first("h1")?.attr("data-jp") ||
    d.first("h1")?.text ||
    ""
  ).trim();

  // Le synopsis de la page est generique (texte promotionnel du site) :
  // on ne garde que le bloc dedie, et seulement s'il dit quelque chose.
  let synopsis = (d.first(".synopsis, .description, .shortp")?.text || "").trim();
  if (synopsis.length < 20) synopsis = "";

  // Les genres sont dans un bloc « Genre: <span>...</span> ». Viser
  // simplement a[href*="/movies/"] ramassait tout le menu de navigation
  // (FILMS, 2026, Action, Adventure, ...) : il faut se limiter au bloc.
  const genreBlock = ES.firstMatch(/Genre:\s*<span>([\s\S]*?)<\/span>/, body) || "";
  const genres = ES.allMatches(/<a[^>]*>([^<]+)<\/a>/g, genreBlock)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 8);

  // « Version: <span>VOSTFR</span> » donne la langue de cette fiche.
  const version = (ES.firstMatch(/Version:\s*<span>([^<]*)<\/span>/, body) || "").trim();
  const pageLang = /vostfr/i.test(version) || /-vostfr/i.test(pageUrl) ? "VOSTFR" : "VF";

  const poster =
    d.first('meta[property="og:image"]')?.attr("content") ||
    d.first("div.poster img, img.poster")?.attr("src") ||
    null;

  const isSeries = /saison|season|episode/i.test(body) && pageUrl.indexOf("/serie") !== -1;

  // Episodes : tous les liens .../ep-NNNN de CETTE fiche.
  const slug = pageUrl.split("/film/")[1] || "";
  const episodes = [];
  const seenEp = new Set();
  for (const a of d.select('a[href*="/ep-"]')) {
    const href = String(a.href || "");
    if (slug && href.indexOf("/film/" + slug + "/ep-") === -1) continue;
    const epId = ES.firstMatch(/\/ep-(\d+)/, href);
    if (!epId || seenEp.has(epId)) continue;
    seenEp.add(epId);

    const label = (a.text || "").trim();
    const num = ES.intOf(ES.firstMatch(/(\d+)/, label) || "", seenEp.size) || seenEp.size;
    episodes.push({
      id: epId,
      number: num,
      season: 1,
      title: label || "Épisode " + num,
      data: ES.hex.encode(JSON.stringify({ e: epId })),
    });
  }

  // Fiche de film : un seul lecteur, l'identifiant est dans l'adresse ou
  // dans data-id.
  if (episodes.length === 0) {
    // L'identifiant d'EPISODE n'est pas data-id (qui vaut l'identifiant du
    // film, 36326) : c'est data-ep-name sur div#watch-page, repris par la
    // variable episode_play. Se tromper ici fait demander un episode
    // inexistant, et l'API rend une liste vide sans erreur.
    const epId =
      ES.firstMatch(/\/ep-(\d+)/, String(url)) ||
      d.first("div#watch-page")?.attr("data-ep-name") ||
      ES.firstMatch(/episode_play\s*=\s*\{[^}]*id\s*:\s*"(\d+)"/, body);
    if (epId) {
      episodes.push({
        id: epId,
        number: 1,
        season: 1,
        title: "Film",
        data: ES.hex.encode(JSON.stringify({ e: epId, lang: pageLang })),
      });
    }
  }

  return {
    id: pageUrl,
    url: pageUrl,
    title: title,
    synopsis: synopsis,
    posterUrl: poster,
    bannerUrl: poster,
    type: isSeries ? "SERIES" : "MOVIE",
    genres: genres,
    seasons:
      episodes.length > 0
        ? [
            {
              number: 1,
              name: isSeries ? "Saison 1" : "Film",
              episodes: episodes.sort((a, b) => a.number - b.number),
            },
          ]
        : [],
  };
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
  if (!info.e) return [];

  let root = null;
  try {
    // L'en-tete XMLHttpRequest est obligatoire : sans lui le site rend
    // une page HTML au lieu du JSON.
    const body = await ES.http.get(
      BASE + "/ajax/episode/player?episode_id=" + info.e,
      BASE + "/",
      { "X-Requested-With": "XMLHttpRequest" }
    );
    root = JSON.parse(body);
  } catch (e) {
    ES.log("liste des serveurs illisible : " + e);
    return [];
  }

  const servers = (root && root.message) || [];
  if (!Array.isArray(servers) || servers.length === 0) {
    ES.log("aucun serveur annoncé pour l'épisode " + info.e);
    return [];
  }

  const urls = [];
  const langByUrl = new Map();
  for (const s of servers) {
    const real = deprotect(s && s.server_link);
    if (!real || real.indexOf("http") !== 0) continue;
    if (langByUrl.has(real)) continue;
    const version = String((s && s.version) || "");
    langByUrl.set(real, /vostfr/i.test(version) ? "VOSTFR" : "VF");
    urls.push(real);
  }

  if (urls.length === 0) {
    ES.log("aucun lien exploitable après déchiffrement fsprotect");
    return [];
  }

  const links = await ES.resolveAll(urls, BASE + "/");
  return links.map((l) => {
    // On retrouve la langue par l'hote d'origine quand c'est possible.
    let lang = "VF";
    for (const [u, lg] of langByUrl) {
      if (String(l.url).indexOf(ES.http.hostOf(u)) !== -1) {
        lang = lg;
        break;
      }
    }
    return Object.assign({}, l, { audioLang: lang });
  });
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
