// @manifest {"id": "dev.endlesssea.pack.extractors.milly", "name": "Pack Extracteurs Milly", "version": 2, "versionName": "1.1.0", "apiVersion": 1, "languages": ["fr"], "types": ["PACK"], "author": {"name": "Darkshado4321", "url": "https://github.com/Darkshado4321/endlesssea-extensions"}, "description": {"fr": "Tous les extracteurs d'hébergeurs vidéo, sans catalogue : relais Frembed par paquets et hôte muet abandonné au bout de 4,5 s.", "en": "All video host extractors, no catalogue: Frembed relays followed in batches, silent host dropped after 4.5 s."}, "sourceUrl": "https://github.com/Darkshado4321/endlesssea-extensions", "nsfw": false, "capabilities": {"search": false, "servers": true, "subtitles": true, "downloads": true, "auth": false}}
function isChallenge(e) {
  return /verification required|CaptchaRequired|captcha/i.test(
    String((e && e.message) || e || "")
  );
}
// @extractors [{"name": "Uqload", "mainUrl": "https://uqload.net", "hosts": ["uqload.net", "uqload.cx", "uqload.ws", "uqload.io", "uqload.to", "uqload.co", "uqload.com", "uqload.vc"], "priority": 5, "requiresReferer": true}, {"name": "DoodStream", "mainUrl": "https://dood.yt", "hosts": ["dood.yt", "dood.to", "dood.so", "dood.la", "dood.ws", "dood.re", "dood.sh", "dood.watch", "dood.wf", "do7go.com", "ds2play.com", "ds2video.com", "d000d.com", "d0000d.com", "doodstream.com", "myvidplay.com"], "priority": 5, "requiresReferer": true}, {"name": "Voe", "mainUrl": "https://voe.sx", "hosts": ["voe.sx", "voe.to", "voe.bar", "voe-unblock.net", "audinifer.com", "alejandro.com", "lauradaydo.com", "dianaavoidthey.com", "jeremyparticipantanything.com", "juliaeachsomeone.com", "allisonargueworker.com", "teresapoliticallearn.com", "megankiddifference.com", "derricknationtop.com", "jamespatterncamera.com", "shanelocaldog.com", "susanexpectcare.com", "claireguessthousand.com", "shannoncoldalready.com"], "priority": 5, "requiresReferer": true}, {"name": "Filemoon", "mainUrl": "https://filemoon.sx", "hosts": ["filemoon.sx", "filemoon.to", "filemoon.in", "filemoon.nl", "moonplayer.io", "kerapoxy.cc", "f16px.com"], "priority": 5, "requiresReferer": true}, {"name": "Streamtape", "mainUrl": "https://streamtape.com", "hosts": ["streamtape.com", "streamtape.to", "streamtape.net", "streamtape.xyz", "stapadblockuser.xyz", "streamta.pe"], "priority": 5, "requiresReferer": true}, {"name": "Sibnet", "mainUrl": "https://video.sibnet.ru", "hosts": ["video.sibnet.ru", "sibnet.ru"], "priority": 5, "requiresReferer": true}, {"name": "SendVid", "mainUrl": "https://sendvid.com", "hosts": ["sendvid.com"], "priority": 5, "requiresReferer": true}, {"name": "Vidmoly", "mainUrl": "https://vidmoly.to", "hosts": ["vidmoly.to", "vidmoly.me", "vidmoly.net"], "priority": 5, "requiresReferer": true}, {"name": "Vidoza", "mainUrl": "https://vidoza.net", "hosts": ["vidoza.net", "vidoza.co", "videzz.net"], "priority": 5, "requiresReferer": true}, {"name": "OkRu", "mainUrl": "https://ok.ru", "hosts": ["ok.ru", "odnoklassniki.ru"], "priority": 5, "requiresReferer": true}, {"name": "MultiUp", "mainUrl": "https://multiup.io", "hosts": ["multiup.io", "multiup.us", "1.multiup.us", "multiup.org"], "priority": 5, "requiresReferer": true}, {"name": "Mixdrop", "mainUrl": "https://mixdrop.ag", "hosts": ["mixdrop.ag", "mixdrop.co", "mixdrop.to", "mixdrop.sx", "mixdrop.ch", "mixdrop.ps", "mdy48tn97.com", "mdfx9dc8n.net", "mxdrop.to", "mxdrop.net"], "priority": 5, "requiresReferer": true}, {"name": "Mp4Upload", "mainUrl": "https://mp4upload.com", "hosts": ["mp4upload.com"], "priority": 5, "requiresReferer": true}, {"name": "StreamWish", "mainUrl": "https://streamwish.to", "hosts": ["streamwish.to", "streamwish.com", "wishfast.top", "awish.pro", "dwish.pro", "mwish.pro", "strwish.com", "embedwish.com"], "priority": 5, "requiresReferer": true}, {"name": "AnsEmbed", "mainUrl": "https://ansembed.net", "hosts": ["ansembed.net", "ansembed.com", "anscdn.net"], "priority": 5, "requiresReferer": true}, {"name": "Filelions", "mainUrl": "https://filelions.to", "hosts": ["filelions.to", "filelions.online", "filelions.live", "filelions.site", "alions.pro", "dlions.pro"], "priority": 5, "requiresReferer": true}, {"name": "LuluStream", "mainUrl": "https://lulustream.com", "hosts": ["lulustream.com", "luluvdo.com", "luluvid.com"], "priority": 5, "requiresReferer": true}, {"name": "Upstream", "mainUrl": "https://upstream.to", "hosts": ["upstream.to"], "priority": 5, "requiresReferer": true}, {"name": "YourUpload", "mainUrl": "https://yourupload.com", "hosts": ["yourupload.com"], "priority": 5, "requiresReferer": true}, {"name": "Pixeldrain", "mainUrl": "https://pixeldrain.com", "hosts": ["pixeldrain.com"], "priority": 5, "requiresReferer": false}, {"name": "SuperVideo", "mainUrl": "https://supervideo.cc", "hosts": ["supervideo.cc", "supervideo.tv", "supervideo.xyz"], "priority": 5, "requiresReferer": true}, {"name": "VK Video", "mainUrl": "https://vk.com", "hosts": ["vk.com", "vkvideo.ru", "vk.ru", "m.vk.com"], "priority": 5, "requiresReferer": true}, {"name": "Vidzy", "mainUrl": "https://vidzy.org", "hosts": ["vidzy.org", "vidzy.to", "vidzy.net"], "priority": 5, "requiresReferer": true}, {"name": "Vidara", "mainUrl": "https://vidara.to", "hosts": ["vidara.to", "vidara.so", "ogbnequ.com"], "priority": 5, "requiresReferer": true}, {"name": "Smoothpre", "mainUrl": "https://smoothpre.com", "hosts": ["smoothpre.com", "movearnpre.com", "premilkyway.com", "earnvids.com", "minochinos.com", "dingtezuni.com", "vidhigh-play.com", "callistanise.com", "dintezuvio.com"], "priority": 5, "requiresReferer": true}, {"name": "FSvid", "mainUrl": "https://fsvid.lol", "hosts": ["fsvid.lol", "fsvid.to", "fsvid.cc"], "priority": 5, "requiresReferer": true}, {"name": "Lecteur", "mainUrl": "https://lecteurvideo.com", "hosts": ["lecteurvideo.com", "lecteur.video", "my.lecteurvideo.com"], "priority": 5, "requiresReferer": true}, {"name": "Dailymotion", "mainUrl": "https://dailymotion.com", "hosts": ["dailymotion.com", "dai.ly", "geo.dailymotion.com"], "priority": 5, "requiresReferer": false}, {"name": "MyVi", "mainUrl": "https://myvi.ru", "hosts": ["myvi.ru", "myvi.top", "myvi.tv", "myvi.xyz"], "priority": 5, "requiresReferer": true}, {"name": "MailRu", "mainUrl": "https://my.mail.ru", "hosts": ["my.mail.ru", "mail.ru"], "priority": 5, "requiresReferer": true}, {"name": "RuTube", "mainUrl": "https://rutube.ru", "hosts": ["rutube.ru"], "priority": 5, "requiresReferer": false}, {"name": "Vtbe", "mainUrl": "https://vtbe.to", "hosts": ["vtbe.to", "vtbe.net", "vtbe.cc"], "priority": 5, "requiresReferer": true}, {"name": "Streamlare", "mainUrl": "https://streamlare.com", "hosts": ["streamlare.com", "streamlare.net", "slmaxed.com"], "priority": 5, "requiresReferer": true}, {"name": "Streamhub", "mainUrl": "https://streamhub.to", "hosts": ["streamhub.to", "streamhub.ink", "streamhub.gg"], "priority": 5, "requiresReferer": true}, {"name": "GXPlayer", "mainUrl": "https://streamembed.net", "hosts": ["streamembed.net", "streamembed.to", "gxplayer.com", "gxplayer.xyz"], "priority": 5, "requiresReferer": true}, {"name": "Gofile", "mainUrl": "https://gofile.io", "hosts": ["gofile.io", "api.gofile.io"], "priority": 5, "requiresReferer": false}, {"name": "Krakenfiles", "mainUrl": "https://krakenfiles.com", "hosts": ["krakenfiles.com"], "priority": 5, "requiresReferer": true}, {"name": "Dropload", "mainUrl": "https://dropload.io", "hosts": ["dropload.io", "dropload.co", "dr0pstream.com", "superplayer.ws"], "priority": 5, "requiresReferer": true}, {"name": "Streamvid", "mainUrl": "https://streamvid.net", "hosts": ["streamvid.net", "streamvid.tv"], "priority": 5, "requiresReferer": true}, {"name": "VidGuard", "mainUrl": "https://vidguard.to", "hosts": ["vidguard.to", "vgfplay.com", "bembed.net"], "priority": 5, "requiresReferer": true}, {"name": "StreamDav", "mainUrl": "https://streamdav.com", "hosts": ["streamdav.com"], "priority": 5, "requiresReferer": true}, {"name": "Vido", "mainUrl": "https://vido.lol", "hosts": ["vido.lol", "pink.vido.lol", "vide0.net", "vidsonic.net"], "priority": 5, "requiresReferer": true}, {"name": "StreamHide", "mainUrl": "https://streamhide.to", "hosts": ["streamhide.to", "streamhide.sx"], "priority": 5, "requiresReferer": true}, {"name": "Embed4Me", "mainUrl": "https://lpayer.embed4me.com", "hosts": ["lpayer.embed4me.com", "embed4me.com"], "priority": 5, "requiresReferer": true}, {"name": "EmbedOrigin", "mainUrl": "https://embedorigin.cc", "hosts": ["embedorigin.cc", "embedorigin.to", "embedorigin.com", "embedorigin.st"], "priority": 6, "requiresReferer": true}, {"name": "Frembed", "mainUrl": "https://frembed.blog", "hosts": ["frembed.blog", "frembed.cv", "frembed.rest", "frembed.xyz", "frembed.top", "frembed.lol"], "priority": 7, "requiresReferer": true}, {"name": "MegaPlay", "hosts": ["megaplay.buzz", "megaplay.to", "megaplay.cc", "megaplay.live"]}, {"name": "WatchNow", "hosts": ["myupload.us", "watchnow7.space", "watchnow.space", "watchnow1.space", "watchnow2.space", "watchnow3.space", "watchnow4.space", "watchnow5.space", "watchnow6.space", "watchnow8.space", "watchnow9.space"]}, {"name": "Moviez", "mainUrl": "https://api.moviez.ac", "hosts": ["api.moviez.ac", "moviez.ac"], "priority": 5, "requiresReferer": true}, {"name": "AniSrc", "mainUrl": "https://anisrc.com", "hosts": ["anisrc.com"], "priority": 6, "requiresReferer": true}]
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

  // Bornes de temps d'une resolution groupee. Mesure du 30/12 (VostFree) :
  // un seul hebergeur muet (sibnet, 10 265 ms puis code 0) tenait toute la
  // lecture — Promise.all attend le plus lent, et l'application, elle,
  // abandonne (voire crashes) bien avant. La vitesse fait partie du contrat :
  // on rend des qu'on a de quoi lire, sans attendre les muets.
  const RESOLVE_QUICK_MS = 1200;   // deja 2 serveurs : on n'attend presque plus
  const RESOLVE_ONE_MS = 2500;     // un seul serveur : petite marge
  const RESOLVE_EMPTY_MS = 9000;   // rien encore : on laisse sa chance au lent

  async function resolveAll(urls, referer) {
    // Une chaine seule est acceptee autant qu'un tableau. Sans cela
    // `resolveAll("https://…")` levait « .filter is not a function », erreur
    // avalee par le `try/catch` des extensions : aucun serveur, aucun message.
    const list = Array.isArray(urls) ? urls : urls ? [urls] : [];
    const uniq = [...new Set(list.filter(Boolean))];
    if (uniq.length === 0) return [];
    const t0 = Date.now();
    const state = uniq.map(function () { return null; });   // null = en cours
    const pending = uniq.map(function (u, i) {
      return resolveEmbed(u, referer).then(
        function (l) { state[i] = Array.isArray(l) ? l : []; },
        function () { state[i] = []; }
      );
    });
    const all = Promise.all(pending);

    const collect = function () {
      const out = [];
      const seen = new Set();
      for (const links of state) {
        if (!Array.isArray(links)) continue;
        for (const link of links) {
          if (link && link.url && !seen.has(link.url)) {
            seen.add(link.url);
            out.push(link);
          }
        }
      }
      return out;
    };

    let firstAt = 0;
    let abandoned = 0;
    // Le QuickJS de l'application n'a pas `setTimeout` : cette boucle y levait
    // `ReferenceError` et le pack rendait 0 flux. Sans minuterie, on attend
    // simplement tous les hébergeurs (l'ancien comportement, plus lent mais
    // correct) au lieu de rendre la main trop tôt.
    if (typeof setTimeout === "function") {
      for (;;) {
        if (state.every(function (x) { return x !== null; })) break;
        const got = collect().length;
        if (got > 0 && !firstAt) firstAt = Date.now() - t0;
        const elapsed = Date.now() - t0;
        const budget = got >= 2 ? RESOLVE_QUICK_MS : got === 1 ? RESOLVE_ONE_MS : RESOLVE_EMPTY_MS;
        if (got > 0 && elapsed - firstAt > budget) break;
        if (elapsed > RESOLVE_EMPTY_MS) break;
        await new Promise(function (r) { setTimeout(r, 100); });
      }
    } else {
      await all;
    }
    abandoned = state.filter(function (x) { return x === null; }).length;
    if (abandoned > 0) {
      // Les requetes restantes continuent leur route sans nous bloquer.
      all.catch(function () {});
      log("resolveAll : " + abandoned + " hebergeur(s) abandonne(s) apres " + (Date.now() - t0) + " ms");
    }
    return collect();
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


/*
 * Pack Extracteurs — Endless Sea
 *
 * Portage en JavaScript des 30 extracteurs d'hébergeurs intégrés à
 * l'application (BuiltInExtractors.kt, BuiltInExtraExtractors.kt,
 * BuiltInExtendedHostExtractors.kt).
 *
 * Pourquoi : un hébergeur casse son lecteur une semaine sur deux. Tant que les
 * extracteurs sont compilés dans l'APK, le moindre correctif impose une
 * republication complète. Ici, une ligne corrigée dans ce fichier suffit, et le
 * dépôt la distribue.
 *
 * Ce script déclare `priority: 10` alors que les extracteurs intégrés sont à
 * -10 : SharedExtractorRegistry trie par priorité décroissante, donc ce pack
 * passe toujours en premier et masque la version compilée d'un hébergeur dès
 * qu'il est installé. Si le pack échoue, l'intégré est quand même essayé
 * derrière (la résolution est additive), puis le renifleur en dernier recours.
 *
 * Différence assumée avec la version compilée : le script ne peut pas lire le
 * User-Agent de l'application, donc les liens rendus ne portent que `Referer`.
 * Le lecteur applique alors son propre User-Agent, ce qui convient aux
 * hébergeurs traités ici.
 */

// ---------------------------------------------------------------------------
// Outils communs
// ---------------------------------------------------------------------------

/** Hôte en minuscules, sans `www.`, sans recourir à URL() (absent de QuickJS). */
function hostOf(url) {
  const m = /^(?:[a-z][a-z0-9+.-]*:)?\/\/([^/?#]+)/i.exec(String(url || "").trim());
  if (!m) return "";
  return m[1].replace(/^[^@]*@/, "").replace(/:\d+$/, "").toLowerCase().replace(/^www\./, "");
}

/** Résout une adresse relative contre une base, sans URL(). */
function resolveUrl(base, rel) {
  const clean = String(rel == null ? "" : rel).trim();
  if (!clean) return "";
  if (/^https?:\/\//i.test(clean)) return clean;
  if (clean.startsWith("//")) return "https:" + clean;
  const b = String(base || "");
  const m = /^(https?:)\/\/([^/?#]+)([^?#]*)/i.exec(b);
  if (!m) return clean;
  const origin = m[1] + "//" + m[2];
  if (clean.startsWith("/")) return origin + clean;
  const dir = m[3].replace(/[^/]*$/, "");
  return origin + (dir || "/") + clean;
}

/** GET tolérant : rend {code, finalUrl, headers, body} ou null, ne lève jamais. */
async function fetchPage(url, referer, extraHeaders) {
  const headers = {};
  if (referer) headers["Referer"] = referer;
  if (extraHeaders) for (const k in extraHeaders) headers[k] = extraHeaders[k];
  try {
    const raw = await http.getFull(String(url), JSON.stringify(headers));
    const res = JSON.parse(raw);
    if (!res || typeof res.body !== "string") return null;
    if (!res.finalUrl) res.finalUrl = String(url);
    return res;
  } catch (e) {
    return null;
  }
}

// --- Déballage `eval(function(p,a,c,k,e,d){...})` --------------------------

const PACKER_ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

function decodeRadix(token, radix) {
  let acc = 0;
  for (const ch of token) {
    const digit = PACKER_ALPHABET.indexOf(ch);
    if (digit < 0 || digit >= radix) return -1;
    acc = acc * radix + digit;
  }
  return acc;
}

function unescapeJsString(raw) {
  return raw.replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, "\\");
}

function packerUnpack(payload, radix, count, symtab) {
  if (radix < 2 || radix > 62 || count < 0 || symtab.length === 0) return null;
  return payload.replace(/\b\w+\b/g, (word) => {
    const idx = decodeRadix(word, radix);
    if (idx >= 0 && idx < count && idx < symtab.length && symtab[idx]) return symtab[idx];
    return word;
  });
}

/**
 * Concatène au texte d'origine toutes les charges utiles déballées : le lien
 * se trouve parfois dans le code packé, parfois à côté, et on ne sait pas
 * lequel des deux avant de chercher.
 */
function unpackAll(input) {
  if (!input || input.indexOf("function(p,a,c,k,e") === -1) return input || "";
  const re = /eval\(\s*function\(\s*p\s*,\s*a\s*,\s*c\s*,\s*k\s*,\s*e\s*,\s*[dr]\s*\)\s*\{[\s\S]*?\}\s*\(\s*(['"])((?:\\.|(?!\1).)*)\1\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(['"])((?:\\.|(?!\5).)*)\5\.split\(\s*(['"])\|\7\s*\)/gs;
  let out = input;
  let guard = 0;
  let m;
  while ((m = re.exec(input)) !== null) {
    if (guard++ >= 8) break;
    const payload = unescapeJsString(m[2]);
    const radix = parseInt(m[3], 10);
    const count = parseInt(m[4], 10);
    const symtab = unescapeJsString(m[6]).split("|");
    if (isNaN(radix) || isNaN(count)) continue;
    const unpacked = packerUnpack(payload, radix, count, symtab);
    if (unpacked) out += "\n" + unpacked;
  }
  return out;
}

// --- Pêche générique des liens dans une page -------------------------------

const PLAYER_SOURCE_REGEX = /(?:file|src|source|hls|mp4)\s*[:=]\s*["']((?:https?:)?\/\/[^"'\s<>]+\.(?:m3u8|mp4|webm)[^"'\s<>]*)["']|label\s*[:=]\s*["']([^"']+)["'][^}]{0,120}(?:file|src)\s*[:=]\s*["']((?:https?:)?\/\/[^"'\s<>]+)["']/gi;
const HLS_URL_REGEX = /https?:\/\/[^\s"'<>\\]+\.m3u8(?:\?[^\s"'<>\\]*)?/gi;
const MP4_URL_REGEX = /https?:\/\/[^\s"'<>\\]+\.(?:mp4|webm)(?:\?[^\s"'<>\\]*)?/gi;
const SUBTITLE_REGEX = /https?:\/\/[^\s"'<>\\]+\.(?:vtt|srt|ass)(?:\?[^\s"'<>\\]*)?/gi;

function inferQuality(url, label) {
  const probe = ((label || "") + " " + url).toLowerCase();
  if (probe.includes("2160") || probe.includes("4k")) return "2160p";
  if (probe.includes("1080") || probe.includes("fhd")) return "1080p";
  if (probe.includes("720") || probe.includes("_h.")) return "720p";
  if (probe.includes("480") || probe.includes("_n.")) return "480p";
  if (probe.includes("360") || probe.includes("_l.")) return "360p";
  return null;
}

function streamTypeOf(url) {
  const u = url.toLowerCase();
  if (u.includes(".m3u8") || u.includes("/hls/") || u.includes("master.txt")) return "HLS";
  if (u.includes(".mpd")) return "DASH";
  return "DIRECT_FILE";
}

/**
 * Leurres : plusieurs hebergeurs renvoient une video de DEMONSTRATION quand ils
 * n'ont pas le fichier (constate sur brittanytotalunder.com via Frembed :
 * `test-videos.co.uk/.../Big_Buck_Bunny_...mp4`). Sans ce filtre, l'application
 * affiche un lecteur qui joue 10 secondes de dessin anime a la place du film.
 */
const DECOY_URL = /(test-videos\.co\.uk|sample-videos\.com|big_?buck_?bunny|file-examples\.|w3schools\.com|placeholder\.mp4|inv\.png)/i;

function isLikelyNonMediaAsset(url) {
  const l = url.toLowerCase();
  if (DECOY_URL.test(l)) return true;
  return l.endsWith(".js") || l.endsWith(".css") || l.endsWith(".png") || l.endsWith(".jpg") ||
    l.endsWith(".jpeg") || l.endsWith(".webp") || l.endsWith(".vtt") || l.endsWith(".srt") ||
    l.includes("favicon");
}

function extractSubtitles(content, pageUrl) {
  const subs = [];
  const seen = new Set();
  const matches = String(content).match(SUBTITLE_REGEX) || [];
  for (const raw of matches) {
    const abs = resolveUrl(pageUrl, raw.replace(/\\\//g, "/"));
    if (seen.has(abs)) continue;
    seen.add(abs);
    const l = abs.toLowerCase();
    const format = l.includes(".srt") ? "SRT" : (l.includes(".ass") || l.includes(".ssa")) ? "ASS" : "VTT";
    subs.push({ url: abs, lang: "und", label: "Sous-titres", format: format });
  }
  return subs;
}

/** Pêche les adresses jouables d'une page : sources déclarées, puis HLS, puis MP4. */
function extractMediaLinks(content, pageUrl, serverName, extraHeaders) {
  const expanded = unpackAll(String(content || ""));
  const subtitles = extractSubtitles(expanded, pageUrl);
  const headers = extraHeaders || { Referer: pageUrl };
  const seen = new Set();
  const links = [];

  function addCandidate(rawUrl, qualityHint) {
    if (!rawUrl) return;
    const cleaned = String(rawUrl).replace(/\\\//g, "/").replace(/&amp;/g, "&").trim().replace(/^["'\\]+|["'\\]+$/g, "");
    if (!/^https?:\/\//i.test(cleaned) && !cleaned.startsWith("//")) return;
    const abs = resolveUrl(pageUrl, cleaned);
    if (isLikelyNonMediaAsset(abs)) return;
    if (seen.has(abs)) return;
    seen.add(abs);
    const link = { url: abs, server: serverName, streamType: streamTypeOf(abs), headers: headers };
    const q = inferQuality(abs, qualityHint);
    if (q) link.quality = q;
    if (subtitles.length) link.subtitles = subtitles;
    links.push(link);
  }

  // Deux formes : `file:"<url>"` (groupe 1), ou `label:"720p" … file:"<url>"`
  // (groupes 2 et 3). La version Kotlin intervertissait ces groupes et passait
  // donc le libellé en guise d'adresse : la qualité annoncée par le lecteur
  // était perdue. Corrigé ici.
  PLAYER_SOURCE_REGEX.lastIndex = 0;
  let m;
  while ((m = PLAYER_SOURCE_REGEX.exec(expanded)) !== null) {
    if (m[1] !== undefined) addCandidate(m[1], null);
    else addCandidate(m[3], m[2]);
  }
  for (const u of expanded.match(HLS_URL_REGEX) || []) addCandidate(u);
  for (const u of expanded.match(MP4_URL_REGEX) || []) addCandidate(u);
  return links;
}

/** Cas très majoritaire : charger la page et y pêcher les liens. */
async function genericPage(name, url, referer) {
  let res = await fetchPage(url, referer || url);
  if (!res) return [];
  // Suivre un eventuel renvoi AVANT d'analyser : sinon on epluche la page de
  // renvoi elle-meme, qui ne contient aucun flux.
  res = await followHops(res, referer, [hostOf(url)]);
  const pageUrl = res.finalUrl || url;
  return extractMediaLinks(res.body, pageUrl, name, { Referer: pageUrl });
}


/** Table hôte -> extracteur du pack, pour se renvoyer une adresse a soi-meme. */
const PACK_HOST_MAP = {"1.multiup.us": "MultiUp", "alejandro.com": "Voe", "alions.pro": "Filelions", "allisonargueworker.com": "Voe", "anisrc.com": "AniSrc", "anscdn.net": "AnsEmbed", "ansembed.com": "AnsEmbed", "ansembed.net": "AnsEmbed", "api.gofile.io": "Gofile", "api.moviez.ac": "Moviez", "audinifer.com": "Voe", "awish.pro": "StreamWish", "bembed.net": "VidGuard", "callistanise.com": "Smoothpre", "claireguessthousand.com": "Voe", "d0000d.com": "DoodStream", "d000d.com": "DoodStream", "dai.ly": "Dailymotion", "dailymotion.com": "Dailymotion", "derricknationtop.com": "Voe", "dianaavoidthey.com": "Voe", "dingtezuni.com": "Smoothpre", "dintezuvio.com": "Smoothpre", "dlions.pro": "Filelions", "do7go.com": "DoodStream", "dood.la": "DoodStream", "dood.re": "DoodStream", "dood.sh": "DoodStream", "dood.so": "DoodStream", "dood.to": "DoodStream", "dood.watch": "DoodStream", "dood.wf": "DoodStream", "dood.ws": "DoodStream", "dood.yt": "DoodStream", "doodstream.com": "DoodStream", "dr0pstream.com": "Dropload", "dropload.co": "Dropload", "dropload.io": "Dropload", "ds2play.com": "DoodStream", "ds2video.com": "DoodStream", "dwish.pro": "StreamWish", "earnvids.com": "Smoothpre", "embed4me.com": "Embed4Me", "embedorigin.cc": "EmbedOrigin", "embedorigin.com": "EmbedOrigin", "embedorigin.st": "EmbedOrigin", "embedorigin.to": "EmbedOrigin", "embedwish.com": "StreamWish", "f16px.com": "Filemoon", "filelions.live": "Filelions", "filelions.online": "Filelions", "filelions.site": "Filelions", "filelions.to": "Filelions", "filemoon.in": "Filemoon", "filemoon.nl": "Filemoon", "filemoon.sx": "Filemoon", "filemoon.to": "Filemoon", "frembed.blog": "Frembed", "frembed.cv": "Frembed", "frembed.lol": "Frembed", "frembed.rest": "Frembed", "frembed.top": "Frembed", "frembed.xyz": "Frembed", "fsvid.cc": "FSvid", "fsvid.lol": "FSvid", "fsvid.to": "FSvid", "geo.dailymotion.com": "Dailymotion", "gofile.io": "Gofile", "gxplayer.com": "GXPlayer", "gxplayer.xyz": "GXPlayer", "jamespatterncamera.com": "Voe", "jeremyparticipantanything.com": "Voe", "juliaeachsomeone.com": "Voe", "kerapoxy.cc": "Filemoon", "krakenfiles.com": "Krakenfiles", "lauradaydo.com": "Voe", "lecteur.video": "Lecteur", "lecteurvideo.com": "Lecteur", "lpayer.embed4me.com": "Embed4Me", "lulustream.com": "LuluStream", "luluvdo.com": "LuluStream", "luluvid.com": "LuluStream", "m.vk.com": "VK Video", "mail.ru": "MailRu", "mdfx9dc8n.net": "Mixdrop", "mdy48tn97.com": "Mixdrop", "megankiddifference.com": "Voe", "megaplay.buzz": "MegaPlay", "megaplay.cc": "MegaPlay", "megaplay.live": "MegaPlay", "megaplay.to": "MegaPlay", "minochinos.com": "Smoothpre", "mixdrop.ag": "Mixdrop", "mixdrop.ch": "Mixdrop", "mixdrop.co": "Mixdrop", "mixdrop.ps": "Mixdrop", "mixdrop.sx": "Mixdrop", "mixdrop.to": "Mixdrop", "moonplayer.io": "Filemoon", "movearnpre.com": "Smoothpre", "moviez.ac": "Moviez", "mp4upload.com": "Mp4Upload", "multiup.io": "MultiUp", "multiup.org": "MultiUp", "multiup.us": "MultiUp", "mwish.pro": "StreamWish", "mxdrop.net": "Mixdrop", "mxdrop.to": "Mixdrop", "my.lecteurvideo.com": "Lecteur", "my.mail.ru": "MailRu", "myupload.us": "WatchNow", "myvi.ru": "MyVi", "myvi.top": "MyVi", "myvi.tv": "MyVi", "myvi.xyz": "MyVi", "myvidplay.com": "DoodStream", "odnoklassniki.ru": "OkRu", "ogbnequ.com": "Vidara", "ok.ru": "OkRu", "pink.vido.lol": "Vido", "pixeldrain.com": "Pixeldrain", "premilkyway.com": "Smoothpre", "rutube.ru": "RuTube", "sendvid.com": "SendVid", "shanelocaldog.com": "Voe", "shannoncoldalready.com": "Voe", "sibnet.ru": "Sibnet", "slmaxed.com": "Streamlare", "smoothpre.com": "Smoothpre", "stapadblockuser.xyz": "Streamtape", "streamdav.com": "StreamDav", "streamembed.net": "GXPlayer", "streamembed.to": "GXPlayer", "streamhide.sx": "StreamHide", "streamhide.to": "StreamHide", "streamhub.gg": "Streamhub", "streamhub.ink": "Streamhub", "streamhub.to": "Streamhub", "streamlare.com": "Streamlare", "streamlare.net": "Streamlare", "streamta.pe": "Streamtape", "streamtape.com": "Streamtape", "streamtape.net": "Streamtape", "streamtape.to": "Streamtape", "streamtape.xyz": "Streamtape", "streamvid.net": "Streamvid", "streamvid.tv": "Streamvid", "streamwish.com": "StreamWish", "streamwish.to": "StreamWish", "strwish.com": "StreamWish", "superplayer.ws": "Dropload", "supervideo.cc": "SuperVideo", "supervideo.tv": "SuperVideo", "supervideo.xyz": "SuperVideo", "susanexpectcare.com": "Voe", "teresapoliticallearn.com": "Voe", "upstream.to": "Upstream", "uqload.co": "Uqload", "uqload.com": "Uqload", "uqload.cx": "Uqload", "uqload.io": "Uqload", "uqload.net": "Uqload", "uqload.to": "Uqload", "uqload.vc": "Uqload", "uqload.ws": "Uqload", "vgfplay.com": "VidGuard", "vidara.so": "Vidara", "vidara.to": "Vidara", "vide0.net": "Vido", "video.sibnet.ru": "Sibnet", "videzz.net": "Vidoza", "vidguard.to": "VidGuard", "vidhigh-play.com": "Smoothpre", "vidmoly.me": "Vidmoly", "vidmoly.net": "Vidmoly", "vidmoly.to": "Vidmoly", "vido.lol": "Vido", "vidoza.co": "Vidoza", "vidoza.net": "Vidoza", "vidsonic.net": "Vido", "vidzy.net": "Vidzy", "vidzy.org": "Vidzy", "vidzy.to": "Vidzy", "vk.com": "VK Video", "vk.ru": "VK Video", "vkvideo.ru": "VK Video", "voe-unblock.net": "Voe", "voe.bar": "Voe", "voe.sx": "Voe", "voe.to": "Voe", "vtbe.cc": "Vtbe", "vtbe.net": "Vtbe", "vtbe.to": "Vtbe", "watchnow.space": "WatchNow", "watchnow1.space": "WatchNow", "watchnow2.space": "WatchNow", "watchnow3.space": "WatchNow", "watchnow4.space": "WatchNow", "watchnow5.space": "WatchNow", "watchnow6.space": "WatchNow", "watchnow7.space": "WatchNow", "watchnow8.space": "WatchNow", "watchnow9.space": "WatchNow", "wishfast.top": "StreamWish", "yourupload.com": "YourUpload"};

function single(url, name, type, quality, headers) {
  const link = { url: url, server: name, streamType: type || streamTypeOf(url), headers: headers || {} };
  if (quality) link.quality = quality;
  return [link];
}

// ---------------------------------------------------------------------------
// Extracteurs à logique propre
// ---------------------------------------------------------------------------

async function doodStream(url, referer) {
  const res = await fetchPage(url, referer || url);
  if (!res) return [];
  const finalPage = res.finalUrl || url;
  const host = hostOf(finalPage);
  if (!host) return [];
  const origin = "https://" + host;

  const passMatch = /['"](\/pass_md5\/[^'"]+)['"]/.exec(res.body);
  if (!passMatch) return extractMediaLinks(res.body, finalPage, "DoodStream", { Referer: finalPage });
  const passPath = passMatch[1];
  const tokenMatch = /\btoken=([A-Za-z0-9_-]+)/.exec(res.body);
  const token = tokenMatch ? tokenMatch[1] : passPath.substring(passPath.lastIndexOf("/") + 1);

  const md5Res = await fetchPage(origin + passPath, finalPage);
  if (!md5Res) return [];
  const prefix = md5Res.body.trim();
  if (!prefix.startsWith("http")) return [];

  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let pad = "";
  for (let i = 0; i < 10; i++) pad += chars[Math.floor(Math.random() * chars.length)];
  const direct = prefix + pad + "?token=" + token + "&expiry=" + Date.now();
  return single(direct, "DoodStream", "DIRECT_FILE", null, { Referer: origin });
}

async function voe(url, referer) {
  let res = await fetchPage(url, referer);
  if (!res) return [];
  // Un seul saut ne suffisait plus : VOE en enchaine parfois deux.
  res = await followHops(res, referer, [hostOf(url)]);
  const pageUrl = res.finalUrl || url;

  // Format actuel : la configuration du lecteur est brouillee dans un
  // <script type="application/json">. Sans la lire, la peche generique
  // ramassait la video de demonstration du lecteur (Big Buck Bunny) et
  // l'application lancait ce dessin anime a la place de l'episode demande.
  // Un mauvais lien est pire qu'une absence de lien : l'utilisateur croit
  // que le site est en panne, alors que c'est nous qui nous sommes trompes.
  const payload = voePayload(res.body);
  if (payload) {
    const direct = payload.source || payload.direct_access_url || payload.file;
    if (typeof direct === "string" && direct.startsWith("http")) {
      return single(direct, "Voe", direct.includes(".m3u8") ? "HLS" : "DIRECT_FILE", null, { Referer: pageUrl });
    }
  }

  const b64 = /['"]hls['"]\s*:\s*['"]([A-Za-z0-9+/=]{24,})['"]/.exec(res.body);
  if (b64) {
    let decoded = "";
    try { decoded = atob(b64[1]); } catch (e) { decoded = ""; }
    if (decoded.startsWith("http")) {
      return single(decoded, "Voe", decoded.includes(".m3u8") ? "HLS" : "DIRECT_FILE", null, { Referer: pageUrl });
    }
  }
  // Repli : on ecarte explicitement la video de demonstration du lecteur.
  return extractMediaLinks(res.body, pageUrl, "Voe", { Referer: pageUrl })
    .filter((l) => l && l.url && l.url.indexOf("test-videos.co.uk") === -1);
}

/** rot13, utilise par le brouillage de VOE. */
function rot13(text) {
  return String(text).replace(/[a-zA-Z]/g, function (c) {
    const base = c <= "Z" ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });
}

/**
 * Deballe la configuration du lecteur VOE :
 * rot13 -> retrait de motifs de bourrage -> base64 -> decalage de -3 ->
 * inversion -> base64 -> JSON. Rend null si un maillon casse, pour que
 * l'appelant retombe sur ses autres pistes au lieu de lever.
 */
function voePayload(html) {
  try {
    const m = /<script[^>]*type="application\/json"[^>]*>\s*(\[[\s\S]*?\])\s*<\/script>/.exec(html);
    if (!m) return null;
    const arr = JSON.parse(m[1]);
    if (!arr || !arr.length) return null;
    let t = rot13(arr[0]);
    const padding = ["@$", "^^", "~@", "%?", "*~", "!!", "#&"];
    for (let i = 0; i < padding.length; i++) t = t.split(padding[i]).join("");
    t = atob(t);
    let shifted = "";
    for (let i = 0; i < t.length; i++) shifted += String.fromCharCode(t.charCodeAt(i) - 3);
    t = atob(shifted.split("").reverse().join(""));
    return JSON.parse(t);
  } catch (e) {
    return null;
  }
}

/**
 * Beaucoup d'hebergeurs ne servent plus leur lecteur sur une adresse stable :
 * ils rendent quelques centaines d'octets de JavaScript qui renvoient vers un
 * domaine jetable, renouvele toutes les quelques semaines. Suivre ce renvoi
 * ici evite de republier le pack a chaque changement de domaine.
 *
 * Plafonds : la page doit etre courte (une vraie page de lecteur fait des
 * dizaines de kilo-octets, une page de renvoi moins de deux mille), au plus
 * trois sauts, et jamais deux fois le meme hote — deux domaines qui se
 * renvoient l'un a l'autre boucleraient sinon a l'infini.
 */
const JS_HOP_REGEX = /window\.location\.href\s*=\s*['"](https?:\/\/[^'"]+)['"]/;

async function followHops(res, referer, seen) {
  const visited = seen || [];
  let current = res;
  for (let i = 0; i < 3; i++) {
    if (!current || current.body.length >= 2000) return current;
    const hop = JS_HOP_REGEX.exec(current.body);
    if (!hop) return current;
    const nextHost = hostOf(hop[1]);
    if (!nextHost || visited.indexOf(nextHost) !== -1) return current;
    visited.push(nextHost);
    const got = await fetchPage(hop[1], current.finalUrl || referer);
    if (!got) return current;
    current = got;
  }
  return current;
}

/**
 * Famille XFileSharing a lecteur jwplayer : le flux est dans un
 * `sources: [{ file: '...' }]`, parfois derriere un bloc packer.
 * Utilise notamment par Anime-Sama.
 */
async function ansEmbed(url, referer) {
  let res = await fetchPage(url, referer || url);
  if (!res) return [];
  res = await followHops(res, referer, [hostOf(url)]);
  const pageUrl = res.finalUrl || url;
  return extractMediaLinks(res.body, pageUrl, "AnsEmbed", { Referer: pageUrl });
}

async function filemoon(url, referer) {
  const res = await fetchPage(url, referer || url);
  if (!res) return [];
  const pageUrl = res.finalUrl || url;
  let body = res.body;
  const iframeSrc = dom(body, pageUrl).attr("iframe[src]", "src");
  if (iframeSrc && iframeSrc !== pageUrl) {
    const nested = await fetchPage(iframeSrc, pageUrl);
    if (nested) body = body + "\n" + nested.body;
  }
  return extractMediaLinks(body, pageUrl, "Filemoon", { Referer: pageUrl });
}

/** Streamtape cache l'adresse dans une concaténation JS à évaluer à la main. */
function evaluateStringConcat(expr) {
  const re = /(?:\(\s*['"]([^'"]*)['"]\s*\)|['"]([^'"]*)['"])(?:\s*\.substring\(\s*(\d+)\s*\))?/g;
  let out = "";
  let found = false;
  let m;
  while ((m = re.exec(expr)) !== null) {
    const str = m[1] !== undefined ? m[1] : m[2];
    if (str === undefined) continue;
    found = true;
    const sub = m[3] !== undefined ? parseInt(m[3], 10) : null;
    out += (sub !== null && sub >= 0 && sub <= str.length) ? str.substring(sub) : str;
  }
  if (!found || !out.trim()) return null;
  return out;
}

async function streamtape(url, referer) {
  const res = await fetchPage(url, referer || url);
  if (!res) return [];
  const expr = /getElementById\(['"](?:no)?robotlink['"]\)\.innerHTML\s*=\s*([^;\n]+)/.exec(res.body);
  if (!expr) return [];
  const assembled = evaluateStringConcat(expr[1]);
  if (!assembled) return [];
  let clean;
  if (assembled.startsWith("//")) clean = "https:" + assembled;
  else if (assembled.startsWith("http")) clean = assembled;
  else clean = "https://" + assembled.replace(/^\/+/, "");
  const finalLink = clean.includes("&stream=1") ? clean : clean + "&stream=1";
  return single(finalLink, "Streamtape", "DIRECT_FILE", null, { Referer: res.finalUrl || url });
}

async function sibnet(url, referer) {
  const res = await fetchPage(url, referer || url);
  if (!res) return [];
  const pageUrl = res.finalUrl || url;
  const src = /player\.src\(\s*\[\s*\{\s*src\s*:\s*['"]([^'"]+)['"]/.exec(res.body);
  if (!src) return [];
  const abs = resolveUrl(pageUrl, src[1]);
  return single(abs, "Sibnet", abs.includes(".m3u8") ? "HLS" : "DIRECT_FILE", null, { Referer: pageUrl });
}

async function sendVid(url, referer) {
  const res = await fetchPage(url, referer);
  if (!res) return [];
  const pageUrl = res.finalUrl || url;
  let src = dom(res.body, pageUrl).attr("source#video_source[src], video source[src]", "src");
  if (!src) {
    const m = /video_source\s*=\s*['"]([^'"]+)['"]/.exec(res.body);
    src = m ? m[1] : "";
  }
  if (!src) return [];
  const abs = resolveUrl(pageUrl, src);
  return single(abs, "SendVid", abs.includes(".m3u8") ? "HLS" : "DIRECT_FILE", null, { Referer: pageUrl });
}

const VIDMOLY_HOSTS = ["vidmoly.biz", "vidmoly.to", "vidmoly.net", "vidmoly.me", "vidmoly.sx", "vidmoly.cc", "vidmoly.ru", "moly.to"];

async function vidmoly(url, referer) {
  const normalized = url.replace("/w/", "/embed-");
  const parse = async function (target) {
    const res = await fetchPage(target, referer || "https://vidmoly.biz/");
    if (!res || !res.body || res.body.length < 300) return [];
    const pageUrl = res.finalUrl || target;
    return extractMediaLinks(res.body, pageUrl, "Vidmoly", { Referer: pageUrl });
  };
  const direct = await parse(normalized);
  if (direct.length) return direct;

  // Meme constat que pour Uqload : `vidmoly.to` ne repond plus depuis toutes
  // les connexions (000 le 30/12) alors que `vidmoly.biz` rend le HLS. Le code
  // est commun a tous les domaines, on les essaie donc a la suite.
  const m = /embed-([A-Za-z0-9]+)\.html/i.exec(normalized) || /\/([A-Za-z0-9]{8,})\/?$/.exec(normalized);
  if (!m) return [];
  const code = m[1];
  for (const host of VIDMOLY_HOSTS) {
    if (hostOf(normalized) === host) continue;
    const out = await parse("https://" + host + "/embed-" + code + ".html");
    if (out.length) return out;
  }
  return [];
}

async function okRu(url, referer) {
  const res = await fetchPage(url, referer || "https://ok.ru/");
  if (!res) return [];
  let dataOptions = dom(res.body, res.finalUrl || url).attr("[data-options]", "data-options");
  if (!dataOptions) return [];
  // Certains rendus servent l'attribut avec les guillemets encore échappés.
  dataOptions = String(dataOptions).replace(/&quot;/g, '"').replace(/&#34;/g, '"').replace(/&amp;/g, "&");
  // `flashvars.metadata` était une **chaîne** JSON à parser ; Ok.ru y met
  // désormais un **objet** déjà désérialisé. `JSON.parse(objet)` levait, et
  // l'extracteur rendait [] sur toutes les pages — mesuré sur rarefilmm
  // (lecteur OkRu vu, page 200, zéro flux). On accepte les deux formes.
  let meta;
  try {
    const root = JSON.parse(dataOptions);
    meta = root.flashvars && root.flashvars.metadata;
    if (typeof meta === "string") meta = JSON.parse(meta);
    if (!meta || typeof meta !== "object") {
      meta = root.hlsManifestUrl || root.videos ? root : (root.flashvars || null);
    }
  } catch (e) {
    return [];
  }
  if (!meta || typeof meta !== "object") return [];
  const headers = { Referer: "https://ok.ru/" };
  const links = [];
  if (meta.hlsManifestUrl) {
    links.push({ url: meta.hlsManifestUrl, server: "OkRu", streamType: "HLS", headers: headers });
  }
  const names = { full: "1080p", "1080": "1080p", hd: "720p", "720": "720p", sd: "480p", "480": "480p", low: "360p", "360": "360p" };
  for (const v of meta.videos || []) {
    if (!v || !v.url) continue;
    const link = { url: v.url, server: "OkRu", streamType: "DIRECT_FILE", headers: headers };
    const q = names[String(v.name || "").toLowerCase()];
    if (q) link.quality = q;
    links.push(link);
  }
  return links;
}

/** MultiUp n'héberge rien : il renvoie vers d'autres hébergeurs, qu'on rappelle. */
async function multiUp(url, referer) {
  const res = await fetchPage(url, referer);
  if (!res) return [];
  const pageUrl = res.finalUrl || url;
  const direct = extractMediaLinks(res.body, pageUrl, "MultiUp", { Referer: pageUrl });
  if (direct.length) return direct;

  const doc = dom(res.body, pageUrl);
  const mirrors = [];
  for (const el of doc.select("iframe[src], button[link], a[href]")) {
    const attrs = el.attrs || {};
    const cand = (attrs.link && attrs.link.startsWith("http") ? attrs.link : null) ||
      (el.src && el.src.startsWith("http") ? el.src : null) ||
      (el.href && el.href.startsWith("http") ? el.href : null);
    if (!cand) continue;
    const h = hostOf(cand);
    if (h.indexOf("multiup.") !== -1) continue;
    if (mirrors.indexOf(cand) === -1) mirrors.push(cand);
    if (mirrors.length >= 4) break;
  }
  for (const mirror of mirrors) {
    let resolved = [];
    try {
      resolved = JSON.parse(await extractors.resolve(mirror, pageUrl)) || [];
    } catch (e) {
      resolved = [];
    }
    if (resolved.length) return resolved;
  }
  return [];
}

async function mixdrop(url, referer) {
  const embedUrl = url.replace("/f/", "/e/");
  const res = await fetchPage(embedUrl, referer || embedUrl);
  if (!res) return [];
  const unpacked = unpackAll(res.body);
  const pageUrl = res.finalUrl || embedUrl;
  const wurl = /(?:MDCore\.)?wurl\s*=\s*['"]((?:https?:)?\/\/[^'"]+)['"]/.exec(unpacked);
  if (wurl) {
    return single(resolveUrl(embedUrl, wurl[1]), "Mixdrop", "DIRECT_FILE", null, { Referer: pageUrl });
  }
  return extractMediaLinks(unpacked, pageUrl, "Mixdrop", { Referer: pageUrl });
}

async function mp4Upload(url, referer) {
  const res = await fetchPage(url, referer || "https://www.mp4upload.com/");
  if (!res) return [];
  const unpacked = unpackAll(res.body);
  const headers = { Referer: "https://www.mp4upload.com/" };
  const m = /player\.src\(\s*['"](https?:\/\/[^'"]+\.mp4[^'"]*)['"]|src\s*:\s*['"](https?:\/\/[^'"]+\.mp4[^'"]*)['"]/.exec(unpacked);
  const direct = m ? (m[1] || m[2]) : null;
  if (direct) return single(resolveUrl(url, direct), "Mp4Upload", "DIRECT_FILE", null, headers);
  return extractMediaLinks(unpacked, res.finalUrl || url, "Mp4Upload", headers);
}

async function yourUpload(url, referer) {
  const res = await fetchPage(url, referer || "https://www.yourupload.com/");
  if (!res) return [];
  const pageUrl = res.finalUrl || url;
  const headers = { Referer: pageUrl };
  const m = /file\s*:\s*['"]([^'"]+)['"]/.exec(res.body);
  if (m && m[1].indexOf("novideo") === -1) {
    return single(resolveUrl(pageUrl, m[1]), "YourUpload", "DIRECT_FILE", null, headers);
  }
  return extractMediaLinks(res.body, pageUrl, "YourUpload", headers);
}

async function pixeldrain(url) {
  const m = /pixeldrain\.com\/(?:u|l)\/([A-Za-z0-9]+)/.exec(url);
  if (!m) return [];
  return single("https://pixeldrain.com/api/file/" + m[1] + "?download", "Pixeldrain", "DIRECT_FILE", null, { Referer: "https://pixeldrain.com/" });
}

async function vkVideo(url, referer) {
  const res = await fetchPage(url, referer || "https://vk.com/");
  if (!res) return [];
  const body = res.body.replace(/\\\//g, "/");
  const headers = { Referer: "https://vk.com/" };
  const links = [];
  const hls = /"hls"\s*:\s*"(https?:\/\/[^"]+\.m3u8[^"]*)"/.exec(body);
  if (hls) links.push({ url: hls[1], server: "VK Video", streamType: "HLS", headers: headers });
  const ordered = [["url1080", "1080p"], ["url720", "720p"], ["url480", "480p"], ["url360", "360p"]];
  for (const pair of ordered) {
    const m = new RegExp('"' + pair[0] + '"\\s*:\\s*"(https?://[^"]+)"').exec(body);
    if (!m) continue;
    links.push({ url: m[1], server: "VK Video", streamType: "DIRECT_FILE", quality: pair[1], headers: headers });
  }
  if (!links.length) return extractMediaLinks(body, res.finalUrl || url, "VK Video", headers);
  return links;
}

async function dailymotion(url) {
  const m = /(?:dailymotion\.com\/(?:embed\/)?video\/|dai\.ly\/)([A-Za-z0-9]+)/.exec(url);
  if (!m) return [];
  const res = await fetchPage("https://www.dailymotion.com/player/metadata/video/" + m[1], "https://www.dailymotion.com/");
  if (!res) return [];
  let auto;
  try {
    auto = JSON.parse(res.body).qualities.auto;
  } catch (e) {
    return [];
  }
  if (!Array.isArray(auto)) return [];
  const headers = { Referer: "https://www.dailymotion.com/" };
  return auto
    .filter((o) => o && typeof o.url === "string" && o.url.startsWith("http"))
    .map((o) => ({ url: o.url, server: "Dailymotion", streamType: o.url.includes(".m3u8") ? "HLS" : "DIRECT_FILE", headers: headers }));
}

async function myVi(url, referer) {
  const res = await fetchPage(url, referer || url);
  if (!res) return [];
  const pageUrl = res.finalUrl || url;
  const headers = { Referer: pageUrl };
  const m = /PlayerLoader\.Create\([^)]*?[?&]v=([^&'"\\]+)/.exec(res.body);
  if (m) {
    let decoded = decodeUrl(m[1]);
    const cut = decoded.indexOf("\\u0026");
    if (cut !== -1) decoded = decoded.substring(0, cut);
    const abs = resolveUrl(pageUrl, decoded);
    return single(abs, "MyVi", abs.includes(".m3u8") ? "HLS" : "DIRECT_FILE", null, headers);
  }
  return extractMediaLinks(res.body, pageUrl, "MyVi", headers);
}

async function mailRu(url, referer) {
  const res = await fetchPage(url, referer || "https://my.mail.ru/");
  if (!res) return [];
  const pageUrl = res.finalUrl || url;
  const m = /"metadataUrl"\s*:\s*"([^"]+)"/.exec(res.body);
  if (!m) return extractMediaLinks(res.body, pageUrl, "MailRu", { Referer: pageUrl });
  const absMeta = resolveUrl(pageUrl, m[1].replace(/\\\//g, "/"));
  const metaRes = await fetchPage(absMeta, pageUrl);
  if (!metaRes) return [];
  let videos;
  try {
    videos = JSON.parse(metaRes.body).videos;
  } catch (e) {
    return [];
  }
  if (!Array.isArray(videos)) return [];
  const headers = { Referer: "https://my.mail.ru/" };
  return videos
    .filter((v) => v && typeof v.url === "string")
    .map((v) => {
      const link = { url: resolveUrl(absMeta, v.url), server: "MailRu", streamType: "DIRECT_FILE", headers: headers };
      if (v.key) link.quality = String(v.key);
      return link;
    });
}

async function ruTube(url) {
  const m = /rutube\.ru\/(?:play\/embed|video)\/([A-Za-z0-9_-]+)/.exec(url);
  if (!m) return [];
  const res = await fetchPage("https://rutube.ru/api/play/options/" + m[1] + "/?format=json", "https://rutube.ru/");
  if (!res) return [];
  let m3u8;
  try {
    m3u8 = JSON.parse(res.body).video_balancer.m3u8;
  } catch (e) {
    return [];
  }
  if (!m3u8 || !m3u8.startsWith("http")) return [];
  return single(m3u8, "RuTube", "HLS", null, { Referer: "https://rutube.ru/" });
}


/** API Streamlare/Slmaxed : la page seule ne contient plus toujours les sources. */
async function streamlare(url, referer) {
  const id = /\/e\/([^/?#]+)/.exec(url);
  if (id) {
    const origin = (/^(https?:\/\/[^/]+)/.exec(url) || [null, "https://streamlare.com"])[1];
    try {
      const raw = await http.post(origin + "/api/video/stream/get", JSON.stringify({ id: id[1] }), JSON.stringify({
        "Content-Type": "application/json", "Referer": url
      }));
      const data = JSON.parse(raw);
      const links = [];
      const result = data && data.result;
      if (result) for (const key in result) {
        const item = result[key] || {};
        if (!item.file || !/^https?:\/\//i.test(item.file)) continue;
        const link = { url: item.file, server: "Streamlare", streamType: /hls/i.test(item.type || "") || item.file.includes(".m3u8") ? "HLS" : "DIRECT_FILE", headers: { Referer: url } };
        const q = inferQuality(item.file, item.label);
        if (q) link.quality = q;
        links.push(link);
      }
      if (links.length) return links;
    } catch (e) {}
  }
  return genericPage("Streamlare", url, referer);
}

/** API publique Gofile avec jeton de compte temporaire et cookie requis par le CDN. */
async function gofile(url) {
  const id = /\/(?:d\/|\?c=)([\w-]+)/.exec(url);
  if (!id) return [];
  try {
    const account = JSON.parse(await http.post("https://api.gofile.io/accounts", "", "{}"));
    const token = account && account.data && account.data.token;
    if (!token) return [];
    const cfg = await fetchPage("https://gofile.io/dist/js/config.js", "https://gofile.io/");
    const wt = cfg && /appdata\.wt\s*=\s*["']([^"']+)/.exec(cfg.body);
    if (!wt) return [];
    const api = await fetchPage("https://api.gofile.io/contents/" + id[1] + "?contentFilter=&page=1&pageSize=1000&sortField=name&sortDirection=1", "https://gofile.io/", {
      "Authorization": "Bearer " + token, "X-Website-Token": wt[1]
    });
    if (!api) return [];
    const root = JSON.parse(api.body);
    const children = root && root.data && root.data.children;
    const links = [];
    if (children) for (const key in children) {
      const file = children[key] || {};
      if (file.type !== "file" || !/^https?:\/\//i.test(file.link || "")) continue;
      links.push({ url: file.link, server: "Gofile", streamType: streamTypeOf(file.link), quality: inferQuality(file.link, file.name) || undefined, headers: { Cookie: "accountToken=" + token } });
    }
    return links;
  } catch (e) { return []; }
}

async function krakenfiles(url, referer) {
  const id = /\/(?:view|embed-video)\/([\w-]+)/.exec(url);
  const target = id ? "https://krakenfiles.com/embed-video/" + id[1] : url;
  return genericPage("Krakenfiles", target, referer || "https://krakenfiles.com/");
}


/**
 * EmbedOrigin (embedorigin.cc et ses miroirs) — l'adresse du m3u8 n'existe
 * qu'apres DEUX appels :
 *   a) POST /app/v1/play/<code>/beat {…, view} ouvre la porte publicitaire ;
 *   b) GET  /e/<code>?ad=<jeton>&k=<h(jeton)> rend <script id="so-play">JSON,
 *      dont `data.hls` porte le vrai flux.
 * `h()` est FOURNIE PAR LA PAGE dans `data.f` (constantes tirees au hasard a
 * chaque chargement : un portage code en dur donnait 1hj4z87 au lieu de
 * 1mwbydv, et la signature etait refusee). On rejoue donc la fonction de la
 * page. Constate le 30/12 sur movix (/e/m80990r9qgfh) : master.m3u8 rendu,
 * 200 application/vnd.apple.mpegurl, pistes audio anglaise ET francaise.
 */
async function embedOrigin(url, referer) {
  const res = await fetchPage(url, referer || url);
  if (!res) return [];
  const pageUrl = res.finalUrl || url;
  const host = hostOf(pageUrl);
  if (!host) return [];
  const origin = "https://" + host;

  const cfgMatch = /\{"data":\{[\s\S]{40,200000}?\}\}(?=<\/script>)/.exec(res.body);
  const codeMatch = /\/e\/([A-Za-z0-9]+)/.exec(pageUrl);
  if (!cfgMatch || !codeMatch) {
    return extractMediaLinks(res.body, pageUrl, "EmbedOrigin", { Referer: pageUrl });
  }
  const code = codeMatch[1];
  let cfg;
  try { cfg = JSON.parse(cfgMatch[0]).data; } catch (e) { return []; }
  if (!cfg) return [];

  // h(jeton) — la fonction vient de la page ; si elle refuse de s'evaluer on
  // continue sans signature (le second appel rend alors la page sans flux).
  let k = "";
  const token = cfg.ad || cfg.rn || cfg.fb || "";
  if (token && typeof cfg.f === "string" && cfg.f.length > 20) {
    try {
      const fn = new Function("t", cfg.f);
      k = String(fn(token));
    } catch (e) { k = ""; }
  }

  // a) le « beat » publicitaire, sans quoi le second appel reste vide
  if (cfg.view) {
    const body = JSON.stringify({
      session: Math.random().toString(36).slice(2) + Date.now().toString(36),
      watched_sec: 0, adblock: false, ref: "", pos: 0, len: 0, view: cfg.view,
    });
    try {
      if (http && typeof http.post === "function") {
        await http.post(origin + "/app/v1/play/" + code + "/beat", body,
          JSON.stringify({ "User-Agent": ES.UA, "Content-Type": "application/json",
            Referer: pageUrl, Origin: origin }));
      }
    } catch (e) {}
  }

  // b) le second appel signe
  const query = [];
  if (cfg.ad) query.push("ad=" + encodeURIComponent(cfg.ad));
  else if (cfg.rn) query.push("rn=" + encodeURIComponent(cfg.rn));
  else if (cfg.fb) query.push("fb=" + encodeURIComponent(cfg.fb));
  if (k) query.push("k=" + k);
  const second = await fetchPage(origin + "/e/" + code + (query.length ? "?" + query.join("&") : ""), pageUrl);
  if (!second) return [];
  const so = /id="so-play"[^>]*>([\s\S]*?)<\/script>/i.exec(second.body);
  if (!so) return extractMediaLinks(second.body, pageUrl, "EmbedOrigin", { Referer: pageUrl });
  let data = {};
  try { data = (JSON.parse(so[1]) || {}).data || {}; } catch (e) { data = {}; }
  const out = [];
  const seen = {};
  const push = function (cand, label) {
    if (!cand || !/^https?:\/\//i.test(cand) || seen[cand]) return;
    seen[cand] = true;
    out.push({ url: cand, server: "EmbedOrigin", streamType: streamTypeOf(cand),
      quality: label || inferQuality(cand, "") || undefined, headers: { Referer: pageUrl } });
  };
  if (data.hls) push(data.hls, "");
  for (const q of (Array.isArray(data.qualities) ? data.qualities : [])) {
    push(q && (q.file || q.url || q.src), (q && q.label) || "");
  }
  if (data.mp4) push(data.mp4, "");
  if (out.length) return out;
  return extractMediaLinks(second.body, pageUrl, "EmbedOrigin", { Referer: pageUrl });
}


/**
 * Vidara (vidara.to / vidara.so et miroirs, ex. ogbnequ.com) — la page publie
 * `var MIRROR = '<miroir>/e/<code>'`, puis `POST <miroir>/api/stream`
 * {filecode, device, codecs} rend `streaming_url` + ses sous-titres.
 * Constate le 30/12 depuis movix (/e/ucaCg4TnpaPWu -> ogbnequ.com) :
 * master.m3u8 avec token, sous-titres francais « FORCED » et « FULL ».
 */
async function vidara(url, referer) {
  const res = await fetchPage(url, referer || url);
  if (!res) return [];
  const pageUrl = res.finalUrl || url;
  const codeMatch = /\/e\/([A-Za-z0-9]+)/.exec(pageUrl);
  const mirrorMatch = /var\s+MIRROR\s*=\s*['"]([^'"]+)['"]/.exec(res.body);
  if (!codeMatch) return extractMediaLinks(res.body, pageUrl, "Vidara", { Referer: pageUrl });
  const code = codeMatch[1];
  const mirror = mirrorMatch ? mirrorMatch[1] : "";
  const baseMatch = /^https?:\/\/[^/]+/i.exec(mirror);
  const base = baseMatch ? baseMatch[0] : "https://" + hostOf(pageUrl);
  const embed = mirror || base + "/e/" + code;
  try {
    if (!http || typeof http.post !== "function") return [];
    const raw = await http.post(base + "/api/stream",
      JSON.stringify({ filecode: code, device: "web", codecs: ["av1"] }),
      JSON.stringify({ "User-Agent": ES.UA, "Content-Type": "application/json",
        Referer: embed, Origin: base }));
    const data = JSON.parse(raw);
    const stream = data && (data.streaming_url || data.stream_url || data.url);
    if (!stream || !/^https?:\/\//i.test(stream)) return [];
    const subs = [];
    for (const sub of (Array.isArray(data.subtitles) ? data.subtitles : [])) {
      const file = sub && (sub.file_path || sub.url || sub.file);
      if (!file || !/^https?:\/\//i.test(file)) continue;
      const label = String(sub.language || sub.label || "").trim();
      subs.push({ url: file, lang: langCode(label), label: label || "Sous-titres",
        format: /\.srt($|\?)/i.test(file) ? "SRT" : "VTT" });
    }
    const link = { url: stream, server: "Vidara", streamType: "HLS",
      headers: { Referer: embed } };
    if (subs.length) link.subtitles = subs;
    return [link];
  } catch (e) { return []; }
}

/** « French (FORCED) » -> « fr » ; inconnu -> « und ». */
function langCode(label) {
  const s = String(label || "").toLowerCase();
  if (s.indexOf("fr") === 0 || s.indexOf("fran") === 0 || s.indexOf("vostfr") >= 0) return "fr";
  if (s.indexOf("en") === 0 || s.indexOf("angl") >= 0) return "en";
  if (s.indexOf("es") === 0 || s.indexOf("esp") >= 0) return "es";
  return "und";
}


/**
 * Frembed (frembed.blog et ses domaines) — page d'embed sans lecteur : tout
 * passe par son API, qui exige le Referer de son propre domaine actif.
 *   /embed/movie/<tmdb>            -> GET /api/films?id=<tmdb>&idType=tmdb
 *   /embed/serie/<tmdb>?sa&epi     -> GET /api/series?id=…&sa=…&epi=…
 * La reponse porte link1..link8 (+ variantes vostfr/vo). Chaque `linkN` n'est
 * PAS une adresse : c'est /api/stream?…&server=linkN, qui REDIRIGE vers
 * l'hebergeur reel — on suit la redirection, puis on renvoie l'adresse finale
 * a l'extracteur du pack qui connait cet hebergeur.
 * Constaté le 30/12 : c'est ce qui manquait a HDSS (frvideosrc -> frembed).
 */
async function frembed(url, referer) {
  const m = /\/embed\/(movie|serie)\/(\d+)/.exec(url);
  if (!m) return [];
  const kind = m[1];
  const id = m[2];
  const baseMatch = /^https?:\/\/[^/]+/i.exec(url);
  const base = baseMatch ? baseMatch[0] : "https://frembed.blog";
  // L'API refuse tout ce qui n'a pas le Referer de la page de lecture :
  //   GET /api/films?id=603  sans Referer -> 403 {"error":"Access denied - Direct access restricted"}
  //   avec Referer: https://frembed.blog/films?id=603 -> 200 et les liens des lecteurs.
  const pageReferer = base + (kind === "serie" ? "/series?id=" + id : "/films?id=" + id);

  let q = "";
  if (kind === "serie") {
    const sa = (/[?&]sa=(\d+)/.exec(url) || [])[1] || "1";
    const epi = (/[?&]epi=(\d+)/.exec(url) || [])[1] || "1";
    q = "/api/series?id=" + id + "&sa=" + sa + "&epi=" + epi + "&idType=tmdb";
  } else {
    q = "/api/films?id=" + id + "&idType=tmdb";
  }

  const page = await fetchPage(base + q, pageReferer);
  if (!page || page.code >= 400) return [];
  let meta;
  try { meta = JSON.parse(page.body); } catch (e) { return []; }
  if (!meta || meta.error) return [];

  const fields = [];
  for (let i = 1; i <= 8; i++) {
    fields.push("link" + i, "link" + i + "vostfr", "link" + i + "vo");
  }
  // `links` donne les mêmes entrées avec leur langue (vf / vostfr / vo) : on
  // prend les deux sources, les champs linkN restant pour les vieilles fiches.
  const rels = [];
  for (const field of fields) if (meta[field]) rels.push(String(meta[field]));
  if (Array.isArray(meta.links)) {
    for (const it of meta.links.slice(0, 24)) {
      if (it && typeof it.url === "string" && it.url) rels.push(it.url);
    }
  }
  const out = [];
  const seen = {};
  const cibles = [];
  for (const rel of rels) {
    if (typeof rel !== "string" || !rel) continue;
    const target = resolveUrl(base, String(rel));
    if (!target || cibles.indexOf(target) >= 0) continue;
    cibles.push(target);
    if (cibles.length >= 10) break;
  }
  // §vitesse : ces relais etaient suivis L'UN APRES L'AUTRE — un relais = une
  // redirection (~0,9 s) puis l'hebergeur (~0,5 s). Quatre serveurs = 4,5 s,
  // et c'est ce temps qu'on voyait sur les fiches HDSS / Frembed. Par paquets
  // de quatre, et on s'arrete des qu'on a de quoi lire.
  for (let debut = 0; debut < cibles.length; debut += 4) {
    const lot = cibles.slice(debut, debut + 4);
    const resultats = await Promise.all(lot.map(async function (target) {
      const hop = await fetchPage(target, pageReferer);
      if (!hop) return [];
      const finalUrl = String(hop.finalUrl || "");
      if (!/^https?:\/\//i.test(finalUrl)) return [];
      if (hostOf(finalUrl).indexOf("frembed") >= 0) return []; // pas de redirection
      return await resolveByHost(finalUrl, pageReferer, 1);
    }));
    for (const nested of resultats) {
      for (const link of nested || []) {
        if (!link || !link.url || seen[link.url]) continue;
        seen[link.url] = true;
        out.push(link);
      }
    }
    if (out.length >= 4) break;
  }
  return out;
}

/**
 * Renvoie une adresse a l'extracteur du pack qui connait son hote — indispensable
 * a Frembed (et a tout site qui sert ses lecteurs par un relais). Profondeur
 * limitee a 2 pour ne pas boucler.
 */
async function resolveByHost(url, referer, depth) {
  if ((depth || 0) > 2) return [];
  const host = hostOf(url);
  if (!host) return [];
  let name = PACK_HOST_MAP[host];
  if (!name) {
    for (const h in PACK_HOST_MAP) {
      if (host === h || host.endsWith("." + h)) { name = PACK_HOST_MAP[h]; break; }
    }
  }
  if (!name) return genericPage(host, url, referer);
  const handler = HANDLERS[name];
  try {
    return handler ? await handler(url, referer) : await genericPage(name, url, referer);
  } catch (e) {
    return [];
  }
}


/**
 * Uqload — les domaines de cet hebergeur ne sont pas interchangeables depuis
 * toutes les connexions : `uqload.to` est injoignable depuis l'Europe de l'Ouest
 * alors que `uqload.net` repond (verifie le 30/12 : 000 contre 200). Le meme
 * code fonctionne sur tous. On essaie donc le domaine fourni, puis les autres.
 */
const UQLOAD_HOSTS = ["uqload.net", "uqload.cx", "uqload.ws", "uqload.io", "uqload.to", "uqload.co", "uqload.com", "uqload.vc"];

async function uqload(url, referer) {
  const parse = async function (target) {
    const res = await fetchPage(target, referer || target);
    if (!res || !res.body || res.body.length < 200) return [];
    const pageUrl = res.finalUrl || target;
    return extractMediaLinks(res.body, pageUrl, "Uqload", { Referer: pageUrl });
  };
  const direct = await parse(url);
  if (direct.length) return direct;

  const m = /\/embed-([A-Za-z0-9]+)\.html/i.exec(url) || /\/([A-Za-z0-9]{8,})\/?$/.exec(url);
  if (!m) return [];
  const code = m[1];
  for (const host of UQLOAD_HOSTS) {
    const target = "https://" + host + "/embed-" + code + ".html";
    if (hostOf(url) === host) continue;
    const out = await parse(target);
    if (out.length) return out;
  }
  return [];
}


/* =====================================================================
 * MegaPlay / MegaCloud — le lecteur du plus grand nombre de sites d'anime
 * (AnimeKai, HiAnime, AniWaves, AnimeSuge…).
 *
 * Chaîne établie le 30/12 sur animekai.be → megaplay.buzz :
 *   1. la page d'embed porte l'identifiant du média
 *      (`<div id="megaplay-player" data-id="3362">`) ;
 *   2. l'API refuse tout ce qui n'est pas un appel AJAX :
 *      GET /stream/getSources?id=<id>  avec  X-Requested-With: XMLHttpRequest
 *      -> 403 {"error":"Forbidden","message":"This endpoint accepts only AJAX requests."} ;
 *   3. la réponse donne les sous-titres en clair (`tracks`) et les sources
 *      dans `enc` : base64url d'un AES-256-CBC, clé « i?LMTAx0Q6,:}50U »
 *      complétée par des zéros, IV « W0;27ToaUpl_P%'c » (constantes du client
 *      `lib/newclient.min.js`).
 *
 * QuickJS n'a ni `crypto.subtle` ni `atob` : l'AES et le base64 sont écrits
 * ici en JavaScript pur (tables GF(2^8) calculées au chargement).
 * ===================================================================== */
const MP_KEY = "i?LMTAx0Q6,:}50U";
const MP_IV = "W0;27ToaUpl_P%'c";
const MP_EXP = new Uint8Array(512);
const MP_LOG = new Uint8Array(256);
const MP_SBOX = new Uint8Array(256);
const MP_INV = new Uint8Array(256);
(function () {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    MP_EXP[i] = x;
    MP_LOG[x] = i;
    x ^= (x << 1) ^ ((x & 0x80) ? 0x11b : 0);
    x &= 0xff;
  }
  for (let i = 255; i < 512; i++) MP_EXP[i] = MP_EXP[i - 255];
  const rotl = function (v, n) { return ((v << n) | (v >>> (8 - n))) & 0xff; };
  for (let i = 0; i < 256; i++) {
    const inv = i ? MP_EXP[255 - MP_LOG[i]] : 0;
    const sv = (inv ^ rotl(inv, 1) ^ rotl(inv, 2) ^ rotl(inv, 3) ^ rotl(inv, 4) ^ 0x63) & 0xff;
    MP_SBOX[i] = sv;
    MP_INV[sv] = i;
  }
})();

function mpMul(a, b) {
  return (a && b) ? MP_EXP[MP_LOG[a] + MP_LOG[b]] : 0;
}

// `TextEncoder`/`TextDecoder` n'existent pas dans le QuickJS de l'application :
// ce module levait `ReferenceError` au premier déchiffrement MegaPlay, alors
// qu'il fonctionnait dans Node. UTF-8 fait à la main, sans dépendance.
function mpUtf8Bytes(str) {
  const s = String(str == null ? "" : str);
  const out = [];
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
      const bas = s.charCodeAt(i + 1);
      if (bas >= 0xdc00 && bas <= 0xdfff) {
        c = 0x10000 + ((c - 0xd800) << 10) + (bas - 0xdc00);
        i++;
      }
    }
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return Uint8Array.from(out);
}

function mpUtf8Text(bytes) {
  const b = bytes || [];
  let out = "";
  for (let i = 0; i < b.length; ) {
    const c = b[i];
    if (c < 0x80) {
      out += String.fromCharCode(c);
      i += 1;
    } else if (c < 0xe0 && i + 1 < b.length) {
      out += String.fromCharCode(((c & 31) << 6) | (b[i + 1] & 63));
      i += 2;
    } else if (c < 0xf0 && i + 2 < b.length) {
      out += String.fromCharCode(((c & 15) << 12) | ((b[i + 1] & 63) << 6) | (b[i + 2] & 63));
      i += 3;
    } else if (i + 3 < b.length) {
      const point = ((c & 7) << 18) | ((b[i + 1] & 63) << 12) | ((b[i + 2] & 63) << 6) | (b[i + 3] & 63);
      const n = point - 0x10000;
      out += String.fromCharCode(0xd800 + (n >> 10), 0xdc00 + (n & 1023));
      i += 4;
    } else {
      i = b.length;
    }
  }
  return out;
}

function mpPadBytes(str, len) {
  const out = new Uint8Array(len);
  const src = mpUtf8Bytes(str);
  out.set(src.subarray(0, Math.min(len, src.length)));
  return out;
}

function mpBase64(str) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let s = String(str || "").replace(/-/g, "+").replace(/_/g, "/").replace(/[^A-Za-z0-9+/]/g, "");
  while (s.length % 4) s += "=";
  const out = [];
  for (let i = 0; i < s.length; i += 4) {
    const n = (alphabet.indexOf(s[i]) << 18) | (alphabet.indexOf(s[i + 1]) << 12) |
              ((alphabet.indexOf(s[i + 2]) & 63) << 6) | (alphabet.indexOf(s[i + 3]) & 63);
    out.push((n >> 16) & 255);
    if (s[i + 2] !== "=") out.push((n >> 8) & 255);
    if (s[i + 3] !== "=") out.push(n & 255);
  }
  return Uint8Array.from(out);
}

function mpExpandKey(key) {
  const nk = key.length / 4;
  const nr = nk + 6;
  const w = new Uint8Array(16 * (nr + 1));
  w.set(key);
  let rcon = 1;
  for (let i = nk; i < 4 * (nr + 1); i++) {
    let t = [w[(i - 1) * 4], w[(i - 1) * 4 + 1], w[(i - 1) * 4 + 2], w[(i - 1) * 4 + 3]];
    if (i % nk === 0) {
      t = [MP_SBOX[t[1]] ^ rcon, MP_SBOX[t[2]], MP_SBOX[t[3]], MP_SBOX[t[0]]];
      rcon = mpMul(rcon, 2);
    } else if (nk > 6 && i % nk === 4) {
      t = [MP_SBOX[t[0]], MP_SBOX[t[1]], MP_SBOX[t[2]], MP_SBOX[t[3]]];
    }
    for (let j = 0; j < 4; j++) w[i * 4 + j] = w[(i - nk) * 4 + j] ^ t[j];
  }
  return { w: w, nr: nr };
}

function mpInvShiftSub(state, from) {
  const out = new Uint8Array(16);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      out[c * 4 + r] = MP_INV[from[((c + 4 - r) % 4) * 4 + r]];
    }
  }
  return out;
}

function mpDecryptBlock(block, w, nr) {
  let s = Uint8Array.from(block);
  const addKey = function (round) {
    for (let i = 0; i < 16; i++) s[i] ^= w[round * 16 + i];
  };
  addKey(nr);
  for (let round = nr - 1; round >= 1; round--) {
    s = mpInvShiftSub(s, s);
    addKey(round);
    for (let c = 0; c < 4; c++) {
      const a0 = s[c * 4], a1 = s[c * 4 + 1], a2 = s[c * 4 + 2], a3 = s[c * 4 + 3];
      s[c * 4]     = mpMul(a0, 14) ^ mpMul(a1, 11) ^ mpMul(a2, 13) ^ mpMul(a3, 9);
      s[c * 4 + 1] = mpMul(a0, 9)  ^ mpMul(a1, 14) ^ mpMul(a2, 11) ^ mpMul(a3, 13);
      s[c * 4 + 2] = mpMul(a0, 13) ^ mpMul(a1, 9)  ^ mpMul(a2, 14) ^ mpMul(a3, 11);
      s[c * 4 + 3] = mpMul(a0, 11) ^ mpMul(a1, 13) ^ mpMul(a2, 9)  ^ mpMul(a3, 14);
    }
  }
  s = mpInvShiftSub(s, s);
  addKey(0);
  return s;
}

function mpAesCbcDecrypt(data, key, iv) {
  const ks = mpExpandKey(key);
  const out = new Uint8Array(data.length);
  let prev = iv;
  for (let off = 0; off + 16 <= data.length; off += 16) {
    const block = data.subarray(off, off + 16);
    const dec = mpDecryptBlock(block, ks.w, ks.nr);
    for (let i = 0; i < 16; i++) out[off + i] = dec[i] ^ prev[i];
    prev = block;
  }
  const pad = out[out.length - 1];
  const cut = (pad >= 1 && pad <= 16) ? out.length - pad : out.length;
  return mpUtf8Text(out.subarray(0, cut));
}

function megaPlayDecrypt(enc) {
  return mpAesCbcDecrypt(
    mpBase64(String(enc || "")),
    mpPadBytes(MP_KEY, 32),
    mpPadBytes(MP_IV, 16)
  );
}

async function megaPlay(url, referer) {
  const page = await fetchPage(url, referer || "https://megaplay.buzz/");
  if (!page || !page.body) return [];
  const pageUrl = page.finalUrl || url;
  const body = page.body;
  let id = "";
  const patterns = [
    /id=["']megaplay-player["'][^>]*data-id=["'](\d{3,})["']/i,
    /data-(?:mediaid|media-id|realid|ep-id)=["'](\d{3,})["']/i,
    /data-id=["'](\d{3,})["']/i,
  ];
  for (const re of patterns) {
    const m = re.exec(body);
    if (m) { id = m[1]; break; }
  }
  if (!id) return [];
  const origin = (/^(https?:\/\/[^/]+)/i.exec(pageUrl) || [])[1] || "https://megaplay.buzz";
  const apiUrl = origin + "/stream/getSources?id=" + encodeURIComponent(id);
  const api = await fetchPage(apiUrl, pageUrl, {
    "X-Requested-With": "XMLHttpRequest",
    Accept: "application/json, text/plain, */*",
  });
  if (!api || !api.body) return [];
  let data = null;
  try { data = JSON.parse(api.body); } catch (e) { return []; }
  if (!data) return [];
  let source = null;
  if (data.enc) {
    try { source = JSON.parse(megaPlayDecrypt(data.enc)); } catch (e) { source = null; }
  }
  const candidates = [];
  if (source && source.file) candidates.push(source.file);
  if (Array.isArray(data.sources)) {
    for (const src of data.sources) {
      if (src && src.file) candidates.push(src.file);
    }
  }
  const out = [];
  for (const file of candidates) {
    if (!/^https?:\/\//i.test(file)) continue;
    const link = single(file, "MegaPlay", file.indexOf(".m3u8") !== -1 ? "HLS" : "DIRECT_FILE", null, { Referer: origin + "/" });
    const subs = [];
    for (const track of (data.tracks || []).slice(0, 40)) {
      if (track && track.file && /\.vtt|\.srt/i.test(track.file)) {
        subs.push({ url: track.file, lang: track.label || "und", label: track.label || "Sous-titres", format: /\.srt/i.test(track.file) ? "SRT" : "VTT" });
      }
    }
    if (subs.length) link[0].subtitles = subs;
    out.push(link[0]);
  }
  return out;
}


/* =====================================================================
 * Moviez API — api.moviez.ac
 *
 *   GET  https://api.moviez.ac/serie/<tmdb>/<saison>/<ep>?lang=vf|vostfr
 *   GET  https://api.moviez.ac/film/<tmdb>?lang=…
 *        -> page du lecteur « player2 », qui porte le jeton en clair :
 *           window.P2 = {"lang":"vostfr","subs":0,"t":"dHZ8NjY3MzJ8MXw3…"}
 *   POST https://api.moviez.ac/api/v2/stream   {"t":"<jeton>"}
 *        -> {"duration":2465,"expires":…,
 *            "hls":"https://strm9.uqload.vc/hls2/…/master.m3u8?t=…",
 *            "thumbs":{"sprite":…,"vtt":"…/…_sli.vtt"}}
 *   Le jeton ne vit que ~15 min et la réponse n'est servie qu'à l'IP du
 *   demandeur : on refait donc page + POST à chaque lecture.
 *
 * C'est le sixième lecteur de French-Stream (`mov`), resté sans extracteur
 * jusqu'ici : quand les autres dépôts expirent, c'est le seul qui répond.
 * ===================================================================== */
async function moviez(url, referer) {
  const page = await fetchPage(url, referer || url);
  if (!page || !page.body) return [];
  const finalUrl = String(page.finalUrl || url);
  const origin = ((/^(https?:\/\/[^/]+)/i.exec(finalUrl) || [])[1]) || "https://api.moviez.ac";
  // Le jeton est une chaîne base64url pointée (…<ts>.<sig>), toujours
  // entre guillemets sous la clé `t` de window.P2.
  const tm = /"t"\s*:\s*"([A-Za-z0-9._-]{10,})"/.exec(page.body);
  if (!tm) return [];
  const payload = JSON.stringify({ t: tm[1] });
  const headers = JSON.stringify({
    "Content-Type": "application/json",
    Accept: "application/json",
    Referer: finalUrl,
    Origin: origin,
  });
  const target = origin + "/api/v2/stream";
  let raw = "";
  try {
    if (typeof http !== "undefined" && http.postFull) {
      const res = JSON.parse(await http.postFull(target, payload, headers));
      if (res && typeof res.body === "string") raw = res.body;
    } else if (typeof http !== "undefined" && http.post) {
      raw = await http.post(target, payload, headers);
    }
  } catch (e) {
    return [];
  }
  let data;
  try { data = JSON.parse(raw); } catch (e) { return []; }
  if (!data || !data.hls) return [];
  const links = single(data.hls, "Moviez", "HLS", null, { Referer: finalUrl });
  const vtt = data.thumbs && data.thumbs.vtt;
  if (links[0] && vtt) {
    links[0].subtitles = [{ url: vtt, lang: "und", label: "Sous-titres", format: "VTT" }];
  }
  return links;
}

/* =====================================================================
 * WatchNow / MyUpload — le lecteur des sites qui passent par myupload.us.
 *
 *   GET https://myupload.us/embed/<id>      -> 302 -> https://watchnow7.space/embed/<id>
 *   la page rendue porte le jeton de session en clair :  "token":"eyJ2..."
 *   GET https://watchnow7.space/v/<id>/stream/hls/master.m3u8?t=<jeton>
 *       -> 403 {"error":{"code":"forbidden","message":"Playback session required"}} sans jeton
 *       -> 200 #EXTM3U avec le jeton (variantes 360p / 720p…)
 *
 * Le jeton est un JWT {v, ip, exp} signé par le site : il est lié à l'IP du
 * demandeur et expire, d'où l'intérêt de le relire à chaque fiche.
 * ===================================================================== */
async function watchNow(url, referer) {
  const page = await fetchPage(url, referer || "https://myupload.us/");
  if (!page || !page.body) return [];
  const finalUrl = String(page.finalUrl || url);
  const id = (/\/(?:embed|v|e)\/([A-Za-z0-9]{6,})/.exec(finalUrl) || /\/(?:embed|v|e)\/([A-Za-z0-9]{6,})/.exec(String(url)) || [])[1];
  if (!id) return [];
  // Le jeton est rendu dans la charge RSC de Next.js, donc échappé
  // (`\"token\":\"eyJ2…`). On le prend à sa forme : un JWT base64url.
  const tok = (/eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/.exec(page.body) || [])[0];
  if (!tok) return [];
  const origin = (/^(https?:\/\/[^/]+)/i.exec(finalUrl) || [])[1];
  const base = origin + "/v/" + id + "/stream/";
  const link = single(
    base + "hls/master.m3u8?t=" + encodeURIComponent(tok),
    "WatchNow",
    "HLS",
    null,
    { Referer: finalUrl }
  );
  // La piste `splash.vtt` existe et répond 200 : on la propose systématiquement.
  link[0].subtitles = [{ url: base + "splash.vtt?t=" + encodeURIComponent(tok),
                         lang: "und", label: "Sous-titres", format: "VTT" }];
  return link;
}

// ---------------------------------------------------------------------------
// Aiguillage
// ---------------------------------------------------------------------------


/* AniSrc : le lecteur des clones HiAnime. La page porte
 * `<div id="vp" data-cfg="{…}">` avec, en clair, une liste `sources` ; chaque
 * entrée expose `proxyUrl` (manifeste HLS complet) et `paths[]` (variantes).
 * Rien à déchiffrer : on lit l'attribut et on rend les manifestes, sous-titres
 * compris. Mesuré : `https://anisrc.com/anilist/206814/1/sub` répond
 * `application/vnd.apple.mpegurl` sur la sortie.
 */
async function aniSrc(url, referer) {
  const res = await fetchPage(url, referer || "https://hianime.ms/");
  if (!res) return [];
  const body = String(res.body || "");
  const m = /\bdata-cfg\s*=\s*["']([^"']+)["']/i.exec(body);
  if (!m) return [];
  const decoded = m[1]
    .replace(/&quot;/g, '"').replace(/&#34;/g, '"')
    .replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  let cfg;
  try { cfg = JSON.parse(decoded); } catch (e) { return []; }
  const headers = { Referer: res.finalUrl || url, Origin: "https://anisrc.com" };
  const links = [];
  const seen = {};
  for (const src of cfg.sources || []) {
    const subs = (src.subtitles || []).map(function (t) {
      return { url: t.url, lang: t.lang || "", label: t.label || t.lang || "" };
    });
    const push = function (u) {
      if (!u || seen[u]) return;
      seen[u] = 1;
      links.push({
        url: u,
        server: "AniSrc" + (src.name ? " " + src.name : ""),
        streamType: "HLS",
        headers: headers,
        subtitles: subs,
      });
    };
    push(src.proxyUrl);
    for (const path of src.paths || []) push(path.url);
  }
  return links;
}

const HANDLERS = {
  "DoodStream": doodStream,
  "Voe": voe,
  "AnsEmbed": ansEmbed,
  "Filemoon": filemoon,
  "Streamtape": streamtape,
  "Sibnet": sibnet,
  "SendVid": sendVid,
  "Vidmoly": vidmoly,
  "OkRu": okRu,
  "AniSrc": aniSrc,
  "MultiUp": multiUp,
  "Mixdrop": mixdrop,
  "Mp4Upload": mp4Upload,
  "YourUpload": yourUpload,
  "Pixeldrain": pixeldrain,
  "VK Video": vkVideo,
  "Dailymotion": dailymotion,
  "MyVi": myVi,
  "MailRu": mailRu,
  "RuTube": ruTube,
  "Streamlare": streamlare,
  "Gofile": gofile,
  "Krakenfiles": krakenfiles,
  "Uqload": uqload,
  "EmbedOrigin": embedOrigin,
  "Vidara": vidara,
  "Frembed": frembed,
  "MegaPlay": megaPlay,
  "WatchNow": watchNow,
  "Moviez": moviez,
};

/**
 * Les 12 hébergeurs restants (Uqload, Vidoza, StreamWish, Filelions,
 * LuluStream, Upstream, SuperVideo, Vidzy, Vidara, Smoothpre, FSvid, Lecteur)
 * exposent leur lecteur en clair ou derrière un simple packer : la pêche
 * générique suffit, inutile d'écrire douze fois le même code.
 */
/* ---------------------------------------------------------------------------
 * Budget de temps par hebergeur.
 *
 * Mesure du 2026-12-29 sur `vostfree` : un seul hebergeur mort
 * (`video.sibnet.ru`, aucune reponse) faisait attendre **10,2 s** a une fiche
 * qui avait deja son flux chez Uqload. Le pont HTTP de l'application expire au
 * bout de 10 s ; une extension qui attend ce silence perd dix secondes pour
 * rien, et l'utilisateur voit « recherche des serveurs » sans fin.
 *
 * On ne peut pas annuler l'appel en cours (le pont n'expose pas d'annulation),
 * mais on peut arreter de l'ATTENDRE : passe le budget, l'hebergeur est declare
 * muet et les autres serveurs continuent. `setTimeout` existe depuis
 * l'application 2.0.35 ; sans lui (application plus ancienne) on garde le
 * comportement d'origine.
 * ------------------------------------------------------------------------- */
const BUDGET_HEBERGEUR_MS = 4500;

function budget(promesse, ms) {
  if (typeof setTimeout !== "function") return promesse;
  return Promise.race([
    promesse,
    new Promise(function (resolve) {
      setTimeout(function () { resolve(null); }, ms);
    }),
  ]);
}

async function resolveExtractor(name, url, referer) {
  /* Tolerance d'appel : le pont natif a deja appele les packs de deux facons,
   * `resolveExtractor(nom, url, referer)` et `resolveExtractor(url, referer)`.
   * Sans cette reconnaissance, la seconde forme donnait `HANDLERS[url]` = rien
   * et l'application recevait une liste vide sans aucune erreur. */
  if (referer === undefined && typeof name === "string" && /^https?:\/\//i.test(name)) {
    referer = typeof url === "string" && url ? url : null;
    url = name;
    name = "";
  }
  if (!name) {
    const hote = String(url || "").replace(/^https?:\/\//i, "").split("/")[0].split(":")[0].toLowerCase();
    name = PACK_HOST_MAP[hote] || "";
    if (!name) {
      for (const h in PACK_HOST_MAP) {
        if (hote === h || hote.endsWith("." + h)) { name = PACK_HOST_MAP[h]; break; }
      }
    }
  }
  const handler = HANDLERS[name];
  const travail = (async function () {
    if (handler) return await handler(url, referer);
    return await genericPage(name, url, referer);
  })();
  try {
    const resultat = await budget(travail, BUDGET_HEBERGEUR_MS);
    if (resultat == null) {
      console.log("hebergeur muet au-dela de " + BUDGET_HEBERGEUR_MS + " ms : " + url);
      return [];
    }
    return resultat;
  } catch (e) {
    return [];
  }
}

// --- Obligations de l'interface EsExtension (ce pack n'est pas un catalogue) --

async function search() {
  return { items: [], page: 1, hasNextPage: false };
}

async function load() {
  return null;
}

async function loadLinks() {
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
// ---- shim canal Milly : épisodes -> saisons ----
(function () {
  var g = typeof globalThis !== "undefined" ? globalThis : this;
  var orig = g.load;
  if (typeof orig !== "function" || orig.__millySeasons) return;
  var wrapped = async function (url) {
    var d = await orig.apply(this, arguments);
    try {
      if (d && Array.isArray(d.episodes) && d.episodes.length &&
          (!Array.isArray(d.seasons) || d.seasons.length === 0)) {
        // Regrouper par `season`, pas tout dans « Saison 1 ».
        //
        // Défaut mesuré (French-Stream × Stranger Things, 30/12) : 168
        // épisodes rendus dans UNE saison nommée « Épisodes », avec huit
        // numéros répétés cinq fois — l'écran de fiche n'avait donc aucune
        // saison à proposer et la lecture partait sur un numéro ambigu.
        var groups = {};
        var order = [];
        for (var i = 0; i < d.episodes.length; i++) {
          var ep = d.episodes[i];
          var copy = {};
          for (var k in ep) copy[k] = ep[k];
          if (copy.number == null) copy.number = i + 1;
          var s = copy.season == null ? 1 : copy.season;
          copy.season = s;
          if (!groups[s]) { groups[s] = []; order.push(s); }
          groups[s].push(copy);
        }
        order.sort(function (a, b) { return a - b; });
        var only = order.length === 1;
        d.seasons = order.map(function (s) {
          var eps = groups[s];
          return {
            number: s,
            name: only ? (eps.length > 1 ? "Épisodes" : "Vidéo") : "Saison " + s,
            episodes: eps
          };
        });
        if (d.episodeCount == null) d.episodeCount = d.episodes.length;
      }
    } catch (e) {}
    return d;
  };
  wrapped.__millySeasons = true;
  g.load = wrapped;
})();
