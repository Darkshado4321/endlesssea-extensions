// @manifest {"id": "dev.endlesssea.ext.adkami", "name": "ADKami", "version": 16, "versionName": "2.2.1", "apiVersion": 1, "languages": ["fr"], "types": ["ANIME", "SERIES"], "permissions": ["INTERNET", "DOWNLOAD", "WEBVIEW"], "author": {"name": "Darkshado4321", "url": "https://github.com/Darkshado4321/endlesssea-extensions"}, "description": {"fr": "Animes, dramas et series animees en VF et VOSTFR depuis ADKami", "en": "Anime, dramas and animated series in French from ADKami"}, "nsfw": false, "iconUrl": "https://raw.githubusercontent.com/Darkshado4321/endlesssea-extensions/main/icons/adkami.png", "sourceUrl": "https://www.adkami.com"}
function isChallenge(e) {
  return /verification required|CaptchaRequired|captcha/i.test(
    String((e && e.message) || e || "")
  );
}
function attrOf(tag, name) {
  const re = new RegExp(
    name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))",
    "i"
  );
  const m = re.exec(String(tag || ""));
  if (!m) return "";
  return m[1] || m[2] || m[3] || "";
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
// ADKami — portage en script de AdkamiExtension.kt
//
// Site HTML classique (pas d'API). Deux hotes :
//   www.adkami.com     animes, dramas, series animees
//   hentai.adkami.com  rubriques 18+
//
// Le point delicat est l'adresse du lecteur : elle est maquillee en
// lien YouTube. `youtube.com/embed/<base64>` cache la vraie adresse,
// chiffree par XOR 175 puis soustraction d'une cle tournante.
// =====================================================================

const BASE = "https://www.adkami.com";
const HENTAI_BASE = "https://hentai.adkami.com";
const EP_URL_RE = /\/(?:anime|drama|serie|hentai)\/(\d+)\/(\d+)\/(\d+)\/(\d+)\/(\d+)\/?/;
const KEY = "ETEfazefzeaZa13MnZEe";

/** Le pont HTML rend le texte brut : les entites restent a decoder. */
function deEntity(v) {
  return String(v || "")
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)))
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

const ADKAMI_CATALOGS = [
    { key: "anime", title: "Animes — populaires" },
    { key: "anime-note", title: "Animes — les mieux notés" },
    { key: "anime-vf", title: "Animes — VF" },
    { key: "anime-nc", title: "Animes — non censurés" },
    { key: "ecchi", title: "Ecchi" },
    { key: "hentai", title: "Hentai (18+)" },
    { key: "hentai-note", title: "Hentai — les mieux notés (18+)" },
    { key: "drama", title: "Dramas" },
    { key: "serie-tv", title: "Séries animées" },
  ];

async function categories() {
  const hidden = new Set(String(typeof setting === "function" ? setting("hidden_catalogs", "") : "")
    .split(",").map((value) => value.trim()).filter(Boolean));
  return ADKAMI_CATALOGS.filter((catalog) => !hidden.has(catalog.title))
    .map((catalog) => ({ key: catalog.key, title: catalog.title }));
}

function queryFor(category) {
  switch (category) {
    case "anime-note": return "t=0&order=1";
    case "anime-vf": return "t=0&v=1&order=3";
    case "anime-nc": return "t=0&q=1&order=3";
    case "ecchi": return "t=0&genres[]=10&order=3";
    case "hentai": return "t=4&order=3";
    case "hentai-note": return "t=4&order=1";
    case "drama": return "t=5&order=3";
    case "serie-tv": return "t=1&order=3";
    default: return "t=0&order=3";
  }
}

function parseCards(html, host) {
  const doc = ES.doc(html || "", host);
  const out = [];
  const seen = {};

  for (const card of doc.select("div.video-item-list")) {
    // Le premier <a> de la carte entoure l'affiche et pointe deja vers la
    // fiche ; le lien du titre, lui, vit dans <span class="top">.
    const a = card.first("a[href]") || card.first("span.top a[href]");
    if (!a) continue;
    const href = String(a.href || a.attr("href") || "").trim();
    if (!href || seen[href]) continue;

    const titleEl = card.first("span.title");
    const raw = deEntity(titleEl ? titleEl.text : a.text);
    const infoEl = card.first("span.info");
    const yM = /\b(19\d{2}|20\d{2})\b/.exec((infoEl && infoEl.text) || "");
    if (!raw) continue;
    seen[href] = true;

    const hasVf = !!card.first(".vf");
    const hasVost = !!card.first(".vostfr");
    const langs = [];
    if (hasVf) langs.push("VF");
    if (hasVost) langs.push("VOSTFR");
    if (langs.length === 0) langs.push("VOSTFR");

    const suffix = hasVf && hasVost ? " [VF/VOSTFR]" : hasVf ? " [VF]" : hasVost ? " [VOSTFR]" : "";
    const title = suffix && raw.toLowerCase().indexOf(suffix.trim().toLowerCase()) < 0 ? raw + suffix : raw;

    const img = card.first("img");
    let poster = img ? (img.attr("data-original") || img.attr("src") || null) : null;
    if (poster && !String(poster).startsWith("http")) poster = ES.absUrl(host, poster);

    const isSeries = href.indexOf("/drama/") >= 0 || href.indexOf("/serie/") >= 0;
    const abs = ES.absUrl(host, href);
    out.push({
      id: abs,
      title: title,
      url: abs,
      posterUrl: poster,
      type: isSeries ? "SERIES" : "ANIME",
      year: yM ? parseInt(yM[1], 10) : null,
      audioLangs: langs,
    });
  }
  return out;
}

async function getMainPage(page, category) {
  const p = Math.max(1, page || 1);
  const cat = category || "anime";
  const host = (cat === "hentai" || cat === "hentai-note") ? HENTAI_BASE : BASE;
  let body = "";
  try {
    body = await ES.http.get(host + "/video?search=&" + queryFor(cat) + "&page=" + p, host + "/");
  } catch (e) {
    return { items: [], page: p, hasNextPage: false };
  }
  const items = parseCards(body, host);
  return { items: items, page: p, hasNextPage: items.length >= 15 };
}

async function search(query, page, filters) {
  const q = String(query || "").trim();
  const p = Math.max(1, page || 1);
  if (!q) return await getMainPage(p, "anime");
  const enc = encodeURIComponent(q);

  let items = [];
  try {
    items = parseCards(await ES.http.get(BASE + "/video?search=" + enc + "&page=" + p, BASE + "/"), BASE);
  } catch (e) { /* le hote principal peut flancher, on tente l'autre */ }

  try {
    const h = parseCards(
      await ES.http.get(HENTAI_BASE + "/video?search=" + enc + "&t=4&page=" + p, HENTAI_BASE + "/"),
      HENTAI_BASE
    );
    const known = {};
    for (const it of items) known[it.id] = true;
    for (const it of h) if (!known[it.id]) items.push(it);
  } catch (e) { /* rubrique 18+ indisponible : on garde la liste courante */ }

  const wanted = (filters && filters.types) || [];
  if (wanted.length > 0) items = items.filter((it) => wanted.indexOf(it.type) >= 0);
  return { items: items, page: p, hasNextPage: items.length >= 15 };
}

// ---------------------------------------------------------------------
// Fiche
// ---------------------------------------------------------------------

async function load(url) {
  const isHentai = String(url).indexOf("/hentai/") >= 0;
  const host = isHentai ? HENTAI_BASE : BASE;
  let clean = String(url || "");
  if (!clean.startsWith("http")) clean = host + "/" + clean.replace(/^\/+/, "");
  else if (isHentai) clean = clean.replace("https://www.adkami.com", HENTAI_BASE);

  let html = "";
  try {
    html = await ES.http.get(clean, host + "/");
  } catch (e) {
    return null;
  }
  const doc = ES.doc(html, host);

  // Le bloc #syncData porte le titre canonique et les identifiants MAL/AniList.
  let sync = {};
  const syncM = /<script[^>]*id="syncData"[^>]*>([\s\S]*?)<\/script>/.exec(html);
  if (syncM) { try { sync = JSON.parse(syncM[1]) || {}; } catch (e) { sync = {}; } }

  const attrOf = (sel, name) => {
    const el = doc.first(sel);
    return el ? (el.attr(name) || "") : "";
  };
  const textOf = (sel) => {
    const el = doc.first(sel);
    return el ? (el.text || "") : "";
  };

  const title =
    (sync.name && String(sync.name).trim()) ||
    attrOf("meta[itemprop=name]", "content").trim() ||
    textOf("h1.title-header-video").split(" - ")[0].trim() ||
    "Anime";

  const poster =
    attrOf("meta[property=og:image]", "content") ||
    attrOf("img[itemprop=image]", "src") || null;

  const synopsis = deEntity(textOf("[itemprop=description]") || attrOf("meta[name=description]", "content"));

  const genres = [];
  for (const g of doc.select("span[itemprop=genre]")) {
    const t = deEntity(g.text);
    if (t && genres.indexOf(t) < 0 && genres.length < 6) genres.push(t);
  }

  const yearM = /\b(19\d{2}|20\d{2})\b/.exec(textOf(".info-header-video") || html.slice(0, 20000));

  const altTitles = [];
  for (const a of doc.select("[itemprop=alternateName]")) {
    for (const part of String(a.text || "").split(/[/,]/)) {
      const t = part.trim();
      if (t.length >= 2 && altTitles.indexOf(t) < 0) altTitles.push(t);
    }
  }
  const titles = [title].concat(altTitles).slice(0, 4);

  // Episodes : chaque lien porte son numero, sa saison et sa langue
  // directement dans le chemin /anime/<id>/<ep>/<saison>/<lang>/<x>/.
  const episodes = [];
  const seen = {};
  for (const a of doc.select("#row-nav-episode a[href], .saison-container a[href], li.saison a[href]")) {
    const href = String(a.href || a.attr("href") || "").trim();
    const m = EP_URL_RE.exec(href);
    if (!m || seen[href]) continue;
    seen[href] = true;

    const epNum = parseInt(m[2], 10) || 1;
    const sNum = parseInt(m[3], 10) || 1;
    const langCode = parseInt(m[4], 10) || 1;
    const label = String(a.text || "").toLowerCase();
    const isVf = langCode === 1 || (label.indexOf("vf") >= 0 && label.indexOf("vostfr") < 0);
    const lang = isVf ? "VF" : "VOSTFR";
    const abs = ES.absUrl(host, href);

    episodes.push({
      id: abs,
      number: epNum,
      season: sNum,
      title: "Épisode " + epNum + " [" + lang + "]",
      data: ES.hex.encode(JSON.stringify({
        epUrl: abs, lang: lang, season: sNum, ep: epNum, isHentai: isHentai, titles: titles,
      })),
    });
  }

  // Certaines fiches (films, OAV) n'ont aucune navigation : la page
  // elle-meme est l'episode.
  if (episodes.length === 0) {
    episodes.push({
      id: clean,
      number: 1,
      season: 1,
      title: "Épisode 1 [VOSTFR]",
      data: ES.hex.encode(JSON.stringify({
        epUrl: clean, lang: "VOSTFR", season: 1, ep: 1, isHentai: isHentai, titles: titles,
      })),
    });
  }
  episodes.sort((a, b) => (a.season - b.season) || (a.number - b.number));

  const externalIds = {};
  if (sync.mal_id) externalIds.mal = String(sync.mal_id);
  if (sync.anilist_id) externalIds.anilist = String(sync.anilist_id);

  return {
    id: clean,
    url: clean,
    title: title,
    synopsis: synopsis,
    posterUrl: poster,
    type: clean.indexOf("/drama/") >= 0 || clean.indexOf("/serie/") >= 0 ? "SERIES" : "ANIME",
    year: yearM ? parseInt(yearM[1], 10) : null,
    status: "ONGOING",
    genres: genres,
    externalIds: externalIds,
    episodeCount: episodes.length,
    episodes: episodes,
  };
}

// ---------------------------------------------------------------------
// Lecture
// ---------------------------------------------------------------------

/**
 * L'adresse du lecteur est deguisee en lien YouTube :
 *   youtube.com/embed/<base64>
 * On decode le base64, puis pour chaque octet : (175 XOR octet) moins le
 * code du caractere courant d'une cle qui tourne en boucle.
 */
function decodeAdkamiUrl(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return null;

  if (trimmed.indexOf("youtube.com/embed/") >= 0) {
    const b64 = trimmed.split("youtube.com/embed/")[1].split("?")[0].trim();
    if (b64.length > 16) {
      try {
        const bytes = atob(b64);
        let out = "";
        let i = 0;
        for (let n = 0; n < bytes.length; n++) {
          const ch = (175 ^ (bytes.charCodeAt(n) & 0xff)) - KEY.charCodeAt(i);
          out += String.fromCharCode(ch);
          i = i > KEY.length - 2 ? 0 : i + 1;
        }
        out = out.trim();
        if (out.indexOf("//") === 0) return "https:" + out;
        if (out.indexOf("http") === 0) return out;
      } catch (e) { /* lien reellement YouTube : on le rend tel quel */ }
    }
  }
  if (trimmed.indexOf("//") === 0) return "https:" + trimmed;
  return trimmed.indexOf("http") === 0 ? trimmed : null;
}

async function loadLinks(payloadJson) {
  const req = JSON.parse(payloadJson);
  let obj;
  try {
    obj = JSON.parse(ES.hex.decode(req.data || ""));
  } catch (e) {
    ES.log("ADKami : charge utile d'episode illisible");
    return [];
  }

  const epUrl = obj.epUrl;
  if (!epUrl) return [];
  const isHentai = obj.isHentai === true || String(epUrl).indexOf("/hentai/") >= 0;
  const host = isHentai ? HENTAI_BASE : BASE;
  const target = isHentai ? String(epUrl).replace("https://www.adkami.com", HENTAI_BASE) : epUrl;
  const lang = /^vf$/i.test(obj.lang || "") ? "VF" : "VOSTFR";

  let html = "";
  try {
    html = await ES.http.get(target, host + "/");
  } catch (e) {
    return [];
  }

  const doc = ES.doc(html, host);
  const players = [];
  const seen = {};
  for (const el of doc.select("#video [data-src], #video [data-url], #video iframe[src], iframe[src]")) {
    const raw = el.attr("data-src") || el.attr("data-url") || el.attr("src") || el.src || "";
    const dec = decodeAdkamiUrl(raw);
    if (dec && !seen[dec]) { seen[dec] = true; players.push(dec); }
  }

  // Certains titres sont sous licence : ADKami n'affiche alors qu'un
  // renvoi vers Crunchyroll ou ADN, sans flux a lire.
  if (players.length === 0) {
    const redir = doc.first("a.lecteur-redirection[href]");
    if (redir) ES.log("ADKami : titre sous licence, renvoi vers " + (redir.href || ""));
    return [];
  }

  const out = [];
  // §vitesse : les lecteurs etaient resolus L'UN APRES L'AUTRE. Par paquets de
  // quatre, et on s'arrete des qu'on a de quoi lire : un hebergeur muet ne
  // retarde plus les autres. Mesure sur adkami le 2026-12-29.
  for (let debut = 0; debut < players.length; debut += 4) {
    const lot = players.slice(debut, debut + 4);
    const resultats = await Promise.all(lot.map(async function (p) {
      try {
        return { p: p, links: (await ES.resolveAll(p, target)) || [] };
      } catch (e) {
        return { p: p, links: [] };
      }
    }));
    for (const resultat of resultats) {
      const p = resultat.p;
      for (const l of resultat.links) {
        if (!l || !l.url) continue;
        out.push({
          url: l.url,
          streamType: l.streamType || "HLS",
          quality: l.quality || "UNKNOWN",
          server: l.server || ES.http.hostOf(p) || "ADKami",
          headers: l.headers || { Referer: target },
          subtitles: l.subtitles || [],
          audioLang: lang,
        });
      }
    }
    if (out.length >= 3) break;   // de quoi lire et choisir
  }
  return out;
}

async function settings() {
  return [
    {
      key: "hidden_catalogs", title: "Catalogues masqués",
      summary: "Choisir les rubriques à ne pas afficher",
      type: "MULTI_LIST", defaultValue: "",
      options: ADKAMI_CATALOGS.map((catalog) => catalog.title), category: "Catalogues",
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
