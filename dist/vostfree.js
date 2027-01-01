// @manifest {"id": "dev.endlesssea.ext.vostfree", "name": "VostFree", "version": 16, "versionName": "2.1.2", "apiVersion": 1, "languages": ["fr"], "types": ["ANIME", "MOVIE", "SERIES"], "permissions": ["INTERNET", "DOWNLOAD", "WEBVIEW"], "author": {"name": "Darkshado4321", "url": "https://github.com/Darkshado4321/endlesssea-extensions"}, "description": {"fr": "Animes et films en VF et VOSTFR depuis VostFree", "en": "Anime and movies in French from VostFree"}, "nsfw": false, "iconUrl": "https://raw.githubusercontent.com/Darkshado4321/endlesssea-extensions/main/icons/vostfree.png", "sourceUrl": "https://vostfree.ws"}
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
// VOSTFREE — https://vostfree.ws (redirige vers ipv4.vostfree.ws)
//
// Site DLE classique. Structure reconnue en direct (12/12) :
//  - rubriques : /animes-vostfr/, /animes-vf/, /films-vf-vostfr/
//  - cartes    : div.shortstory-in, lien a.short-images-link
//  - recherche : POST /index.php?do=search (do, subaction, story)
//  - episodes  : select.new_player_selector > option[value^=buttons_]
//  - lecteurs  : div.button_box#buttons_N contient des div#player_M ;
//                l'ADRESSE n'est PAS dans ces div, elle est dans un
//                div#content_player_M separe, souvent sous forme de simple
//                code a recomposer selon la classe du bouton.
//
// C'est le piege de ce site : lire player_M donne le NOM de l'hebergeur,
// pas son lien. Il faut croiser avec content_player_M.
// =====================================================================

const BASE = "https://vostfree.ws";

/**
 * Recompose l'adresse d'un hebergeur a partir de la classe du bouton et du
 * code brut. Les adresses completes passent telles quelles.
 */
function playerUrl(classAttr, content) {
  const code = String(content || "").trim();
  if (!code) return null;
  if (code.startsWith("http://") || code.startsWith("https://")) return code;
  if (code.startsWith("//")) return "https:" + code;

  const c = String(classAttr || "").toLowerCase();
  const table = [
    ["new_player_uqload", "https://uqload.to/embed-" + code + ".html"],
    ["new_player_sibnet", "https://video.sibnet.ru/shell.php?videoid=" + code],
    ["new_player_vudeo", "https://vudeo.ws/embed-" + code + ".html"],
    ["new_player_ok", "https://www.ok.ru/videoembed/" + code],
    ["new_player_myvi", "https://www.myvi.tv/embed/" + code],
    ["new_player_mp4", "https://www.mp4upload.com/embed-" + code + ".html"],
    ["new_player_doodstream", "https://dood.to/e/" + code],
    ["new_player_streamtape", "https://streamtape.com/e/" + code],
    ["new_player_voe", "https://voe.sx/e/" + code],
    ["new_player_filemoon", "https://filemoon.sx/e/" + code],
    ["new_player_mail", "https://my.mail.ru/video/embed/" + code],
    ["new_player_rutube", "https://rutube.ru/play/embed/" + code],
    [
      "new_player_dailymotion",
      "https://www.dailymotion.com/embed/video/" + code,
    ],
  ];
  for (const [key, built] of table) {
    if (c.indexOf(key) !== -1) return built;
  }
  // Classe inconnue avec un code non-URL : on le signale plutot que de
  // fabriquer une adresse au hasard qui echouerait silencieusement.
  ES.log("lecteur non reconnu (classe=" + c + ", code=" + code.slice(0, 24) + ")");
  return null;
}

/**
 * Lecture des cartes.
 *
 * ATTENTION : le site sert DEUX gabarits selon l'agent utilisateur. Un
 * navigateur mobile recoit `div.shortstory-in`, mais l'agent de
 * l'application recoit `div.movie-poster`. On gere les deux, sinon le
 * catalogue est vide sans la moindre erreur.
 */
function cardsFrom(body) {
  const d = ES.doc(body, BASE);
  const seen = new Set();
  const items = [];

  const push = (url, title, poster, quality) => {
    if (!url || !title) return;
    // Les cartes contiennent aussi des liens de date et de genre : on ne
    // garde que les fiches, qui finissent par .html.
    if (url.indexOf(".html") === -1) return;
    if (seen.has(url)) return;
    seen.add(url);
    items.push({
      id: url,
      title: title,
      url: url,
      posterUrl: poster || null,
      type: url.indexOf("/films-") !== -1 ? "MOVIE" : "ANIME",
    });
  };

  // Gabarit principal (celui que recoit l'application).
  for (const card of d.select("div.movie-poster")) {
    const a = card.first("div.play a[href]") || card.first("a[href]");
    const img = card.first("img");
    const title = (
      a?.attr("alt") ||
      img?.attr("alt") ||
      card.first("span")?.text ||
      ""
    ).trim();
    push(a?.href, title, img?.attr("src"));
  }

  // Gabarit mobile, au cas ou le site bascule.
  if (items.length === 0) {
    for (const card of d.select("div.shortstory-in")) {
      const a = card.first("a.short-images-link") || card.first("a[href]");
      const img = card.first("img");
      const title = (a?.attr("title") || img?.attr("alt") || "").trim();
      push(a?.href, title, img?.attr("src"));
    }
  }

  return items;
}

// ---------------------------------------------------------------------
const VOSTFREE_CATALOGS = [
  { key: "home", title: "À la une", path: "/", paged: false },
  { key: "recent-vostfr", title: "Ajouts récents VOSTFR", path: "/animes-vostfr-recement-ajoutees.html", paged: false },
  { key: "animes-vostfr", title: "Animés VOSTFR", path: "/animes-vostfr/", paged: true },
  { key: "animes-vf", title: "Animés VF", path: "/animes-vf/", paged: true },
  { key: "films-vf-vostfr", title: "Films", path: "/films-vf-vostfr/", paged: true },
];

async function categories() {
  const hidden = new Set(String(typeof setting === "function" ? setting("hidden_catalogs", "") : "")
    .split(",").map((value) => value.trim()).filter(Boolean));
  return VOSTFREE_CATALOGS.filter((catalog) => !hidden.has(catalog.title))
    .map((catalog) => ({ key: catalog.key, title: catalog.title }));
}

async function getMainPage(page, category) {
  const catalog = VOSTFREE_CATALOGS.find((entry) => entry.key === category) || VOSTFREE_CATALOGS[2];
  if (!catalog.paged && page > 1) {
    return { items: [], page: page, hasNextPage: false };
  }
  const pagePath = catalog.paged && page > 1
    ? catalog.path.replace(/\/$/, "/page/" + page + "/")
    : catalog.path;
  const body = await ES.http.get(BASE + pagePath, BASE + "/");
  const items = cardsFrom(body);
  return { items: items, page: page, hasNextPage: catalog.paged && items.length > 0 };
}

/**
 * Recherche.
 *
 * Le moteur du site est INACCESSIBLE sans compte : le POST du formulaire
 * (do/subaction/story/submit) et la variante `?s=` renvoient tous deux la
 * page d'accueil, a l'identique pour « bleach » comme pour une requete
 * absurde. Verifie en direct le 12/12 — c'est un faux positif classique :
 * 15 cartes qui ressemblent a un resultat, mais ne filtrent rien.
 *
 * On balaye donc les premieres pages du catalogue et on filtre nous-memes.
 * Couverture limitee aux titres recents, mais le resultat est VRAI.
 */
async function search(query, page, filters) {
  if (page > 1) return { items: [], page: page, hasNextPage: false };

  const needle = normalize(query);
  if (!needle) return { items: [], page: page, hasNextPage: false };

  const sections = ["animes-vostfr", "animes-vf", "films-vf-vostfr"];
  const PAGES_PER_SECTION = 3;
  const seen = new Set();
  const found = [];

  for (const section of sections) {
    for (let p = 1; p <= PAGES_PER_SECTION; p++) {
      const url =
        p > 1
          ? BASE + "/" + section + "/page/" + p + "/"
          : BASE + "/" + section + "/";
      let body = "";
      try {
        body = await ES.http.get(url, BASE + "/");
      } catch (e) {
        ES.log("page de catalogue illisible : " + url);
        break;
      }
      for (const item of cardsFrom(body)) {
        if (seen.has(item.url)) continue;
        seen.add(item.url);
        if (normalize(item.title).indexOf(needle) !== -1) found.push(item);
      }
    }
  }

  return { items: found, page: page, hasNextPage: false };
}

/** Minuscules sans accents : « Comédie » et « comedie » doivent se croiser. */
function normalize(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[àâä]/g, "a")
    .replace(/[éèêë]/g, "e")
    .replace(/[îï]/g, "i")
    .replace(/[ôö]/g, "o")
    .replace(/[ùûü]/g, "u")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// ---------------------------------------------------------------------
async function load(url) {
  const body = await ES.http.get(url, BASE + "/");
  const d = ES.doc(body, BASE);

  const rawTitle = (d.first("h1")?.text || "").trim();
  const title = rawTitle
    .replace(/\s*(VOSTFR|VF)\s*$/i, "")
    .replace(/\s*-\s*(DDL|Streaming).*$/i, "")
    .trim();

  const synopsis = (
    d.first('meta[property="og:description"]')?.attr("content") ||
    d.first(".shortstory-content, .fstory-content")?.text ||
    ""
  ).trim();

  const genres = d
    .select('a[href*="/genre/"], ul.slide-top li.type a')
    .map((e) => (e.text || "").trim())
    .filter(Boolean)
    .slice(0, 8);

  // La fiche n'a ni og:image ni conteneur d'affiche nomme : la premiere
  // image sous /uploads/posts/ est l'affiche (les suivantes sont les
  // suggestions de bas de page, et la toute premiere image est le logo).
  let poster = null;
  for (const im of d.select("img")) {
    const src = im.attr("src") || "";
    if (src.indexOf("/uploads/posts/") !== -1) {
      poster = src;
      break;
    }
  }

  // Langue dominante de la page : sert d'etiquette audio par defaut.
  const lang = /\bVF\b/i.test(rawTitle) || url.indexOf("-vf-") !== -1 ? "VF" : "VOSTFR";

  // Titres d'episodes depuis le selecteur.
  const epTitles = new Map();
  for (const opt of d.select("select.new_player_selector option")) {
    const v = opt.attr("value") || "";
    if (v.indexOf("buttons_") !== 0) continue;
    const n = parseInt(v.slice("buttons_".length), 10);
    if (n) epTitles.set(n, (opt.text || "").trim());
  }

  // Adresses : on croise chaque div#player_M de la boite avec le
  // div#content_player_M correspondant.
  const episodes = [];
  for (const box of d.select("div.button_box")) {
    const id = box.attr("id") || "";
    if (id.indexOf("buttons_") !== 0) continue;
    const num = parseInt(id.slice("buttons_".length), 10);
    if (!num) continue;

    const urls = [];
    for (const btn of box.select('div[id^="player_"]')) {
      const pid = (btn.attr("id") || "").slice("player_".length);
      if (!pid) continue;
      const holder = d.first("div#content_player_" + pid);
      const built = playerUrl(btn.attr("class"), holder?.text || "");
      if (built) urls.push(built);
    }
    if (urls.length === 0) continue;

    episodes.push({
      id: url + "#ep" + num,
      number: num,
      season: 1,
      title: epTitles.get(num) || "Épisode " + num,
      data: ES.hex.encode(
        JSON.stringify({ pageUrl: url, urls: [...new Set(urls)], lang: lang })
      ),
    });
  }

  const isMovie = url.indexOf("/films-") !== -1;

  return {
    id: url,
    url: url,
    title: title || rawTitle,
    synopsis: synopsis,
    posterUrl: poster,
    bannerUrl: poster,
    type: isMovie ? "MOVIE" : "ANIME",
    genres: genres,
    seasons:
      episodes.length > 0
        ? [{ number: 1, name: lang, episodes: episodes }]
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

  const urls = Array.isArray(info.urls) ? info.urls.filter(Boolean) : [];
  if (urls.length === 0) {
    ES.log("aucun hébergeur enregistré pour cet épisode");
    return [];
  }

  const links = await ES.resolveAll(urls, info.pageUrl || BASE + "/");
  return links.map((l) =>
    Object.assign({}, l, { audioLang: info.lang === "VF" ? "VF" : "VOSTFR" })
  );
}


async function settings() {
  return [{
    key: "hidden_catalogs", title: "Catalogues masqués",
    summary: "Choisir les rubriques à ne pas afficher",
    type: "MULTI_LIST", defaultValue: "",
    options: VOSTFREE_CATALOGS.map((catalog) => catalog.title), category: "Catalogues",
  }];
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
