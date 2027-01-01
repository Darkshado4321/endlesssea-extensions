// @manifest {"id": "dev.endlesssea.ext.xalaflix", "name": "XalaFlix (Purstream)", "version": 11, "versionName": "2.0.1", "apiVersion": 1, "languages": ["fr"], "types": ["MOVIE", "SERIES", "ANIME"], "permissions": ["INTERNET", "DOWNLOAD"], "author": {"name": "Darkshado4321", "url": "https://github.com/Darkshado4321/endlesssea-extensions"}, "description": {"fr": "Films, series et animes en VF et VOSTFR depuis Purstream, en lecture directe", "en": "Movies, series and anime in French from Purstream, direct playback"}, "nsfw": false, "iconUrl": "https://raw.githubusercontent.com/Darkshado4321/endlesssea-extensions/main/icons/xalaflix.png", "sourceUrl": "https://purstream.wiki"}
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
// XalaFlix / Purstream — portage en script de XalaFlixExtension.kt
//
// API JSON native, aucune page HTML a analyser. Verifie en direct :
//   /catalog/movies?page=&sortBy=&types=   -> data.items.data[]
//   /search-bar/search/<mot>               -> data.items.movies.items[]
//   /media/<id>/sheet|credits|trailers     -> data.items
//   /media/<id>/seasons                    -> data.items[]
//   /stream/<id>[/episode?season=&episode=] -> data.items.sources[]
//
// Les flux sont des adresses directes (.mp4 ou .m3u8) : pas d'hebergeur
// a resoudre, donc pas de renifleur WebView.
// =====================================================================

const SITE = "https://purstream.wiki";
const API = "https://api.purstream.sh/api/v1";
const YEAR_RE = /\b(19\d{2}|20\d{2})\b/;

async function getJson(path) {
  try {
    const raw = await ES.http.get(API + path, SITE + "/");
    const root = JSON.parse(raw || "{}");
    return root && root.data ? root.data : null;
  } catch (e) {
    return null;
  }
}

async function categories() {
  return [
    { key: "movies-recent", title: "Films — ajoutés récemment" },
    { key: "movies-release", title: "Films — sorties récentes" },
    { key: "tv-recent", title: "Séries TV — récentes" },
    { key: "anime-recent", title: "Animes — récents" },
    { key: "popular", title: "Tendances et populaires" },
  ];
}

function parseCatalogItem(m) {
  if (!m || !m.id) return null;
  const title = String(m.title || "").trim();
  if (!title) return null;

  const typeStr = String(m.type || "").toLowerCase();
  const isAnime = m.isAnime === true || String(m.isAnime) === "true";
  const type = isAnime ? "ANIME" : (typeStr === "tv" || typeStr === "series" ? "SERIES" : "MOVIE");

  const poster = [m.large_poster_path, m.small_poster_path]
    .map((p) => String(p || "").trim())
    .find((p) => p.startsWith("http")) || null;

  const ym = YEAR_RE.exec(String(m.release_date || ""));

  // `lang` : 1 = VF seule, 2 = VOSTFR seule, le reste = les deux.
  const code = parseInt(m.lang, 10);
  const langs = code === 1 ? ["VF"] : code === 2 ? ["VOSTFR"] : ["VF", "VOSTFR"];

  const url = SITE + "/" + (typeStr === "tv" ? "serie" : "movie") + "/" + m.id;
  return {
    id: url,
    title: title,
    url: url,
    posterUrl: poster,
    type: type,
    year: ym ? parseInt(ym[1], 10) : null,
    audioLangs: langs,
  };
}

async function getMainPage(page, category) {
  const p = Math.max(1, page || 1);
  let sortBy = "recently-added", types = "movie";
  switch (category) {
    case "movies-release": sortBy = "release-date"; break;
    case "tv-recent": types = "tv"; break;
    case "anime-recent": types = "anime"; break;
    case "popular": sortBy = "most-viewed"; types = "*"; break;
    default: break;
  }

  const data = await getJson(
    "/catalog/movies?page=" + p + "&sortBy=" + sortBy + "&types=" + types +
    "&categoriesIds=*&franchisesIds=*&displayMode=large&perPage=24"
  );
  const items = data && data.items;
  const arr = items && Array.isArray(items.data) ? items.data : [];
  const last = (items && parseInt(items.last_page, 10)) || p;

  const parsed = arr.map(parseCatalogItem).filter((x) => x);
  return { items: parsed, page: p, hasNextPage: p < last && parsed.length > 0 };
}

async function search(query, page, filters) {
  const q = String(query || "").trim();
  const p = Math.max(1, page || 1);
  const wanted = (filters && filters.types) || [];

  if (!q) {
    let cat = "movies-recent";
    if (wanted.indexOf("ANIME") >= 0) cat = "anime-recent";
    else if (wanted.indexOf("SERIES") >= 0) cat = "tv-recent";
    return await getMainPage(p, cat);
  }
  // Le point d'entree de recherche ne pagine pas.
  if (p > 1) return { items: [], page: p, hasNextPage: false };

  const data = await getJson("/search-bar/search/" + encodeURIComponent(q));
  const movies = data && data.items && data.items.movies;
  const arr = movies && Array.isArray(movies.items) ? movies.items : [];

  let items = arr.map(parseCatalogItem).filter((x) => x);
  if (wanted.length > 0) items = items.filter((it) => wanted.indexOf(it.type) >= 0);
  return { items: items, page: 1, hasNextPage: false };
}

// ---------------------------------------------------------------------
// Fiche
// ---------------------------------------------------------------------

function encodeEp(mediaId, isSeries, season, ep, lang, tmdbId) {
  return ES.hex.encode(
    JSON.stringify({
      mediaId: mediaId,
      isSeries: isSeries,
      season: season,
      ep: ep,
      lang: lang,
      tmdbId: tmdbId || null,
    })
  );
}

async function load(url) {
  const m = /\/(\d+)(?:[/?#]|$)/.exec(String(url || ""));
  const mediaId = m ? parseInt(m[1], 10) : parseInt(String(url || "").replace(/\D+/g, ""), 10);
  if (!mediaId) return null;

  const sheetData = await getJson("/media/" + mediaId + "/sheet");
  const sheet = (sheetData && sheetData.items) || {};
  if (!sheet || !sheet.id) return null;

  const typeStr = String(sheet.type || "").toLowerCase();
  const isAnime = sheet.isAnime === true;
  const isSeries = typeStr === "tv" || typeStr === "series";
  const title = String(sheet.title || "").trim() || "Média #" + mediaId;
  const tmdbId = parseInt(sheet.tmdbId, 10) || null;

  const posters = sheet.posters || {};
  const pick = (...keys) => {
    for (const k of keys) {
      const v = String(posters[k] || "").trim();
      if (v.startsWith("http")) return v;
    }
    return null;
  };
  const posterUrl = pick("large", "original");
  const bannerUrl = pick("wallpaper", "small") || posterUrl;

  const ym = YEAR_RE.exec(String(sheet.releaseDate || ""));
  const genres = Array.isArray(sheet.categories)
    ? sheet.categories.map((c) => String((c && c.name) || "").trim()).filter((g) => g)
    : [];

  const note = sheet.note && sheet.note.tmdb;
  let rating = note ? parseFloat(note.average) : null;
  if (rating && rating > 10) rating = rating / 10;

  // Casting et bande-annonce : deux points d'entree separes.
  const creditsData = await getJson("/media/" + mediaId + "/credits");
  const castArr = creditsData && creditsData.items && Array.isArray(creditsData.items.cast)
    ? creditsData.items.cast : [];
  const characters = castArr.slice(0, 18).map((c) => ({
    name: String((c && c.name) || "").trim(),
    role: String((c && c.character) || "").trim() || "Acteur",
    imageUrl: String((c && c.image) || "").startsWith("http") ? c.image : null,
  })).filter((c) => c.name);

  let trailerUrl = null;
  const trailersData = await getJson("/media/" + mediaId + "/trailers");
  const tArr = trailersData && Array.isArray(trailersData.items) ? trailersData.items : [];
  for (const t of tArr) {
    if (!t) continue;
    const u = String(t.url || "").trim();
    if (u.startsWith("http")) { trailerUrl = u; break; }
    const k = String(t.key || "").trim();
    if (k) { trailerUrl = "https://www.youtube.com/watch?v=" + k; break; }
  }

  const langTag = "VF";
  const episodes = [];
  if (!isSeries) {
    episodes.push({
      id: "xala-" + mediaId + "-movie",
      number: 1,
      season: 1,
      title: "Film",
      data: encodeEp(mediaId, false, 1, 1, langTag, tmdbId),
    });
  } else {
    const seasonsData = await getJson("/media/" + mediaId + "/seasons");
    const sArr = seasonsData && Array.isArray(seasonsData.items) ? seasonsData.items : [];
    for (const s of sArr) {
      const sNum = parseInt(s && s.season, 10);
      if (!(sNum >= 0)) continue;
      const eps = s && Array.isArray(s.episodes) ? s.episodes : [];
      for (const e of eps) {
        const eNum = parseInt((e && (e.episode || e.number)) || 0, 10);
        if (!(eNum > 0)) continue;
        const epTitle = String((e && e.title) || "").trim();
        episodes.push({
          id: "xala-" + mediaId + "-s" + sNum + "-e" + eNum,
          number: eNum,
          season: sNum,
          title: epTitle ? "Épisode " + eNum + " — " + epTitle : "Épisode " + eNum,
          thumbnailUrl: String((e && e.image) || "").startsWith("http") ? e.image : null,
          data: encodeEp(mediaId, true, sNum, eNum, langTag, tmdbId),
        });
      }
    }
    episodes.sort((a, b) => (a.season - b.season) || (a.number - b.number));
  }

  const externalIds = {};
  if (tmdbId) externalIds.tmdb = String(tmdbId);

  return {
    id: url,
    url: url,
    title: title,
    synopsis: String(sheet.overview || ""),
    posterUrl: posterUrl,
    bannerUrl: bannerUrl,
    type: isAnime ? "ANIME" : (isSeries ? "SERIES" : "MOVIE"),
    year: ym ? parseInt(ym[1], 10) : null,
    status: isSeries ? "ONGOING" : "COMPLETED",
    genres: genres,
    rating: rating || null,
    ratingCount: note ? parseInt(note.count, 10) || null : null,
    trailerUrl: trailerUrl,
    characters: characters,
    externalIds: externalIds,
    episodeCount: episodes.length,
    episodes: episodes,
  };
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
    ES.log("XalaFlix : charge utile d'episode illisible");
    return [];
  }

  const mediaId = obj.mediaId;
  if (!mediaId) return [];
  const isSeries = obj.isSeries === true;
  const path = isSeries
    ? "/stream/" + mediaId + "/episode?season=" + (obj.season || 1) + "&episode=" + (obj.ep || 1)
    : "/stream/" + mediaId;

  const data = await getJson(path);
  const sources = data && data.items && Array.isArray(data.items.sources) ? data.items.sources : [];
  const defaultLang = /vostfr/i.test(obj.lang || "") ? "VOSTFR" : "VF";

  const out = [];
  for (const s of sources) {
    const u = String((s && s.stream_url) || "").trim();
    if (!u.startsWith("http")) continue;
    const name = String((s && s.source_name) || "").trim() || "XalaFlix";

    let lang = defaultLang;
    if (/vost/i.test(name)) lang = "VOSTFR";
    else if (/\bvf\b|multi/i.test(name)) lang = "VF";

    out.push({
      url: u,
      streamType: u.indexOf(".mp4") >= 0 ? "DIRECT_FILE" : "HLS",
      quality: ES.quality ? ES.quality(name) : "UNKNOWN",
      server: "XalaFlix (" + name + ")",
      // Le CDN rend un 403 si on lui envoie un Referer d'un autre domaine.
      headers: {},
      audioLang: lang,
    });
  }
  return out;
}

async function settings() {
  return [];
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
