// @manifest {"id": "dev.endlesssea.ext.frenchstream", "name": "French-Stream", "version": 15, "versionName": "2.1.1", "apiVersion": 1, "languages": ["fr"], "types": ["MOVIE", "SERIES", "ANIME"], "permissions": ["INTERNET", "DOWNLOAD", "WEBVIEW"], "author": {"name": "Darkshado4321", "url": "https://github.com/Darkshado4321/endlesssea-extensions"}, "description": {"fr": "Films, series et animes en VF, VFF, VFQ et VOSTFR depuis French-Stream", "en": "Movies, series and anime in French from French-Stream"}, "nsfw": false, "iconUrl": "https://raw.githubusercontent.com/Darkshado4321/endlesssea-extensions/main/icons/french-stream.png", "sourceUrl": "https://fs3.site"}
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
// French-Stream — portage en script de FrenchStreamExtension.kt
//
// Correspondance :
//   HttpHelper      -> ES.http
//   Jsoup           -> ES.doc
//   MiniJson        -> JSON natif
//   HexCodec        -> ES.hex
//   PlayerResolver  -> ES.resolveAll  (pont natif `extractors`)
//
// Le site tourne sur DataLife Engine. Trois points d'entree font tout :
//   /engine/ajax/film_api.php?id=<newsid>          lecteurs d'un film
//   /engine/ajax/get_seasons.php?serie_tag=&news_id=  saisons d'une serie
//   /static/series/<newsid>.js                     episodes d'une saison
// =====================================================================

const DEFAULT_MIRROR = "https://fs3.site";
const FALLBACK_MIRRORS = ["https://fs26.lol", "https://french-stream.pink"];

const NEWSID_RE = /(?:newsid=|\/)(\d{2,10})(?:-|\/|\.html|$)/;
const YEAR_RE = /\b(19\d{2}|20\d{2})\b/;
const SEASON_NUM_RE = /saison\s*(\d+)/i;

let resolvedBase = null;

/**
 * Le domaine change souvent. On garde celui qui repond, et on retient la
 * reponse pour ne pas sonder a chaque appel.
 */
async function getBase() {
  const custom = String(setting("mirror_url", "") || "").trim().replace(/\/+$/, "");
  if (/^https:\/\//i.test(custom)) return custom;
  if (resolvedBase) return resolvedBase;

  for (const m of [DEFAULT_MIRROR].concat(FALLBACK_MIRRORS)) {
    try {
      const res = await ES.http.getFull(m + "/", m + "/");
      if (res.code >= 200 && res.code < 400 && (res.body || "").length > 5000) {
        resolvedBase = m;
        return m;
      }
    } catch (e) {
      // miroir muet : on passe au suivant
    }
  }
  resolvedBase = DEFAULT_MIRROR;
  return DEFAULT_MIRROR;
}

function normalizeUrl(raw, base) {
  const t = String(raw || "").trim();
  if (!t || t.startsWith("data:")) return null;
  if (/^https?:\/\//i.test(t)) return t;
  if (t.startsWith("//")) return "https:" + t;
  return base + "/" + t.replace(/^\/+/, "");
}

/** `dQw4w9WgXcQ` ou une adresse complete -> page YouTube exploitable. */
function normalizeYoutubeUrl(raw) {
  const t = String(raw || "").trim();
  if (!t) return null;
  if (/^https?:\/\//i.test(t)) return t;
  if (/^[A-Za-z0-9_-]{8,15}$/.test(t)) return "https://www.youtube.com/watch?v=" + t;
  return null;
}

/**
 * Les liens de lecteur passent par `fsprotect.link`, qui emballe l'adresse
 * reelle en base64 : `?t=<b64("url:<b64(adresse)>|<b64(nom)>|<n>")>`.
 * Sans ce decodage l'application ne voit qu'un hebergeur inconnu et doit
 * sortir le renifleur WebView. Meme mecanique que sur CpasMieux.
 */
function unwrapFsProtect(rawUrl) {
  const u = String(rawUrl || "");
  if (!/fsprotect|protect\/embed\.php/i.test(u)) return u;
  const m = /[?&]t=([^&#]+)/.exec(u);
  if (!m) return u;
  try {
    const outer = atob(decodeURIComponent(m[1]));
    if (outer.indexOf("url:") !== 0) return u;
    const inner = atob(outer.slice(4).split("|")[0]);
    return /^https?:\/\//i.test(inner) ? inner : u;
  } catch (e) {
    return u;
  }
}

/** Un lecteur vide se presente comme `.../embed-.html` : a jeter. */
function usableUrl(u) {
  const s = String(u || "").trim();
  return s.startsWith("http") && !/\/embed-\.html$/.test(s);
}

function serverDisplayName(hostKey) {
  switch (String(hostKey || "").toLowerCase()) {
    case "premium": return "FSVid (Premium)";
    case "vidzy": return "Vidzy";
    case "uqload": return "Uqload";
    case "doodstream": case "dood": return "DoodStream";
    case "vidmoly": return "Vidmoly";
    case "netu": return "Netu";
    case "mixdrop": return "MixDrop";
    case "upstream": return "Upstream";
    case "voe": return "Voe";
    case "filemoon": return "Filemoon";
    default:
      return hostKey ? hostKey.charAt(0).toUpperCase() + hostKey.slice(1) : "Serveur";
  }
}

/** vff/vfq/vf -> VF, vostfr -> VOSTFR, vo -> VO. */
function audioLangOf(langKey) {
  const k = String(langKey || "").toLowerCase();
  if (k === "vostfr" || k === "vost") return "VOSTFR";
  if (k === "vo") return "VO";
  return "VF";
}

function parseDurationMinutes(raw) {
  const t = String(raw || "");
  const hm = /(\d+)\s*h\s*(\d+)?/i.exec(t);
  if (hm) return parseInt(hm[1], 10) * 60 + (hm[2] ? parseInt(hm[2], 10) : 0);
  const mn = /(\d+)\s*(?:min|mn)/i.exec(t);
  if (mn) return parseInt(mn[1], 10);
  return null;
}

// ---------------------------------------------------------------------
// 1. Rubriques
// ---------------------------------------------------------------------

const FRENCHSTREAM_CATALOGS = [
    { key: "films", title: "Films récents" },
    { key: "films-vf", title: "Films en VF" },
    { key: "films-vostfr", title: "Films en VOSTFR" },
    { key: "top-films", title: "Top films" },
    { key: "series", title: "Séries récentes" },
    { key: "series-vf", title: "Séries en VF" },
    { key: "series-vostfr", title: "Séries en VOSTFR" },
    { key: "series-moment", title: "Séries du moment" },
    { key: "animation", title: "Séries d'animation" },
    { key: "kdrama", title: "K-dramas" },
  ];

async function categories() {
  const hidden = new Set(String(typeof setting === "function" ? setting("hidden_catalogs", "") : "")
    .split(",").map((value) => value.trim()).filter(Boolean));
  return FRENCHSTREAM_CATALOGS.filter((catalog) => !hidden.has(catalog.title))
    .map((catalog) => ({ key: catalog.key, title: catalog.title }));
}

function pathOfCategory(category) {
  switch (category) {
    case "films-vf": case "vf": return "/xfsearch/version-film/French";
    case "films-vostfr": case "vostfr": return "/films/vostfr";
    case "top-films": return "/films/top-film";
    case "series": return "/s-tv";
    case "series-vf": return "/s-tv/s-vf";
    case "series-vostfr": return "/s-tv/s-vostfr";
    case "series-moment": return "/s-tv/sries-du-moment";
    case "animation": return "/animation-serie-";
    case "kdrama": return "/k-drama-";
    default: return "/films";
  }
}

function defaultTypeOf(category) {
  switch (category) {
    case "series": case "series-vf": case "series-vostfr":
    case "series-moment": case "kdrama": return "SERIES";
    case "animation": return "ANIME";
    default: return "MOVIE";
  }
}

// ---------------------------------------------------------------------
// 2. Cartes de listage
// ---------------------------------------------------------------------

function parseShortCard(card, base, fallbackType) {
  const linkEl = card.first("a.short-poster") || card.first("a[href*=newsid]");
  if (!linkEl) return null;
  const rawHref = (linkEl.attr("href") || "").trim();
  if (!rawHref) return null;
  const fullUrl = /^https?:\/\//i.test(rawHref) ? rawHref : base + "/" + rawHref.replace(/^\/+/, "");
  const idMatch = NEWSID_RE.exec(fullUrl);
  if (!idMatch) return null;
  const newsId = idMatch[1];

  const titleEl = card.first(".short-title");
  const title =
    (titleEl && titleEl.text ? titleEl.text.trim() : "") ||
    (linkEl.attr("alt") || "").trim() ||
    (linkEl.attr("title") || "").trim();
  if (!title) return null;

  const img = linkEl.first("img") || card.first("img");
  const poster = img
    ? normalizeUrl((img.attr("data-src") || img.attr("src") || "").trim(), base)
    : null;

  const badge = card.select(".film-version, .s-ep").map((e) => e.text || "").join(" ").toUpperCase();
  const langs = [];
  if (/VF|VFF|VFQ|FRENCH/.test(badge)) langs.push("VF");
  if (/VOSTFR|VOST/.test(badge)) langs.push("VOSTFR");
  if (langs.length === 0) langs.push("VF");

  const isSeries =
    fullUrl.indexOf("/s-tv/") >= 0 ||
    fullUrl.indexOf("/animation-serie-/") >= 0 ||
    fullUrl.indexOf("/k-drama-/") >= 0 ||
    card.first(".s-ep") != null ||
    SEASON_NUM_RE.test(title);

  let type = fallbackType;
  if (fullUrl.indexOf("/animation-serie-/") >= 0) type = "ANIME";
  else if (isSeries) type = "SERIES";

  const yearText = card.select(".short-year, .Year, .film-ripz, .short-info").map((e) => e.text || "").join(" ");
  const ym = YEAR_RE.exec(yearText);

  return {
    id: newsId,
    title: title,
    url: base + "/index.php?newsid=" + newsId,
    posterUrl: poster,
    type: type,
    year: ym ? parseInt(ym[1], 10) : null,
    audioLangs: langs,
  };
}

async function getMainPage(page, category) {
  const base = await getBase();
  const p = Math.max(1, page || 1);
  const path = pathOfCategory(category);
  const fallbackType = defaultTypeOf(category);
  const pageUrl = p <= 1 ? base + path + "/" : base + path + "/page/" + p + "/";

  const res = await ES.http.getFull(pageUrl, base + "/");
  const body = res.body || "";
  if ((res.code === 403 || res.code === 503) && /cf-turnstile|Just a moment/i.test(body)) {
    ES.log("French-Stream : mur Cloudflare sur " + pageUrl);
    return { items: [], page: p, hasNextPage: false };
  }

  const doc = ES.doc(body, base);
  const items = doc
    .select("div.short")
    .map((c) => parseShortCard(c, base, fallbackType))
    .filter((it) => it);

  return { items: items, page: p, hasNextPage: items.length >= 18 };
}

// ---------------------------------------------------------------------
// 3. Recherche
// ---------------------------------------------------------------------

async function search(query, page, filters) {
  const trimmed = String(query || "").trim();
  const p = Math.max(1, page || 1);
  const wanted = (filters && filters.types) || [];

  if (!trimmed) {
    let cat = "films";
    if (wanted.indexOf("SERIES") >= 0) cat = "series";
    else if (wanted.indexOf("ANIME") >= 0) cat = "animation";
    return await getMainPage(p, cat);
  }

  const base = await getBase();
  const body = await ES.http.postForm(
    base + "/index.php",
    {
      do: "search",
      subaction: "search",
      story: trimmed,
      search_start: String(p),
      full_search: "0",
      result_from: String((p - 1) * 18 + 1),
    },
    base + "/"
  );

  let items = ES.doc(body || "", base)
    .select("div.short")
    .map((c) => parseShortCard(c, base, "MOVIE"))
    .filter((it) => it);

  // Repli : la recherche instantanee en AJAX, quand DLE ne rend aucune carte.
  if (items.length === 0 && p === 1) {
    let ajax = "";
    try {
      ajax = await ES.http.postForm(
        base + "/engine/ajax/search.php",
        { query: trimmed },
        base + "/",
        { "X-Requested-With": "XMLHttpRequest" }
      );
    } catch (e) {
      ajax = "";
    }
    if (ajax) {
      const seen = {};
      items = ES.doc(ajax, base)
        .select("a[href]")
        .map((a) => {
          const href = a.attr("href") || "";
          const m = NEWSID_RE.exec(href);
          if (!m) return null;
          const nid = m[1];
          if (seen[nid]) return null;
          seen[nid] = true;
          const head = a.first(".searchheading") || a.first(".title") || a.first("span");
          const title = ((head && head.text) || a.text || "").trim();
          if (!title) return null;
          const img = a.first("img");
          const low = (title + " " + href).toLowerCase();
          const ym = YEAR_RE.exec(title);
          return {
            id: nid,
            title: title,
            url: base + "/index.php?newsid=" + nid,
            posterUrl: img ? normalizeUrl(img.attr("data-src") || img.attr("src"), base) : null,
            type: low.indexOf("/s-tv/") >= 0 || /saison|série/.test(low) ? "SERIES" : "MOVIE",
            year: ym ? parseInt(ym[1], 10) : null,
          };
        })
        .filter((it) => it);
    }
  }

  if (wanted.length > 0) items = items.filter((it) => wanted.indexOf(it.type) >= 0);
  return { items: items, page: p, hasNextPage: items.length >= 18 };
}

// ---------------------------------------------------------------------
// 4. Charge utile d'episode
// ---------------------------------------------------------------------

/**
 * `langPlayers` : { "<langue>": { "<hebergeur>": "<url>" } }.
 * Encode en hexadecimal pour transiter dans `Episode.data`.
 */
function encodeEpisodeData(referer, primaryLang, langPlayers) {
  return ES.hex.encode(
    JSON.stringify({ referer: referer, lang: primaryLang, players: langPlayers })
  );
}

// ---------------------------------------------------------------------
// 5. Fiche
// ---------------------------------------------------------------------

async function load(url) {
  const base = await getBase();
  const m = NEWSID_RE.exec(String(url || ""));
  const newsId = m ? m[1] : String(url || "").replace(/\D+/g, "");
  if (!newsId) return null;

  const pageUrl = base + "/index.php?newsid=" + newsId;
  const res = await ES.http.getFull(pageUrl, base + "/");
  const body = res.body || "";
  if (!body) return null;
  const doc = ES.doc(body, base);

  const isSeries = doc.first("#serie-data") != null;
  return isSeries
    ? await loadSeries(base, newsId, pageUrl, doc)
    : await loadMovie(base, newsId, pageUrl, doc);
}

function textOf(doc, css) {
  const el = doc.first(css);
  return el && el.text ? el.text.trim() : "";
}

async function loadMovie(base, newsId, pageUrl, doc) {
  const filmData = doc.first("#film-data");
  const attr = (n) => (filmData ? (filmData.attr(n) || "").trim() : "");

  const title = attr("data-title") || textOf(doc, "h1#s-title") || textOf(doc, "h1") || "Film #" + newsId;
  const synopsis = attr("data-synopsis") || textOf(doc, "#s-desc") || textOf(doc, ".f-desc");

  let posterUrl = normalizeUrl(attr("data-affiche") || attr("data-poster"), base);
  if (!posterUrl) {
    const img = doc.first("#s-poster img") || doc.first(".fposter img");
    if (img) posterUrl = normalizeUrl(img.attr("data-src") || img.attr("src"), base);
  }

  let genres = doc.select(".facts .genres a").map((e) => (e.text || "").trim()).filter((g) => g.length > 1);
  if (genres.length === 0) {
    genres = attr("data-genre").split(/[,/]/).map((g) => g.trim()).filter((g) => g.length > 1);
  }

  const yearStr = textOf(doc, ".release_date") || attr("data-release") || textOf(doc, "#s-list");
  const ym = YEAR_RE.exec(yearStr);
  const durationMin = parseDurationMinutes(textOf(doc, ".facts .runtime") || attr("data-duration"));

  // Les lecteurs vivent dans l'API, pas dans la page.
  let api = {};
  try {
    const raw = await ES.http.get(
      base + "/engine/ajax/film_api.php?id=" + newsId,
      pageUrl,
      { "X-Requested-With": "XMLHttpRequest" }
    );
    api = JSON.parse(raw || "{}");
  } catch (e) {
    api = {};
  }
  const meta = api.meta || {};
  const players = api.players || {};

  // L'API classe par hebergeur puis par langue ; l'application veut
  // l'inverse. On transpose.
  const langPlayers = {};
  const servers = {};
  const langs = [];
  for (const hostKey in players) {
    const byLang = players[hostKey];
    if (!byLang || typeof byLang !== "object") continue;
    const taken = {};
    for (const specific of ["vff", "vfq", "vostfr", "vo"]) {
      const u = unwrapFsProtect(byLang[specific]);
      if (!usableUrl(u)) continue;
      taken[u] = true;
      (langPlayers[specific] = langPlayers[specific] || {})[hostKey] = u;
      servers[hostKey] = serverDisplayName(hostKey);
      const al = audioLangOf(specific);
      if (langs.indexOf(al) < 0) langs.push(al);
    }
    const def = unwrapFsProtect(byLang["default"]);
    if (usableUrl(def) && !taken[def]) {
      (langPlayers["vf"] = langPlayers["vf"] || {})[hostKey] = def;
      servers[hostKey] = serverDisplayName(hostKey);
      if (langs.indexOf("VF") < 0) langs.push("VF");
    }
  }

  // Un film = un « episode » par langue disponible, pour que les puces
  // VF / VOSTFR de la fiche restent propres.
  const episodes = [];
  let n = 1;
  for (const langKey in langPlayers) {
    const o = {};
    o[langKey] = langPlayers[langKey];
    episodes.push({
      id: "film_" + newsId + "_" + langKey,
      number: n++,
      season: 1,
      title: title + " [" + langKey.toUpperCase() + "]",
      data: encodeEpisodeData(pageUrl, langKey, o),
    });
  }

  const externalIds = {};
  const tagz = String(meta.tagz || attr("data-tagz") || "");
  const tm = /f-(\d+)/.exec(tagz);
  if (tm) externalIds.tmdb = tm[1];

  return {
    id: newsId,
    url: pageUrl,
    title: title,
    posterUrl: normalizeUrl(meta.affiche, base) || posterUrl,
    bannerUrl: normalizeUrl(meta.affiche2 || attr("data-affiche2"), base),
    synopsis: synopsis,
    genres: genres,
    type: "MOVIE",
    year: ym ? parseInt(ym[1], 10) : null,
    durationMin: durationMin,
    trailerUrl: normalizeYoutubeUrl(meta.trailer || attr("data-trailer")),
    status: "COMPLETED",
    externalIds: externalIds,
    characters: await fetchCast(base, newsId, pageUrl, false),
    servers: Object.keys(servers).map((k) => ({ id: k, name: servers[k] })),
    audioLangs: langs,
    episodes: episodes,
  };
}

/** Les episodes d'une saison vivent dans un fichier JS statique. */
function parseSeriesJs(rawJson, seasonNum, seasonNewsId, referer, servers, langs) {
  let root;
  try {
    root = JSON.parse(rawJson || "{}");
  } catch (e) {
    return [];
  }
  const info = root.info || {};
  const byEpisode = {};

  for (const langKey of ["vf", "vff", "vfq", "vostfr", "vo"]) {
    const langMap = root[langKey];
    if (!langMap || typeof langMap !== "object") continue;
    for (const epKey in langMap) {
      const epNum = parseInt(epKey, 10);
      if (!epNum && epNum !== 0) continue;
      const hosts = langMap[epKey];
      if (!hosts || typeof hosts !== "object") continue;
      const clean = {};
      let any = false;
      for (const hostKey in hosts) {
        const u = unwrapFsProtect(hosts[hostKey]);
        if (!usableUrl(u)) continue;
        clean[hostKey] = u;
        any = true;
        servers[hostKey] = serverDisplayName(hostKey);
        const al = audioLangOf(langKey);
        if (langs.indexOf(al) < 0) langs.push(al);
      }
      if (any) {
        byEpisode[epNum] = byEpisode[epNum] || {};
        byEpisode[epNum][langKey] = clean;
      }
    }
  }

  const episodes = [];
  for (const epNum of Object.keys(byEpisode).map(Number).sort((a, b) => a - b)) {
    const meta = info[String(epNum)] || {};
    const epTitle = String(meta.title || "").trim();
    const thumb = String(meta.poster || "").trim();
    for (const langKey in byEpisode[epNum]) {
      const o = {};
      o[langKey] = byEpisode[epNum][langKey];
      let label = "Épisode " + epNum;
      if (epTitle && epTitle.toLowerCase() !== "episode " + epNum) label += " — " + epTitle;
      label += " [" + langKey.toUpperCase() + "]";
      episodes.push({
        id: "ep_" + seasonNewsId + "_s" + seasonNum + "_e" + epNum + "_" + langKey,
        number: epNum,
        season: seasonNum,
        title: label,
        thumbnailUrl: thumb.startsWith("http") ? thumb : null,
        data: encodeEpisodeData(referer, langKey, o),
      });
    }
  }
  return episodes;
}

async function loadSeries(base, newsId, pageUrl, doc) {
  const sd = doc.first("#serie-data");
  const sub = (css) => {
    const el = sd ? sd.first(css) : null;
    return el && el.text ? el.text.trim() : "";
  };

  const rawTitle = sub(".sd-title") || textOf(doc, "h1#s-title") || textOf(doc, "h1") || "Série #" + newsId;
  const title = rawTitle.replace(/\s*-\s*Saison\s*\d+.*$/i, "").trim() || rawTitle;
  const synopsis = sub(".sd-synopsis") || textOf(doc, ".fdesc p") || textOf(doc, "#s-desc");

  // Beaucoup de fiches de serie n'ont pas de `.sd-poster` : `.sd-affiche`
  // porte alors l'affiche TMDB, qui vaut mieux que la vignette de la page.
  let posterUrl = normalizeUrl(sub(".sd-poster") || sub(".sd-affiche"), base);
  if (!posterUrl) {
    const img = doc.first("#s-poster img") || doc.first(".fposter img");
    if (img) posterUrl = normalizeUrl(img.attr("data-src") || img.attr("src"), base);
  }

  const tagz = sub(".sd-tagz");
  const externalIds = {};
  const tm = /s-(\d+)/.exec(tagz);
  if (tm) externalIds.tmdb = tm[1];

  const genres = (sub(".sd-genres") || textOf(doc, ".facts .genres"))
    .split(/[,/]/).map((g) => g.trim()).filter((g) => g.length > 1);
  const ym = YEAR_RE.exec(sub(".sd-year") || textOf(doc, ".release_date"));

  // Toutes les saisons, y compris celle de la page courante.
  const sm = SEASON_NUM_RE.exec(rawTitle);
  const currentNum = sm ? parseInt(sm[1], 10) : 1;
  const targets = {};
  targets[currentNum] = { num: currentNum, id: newsId };

  if (tagz) {
    try {
      const raw = await ES.http.get(
        base + "/engine/ajax/get_seasons.php?serie_tag=" + encodeURIComponent(tagz) + "&news_id=" + newsId,
        pageUrl,
        { "X-Requested-With": "XMLHttpRequest" }
      );
      const arr = JSON.parse(raw || "[]");
      if (Array.isArray(arr)) {
        for (const it of arr) {
          if (!it || !it.id) continue;
          const t = String(it.title || "");
          const n = parseInt(it.saison, 10) || (SEASON_NUM_RE.exec(t) ? parseInt(SEASON_NUM_RE.exec(t)[1], 10) : null);
          const num = n || Object.keys(targets).length + 1;
          if (!targets[num]) targets[num] = { num: num, id: String(it.id) };
        }
      }
    } catch (e) {
      // une seule saison : la page courante suffit
    }
  }

  const servers = {};
  const langs = [];
  let episodes = [];
  for (const key of Object.keys(targets).map(Number).sort((a, b) => a - b)) {
    const t = targets[key];
    try {
      const js = await ES.http.get(base + "/static/series/" + t.id + ".js", pageUrl);
      episodes = episodes.concat(
        parseSeriesJs(js, t.num, t.id, base + "/index.php?newsid=" + t.id, servers, langs)
      );
    } catch (e) {
      ES.log("French-Stream : saison " + t.num + " illisible");
    }
  }

  const qual = (textOf(doc, ".short-meta.short-qual") || "").toLowerCase();

  return {
    id: newsId,
    url: pageUrl,
    title: title,
    posterUrl: posterUrl,
    bannerUrl: normalizeUrl(sub(".sd-affiche"), base),
    synopsis: synopsis,
    genres: genres,
    type: "SERIES",
    year: ym ? parseInt(ym[1], 10) : null,
    trailerUrl: normalizeYoutubeUrl(sub(".sd-trailer")),
    status: qual.indexOf("termin") >= 0 ? "COMPLETED" : "ONGOING",
    externalIds: externalIds,
    episodeCount: episodes.length,
    characters: await fetchCast(base, newsId, pageUrl, true),
    servers: Object.keys(servers).map((k) => ({ id: k, name: servers[k] })),
    audioLangs: langs,
    episodes: episodes,
  };
}

/** Casting : `/engine/ajax/cast.php?id=<newsid>[&t=tv]`. */
async function fetchCast(base, newsId, referer, isTv) {
  try {
    const raw = await ES.http.get(
      base + "/engine/ajax/cast.php?id=" + newsId + (isTv ? "&t=tv" : ""),
      referer,
      { "X-Requested-With": "XMLHttpRequest" }
    );
    const trimmed = String(raw || "").trim();
    if (!trimmed) return [];

    // Le point d'entree rend tantot du JSON, tantot un fragment HTML.
    if (trimmed.charAt(0) === "{" || trimmed.charAt(0) === "[") {
      const data = JSON.parse(trimmed);
      const list = Array.isArray(data) ? data : data.cast || data.actors || [];
      return list
        .map((p) => ({
          name: String((p && (p.name || p.actor)) || "").trim(),
          role: String((p && (p.role || p.character)) || "").trim() || null,
          imageUrl: normalizeUrl((p && (p.photo || p.image)) || "", base),
        }))
        .filter((p) => p.name)
        .slice(0, 20);
    }
    return ES.doc(trimmed, base)
      .select(".cast-item, .actor, li")
      .map((el) => {
        const nameEl = el.first(".cast-name") || el.first(".name") || el.first("span");
        const img = el.first("img");
        const name = ((nameEl && nameEl.text) || el.text || "").trim();
        if (!name) return null;
        const roleEl = el.first(".cast-role") || el.first(".role");
        return {
          name: name,
          role: roleEl && roleEl.text ? roleEl.text.trim() : null,
          imageUrl: img ? normalizeUrl(img.attr("data-src") || img.attr("src"), base) : null,
        };
      })
      .filter((p) => p)
      .slice(0, 20);
  } catch (e) {
    return [];
  }
}

// ---------------------------------------------------------------------
// 6. Lecture
// ---------------------------------------------------------------------

async function loadLinks(payloadJson) {
  const req = JSON.parse(payloadJson);
  let obj;
  try {
    obj = JSON.parse(ES.hex.decode(req.data || ""));
  } catch (e) {
    ES.log("French-Stream : charge utile d'episode illisible");
    return [];
  }

  const referer = obj.referer || (await getBase()) + "/";
  const players = obj.players || {};
  const preferred = String(req.preferredServer || "").toLowerCase();

  // Une tache par couple (langue, hebergeur).
  let tasks = [];
  for (const langKey in players) {
    const hosts = players[langKey];
    for (const hostKey in hosts) {
      tasks.push({
        lang: langKey,
        host: hostKey,
        url: unwrapFsProtect(hosts[hostKey]),
      });
    }
  }
  tasks = tasks.filter((t) => usableUrl(t.url));
  if (tasks.length === 0) return [];

  // Le serveur choisi par l'utilisateur passe devant.
  if (preferred) {
    tasks.sort((a, b) => {
      const av = a.host.toLowerCase() === preferred ? 0 : 1;
      const bv = b.host.toLowerCase() === preferred ? 0 : 1;
      return av - bv;
    });
  }

  const out = [];
  for (const t of tasks) {
    let links = [];
    try {
      links = (await ES.resolveAll(t.url, referer)) || [];
    } catch (e) {
      links = [];
    }
    for (const l of links) {
      if (!l || !l.url) continue;
      out.push({
        url: l.url,
        streamType: l.streamType || "HLS",
        quality: l.quality || "UNKNOWN",
        server: serverDisplayName(t.host) + " · " + t.lang.toUpperCase(),
        headers: l.headers || { Referer: referer },
        subtitles: l.subtitles || [],
        audioLang: audioLangOf(t.lang),
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------------
// 7. Reglages
// ---------------------------------------------------------------------

async function settings() {
  return [
    {
      key: "mirror_url",
      title: "Miroir personnalisé",
      summary: "Laisser vide pour la détection automatique (" + DEFAULT_MIRROR + ")",
      type: "TEXT",
      value: "",
    },
    {
      key: "hidden_catalogs", title: "Catalogues masqués",
      summary: "Choisir les rubriques à ne pas afficher",
      type: "MULTI_LIST", defaultValue: "",
      options: FRENCHSTREAM_CATALOGS.map((catalog) => catalog.title), category: "Catalogues",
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
