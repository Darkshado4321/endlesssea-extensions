// @manifest {"id": "dev.endlesssea.ext.beeg", "name": "Beeg", "version": 4, "versionName": "1.2.1", "apiVersion": 1, "languages": ["en"], "types": ["MOVIE"], "permissions": ["INTERNET", "DOWNLOAD", "WEBSOCKET"], "author": {"name": "Darkshado4321", "url": "https://github.com/Darkshado4321/endlesssea-extensions"}, "description": {"fr": "Vidéos pour adultes depuis Beeg (18+)", "en": "Adult videos from Beeg (18+)"}, "nsfw": true, "iconUrl": "https://raw.githubusercontent.com/Darkshado4321/endlesssea-extensions/main/icons/beeg.png", "sourceUrl": "https://beeg.com", "networkHosts": ["search.externulls.com"]}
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
// BEEG — l'integralite du site passe par l'API JSON « externulls ».
//
// beeg.com est une application d'une seule page : la page d'accueil ne
// contient aucun contenu, tout est charge ensuite en JSON. Il n'y a donc
// rien a analyser en HTML ici, et c'est tant mieux : l'API est stable et
// bien plus rapide.
//
//   store.externulls.com/tag/videos/<slugs>   catalogue et recherche
//   store.externulls.com/tag/recommends       tags voisins (repli)
//   store.externulls.com/tag/child            sous-tags
//   store.externulls.com/facts/file/<id>      fiche d'une video
//   store.externulls.com/video/play_url/<id>  jeton de lecture
//   video.beeg.com/<jeton>                    master HLS
//
// Trois points verifies sur le site reel :
//  1. Le jeton rendu par play_url contient un marqueur `_TPL_` qu'il NE
//     FAUT PAS substituer : il est signe tel quel. Le remplacer donne un
//     « Wrong key » en 403.
//  2. L'API ne sert PLUS le champ `hls_resources` que cherchent les
//     extracteurs publics (yt-dlp echoue sur beeg depuis aout 2025 pour
//     cette raison) : les flux ne s'obtiennent plus que par play_url.
//  3. `Origin` et `Referer` ne sont pas exiges aujourd'hui — les routes
//     repondent 200 sans aucun entete — mais on les envoie quand meme
//     pour rester aligne sur le navigateur si le filtrage revient.
//     En revanche `limit` doit valoir au moins 10, sinon l'API rend 400.
// =====================================================================

const BASE = "https://beeg.com";
const STORE = "https://store.externulls.com";
const THUMBS = "https://thumbs.externulls.com";
const VIDEO = "https://video.beeg.com";

// Entete d'origine joint a chaque appel, par prudence (cf. note 3 ci-dessus).
const ORIGIN = { Origin: BASE };

// L'API refuse toute limite inferieure a 10 (erreur 400 explicite).
const PAGE_SIZE = 30;

// Les rubriques d'accueil. Ce sont des slugs de tags reels de beeg : le
// site lui-meme n'a pas d'autre notion de categorie.
const CATEGORIES = [
  { key: "index", title: "Tendances" },
  { key: "teengirl", title: "Jeunes (18+)" },
  { key: "milf", title: "MILF" },
  { key: "bigtits", title: "Gros seins" },
  { key: "bigass", title: "Gros fessiers" },
  { key: "amateur", title: "Amateur" },
  { key: "anal", title: "Anal" },
  { key: "lesbian", title: "Lesbiennes" },
  { key: "asian", title: "Asiatiques" },
  { key: "ebony", title: "Ebony" },
  { key: "pov", title: "POV" },
  { key: "hardcore", title: "Hardcore" },
];

// ---------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------

/** Appel JSON avec les entetes que l'API reclame. Rend null si echec. */
async function api(path) {
  try {
    const body = await ES.http.get(STORE + path, BASE + "/", ORIGIN);
    return JSON.parse(body);
  } catch (e) {
    ES.log("appel API en echec (" + path + ") : " + e);
    return null;
  }
}

/**
 * Transforme une saisie libre en slug de tag beeg.
 * Les slugs du site sont en un seul mot, sans accent ni ponctuation
 * (« big tits » -> « bigtits », « Mia Khalifa » -> « miakhalifa »).
 */
function slugify(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

/** Les noms de tags contiennent des accolades decoratives : « Big {Tits} ». */
function cleanTag(name) {
  return String(name || "").replace(/[{}]/g, "").trim();
}

// Tags techniques que beeg melange aux categories : ils decrivent le
// fichier, pas le contenu, et n'ont rien a faire dans les genres.
const TAG_BRUIT = /^(\d{3,4}p|4k|hd|sd|vr|horizontal media|vertical media|square media|over \d+ min|under \d+ min|from other users|new|popular)$/i;

function estBruit(name) {
  return TAG_BRUIT.test(String(name || "").trim());
}

/** Un identifiant beeg est purement numerique ; les URL le prefixent de « -0 ». */
function idOf(value) {
  const raw = String(value || "");
  const digits = ES.firstMatch(/(\d{6,})/, raw);
  return digits ? digits.replace(/^0+/, "") : "";
}

/** La valeur d'une colonne de la table `data` d'un fichier. */
function column(file, name) {
  const rows = (file && file.data) || [];
  for (const row of rows) {
    if (row && row.cd_column === name && row.cd_value) return String(row.cd_value);
  }
  return "";
}

/**
 * Convertit un element de catalogue en vignette de resultat.
 * La forme est identique pour /tag/videos et /facts/file.
 */
function toItem(entry) {
  const file = (entry && entry.file) || {};
  const id = String(file.id || "");
  if (!id) return null;

  const title = column(file, "sf_name").trim();
  const fact = ((entry.fc_facts || [])[0]) || {};
  const thumbs = fact.fc_thumbs || [];
  const poster =
    thumbs.length > 0
      ? THUMBS + "/videos/" + id + "/" + thumbs[0] + ".webp?size=480x270"
      : null;

  return {
    id: id,
    title: title || "Video " + id,
    url: BASE + "/-0" + id,
    posterUrl: poster,
    type: "MOVIE",
  };
}

/** Liste les videos d'un ou plusieurs slugs de tags. */
async function videosForSlugs(slugs, page) {
  const list = (Array.isArray(slugs) ? slugs : [slugs]).filter(Boolean);
  if (list.length === 0) return [];

  const offset = Math.max(0, (Number(page) || 1) - 1) * PAGE_SIZE;
  const path =
    "/tag/videos/" +
    list.join(",").toLowerCase() +
    "?limit=" + PAGE_SIZE +
    "&offset=" + offset;

  const data = await api(path);
  if (!Array.isArray(data)) return [];
  return data.map(toItem).filter((it) => it !== null);
}

// ---------------------------------------------------------------------
// 1. Rubriques
// ---------------------------------------------------------------------
async function categories() {
  const hidden = new Set(
    String(setting("hidden_catalogs", "") || "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean)
  );
  return CATEGORIES
    .filter((category) => !hidden.has(category.title))
    .map((category) => ({ key: category.key, title: category.title }));
}

// ---------------------------------------------------------------------
// 2. Contenu d'une rubrique
// ---------------------------------------------------------------------
async function getMainPage(page, category) {
  const slug = slugify(category) || "index";
  const items = await videosForSlugs(slug, page);
  return { items: items, page: page, hasNextPage: items.length >= PAGE_SIZE };
}

// ---------------------------------------------------------------------
// 3. Recherche
//
// La recherche de beeg est une recherche de TAGS, pas de titres : le site
// envoie la saisie a `wss://search.externulls.com` (message JSON
// {type:"search", payload:{Search_string,offset,limit}}) qui rend une liste
// de tags, puis il liste les videos de ces tags.
//
// Le pont WebSocket natif reproduit maintenant cette recherche particulière.
// L'hôte secondaire est déclaré dans networkHosts et ne peut pas être choisi
// librement par le script. Si la socket est indisponible, les replis HTTP
// conservent le comportement hors ligne/ancien client.
// ---------------------------------------------------------------------
async function websocketTags(query) {
  if (typeof http === "undefined" || !http.websocketOnce) return [];
  try {
    const message = JSON.stringify({
      type: "search",
      payload: { Search_string: String(query || "").trim(), offset: 0, limit: 20 },
    });
    if (setting("search_transport", "WebSocket + replis HTTP") === "Replis HTTP seulement") {
      return [];
    }
    const raw = await http.websocketOnce(
      "wss://search.externulls.com",
      message,
      JSON.stringify({ Origin: BASE }),
      1
    );
    const frames = JSON.parse(raw || "[]");
    const tags = frames.length > 0 ? JSON.parse(frames[0] || "[]") : [];
    return (Array.isArray(tags) ? tags : [])
      .filter((tag) => tag && tag.tg_slug && Number(tag.tg_videos_count || 0) > 0)
      .sort((a, b) => Number(b.tg_videos_count || 0) - Number(a.tg_videos_count || 0))
      .slice(0, Math.max(1, Math.min(8, Number(setting("search_tag_limit", "4")) || 4)));
  } catch (e) {
    ES.log("recherche WebSocket indisponible, repli HTTP");
    return [];
  }
}

function beegSearchEntity(tag) {
  const slug = String(tag.tg_slug || "");
  const rawType = String(tag.tg_type || tag.type || "").toLowerCase();
  let resultKind = "GENRE";
  let label = "Genre";
  if (/channel/.test(rawType)) {
    resultKind = "CHANNEL";
    label = "Chaîne";
  } else if (tag.is_owner || /owner|studio/.test(rawType)) {
    resultKind = "STUDIO";
    label = "Studio";
  } else if (tag.is_person || /person|actress|actor|performer/.test(rawType)) {
    resultKind = "PERFORMER";
    label = "Interprète";
  }
  const count = Number(tag.tg_videos_count || 0);
  return {
    id: "beeg-tag:" + slug,
    url: BASE + "/tag/" + encodeURIComponent(slug),
    title: cleanTag(tag.tg_name) || slug.replace(/-/g, " "),
    type: "MOVIE",
    resultKind: resultKind,
    actionQuery: "tag:" + slug,
    genres: [label],
    // Le sous-titre est construit par l'application depuis resultKind ; le
    // compteur reste dans altTitles pour les clients futurs sans inventer de fiche.
    altTitles: count > 0 ? [count + " vidéos"] : [],
  };
}

async function search(query, page, filters) {
  const brut = String(query || "").trim();

  // Une facette choisie dans les résultats ouvre son catalogue. Elle ne passe
  // jamais par load() : ce n'est pas une fiche média.
  if (/^tag:/i.test(brut)) {
    const selectedSlug = brut.replace(/^tag:/i, "").trim();
    const selected = selectedSlug ? await videosForSlugs(selectedSlug, page) : [];
    return { items: selected, page: page, hasNextPage: selected.length >= PAGE_SIZE };
  }

  // Certains tags (interpretes recents) n'ont pour slug qu'un identifiant
  // numerique ; une saisie entierement chiffree est donc prise telle quelle.
  if (/^\d{4,}$/.test(brut)) {
    const direct = await videosForSlugs(brut, page);
    if (direct.length > 0) {
      return { items: direct, page: page, hasNextPage: direct.length >= PAGE_SIZE };
    }
  }

  const slug = slugify(query);
  if (!slug) return { items: [], page: page, hasNextPage: false };

  // a. moteur officiel de tags : gère les correspondances partielles,
  // marques, interprètes et catégories comme le site lui-même.
  const socketTags = await websocketTags(brut);
  if (socketTags.length > 0 && page === 1) {
    return {
      items: socketTags.map(beegSearchEntity),
      page: 1,
      hasNextPage: false,
    };
  }
  let items = [];

  // b. slug direct — compatible avec les anciens clients sans WebSocket.
  if (items.length === 0) items = await videosForSlugs(slug, page);

  // c. repli : les tags que beeg associe à cette saisie.
  if (items.length === 0) {
    const near = await api("/tag/recommends?slug=" + encodeURIComponent(slug));
    if (Array.isArray(near)) {
      const slugs = near
        .map((t) => t && t.tg_slug)
        .filter(Boolean)
        .slice(0, 4);
      if (slugs.length > 0) items = await videosForSlugs(slugs, page);
    }
  }

  // d. dernier repli : singulier, puis les mots pris un par un.
  if (items.length === 0) {
    const tries = [];
    if (slug.length > 3 && slug.endsWith("s")) tries.push(slug.slice(0, -1));
    for (const word of String(query || "").split(/\s+/)) {
      const w = slugify(word);
      if (w.length > 2 && w !== slug) tries.push(w);
    }
    for (const candidate of tries) {
      items = await videosForSlugs(candidate, page);
      if (items.length > 0) break;
    }
  }

  return { items: items, page: page, hasNextPage: items.length >= PAGE_SIZE };
}

async function settings() {
  return [
    {
      key: "search_transport",
      title: "Recherche Beeg",
      summary: "Utiliser le moteur WebSocket officiel ou uniquement les replis HTTP",
      type: "LIST",
      defaultValue: "WebSocket + replis HTTP",
      options: ["WebSocket + replis HTTP", "Replis HTTP seulement"],
      category: "Recherche",
    },
    {
      key: "search_tag_limit",
      title: "Tags combinés dans la recherche",
      summary: "Plus de tags donne davantage de résultats, mais élargit la recherche",
      type: "SLIDER",
      defaultValue: "4",
      min: 1,
      max: 8,
      step: 1,
      category: "Recherche",
    },
    {
      key: "hidden_catalogs",
      title: "Catalogues masqués",
      summary: "Masquer les rubriques que vous ne souhaitez pas afficher",
      type: "MULTI_LIST",
      defaultValue: "",
      options: CATEGORIES.map((category) => category.title),
      category: "Catalogues",
    },
  ];
}

// ---------------------------------------------------------------------
// 4. Fiche detaillee
// ---------------------------------------------------------------------
async function load(url) {
  const id = idOf(url);
  if (!id) return null;

  const data = await api("/facts/file/" + id);
  const file = (data && data.file) || {};

  const title = column(file, "sf_name").trim() || "Video " + id;

  // beeg melange dans `tags` les interpretes, le studio deposant et les
  // vraies categories. `is_person` et `is_owner` permettent de les trier.
  const allTags = (data && data.tags) || [];
  const noms = (list) => list.map((t) => cleanTag(t.tg_name)).filter(Boolean);

  const studios = noms(allTags.filter((t) => t && t.is_owner));
  const interpretes = noms(
    allTags.filter((t) => t && t.is_person && !t.is_owner)
  );
  const genres = noms(
    allTags.filter((t) => t && !t.is_person && !estBruit(t.tg_name))
  ).slice(0, 6);

  const fact = (((data && data.fc_facts) || [])[0]) || {};
  const thumbs = fact.fc_thumbs || [];
  const poster =
    thumbs.length > 0
      ? THUMBS + "/videos/" + id + "/" + thumbs[0] + ".webp?size=480x270"
      : null;

  const seconds = Number(file.fl_duration || 0);

  // beeg ne stocke AUCUN texte de presentation : la seule colonne servie
  // par l'API est `sf_name`, le titre (verifie sur un echantillon de
  // fiches — aucune autre colonne n'apparait jamais). Plutot que de
  // laisser la fiche vide, on redige un resume a partir des metadonnees
  // reelles. Rien n'est invente ici : tout vient de la reponse.
  const phrases = [];
  if (interpretes.length > 0) phrases.push("Avec " + interpretes.join(", ") + ".");
  if (genres.length > 0) phrases.push("Catégories : " + genres.join(", ") + ".");
  const format = [];
  if (seconds > 0) format.push(Math.round(seconds / 60) + " min");
  if (file.fl_height) format.push(file.fl_height + "p");
  if (format.length > 0) phrases.push(format.join(" — ") + ".");
  if (studios.length > 0) phrases.push("Publié par " + studios.join(", ") + ".");
  const synopsis = phrases.join(" ");

  return {
    id: id,
    url: BASE + "/-0" + id,
    title: title,
    synopsis: synopsis,
    posterUrl: poster,
    bannerUrl: poster,
    type: "MOVIE",
    genres: genres,
    studios: studios,
    durationMin: seconds > 0 ? Math.round(seconds / 60) : null,
    seasons: [
      {
        number: 1,
        episodes: [
          {
            id: id,
            number: 1,
            season: 1,
            title: title,
            thumbnailUrl: poster,
            durationMs: seconds > 0 ? seconds * 1000 : null,
            data: ES.hex.encode(JSON.stringify({ id: id })),
          },
        ],
      },
    ],
  };
}

// ---------------------------------------------------------------------
// 5. Liens de lecture
//
// play_url rend un jeton signe, valable une dizaine de minutes, qui porte
// deja toutes les qualites. On le colle tel quel derriere video.beeg.com :
// le resultat est un master HLS que le lecteur sait exploiter seul.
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

  const id = idOf(info.id || req.url || "");
  if (!id) return [];

  let token = "";
  try {
    token = String(
      await ES.http.get(STORE + "/video/play_url/" + id, BASE + "/", ORIGIN)
    ).trim();
  } catch (e) {
    ES.log("jeton de lecture refuse : " + e);
    return [];
  }

  // Le jeton est rendu en texte brut ; une reponse JSON signale une erreur.
  if (!token || token.charAt(0) === "{" || token.indexOf("key=") !== 0) {
    ES.log("jeton de lecture inattendu");
    return [];
  }

  const master = VIDEO + "/" + token;

  // La qualite reelle est annoncee dans le master ; on remonte la plus
  // haute pour l'affichage, le lecteur fera son choix selon le debit.
  let best = "1080p";
  const labels = ES.allMatches(/\d{3,4}x\d{3,4}:(\d{3,4}p)/g, token, 1);
  if (labels && labels.length > 0) best = labels[labels.length - 1] || best;

  return [
    {
      url: master,
      streamType: "HLS",
      quality: ES.quality(best),
      server: "Beeg",
      headers: { Referer: BASE + "/", Origin: BASE },
      subtitles: [],
      audioLang: "VO",
    },
  ];
}

globalThis.categories = categories;
globalThis.getMainPage = getMainPage;
globalThis.search = search;
globalThis.load = load;
globalThis.loadLinks = loadLinks;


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
