// @manifest {"id": "dev.endlesssea.ext.wiflix", "name": "Wiflix", "version": 14, "versionName": "2.0.2", "apiVersion": 1, "languages": ["fr"], "types": ["MOVIE", "SERIES"], "permissions": ["INTERNET", "DOWNLOAD", "WEBVIEW"], "author": {"name": "Darkshado4321", "url": "https://github.com/Darkshado4321/endlesssea-extensions"}, "description": {"fr": "Films et series en VF et VOSTFR depuis Wiflix (Flemmix)", "en": "Movies and series in French from Wiflix (Flemmix)"}, "nsfw": false, "iconUrl": "https://raw.githubusercontent.com/Darkshado4321/endlesssea-extensions/main/icons/wiflix.png", "sourceUrl": "https://flemmix.bio"}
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
// Wiflix / Flemmix — portage en script de WiflixExtension.kt
//
// Particularite de cette source : les adresses d'hebergeur ne sont pas
// dans la page. Chaque lecteur n'expose qu'un jeton `data-v="fx1_…"`,
// echange contre l'adresse reelle par un POST signe sur
// `/ajax_player.php`. La signature se calcule a partir d'un secret
// cache dans un tableau XOR en haut de page :
//
//   var _a=[..],_m=51,_in=1995,_mu=39
//   chaque octet XOR _m  ->  "<cle>|<sel>"
//   h = _in ; pour chaque caractere de "<jeton>|<cle>|<sel>" :
//       h = ((h * _mu) + code) & 0x7fffffff
//   signature = les 8 derniers chiffres hexadecimaux de h
//
// Verifie en direct : la chaine rend bien {"u":"https://vidara.to/e/…"}.
// =====================================================================

const DEFAULT_BASE = "https://flemmix.bio";
const FALLBACK_BASES = ["https://flemmix.land", "https://flemmix.upns.pro"];

const FX_OBF_RE = /_a\s*=\s*\[([0-9,\s]+)]\s*,\s*_m\s*=\s*(\d+)\s*,\s*_in\s*=\s*(\d+)\s*,\s*_mu\s*=\s*(\d+)/;
const FX_K_RE = /fxK\s*[:=]\s*["']([^"']+)["']/;
const H_CHECK_RE = /document\.cookie\s*=\s*["']([^"'=]+)=["']\s*\+\s*\((\d+)\s*\+\s*(\d+)\)/;
const EP_CLASS_RE = /^ep(\d+)(vf|vs)$/i;
const SEASON_RE = /saison[-_\s]*(\d+)/i;
const YEAR_RE = /\b(19\d{2}|20\d{2})\b/;

let resolvedBase = null;

async function getBase() {
  const custom = String(setting("mirror_url", "") || "").trim().replace(/\/+$/, "");
  if (/^https:\/\//i.test(custom)) return custom;
  if (resolvedBase) return resolvedBase;

  for (const b of [DEFAULT_BASE].concat(FALLBACK_BASES)) {
    try {
      const res = await ES.http.getFull(b + "/", b + "/");
      // Un miroir redirige vers une page d'attente de quelques kilo-octets :
      // seul un vrai catalogue depasse les 50 Ko.
      if (res.code >= 200 && res.code < 400 && (res.body || "").length > 50000) {
        resolvedBase = b;
        return b;
      }
    } catch (e) {
      // miroir muet
    }
  }
  resolvedBase = DEFAULT_BASE;
  return DEFAULT_BASE;
}

function normalizeUrl(raw, base) {
  const s = String(raw || "").trim();
  if (!s || s.startsWith("data:")) return null;
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith("//")) return "https:" + s;
  return base + "/" + s.replace(/^\/+/, "");
}

// ---------------------------------------------------------------------
// Secret de signature
// ---------------------------------------------------------------------

function parseFxSecret(html) {
  const m = FX_OBF_RE.exec(String(html || ""));
  if (!m) return null;
  const xor = parseInt(m[2], 10);
  if (isNaN(xor)) return null;
  let decoded = "";
  for (const part of m[1].split(",")) {
    const n = parseInt(part.trim(), 10);
    if (!isNaN(n)) decoded += String.fromCharCode(n ^ xor);
  }
  const parts = decoded.split("|");
  if (!parts[0]) return null;
  return {
    key: parts[0],
    salt: parts[1] || "",
    init: parseInt(m[3], 10) || 0,
    mul: parseInt(m[4], 10) || 0,
  };
}

/**
 * Le hachage reste sous 2^31 a chaque tour, donc les nombres restent
 * exacts en virgule flottante : pas besoin de BigInt.
 */
function fxSign(token, key, salt, init, mul) {
  let h = init;
  const s = token + "|" + key + "|" + salt;
  for (let i = 0; i < s.length; i++) {
    h = ((h * mul) + s.charCodeAt(i)) % 0x80000000;
  }
  return ("00000000" + h.toString(16)).slice(-8);
}

/** Le site exige un cookie calcule en JavaScript dans la page. */
function buildCookieHeader(html) {
  const m = H_CHECK_RE.exec(String(html || ""));
  if (m) {
    const sum = (parseInt(m[2], 10) || 0) + (parseInt(m[3], 10) || 0);
    return m[1] + "=" + sum;
  }
  return "h_check=25";
}

/** Le nom d'hebergeur est cache en base64 dans `data-n`. */
function decodeHostSpan(span) {
  if (!span) return "Lecteur";
  const b64 = (span.attr("data-n") || "").trim();
  if (b64) {
    try {
      const d = atob(b64).trim();
      if (d) return d;
    } catch (e) {
      // base64 invalide : on retombe sur le texte visible
    }
  }
  return (span.text || "").trim() || "Lecteur";
}

// ---------------------------------------------------------------------
// Rubriques
// ---------------------------------------------------------------------

async function categories() {
  return [
    { key: "films", title: "Films — Nouveautés" },
    { key: "series", title: "Séries — Nouveautés" },
    { key: "exclue", title: "Films exclus" },
    { key: "action", title: "Action" },
    { key: "animation", title: "Animation" },
    { key: "science-fiction", title: "Science-fiction" },
    { key: "thriller", title: "Thriller" },
    { key: "comedie", title: "Comédie" },
  ];
}

function pathOfCategory(category) {
  switch (category) {
    case "series": return "/serie-en-streaming/";
    case "exclue": return "/film-en-streaming/exclue/";
    case "action": return "/film-en-streaming/action/";
    case "animation": return "/film-en-streaming/animation/";
    case "science-fiction": return "/film-en-streaming/science-fiction/";
    case "thriller": return "/film-en-streaming/thriller/";
    case "comedie": return "/film-en-streaming/comedie/";
    default: return "/film-en-streaming/";
  }
}

function parseCards(doc, base) {
  const seen = {};
  const out = [];
  for (const card of doc.select("div.mov")) {
    const linkEl = card.first("a.mov-t[href]") || card.first(".mov-mask[data-link]");
    if (!linkEl) continue;
    const href = (linkEl.attr("href") || linkEl.attr("data-link") || "").trim();
    if (!href) continue;
    const full = normalizeUrl(href, base);
    if (!full || seen[full]) continue;
    seen[full] = true;

    const title = (linkEl.text || "").trim() || (linkEl.attr("title") || "").trim();
    if (!title) continue;

    const img = card.first("img");
    const poster = img ? normalizeUrl(img.attr("data-src") || img.attr("src"), base) : null;

    const text = (card.text || "");
    const ym = YEAR_RE.exec(text);
    const isSeries = full.indexOf("/serie-en-streaming/") >= 0 || SEASON_RE.test(title);

    const langs = [];
    const up = text.toUpperCase();
    if (up.indexOf("VOSTFR") >= 0 || up.indexOf("VOST") >= 0) langs.push("VOSTFR");
    if (up.indexOf("VF") >= 0 || up.indexOf("FRENCH") >= 0) langs.push("VF");
    if (langs.length === 0) langs.push("VF");

    out.push({
      id: full,
      title: title,
      url: full,
      posterUrl: poster,
      type: isSeries ? "SERIES" : "MOVIE",
      year: ym ? parseInt(ym[1], 10) : null,
      audioLangs: langs,
    });
  }
  return out;
}

async function getMainPage(page, category) {
  const base = await getBase();
  const p = Math.max(1, page || 1);
  const path = pathOfCategory(category);
  const url = p === 1 ? base + path : base + path + "page/" + p + "/";

  const body = await ES.http.get(url, base + "/");
  const items = parseCards(ES.doc(body || "", base), base);
  return { items: items, page: p, hasNextPage: items.length >= 16 };
}

async function search(query, page, filters) {
  const q = String(query || "").trim();
  const p = Math.max(1, page || 1);
  const wanted = (filters && filters.types) || [];

  if (!q) {
    return await getMainPage(p, wanted.indexOf("SERIES") >= 0 ? "series" : "films");
  }

  const base = await getBase();
  // La recherche exige le cookie calcule par la page d'accueil.
  const home = await ES.http.getFull(base + "/", base + "/");
  const cookie = buildCookieHeader(home.body || "");

  const form = { do: "search", subaction: "search", story: q };
  if (p > 1) {
    form.search_start = String(p);
    form.full_search = "0";
    form.result_from = String((p - 1) * 20 + 1);
  }

  let body = "";
  try {
    body = await ES.http.postForm(base + "/index.php?do=search", form, base + "/", { Cookie: cookie });
  } catch (e) {
    body = "";
  }

  let items = parseCards(ES.doc(body || "", base), base);
  if (wanted.length > 0) items = items.filter((it) => wanted.indexOf(it.type) >= 0);
  return { items: items, page: p, hasNextPage: items.length >= 18 };
}

// ---------------------------------------------------------------------
// Fiche
// ---------------------------------------------------------------------

function encodeTokens(pageUrl, lang, epNum, season, isSeries, tokens) {
  return ES.hex.encode(
    JSON.stringify({
      pageUrl: pageUrl,
      lang: lang,
      ep: epNum,
      season: season,
      isSeries: isSeries,
      tokens: tokens,
    })
  );
}

/** Lit une ligne « Label : valeur » du bloc d'informations. */
function readMovLine(doc, labelPart) {
  const needle = labelPart.toLowerCase();
  for (const li of doc.select("ul.mov-list li")) {
    const label = li.first(".mov-label");
    if (label && (label.text || "").toLowerCase().indexOf(needle) >= 0) {
      return li.first(".mov-desc");
    }
  }
  return null;
}

async function load(url) {
  const base = await getBase();
  const pageUrl = normalizeUrl(url, base);
  if (!pageUrl) return null;

  const res = await ES.http.getFull(pageUrl, base + "/");
  const body = res.body || "";
  if (!body) return null;
  const doc = ES.doc(body, base);

  const secret = parseFxSecret(body);
  const fxK = (secret && secret.key) || (FX_K_RE.exec(body) ? FX_K_RE.exec(body)[1] : "");

  const title =
    (doc.first("h1[itemprop=name]") || doc.first("header.full-title h1") || doc.first("h1") || {}).text || "";
  const h1Title = String(title).trim() || "Titre inconnu";
  const isSeries = pageUrl.indexOf("/serie-en-streaming/") >= 0 || doc.first(".hostsblock") != null;

  const posterEl = doc.first("#posterimg") || doc.first(".mov-img img");
  const poster = posterEl ? normalizeUrl(posterEl.attr("data-src") || posterEl.attr("src"), base) : null;

  const origEl = readMovLine(doc, "titre original");
  const yearEl = readMovLine(doc, "date de sortie");
  const genreEl = readMovLine(doc, "genre");
  const actorEl = readMovLine(doc, "acteurs");

  const ym = YEAR_RE.exec((yearEl && yearEl.text) || "");
  const genres = genreEl
    ? genreEl.select("a").map((a) => (a.text || "").trim())
        .filter((g) => g && g.toLowerCase() !== "film" && g.toLowerCase() !== "série")
    : [];
  const characters = actorEl
    ? actorEl.select("a").map((a) => ({ name: (a.text || "").trim(), role: "Acteur" })).filter((c) => c.name)
    : [];

  const descEl = doc.first(".mov-desc-text") || doc.first("[itemprop=description]");
  const synopsis = descEl && descEl.text ? descEl.text.trim() : "";

  // ---- Jetons de lecteur ------------------------------------------
  const linkstab = doc.first(".tabs-sel.linkstab");
  const vfTokens = [];
  const vostfrTokens = [];
  if (linkstab) {
    for (const a of linkstab.select("a[data-v]")) {
      const v = (a.attr("data-v") || "").trim();
      if (!v) continue;
      vfTokens.push({ h: decodeHostSpan(a.first("span")), v: v });
    }
    for (const a of linkstab.select(".vostfr-links a[data-v]")) {
      const v = (a.attr("data-v") || "").trim();
      if (!v) continue;
      vostfrTokens.push({ h: decodeHostSpan(a.first("span")), v: v });
    }
  }

  const servers = {};
  const langs = [];
  const episodes = [];

  const addServers = (list) => {
    for (const t of list) servers[t.h.toLowerCase()] = t.h;
  };

  if (!isSeries) {
    if (vfTokens.length > 0) {
      langs.push("VF");
      addServers(vfTokens);
      episodes.push({
        id: pageUrl + "#vf",
        number: 1,
        season: 1,
        title: h1Title + " [VF]",
        data: encodeTokens(pageUrl, "VF", 1, 1, false, vfTokens),
      });
    }
    if (vostfrTokens.length > 0) {
      langs.push("VOSTFR");
      addServers(vostfrTokens);
      episodes.push({
        id: pageUrl + "#vostfr",
        number: episodes.length + 1,
        season: 1,
        title: h1Title + " [VOSTFR]",
        data: encodeTokens(pageUrl, "VOSTFR", 1, 1, false, vostfrTokens),
      });
    }
  } else {
    // Series : un bloc par episode, classe `ep<N>vf` ou `ep<N>vs`.
    const sm = SEASON_RE.exec(h1Title);
    const season = sm ? parseInt(sm[1], 10) : 1;

    for (const epDiv of doc.select(".hostsblock div[class]")) {
      const cls = String(epDiv.attr("class") || "").trim();
      const em = EP_CLASS_RE.exec(cls);
      if (!em) continue;
      const epNum = parseInt(em[1], 10);
      const lang = em[2].toLowerCase() === "vs" ? "VOSTFR" : "VF";

      const tokens = [];
      for (const a of epDiv.select("a[data-v]")) {
        const v = (a.attr("data-v") || "").trim();
        if (!v) continue;
        tokens.push({ h: decodeHostSpan(a.first("span")), v: v });
      }
      if (tokens.length === 0) continue;

      addServers(tokens);
      if (langs.indexOf(lang) < 0) langs.push(lang);
      episodes.push({
        id: pageUrl + "#" + cls,
        number: epNum,
        season: season,
        title: "Épisode " + epNum + " [" + lang + "]",
        data: encodeTokens(pageUrl, lang, epNum, season, true, tokens),
      });
    }
    episodes.sort((a, b) => (a.number - b.number) || (a.title < b.title ? -1 : 1));
  }

  return {
    id: pageUrl,
    url: pageUrl,
    title: h1Title,
    posterUrl: poster,
    synopsis: synopsis,
    genres: genres,
    type: isSeries ? "SERIES" : "MOVIE",
    year: ym ? parseInt(ym[1], 10) : null,
    status: isSeries ? "ONGOING" : "COMPLETED",
    characters: characters,
    servers: Object.keys(servers).map((k) => ({ id: k, name: servers[k] })),
    audioLangs: langs,
    episodeCount: episodes.length,
    episodes: episodes,
    // Le secret ne vaut que pour cette page : on le transporte avec les
    // jetons plutot que de relire la page au moment de lire.
    externalIds: fxK ? { fxk: fxK } : {},
  };
}

// ---------------------------------------------------------------------
// Lecture
// ---------------------------------------------------------------------

/** Echange un jeton `fx1_…` contre l'adresse reelle de l'hebergeur. */
async function resolveToken(base, pageUrl, cookie, secret, token) {
  if (/^https?:\/\//i.test(token)) return token;
  if (!secret || !secret.key) return null;

  // L'ordre des champs compte : le serveur verifie la signature sur
  // « jeton|cle|sel » et refuse un corps reordonne.
  const form = { v: token, k: secret.key, b: "1" };
  if (secret.mul > 0) {
    form.s = fxSign(token, secret.key, secret.salt, secret.init, secret.mul);
    form.t = "1";
  }

  try {
    const raw = await ES.http.postForm(base + "/ajax_player.php", form, pageUrl, {
      Cookie: cookie,
      "X-Requested-With": "XMLHttpRequest",
    });
    const obj = JSON.parse(raw || "{}");
    const u = String(obj.u || "");
    return /^https?:\/\//i.test(u) ? u : null;
  } catch (e) {
    return null;
  }
}

async function loadLinks(payloadJson) {
  const req = JSON.parse(payloadJson);
  let obj;
  try {
    obj = JSON.parse(ES.hex.decode(req.data || ""));
  } catch (e) {
    ES.log("Wiflix : charge utile d'episode illisible");
    return [];
  }

  const base = await getBase();
  const pageUrl = obj.pageUrl;
  const tokens = obj.tokens || [];
  if (!pageUrl || tokens.length === 0) return [];

  // Le secret et le cookie changent a chaque chargement : on relit la page.
  const res = await ES.http.getFull(pageUrl, base + "/");
  const body = res.body || "";
  const secret = parseFxSecret(body);
  const cookie = buildCookieHeader(body);
  if (!secret) {
    ES.log("Wiflix : secret de signature introuvable sur " + pageUrl);
    return [];
  }

  const audioLang = /vostfr/i.test(obj.lang || "") ? "VOSTFR" : "VF";
  const preferred = String(req.preferredServer || "").toLowerCase();
  const ordered = tokens.slice().sort((a, b) => {
    const av = String(a.h || "").toLowerCase() === preferred ? 0 : 1;
    const bv = String(b.h || "").toLowerCase() === preferred ? 0 : 1;
    return av - bv;
  });

  const out = [];
  for (const t of ordered) {
    const embed = await resolveToken(base, pageUrl, cookie, secret, t.v);
    if (!embed) continue;
    let links = [];
    try {
      links = (await ES.resolveAll(embed, pageUrl)) || [];
    } catch (e) {
      links = [];
    }
    for (const l of links) {
      if (!l || !l.url) continue;
      out.push({
        url: l.url,
        streamType: l.streamType || "HLS",
        quality: l.quality || "UNKNOWN",
        server: (t.h || "Lecteur") + " · " + audioLang,
        headers: l.headers || { Referer: pageUrl },
        subtitles: l.subtitles || [],
        audioLang: audioLang,
      });
    }
  }
  return out;
}

async function settings() {
  return [
    {
      key: "mirror_url",
      title: "Miroir personnalisé",
      summary: "Laisser vide pour la détection automatique (" + DEFAULT_BASE + ")",
      type: "TEXT",
      value: "",
    },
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
