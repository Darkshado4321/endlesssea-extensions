// @manifest {"id": "dev.endlesssea.ext.hqporner", "name": "HQPorner", "version": 14, "versionName": "2.1.1", "apiVersion": 1, "languages": ["en", "fr"], "types": ["MOVIE"], "permissions": ["INTERNET", "DOWNLOAD", "WEBVIEW"], "author": {"name": "Darkshado4321", "url": "https://github.com/Darkshado4321/endlesssea-extensions"}, "description": {"fr": "HQPorner (18+) — vérification anti-robot WebView et reprise automatique explicites.", "en": "HQPorner (18+) — explicit WebView anti-bot verification and automatic retry."}, "nsfw": true, "iconUrl": "https://raw.githubusercontent.com/Darkshado4321/endlesssea-extensions/main/icons/hqporner.png", "sourceUrl": "https://hqporner.com"}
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
      return /verification required|CaptchaRequired|__ES_CAPTCHA__:/i.test(String((e && e.message) || e || ""));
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
      if (isChallenge) {
        throw new Error("__ES_CAPTCHA__:" + (res.finalUrl || url));
      }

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
// HQPORNER — https://hqporner.com   (18+)
//
// Chaine VALIDEE EN DIRECT (gabarit mobile) :
//  1. liste  `/`, `/hdporn/N`, `/top/N`, `/category/<nom>/N`
//     cartes `<div class="img-container"><a href="/hdporn/*.html">
//     <img src="//fastporndelivery.hqporner.com/..." alt="Titre"/>` ;
//  2. fiche  `/hdporn/{id}-{slug}.html` -> `<iframe src="//mydaddy.cc/
//     video/{hash}/">` ;
//  3. lecteur -> `//s1.bigcdn.cc/pubs/{hash}/{360|720|1080}.mp4`.
//
// ★ L'AGENT UTILISATEUR DECIDE DE TOUT. Avec un agent Chrome de bureau
// le site rend un 403 Cloudflare, et c'est ce qui avait fait croire au
// portage que le site etait inaccessible. Avec l'agent Android de
// l'application (HttpClients.USER_AGENT) il rend 200 et SERT UN AUTRE
// GABARIT : pas de `<section class="box feature">` ni de
// `meta-data-title`, qui sont les selecteurs de bureau herites du
// Kotlin. Ces anciens selecteurs ne trouvaient donc RIEN sur mobile.
// Les selecteurs ci-dessous sont ceux du gabarit mobile, verifies sur
// la page d'accueil, une fiche, le lecteur et la recherche.
//
// On conserve ES.http.getOrChallenge : si Cloudflare se durcit, le defi
// est detecte et le WebView de resolution est arme, au lieu d'un
// catalogue vide et muet.
//
// ★ RECHERCHE : une requete sans resultat rend 200 AVEC 24 vignettes
// de suggestion. Seul le titre de page distingue les deux cas :
// « <Terme> Porn HD Videos » quand il y a des resultats, « Can't find »
// quand il n'y en a pas. Teste : nurse 46, librarian 12, yoga 46,
// kitchen 46, "bella noir" 4 ; zzzznopequery et qwxkzjf -> 24
// suggestions + « Can't find ».
// =====================================================================

const BASE = "https://hqporner.com";

const CATEGORIES = [
  { key: "recent", title: "Récentes" },
  { key: "top", title: "Les mieux notées" },
  { key: "1080p-porn", title: "1080p Full HD" },
  { key: "4k-porn", title: "4K Ultra HD" },
  { key: "amateur", title: "Amateur" },
  { key: "milf", title: "MILF" },
  { key: "anal", title: "Anal" },
  { key: "french", title: "Français" },
];

  // Entites nommees accentuees (&egrave;, &eacute;…) et numeriques
  // (&#233;, &#xE9;) : le pont HTML ne les decode pas, et les titres
  // francais en sont pleins.
  const NAMED = {
    agrave: "à", acirc: "â", auml: "ä", ccedil: "ç", egrave: "è",
    eacute: "é", ecirc: "ê", euml: "ë", icirc: "î", iuml: "ï",
    ocirc: "ô", ouml: "ö", ugrave: "ù", ucirc: "û", uuml: "ü",
    Agrave: "À", Eacute: "É", Egrave: "È", Ccedil: "Ç",
    laquo: "«", raquo: "»", hellip: "…", mdash: "—", ndash: "–",
    rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", excl: "!",
    deg: "°", eur: "€", pound: "£", middot: "·", times: "×",
  };

function deEntity(raw) {
  return String(raw || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(parseInt(n, 10)))
    .replace(/&([a-zA-Z]+);/g, (m, name) => (name in NAMED ? NAMED[name] : m))
    .trim();
}

/** `//hote/chemin` et `/chemin` -> adresse absolue. */
function normalize(u) {
  const s = String(u || "").trim();
  if (!s) return "";
  if (s.indexOf("//") === 0) return "https:" + s;
  if (s.indexOf("/") === 0) return BASE + s;
  return s;
}

function pathFor(category, page) {
  const cat = category || "recent";
  if (cat === "recent" || cat === "main") {
    return page <= 1 ? "/" : "/hdporn/" + page;
  }
  if (cat === "top") return page <= 1 ? "/top" : "/top/" + page;
  return page <= 1 ? "/category/" + cat : "/category/" + cat + "/" + page;
}

/**
 * Gabarit mobile : chaque vignette est
 *   <div class="img-container"><a href="/hdporn/..."><img src="..."
 *        alt="Titre"/></a></div>
 * Le titre repete dans le <h2> voisin est identique a l'attribut alt,
 * qu'on prend parce qu'il est dans la meme balise que le lien : aucun
 * risque de desappariement si une vignette publicitaire s'intercale.
 */
function cardsFrom(html) {
  const out = [];
  const seen = new Set();

  for (const anchor of ES.allMatches(
    /<a\s+href="(\/hdporn\/[^"]+\.html)"[^>]*>\s*<img[^>]*>/g,
    html,
    0
  )) {
    const href = ES.firstMatch(/href="(\/hdporn\/[^"]+\.html)"/, anchor);
    if (!href) continue;

    const url = BASE + href;
    if (seen.has(url)) continue;

    const title = deEntity(ES.firstMatch(/alt="([^"]*)"/, anchor) || "");
    if (!title) continue;

    seen.add(url);

    // `src` peut etre un pixel transparent en chargement differe : on
    // prefere data-src quand il existe, et on refuse les data: URI.
    let poster =
      ES.firstMatch(/data-src="([^"]+)"/, anchor) ||
      ES.firstMatch(/<img[^>]+src="([^"]+)"/, anchor) ||
      "";
    if (poster.indexOf("data:") === 0) poster = "";

    out.push({
      id: url,
      title: title.charAt(0).toUpperCase() + title.slice(1),
      url: url,
      posterUrl: poster ? normalize(poster) : null,
      type: "MOVIE",
    });
  }

  return out;
}

/**
 * Vrai quand la page de recherche est un « aucun resultat » deguise :
 * le site repond 200 et garnit la page de 24 suggestions sans le
 * moindre message d'erreur.
 *
 * Le temoin est le titre `<h1 class="main-h1 title">Can't find ...</h1>`,
 * remplace par « <Terme> Porn HD Videos » quand il y a des resultats.
 * On vise ce h1 precis : le PREMIER h1/h2 de la page est le logo
 * (`<h2 class="logo">m.hqporner</h2>`), qui masquerait le temoin.
 */
function isNoResult(html) {
  for (const h of ES.allMatches(
    /<h1[^>]*class="[^"]*main-h1[^"]*"[^>]*>([\s\S]{0,120}?)<\/h1>/g,
    html,
    1
  )) {
    if (/can'?t\s*find/i.test(deEntity(String(h).replace(/<[^>]+>/g, "")))) {
      return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------------
async function categories() {
  return CATEGORIES.map((c) => ({ key: c.key, title: c.title }));
}

async function getMainPage(page, category) {
  let body = "";
  try {
    // getOrChallenge, pas get : sinon un defi Cloudflare rend un
    // catalogue vide sans le moindre message.
    body = await ES.http.getOrChallenge(BASE + pathFor(category, page), BASE + "/");
  } catch (e) {
    // Ne jamais avaler une demande de verification : c'est elle
    // qui declenche le WebView. L'avaler rend un ecran vide.
    if (ES.http.isChallenge(e)) throw e;
    ES.log("catalogue indisponible : " + e);
    return { items: [], page: page, hasNextPage: false };
  }
  const items = cardsFrom(body);
  return { items: items, page: page, hasNextPage: items.length > 0 };
}

async function search(query, page, filters) {
  const q = String(query || "").trim();
  if (!q) return { items: [], page: page, hasNextPage: false };

  const url =
    BASE + "/?q=" + encodeUrl(q) + (page > 1 ? "&p=" + page : "");
  let body = "";
  try {
    body = await ES.http.getOrChallenge(url, BASE + "/");
  } catch (e) {
    // Ne jamais avaler une demande de verification : c'est elle
    // qui declenche le WebView. L'avaler rend un ecran vide.
    if (ES.http.isChallenge(e)) throw e;
    ES.log("recherche en échec : " + e);
    return { items: [], page: page, hasNextPage: false };
  }

  // Sans ce controle, une recherche infructueuse renverrait 24 videos
  // sans rapport et passerait pour un succes.
  if (isNoResult(body)) {
    return { items: [], page: page, hasNextPage: false };
  }

  const items = cardsFrom(body);
  return { items: items, page: page, hasNextPage: items.length > 0 };
}

// ---------------------------------------------------------------------
async function load(url) {
  const pageUrl = String(url || "").split("?")[0];
  if (!pageUrl) return null;

  let body = "";
  try {
    body = await ES.http.getOrChallenge(pageUrl, BASE + "/");
  } catch (e) {
    // Ne jamais avaler une demande de verification : c'est elle
    // qui declenche le WebView. L'avaler rend un ecran vide.
    if (ES.http.isChallenge(e)) throw e;
    ES.log("fiche indisponible : " + e);
    return null;
  }

  const rawTitle = ES.firstMatch(/<h1[^>]*>([\s\S]*?)<\/h1>/, body);
  let title = deEntity(String(rawTitle || "").replace(/<[^>]+>/g, ""));
  if (!title) title = "HQPorner";
  title = title.charAt(0).toUpperCase() + title.slice(1);

  // Le lecteur est un iframe mydaddy / flyflv / hqcdn ; a defaut, le
  // premier iframe de la page.
  const player =
    ES.firstMatch(
      /<iframe[^>]+src="((?:\/\/|https?:\/\/)[^"]*(?:mydaddy|flyflv|hqcdn)[^"]*)"/,
      body
    ) || ES.firstMatch(/<iframe[^>]+src="([^"]+)"/, body);

  const actresses = [
    ...new Set(
      ES.allMatches(/href="\/actress\/[^"]+"[^>]*>([^<]{2,40})</g, body).map(
        (x) => deEntity(x)
      )
    ),
  ]
    .filter(Boolean)
    .slice(0, 8);

  const genres = [
    ...new Set(
      ES.allMatches(/href="\/category\/([a-z0-9-]+)"/g, body).map((x) =>
        String(x).replace(/-/g, " ")
      )
    ),
  ].slice(0, 6);

  // `<span class="meta_data">29m 26s</span>` : on ne retient que la
  // valeur qui ressemble a une duree, les autres meta_data portant la
  // date (« today ») ou du vide.
  const duration =
    ES.allMatches(/<span class="meta_data">([^<]{1,24})<\/span>/g, body, 1)
      .map((x) => deEntity(x))
      .find((x) => /^\d+\s*[hms]/i.test(x) || /\d+m\s*\d+s/i.test(x)) || "";

  const episodes = player
    ? [
        {
          id: pageUrl,
          number: 1,
          season: 1,
          title: title,
          data: ES.hex.encode(JSON.stringify({ player: normalize(player) })),
        },
      ]
    : [];

  return {
    id: pageUrl,
    url: pageUrl,
    title: title,
    synopsis: [
      actresses.length ? "Avec " + actresses.join(", ") + "." : "",
      duration ? "Durée : " + duration + "." : "",
      genres.length ? "Catégories : " + genres.join(", ") + "." : "",
    ]
      .filter(Boolean)
      .join(" "),
    posterUrl: null,
    bannerUrl: null,
    type: "MOVIE",
    genres: genres,
    seasons: episodes.length
      ? [{ number: 1, name: "Vidéo", episodes: episodes }]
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
    // Ne jamais avaler une demande de verification : c'est elle
    // qui declenche le WebView. L'avaler rend un ecran vide.
    if (ES.http.isChallenge(e)) throw e;
    ES.log("charge utile illisible : " + e);
    return [];
  }

  const player = info.player;
  if (!player) return [];

  let body = "";
  try {
    body = await ES.http.getOrChallenge(player, BASE + "/");
  } catch (e) {
    // Ne jamais avaler une demande de verification : c'est elle
    // qui declenche le WebView. L'avaler rend un ecran vide.
    if (ES.http.isChallenge(e)) throw e;
    ES.log("page du lecteur illisible : " + e);
    return [];
  }

  // Les balises <source> sont ecrites depuis du JavaScript : les quotes
  // et les barres obliques y sont echappees.
  const page = body.replace(/\\"/g, '"').replace(/\\\//g, "/");

  const referer = (ES.http.originOf(player) || BASE) + "/";
  const out = [];
  const seen = new Set();

  for (const raw of ES.allMatches(
    /((?:\/\/|https?:\/\/)[^\s"'<>\\]+?\/(\d{3,4})\.mp4)/g,
    page,
    1
  )) {
    const u = normalize(raw);
    if (!u || seen.has(u)) continue;
    seen.add(u);

    const height = ES.intOf(ES.firstMatch(/\/(\d{3,4})\.mp4/, u) || "", 0);
    out.push({
      url: u,
      streamType: "MP4",
      quality: ES.quality(height + "p"),
      server: "HQPorner " + height + "p",
      headers: { Referer: referer },
      subtitles: [],
      audioLang: "VO",
      _px: height,
    });
  }

  if (out.length > 0) {
    out.sort((a, b) => b._px - a._px);
    return out.map(({ _px, ...link }) => link);
  }

  // Repli : confier l'iframe aux extracteurs integres.
  ES.log("aucun <source> dans le lecteur, repli sur les extracteurs");
  try {
    return await ES.resolveAll([player], BASE + "/");
  } catch (e) {
    // Ne jamais avaler une demande de verification : c'est elle
    // qui declenche le WebView. L'avaler rend un ecran vide.
    if (ES.http.isChallenge(e)) throw e;
    ES.log("repli en échec : " + e);
    return [];
  }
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
