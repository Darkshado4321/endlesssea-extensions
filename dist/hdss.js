// @manifest {"id": "dev.endlesssea.ext.hdss", "name": "HDSS (French-Stream)", "version": 10, "versionName": "2.1.1", "apiVersion": 1, "languages": ["fr"], "types": ["MOVIE", "SERIES"], "permissions": ["INTERNET", "DOWNLOAD", "WEBVIEW"], "author": {"name": "Darkshado4321", "url": "https://github.com/Darkshado4321/endlesssea-extensions"}, "description": {"fr": "Films et series en VF et VOSTFR depuis HDSS, hebergeurs resolus via frvideosrc", "en": "French movies and series from HDSS, hosters resolved through frvideosrc"}, "nsfw": false, "iconUrl": "https://raw.githubusercontent.com/Darkshado4321/endlesssea-extensions/main/icons/hdss.png", "sourceUrl": "https://hdss.now"}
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
// HDSS — portage en script de HdssExtension.kt, REECRIT pour le site 2026.
//
// ATTENTION : le site n'est plus sous DLE. Les selecteurs du Kotlin
// (`div.short`, `a.short-poster`) ne donnent plus rien. HDSS tourne
// desormais sous Next.js et pousse ses donnees dans la charge RSC :
//
//   self.__next_f.push([1,"...{\"k\":\"movie-38161\",\"href\":\"/films/...\",
//                       \"title\":\"...\",\"serie\":false,\"poster\":\"...\"}..."])
//
// On deserialise donc ces objets au lieu d'analyser du balisage.
//
// La lecture, elle, n'a pas bouge et reste en trois temps :
//   1. la fiche porte un JSON-LD avec embedUrl = frvideosrc.co/<kind>/<num>
//   2. cette page embarque token: "<base64>.<sha256>" et id: "tt..."
//   3. POST /api/embed-links {type,id,token} -> sources[] ou tv.seasons[]
// Verifie en direct le 2026-10-04 : dropload.io, supervideo.tv, doodstream.
// =====================================================================

const DEFAULT_BASE = "https://hdss.now";
const MIRRORS = ["https://hdss.now", "https://french-stream.cv", "https://french-stream.pink"];
const EMBED_BASE = "https://frvideosrc.co";

function baseUrl() {
  const custom = (typeof setting === "function" && setting("mirror_url")) || "";
  return String(custom || DEFAULT_BASE).replace(/\/+$/, "");
}

async function settings() {
  return [
    {
      key: "mirror_url",
      title: "Miroir HDSS",
      description: "Laisser vide pour " + DEFAULT_BASE + ". Replis connus : " + MIRRORS.join(", "),
      type: "text",
      default: "",
    },
  ];
}

async function categories() {
  return [
    { key: "films", title: "Films — derniers ajouts" },
    { key: "series", title: "Séries" },
    { key: "cinema", title: "Films au cinéma" },
    { key: "vf", title: "VF" },
    { key: "vostfr", title: "VOSTFR" },
    { key: "action", title: "Action" },
    { key: "comedie", title: "Comédie" },
    { key: "thriller", title: "Thriller" },
  ];
}

function categoryPath(category) {
  switch (category) {
    case "series": return "/series/";
    case "cinema": return "/films-au-cinema/";
    case "vf": return "/xfsearch/audio/vf/";
    case "vostfr": return "/xfsearch/audio/vostfr/";
    case "action": return "/action/";
    case "comedie": return "/comedie/";
    case "thriller": return "/thriller/";
    default: return "/films/";
  }
}

/**
 * La charge RSC est du JSON echappe deux fois dans du JavaScript.
 * Plutot que de tenter de reconstituer tout le flux, on repere chaque
 * objet de carte par sa cle `k` et on deserialise champ par champ.
 */
function parseCards(html) {
  const text = String(html || "").replace(/\\"/g, '"').replace(/\\\\/g, "\\");
  const out = [];
  const seen = {};
  const re = /\{"k":"(movie|tv|serie)-\d+","href":"([^"]+)","title":"([^"]*)"([\s\S]{0,900}?)\}/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const href = m[2];
    const title = unescapeJson(m[3]).trim();
    if (!href || !title || seen[href]) continue;
    seen[href] = true;

    const rest = m[4];
    const grab = (key) => {
      const g = new RegExp('"' + key + '":"([^"]*)"').exec(rest);
      return g ? unescapeJson(g[1]) : null;
    };
    const grabNum = (key) => {
      const g = new RegExp('"' + key + '":(\\d+)').exec(rest);
      return g ? parseInt(g[1], 10) : null;
    };
    const isSeries = /"serie":true/.test(rest) || m[1] !== "movie";

    out.push({
      id: ES.absUrl(baseUrl(), href),
      title: title,
      url: ES.absUrl(baseUrl(), href),
      posterUrl: grab("poster"),
      type: isSeries ? "SERIES" : "MOVIE",
      year: grabNum("anno"),
    });
  }
  return out;
}

function unescapeJson(s) {
  return String(s || "")
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\n/g, " ")
    .replace(/\\\//g, "/")
    .replace(/\\"/g, '"');
}

async function getMainPage(page, category) {
  const p = Math.max(1, page || 1);
  const path = categoryPath(category || "films");
  const url = baseUrl() + path + (p <= 1 ? "" : "page/" + p + "/");
  let body = "";
  try {
    body = await ES.http.get(url, baseUrl() + "/");
  } catch (e) {
    return { items: [], page: p, hasNextPage: false };
  }
  const items = parseCards(body);
  return { items: items, page: p, hasNextPage: items.length > 0 };
}

async function search(query, page, filters) {
  const q = String(query || "").trim();
  const p = Math.max(1, page || 1);
  if (!q) return await getMainPage(p, "films");
  if (p > 1) return { items: [], page: p, hasNextPage: false };

  // /recherche rend ses resultats cote client : le HTML renvoye est vide.
  // /explorer, lui, est rendu cote serveur et porte les memes cartes.
  let items = [];
  try {
    const body = await ES.http.get(baseUrl() + "/explorer?q=" + encodeURIComponent(q), baseUrl() + "/");
    items = parseCards(body);
  } catch (e) {
    items = [];
  }

  const wanted = (filters && filters.types) || [];
  if (wanted.length > 0) items = items.filter((it) => wanted.indexOf(it.type) >= 0);
  return { items: items, page: 1, hasNextPage: false };
}

// ---------------------------------------------------------------------
// Fiche
// ---------------------------------------------------------------------

async function load(url) {
  const u = String(url || "");
  let html = "";
  try {
    html = await ES.http.get(u, baseUrl() + "/");
  } catch (e) {
    return null;
  }

  // Le JSON-LD est la seule partie stable de la page : il porte le titre,
  // le synopsis, les images et surtout l'adresse du lecteur.
  const embedM = /"embedUrl"\s*:\s*"([^"]+)"/.exec(html);
  // Le premier "name" de la page appartient au fil d'Ariane ("Accueil") :
  // on vise explicitement le bloc Movie ou TVSeries.
  const nameM = /"@type"\s*:\s*"(?:Movie|TVSeries|VideoObject)"[\s\S]{0,400}?"name"\s*:\s*"([^"]*)"/.exec(html)
    || /"titolo\\?"\s*:\s*\\?"([^"\\]{2,80})/.exec(html);
  const descM = /"description"\s*:\s*"([^"]*)"/.exec(html);
  const thumbM = /"thumbnailUrl"\s*:\s*\[\s*"([^"]+)"\s*,\s*"([^"]+)"/.exec(html);

  const isSeries = /\/series\//.test(u) || /"@type"\s*:\s*"TVSeries"/.test(html);
  const embedUrl = embedM ? unescapeJson(embedM[1]) : null;

  const title = nameM ? unescapeJson(nameM[1]).trim() : u.split("/").pop();
  const synopsis = descM ? unescapeJson(descM[1]).trim() : "";

  let bannerUrl = null, posterUrl = null;
  if (thumbM) { bannerUrl = unescapeJson(thumbM[1]); posterUrl = unescapeJson(thumbM[2]); }

  const yearM = /"anno"\s*:\s*(\d{4})/.exec(html) || /"uploadDate"\s*:\s*"(\d{4})/.exec(html);
  const genres = [];
  const gRe = /"genre"\s*:\s*\[([^\]]*)\]/.exec(html);
  if (gRe) {
    for (const g of gRe[1].split(",")) {
      const t = unescapeJson(g.replace(/^\s*"|"\s*$/g, "")).trim();
      if (t) genres.push(t);
    }
  }

  const characters = [];
  const actorRe = /"@type"\s*:\s*"Person"\s*,\s*"name"\s*:\s*"([^"]+)"/g;
  let am;
  while ((am = actorRe.exec(html)) !== null && characters.length < 18) {
    const n = unescapeJson(am[1]).trim();
    if (n) characters.push({ name: n, role: "Acteur", imageUrl: null });
  }

  const episodes = await buildEpisodes(embedUrl, isSeries, u, html);

  return {
    id: u,
    url: u,
    title: title,
    synopsis: synopsis,
    posterUrl: posterUrl,
    bannerUrl: bannerUrl,
    type: isSeries ? "SERIES" : "MOVIE",
    year: yearM ? parseInt(yearM[1], 10) : null,
    status: isSeries ? "ONGOING" : "COMPLETED",
    genres: genres,
    characters: characters,
    episodeCount: episodes.length,
    episodes: episodes,
  };
}

/** Ouvre frvideosrc, en extrait le jeton signe puis demande les hebergeurs. */
async function fetchEmbedLinks(embedUrl, type) {
  if (!embedUrl) return null;
  let page = "";
  try {
    page = await ES.http.get(embedUrl, baseUrl() + "/");
  } catch (e) {
    return null;
  }
  const tok = /token:\s*"([^"]+)"/.exec(page) || /"token"\s*:\s*"([^"]+)"/.exec(page);
  if (!tok) return null;
  const idM = /id:\s*"(tt[^"]+)"/.exec(page) || /"id"\s*:\s*"(tt[^"]+)"/.exec(page);
  const id = idM ? idM[1] : null;
  if (!id) return null;

  try {
    const raw = await ES.http.postJson(
      EMBED_BASE + "/api/embed-links",
      { type: type, id: id, token: tok[1] },
      embedUrl
    );
    const root = JSON.parse(raw || "{}");
    return root && root.ok === true ? root : null;
  } catch (e) {
    return null;
  }
}

function encodeSources(sources, embedUrl, lang) {
  const list = (sources || [])
    .map((s) => ({ n: String((s && s.name) || "").trim(), u: String((s && s.url) || "").trim() }))
    .filter((s) => s.u.startsWith("http"));
  if (list.length === 0) return null;
  return ES.hex.encode(JSON.stringify({ ref: embedUrl, lang: lang || "VF", s: list }));
}

async function buildEpisodes(embedUrl, isSeries, ficheUrl, html) {
  // Les series ne passent pas par frvideosrc (aucun jeton servi pour elles) :
  // la page porte sa propre liste d'episodes et un lecteur frembed.
  if (isSeries) return buildSeriesEpisodes(html, ficheUrl);

  const root = await fetchEmbedLinks(embedUrl, "movie");
  const data = root ? encodeSources(root.sources, embedUrl, "VF") : null;
  if (data) {
    return [{ id: ficheUrl + "#1", number: 1, season: 1, title: "Film", data: data }];
  }

  // Tous les films ne sont pas encore indexes par frvideosrc : la fiche
  // porte alors un lecteur frembed, qu'on confie au renifleur.
  const flat = String(html || "").replace(/\\"/g, '"');
  const altM = /"(?:base|film|alt)"\s*:\s*"(https?:[^"]*\/embed\/(?:movie|film)\/\d+)"/.exec(flat)
    || (embedUrl && !/frvideosrc/.test(embedUrl) ? [null, embedUrl] : null);
  if (altM) {
    const alt = String(altM[1]).replace(/\\\//g, "/");
    return [{
      id: ficheUrl + "#1",
      number: 1,
      season: 1,
      title: "Film",
      data: ES.hex.encode(JSON.stringify({ ref: ficheUrl, lang: "VF", s: [{ n: "Frembed", u: alt }] })),
    }];
  }
  return [];
}

/**
 * Episodes d'une serie, lus dans la charge RSC de la fiche :
 *   "alt":{"base":"https://frembed.rest/embed/serie/338215",
 *          "stagioni":[[1,[1,2,3,4,5,6]]]}
 * et, pour les titres, la liste "episodi":[{season_number,episode_number,name}]
 */
function buildSeriesEpisodes(html, ficheUrl) {
  const text = String(html || "").replace(/\\"/g, '"');

  const baseM = /"base"\s*:\s*"(https?:\/\/[^"]*\/embed\/serie\/\d+)"/.exec(text);
  const embedBase = baseM ? baseM[1].replace(/\\\//g, "/") : null;
  if (!embedBase) return [];

  // Titres et vignettes, indexes par "s<n>e<n>".
  const meta = {};
  const epRe = /"season_number"\s*:\s*(\d+)\s*,\s*"episode_number"\s*:\s*(\d+)\s*,\s*"name"\s*:\s*"([^"]*)"/g;
  let em;
  while ((em = epRe.exec(text)) !== null) {
    meta["s" + em[1] + "e" + em[2]] = unescapeJson(em[3]).trim();
  }

  const out = [];
  const seen = {};
  const push = (sNum, eNum) => {
    const key = "s" + sNum + "e" + eNum;
    if (seen[key]) return;
    seen[key] = true;
    const t = meta[key] || "";
    out.push({
      id: ficheUrl + "#" + key,
      number: eNum,
      season: sNum,
      title: t ? "Épisode " + eNum + " — " + t : "Épisode " + eNum,
      data: ES.hex.encode(JSON.stringify({
        ref: ficheUrl,
        lang: "VF",
        s: [{ n: "Frembed", u: embedBase + "?sa=" + sNum + "&ep=" + eNum }],
      })),
    });
  };

  // "stagioni":[[1,[1,2,3]],[2,[1,2]]] — la liste qui fait foi.
  const stM = /"stagioni"\s*:\s*(\[\[[\s\S]{0,4000}?\]\])/.exec(text);
  if (stM) {
    const pairRe = /\[\s*(\d+)\s*,\s*\[([0-9,\s]*)\]\s*\]/g;
    let pm;
    while ((pm = pairRe.exec(stM[1])) !== null) {
      const sNum = parseInt(pm[1], 10);
      for (const raw of pm[2].split(",")) {
        const eNum = parseInt(raw, 10);
        if (sNum >= 0 && eNum > 0) push(sNum, eNum);
      }
    }
  }
  // Repli : reconstruire depuis les episodes decrits dans la page.
  if (out.length === 0) {
    for (const key of Object.keys(meta)) {
      const km = /^s(\d+)e(\d+)$/.exec(key);
      if (km) push(parseInt(km[1], 10), parseInt(km[2], 10));
    }
  }

  out.sort((a, b) => (a.season - b.season) || (a.number - b.number));
  return out;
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
    ES.log("HDSS : charge utile d'episode illisible");
    return [];
  }

  const ref = obj.ref || EMBED_BASE + "/";
  const lang = obj.lang || "VF";
  const out = [];

  // §vitesse : les serveurs etaient resolus L'UN APRES L'AUTRE (jusqu'a 5 s pour
  // une fiche). Par paquets de quatre, et on s'arrete des qu'on a de quoi lire.
  const serveurs = (obj.s || []).filter(function (s) { return s && s.u; });
  for (let debut = 0; debut < serveurs.length; debut += 4) {
    const lot = serveurs.slice(debut, debut + 4);
    const parServeur = await Promise.all(lot.map(async function (s) {
      try {
        return { s: s, links: (await ES.resolveAll(s.u, ref)) || [] };
      } catch (e) {
        return { s: s, links: [] };
      }
    }));
    for (const { s, links } of parServeur) {
    for (const l of links) {
      if (!l || !l.url) continue;
      out.push({
        url: l.url,
        streamType: l.streamType || "HLS",
        quality: l.quality || "UNKNOWN",
        server: l.server || s.n || "HDSS",
        headers: l.headers || { Referer: ref },
        subtitles: l.subtitles || [],
        audioLang: lang,
      });
    }
    }
    if (out.length >= 3) break;   // deux-trois serveurs suffisent pour lire
  }
  return out;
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
