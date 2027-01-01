// @manifest {"id": "dev.endlesssea.ext.cpasmieux", "name": "CpasMieux", "version": 18, "versionName": "2.1.1", "apiVersion": 1, "languages": ["fr"], "types": ["MOVIE", "SERIES", "ANIME"], "permissions": ["INTERNET", "DOWNLOAD", "WEBVIEW"], "author": {"name": "Darkshado4321", "url": "https://github.com/Darkshado4321/endlesssea-extensions"}, "description": {"fr": "Films, series et animes en streaming VF et VOSTFR depuis CpasMieux", "en": "Movies, series and anime in French from CpasMieux"}, "nsfw": false, "iconUrl": "https://raw.githubusercontent.com/Darkshado4321/endlesssea-extensions/main/icons/cpasmieux.png", "sourceUrl": "https://www.cpasmieux.is"}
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
// CpasMieux — portage en script de CpasMieuxExtension.kt
//
// Correspondance :
//   HttpHelper      -> ES.http
//   Jsoup           -> ES.doc
//   MiniJson        -> JSON natif
//   HexCodec        -> ES.hex
//   TmdbEnricher    -> ES.tmdb.enrich
//   PlayerResolver  -> ES.resolveAll  (pont natif `extractors`)
//
// NOTE : TmdbMultiSourceResolver (source de flux de secours par id TMDB)
// n'est pas encore porte — voir README, section « reste a faire ».
// =====================================================================

const BASE = "https://www.cpasmieux.is";

const SEASON_HREF_RE = /-saison-(\d+)\.html/i;
const EPISODE_HREF_RE = /-saison-(\d+)-episode-(\d+)\.html/i;
const YEAR_RE = /\b(19\d{2}|20\d{2})\b/;

function normalizeUrl(raw) {
  const t = String(raw || "").trim();
  if (!t) return "";
  if (/^https?:\/\//i.test(t)) return t;
  if (t.startsWith("//")) return "https:" + t;
  if (t.startsWith("/")) return BASE + t;
  return BASE + "/" + t;
}


/**
 * Les liens de lecteur passent de plus en plus par `fsprotect.link`, qui
 * emballe l'adresse reelle en base64 : `?t=<b64("url:<b64(adresse)>|<b64(nom)>|<n>")>`.
 * Sans ce decodage, l'application ne voit qu'un hebergeur inconnu et doit
 * sortir le renifleur WebView — plusieurs secondes, un seul flux, aucune
 * qualite. Decode ici, elle retrouve Uqload, Vidara ou Dood directement.
 */
function unwrapFsProtect(rawUrl) {
  if (!/fsprotect|protect\/embed\.php/i.test(rawUrl)) return rawUrl;
  const m = /[?&]t=([^&#]+)/.exec(rawUrl);
  if (!m) return rawUrl;
  try {
    const outer = atob(decodeUrl(m[1]));
    if (!outer.startsWith("url:")) return rawUrl;
    const inner = atob(outer.slice(4).split("|")[0]);
    return /^https?:\/\//i.test(inner) ? inner : rawUrl;
  } catch (e) {
    return rawUrl;
  }
}

const CPASMIEUX_CATALOGS = [
    { key: "films", title: "Films — Récents" },
    { key: "series", title: "Séries TV — Récentes" },
    { key: "films-action", title: "Films — Action" },
    { key: "films-animation", title: "Films — Animation" },
    { key: "films-thriller", title: "Films — Thriller" },
    { key: "films-horreur", title: "Films — Horreur" },
    { key: "films-comedie", title: "Films — Romance" },
    { key: "films-drame", title: "Films — Drame" },
  ];

async function categories() {
  const hidden = new Set(String(typeof setting === "function" ? setting("hidden_catalogs", "") : "")
    .split(",").map((value) => value.trim()).filter(Boolean));
  return CPASMIEUX_CATALOGS.filter((catalog) => !hidden.has(catalog.title))
    .map((catalog) => ({ key: catalog.key, title: catalog.title }));
}

// ATTENTION : la barre oblique finale est obligatoire sur les pages genre,
// sans elle CpasMieux renvoie une coquille vide de 890 octets.
const GENRE_PATHS = {
  "films-action": "action",
  "films-animation": "animation",
  "films-thriller": "thriller",
  "films-horreur": "horreur",
  "films-comedie": "romance",
  "films-drame": "drame",
};

async function getMainPage(page, category) {
  const p = Math.max(1, page || 1);
  let url;
  if (category === "series") {
    url = BASE + "/seriestreaming/" + p + "/";
  } else if (GENRE_PATHS[category]) {
    url = BASE + "/filmstreaming/genre/" + GENRE_PATHS[category] + "/" + p + "/";
  } else {
    url = BASE + "/filmstreaming/" + p + "/";
  }

  const body = await ES.http.get(url, BASE + "/");
  const items = parseCards(body, category === "series");
  ES.log("catalogue " + category + " : " + items.length + " fiche(s) pour " + body.length + "o");
  if (items.length === 0) {
    // Echantillon du debut de page : distingue un ecran Cloudflare, une
    // redirection de domaine et un changement de gabarit du site.
    ES.log("page inattendue : " + body.slice(0, 180).replace(/\s+/g, " "));
  }
  return { items: items, page: p, hasNextPage: items.length >= 12 };
}

async function search(query, page, filters) {
  const q = String(query || "").trim();
  const types = (filters && filters.types) || [];
  if (!q) {
    return await getMainPage(page, types.includes("SERIES") ? "series" : "films");
  }
  if (page > 1) return { items: [], page: page, hasNextPage: false };

  const encoded = encodeUrl(q).replace(/\+/g, "%20");
  const body = await ES.http.get(BASE + "/search/" + encoded, BASE + "/");
  let items = parseCards(body, false);
  if (types.length > 0) items = items.filter((i) => types.includes(i.type));
  return { items: items, page: 1, hasNextPage: false };
}

function parseCards(body, defaultSeries) {
  const seen = new Set();
  const out = [];
  const d = ES.doc(body, BASE);

  for (const card of d.select("div.movie-item2")) {
    const linkEl = card.first("a.mi2-in-link[href]") || card.first("a[href]");
    if (!linkEl) continue;

    const href = normalizeUrl(linkEl.attr("href"));
    if (!href || seen.has(href)) continue;
    seen.add(href);

    const title = ((card.first(".mi2-title")?.text) || card.first("img")?.attr("alt") || "").trim();
    if (!title) continue;

    const posterRaw = normalizeUrl(card.first("img")?.attr("src") || "");
    const poster = posterRaw.startsWith("http") ? posterRaw : null;

    const isSeries =
      defaultSeries ||
      /-saison-/i.test(poster || "") ||
      /-saison-/i.test(href);

    out.push({
      id: href,
      title: title,
      url: href,
      posterUrl: poster,
      type: isSeries ? "SERIES" : "MOVIE",
    });
  }
  return out;
}

// ---------------------------------------------------------------------
// Fiche
// ---------------------------------------------------------------------
async function load(url) {
  const cleanUrl = normalizeUrl(url);
  const body = await ES.http.get(cleanUrl, BASE + "/");
  const d = ES.doc(body, BASE);

  const rawH1 = (d.first("h1")?.text || "").trim();
  const title =
    rawH1
      .replace(/\s+en\s+streaming.*$/i, "")
      .replace(/\s+saison\s+\d+.*$/i, "")
      .trim() || "Titre inconnu";

  const posterRaw = normalizeUrl(
    d.first(".full-poster img")?.attr("src") || d.first(".mi2-img img")?.attr("src") || ""
  );
  const poster = posterRaw.startsWith("http") ? posterRaw : null;

  let plot = null;
  for (const p of d.select(".kino-desc .full-right p, .kino-desc p")) {
    const t = (p.text || "").trim();
    if (t.length > 25 && !/^regarder /i.test(t)) {
      plot = t;
      break;
    }
  }

  // CORRECTIF par rapport a la version compilee : celle-ci selectionnait
  // `a[href*=/genre/]` sur la page ENTIERE, donc les 14 entrees du menu de
  // navigation, identiques sur toutes les fiches. Verifie en direct le
  // 2025-10-04 : les fiches du site n'affichent plus aucun genre propre.
  // On se limite donc aux blocs ou un genre de film pourrait figurer, et on
  // laisse TMDB fournir les genres quand ils en sont absents. Surtout, pas
  // de repli sur la page entiere : mieux vaut aucun genre que quatorze faux.
  const genres = [
    ...new Set(
      [
        ...d.select(".kino-desc a[href*=/genre/]"),
        ...d.select("li.details-f a[href*=/genre/]"),
      ]
        .map((a) => (a.text || "").trim())
        .filter(Boolean)
    ),
  ];

  const pageActors = [];
  const seenActors = new Set();
  for (const a of d.select("a[href*=/actors/]")) {
    const n = (a.text || "").trim();
    if (n && !seenActors.has(n)) {
      seenActors.add(n);
      pageActors.push({ name: n, role: "Acteur", imageUrl: null });
    }
  }

  const year = ES.intOf(ES.firstMatch(YEAR_RE, d.text(".kino-desc")), null);

  const pagePrefix = cleanUrl
    .split(".html")[0]
    .split("/")
    .pop()
    .replace(/-saison-\d+.*$/i, "");

  // Liens de saison (hors liens d'episode) appartenant a cette fiche
  const seasonLinks = [];
  const seenSeason = new Set();
  for (const a of d.select("a[href]")) {
    const h = normalizeUrl(a.attr("href"));
    const m = SEASON_HREF_RE.exec(h);
    if (!m) continue;
    if (EPISODE_HREF_RE.test(h)) continue;
    if (pagePrefix && h.toLowerCase().indexOf(pagePrefix.toLowerCase()) < 0) continue;
    const num = ES.intOf(m[1], 1);
    if (seenSeason.has(num)) continue;
    seenSeason.add(num);
    seasonLinks.push({ num: num, url: h });
  }
  seasonLinks.sort((a, b) => a.num - b.num);

  const directEpLinks = [];
  const seenEpHref = new Set();
  for (const a of d.select("a[href]")) {
    const h = normalizeUrl(a.attr("href"));
    if (!EPISODE_HREF_RE.test(h)) continue;
    if (pagePrefix && h.toLowerCase().indexOf(pagePrefix.toLowerCase()) < 0) continue;
    if (seenEpHref.has(h)) continue;
    seenEpHref.add(h);
    directEpLinks.push(h);
  }

  const dataUrls = [
    ...new Set(
      d
        .select("[data-url]")
        .map((e) => (e.attr("data-url") || "").trim())
        .filter((u) => u.startsWith("http"))
        .map(unwrapFsProtect)
    ),
  ];

  const isSeries =
    (seasonLinks.length > 0 || directEpLinks.length > 0) &&
    (dataUrls.length === 0 || /-saison-/i.test(cleanUrl));

  const enriched = await ES.tmdb.enrich(title, isSeries, year);
  const tmdbId = enriched ? enriched.tmdbId : null;

  let seasons;
  if (!isSeries) {
    seasons = [
      {
        number: 1,
        name: "Film",
        episodes: ["VF", "VOSTFR"].map((langTag, idx) => ({
          id: "cpm_movie_" + langTag.toLowerCase(),
          number: idx + 1,
          title: title + " [" + langTag + "]",
          thumbnailUrl: (enriched && enriched.bannerUrl) || poster,
          data: ES.hex.encode(
            JSON.stringify({
              pageUrl: cleanUrl,
              lang: langTag,
              season: 1,
              ep: 1,
              tmdbId: tmdbId,
              isSeries: false,
              urls: dataUrls,
            })
          ),
        })),
      },
    ];
  } else {
    const targets = seasonLinks.length > 0 ? seasonLinks : [{ num: 1, url: cleanUrl }];

    const built = await Promise.all(
      targets.map(async (t) => {
        let sBody = body;
        if (t.url !== cleanUrl) {
          try {
            sBody = await ES.http.get(t.url, cleanUrl);
          } catch (e) {
            sBody = body;
          }
        }
        const sDoc = ES.doc(sBody, BASE);

        const epMap = new Map();
        for (const a of sDoc.select("a[href]")) {
          const h = normalizeUrl(a.attr("href"));
          const m = EPISODE_HREF_RE.exec(h);
          if (!m) continue;
          const eNum = ES.intOf(m[2], 1);
          if (!epMap.has(eNum)) epMap.set(eNum, h);
        }

        const episodes = [];
        for (const eNum of [...epMap.keys()].sort((a, b) => a - b)) {
          const epHref = epMap.get(eNum);
          for (const langTag of ["VF", "VOSTFR"]) {
            episodes.push({
              id: "cpm_s" + t.num + "_e" + eNum + "_" + langTag.toLowerCase(),
              number: eNum,
              season: t.num,
              title: "Épisode " + eNum + " [" + langTag + "]",
              thumbnailUrl: (enriched && enriched.posterUrl) || poster,
              data: ES.hex.encode(
                JSON.stringify({
                  pageUrl: epHref,
                  lang: langTag,
                  season: t.num,
                  ep: eNum,
                  tmdbId: tmdbId,
                  isSeries: true,
                })
              ),
            });
          }
        }
        return { number: t.num, name: "Saison " + t.num, episodes: episodes };
      })
    );

    // Les saisons sont renumerotees de 1..N, comme dans la version Kotlin.
    seasons = built
      .filter((s) => s.episodes.length > 0)
      .sort((a, b) => a.number - b.number)
      .map((s, idx) => ({
        number: idx + 1,
        name: s.name,
        episodes: s.episodes.map((ep) => ({ ...ep, season: idx + 1 })),
      }));
  }

  const characters =
    enriched && enriched.actors.length > 0 ? enriched.actors : pageActors;

  return {
    id: cleanUrl,
    url: cleanUrl,
    title: title,
    synopsis: plot || (enriched && enriched.plot) || null,
    posterUrl: poster || (enriched && enriched.posterUrl) || null,
    bannerUrl: (enriched && enriched.bannerUrl) || poster,
    type: isSeries ? "SERIES" : "MOVIE",
    year: year || (enriched && enriched.year) || null,
    status: isSeries ? "ONGOING" : "COMPLETED",
    genres: genres.length > 0 ? genres : (enriched && enriched.genres) || [],
    seasons: seasons,
    characters: characters,
    trailerUrl: enriched && enriched.trailerUrl,
    rating: enriched && enriched.score,
    ratingCount: enriched && enriched.popularity,
  };
}

// ---------------------------------------------------------------------
// Liens de lecture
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

  const pageUrl = obj.pageUrl;
  if (!pageUrl) return [];

  const langTag = obj.lang || "VF";
  const audioLang = /vostfr/i.test(langTag) ? "VOSTFR" : "VF";

  // Les URL d'hebergeur sont soit deja connues (film), soit a relire
  // sur la page de l'episode.
  let urlsToResolve = obj.urls || [];
  if (urlsToResolve.length === 0) {
    try {
      const body = await ES.http.get(pageUrl, BASE + "/");
      urlsToResolve = [
        ...new Set(
          ES.doc(body, BASE)
            .select("[data-url]")
            .map((e) => (e.attr("data-url") || "").trim())
            .filter((u) => u.startsWith("http"))
        .map(unwrapFsProtect)
        ),
      ];
    } catch (e) {
      ES.log("page d'episode injoignable : " + pageUrl);
      return [];
    }
  }

  const links = await ES.resolveAll(urlsToResolve, pageUrl);

  // On marque la langue demandee sur chaque lien resolu.
  return links.map((l) => ({ ...l, audioLang: l.audioLang || audioLang }));
}


async function settings() {
  return [
    {
      key: "hidden_catalogs", title: "Catalogues masqués",
      summary: "Choisir les rubriques à ne pas afficher",
      type: "MULTI_LIST", defaultValue: "",
      options: CPASMIEUX_CATALOGS.map((catalog) => catalog.title), category: "Catalogues",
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
