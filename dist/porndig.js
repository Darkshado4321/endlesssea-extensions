// @manifest {"id":"dev.endlesssea.ext.porndig","name":"PornDig","version":2,"versionName":"0.2.0","apiVersion":1,"languages":["en"],"types":["MOVIE"],"permissions":["INTERNET","DOWNLOAD"],"author":{"name":"Milly (portage Endless Sea)","url":"https://github.com/Kraptor123/Cs-GizliKeyif"},"description":{"fr":"PornDig (18+) vérifié : catalogue, recherche, fiche et dix flux MP4 directs.","en":"PornDig (18+) verified end to end with direct MP4 playback."},"nsfw":true,"iconUrl":"https://www.google.com/s2/favicons?domain=www.porndig.com&sz=128","sourceUrl":"https://www.porndig.com"}
// Moteur commun des extensions Endless Sea portées depuis CloudStream.
// La configuration propre à chaque site est injectée dans SITE par le
// générateur (tools/generate.py) : domaine, rubriques, motifs de
// recherche, sélecteurs de cartes observés sur le site réel.
// Interface attendue par l'application :
//   categories() / getMainPage(page, category) / search(query, page)
//   load(url) / loadLinks(payloadJson)

const SITE = {
  "id": "dev.endlesssea.ext.porndig",
  "name": "PornDig",
  "base": "https://www.porndig.com",
  "type": "MOVIE",
  "pageMode": "append",
  "videoPath": "^/videos/\\d+/[^/]+\\.html$",
  "searchUrls": [
    "{base}/videos/s={q}"
  ],
  "itemSelectors": [
    "main article",
    "article"
  ],
  "categories": [
    {
      "key": "accueil",
      "title": "Accueil",
      "url": "https://www.porndig.com/"
    }
  ]
};

const UA =
  "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36 EndlessSea/0.33";

function log(msg) {
  try {
    console.log("[" + SITE.id + "] " + msg);
  } catch (e) {}
}

function isChallenge(e) {
  return /verification required|CaptchaRequired|captcha/i.test(
    String((e && e.message) || e || "")
  );
}

function headersFor(referer, extra) {
  const h = { "User-Agent": UA, Accept: "text/html,application/json,*/*" };
  if (referer) h["Referer"] = referer;
  if (extra) for (const k in extra) h[k] = extra[k];
  return h;
}

// Récupère une page. Sur 403/503 on rejoue par le pont brut de
// l'application : c'est lui qui lève la demande de vérification humaine
// et ouvre le WebView anti-Cloudflare. Sans cela, un site protégé rend
// un catalogue vide sans aucun message.
async function fetchPage(url, referer) {
  const headers = JSON.stringify(headersFor(referer || SITE.base + "/"));
  if (typeof http !== "undefined" && http.getFull) {
    const raw = await http.getFull(url, headers);
    let res = null;
    try {
      res = JSON.parse(raw);
    } catch (e) {}
    if (res && typeof res.body === "string") {
      const code = res.code || 0;
      log("GET " + code + " " + res.body.length + "o " + url);
      if (code === 403 || code === 503) {
        const head = res.body.slice(0, 20000).toLowerCase();
        const responseHeaders = res.headers || {};
        const challenge =
          Object.keys(responseHeaders).some(function (k) {
            return k.toLowerCase() === "cf-mitigated";
          }) ||
          /cf-chl|challenge-platform|cf-browser-verification|turnstile|hcaptcha|g-recaptcha/.test(head) ||
          /just a moment|checking your browser|verify you are human|verification required/.test(head) ||
          (/cloudflare/.test(head) && /challenge|attention required/.test(head));
        if (challenge) {
          // Marqueur compris par JsProviderEngine : l'application ouvre sa
          // WebView de vérification, conserve localement le cookie puis rejoue
          // automatiquement l'opération. Aucun contournement ni jeton embarqué.
          throw new Error("__ES_CAPTCHA__:" + (res.finalUrl || url));
        }
        // Un refus HTTP ordinaire n'est pas automatiquement un CAPTCHA. Le
        // pont brut conserve sa classification plus fine et ses diagnostics.
        return await http.get(url, headers);
      }
      return res.body;
    }
  }
  return await http.get(url, headers);
}

function absUrl(raw, base) {
  let s = String(raw || "").trim().replace(/&amp;/g, "&");
  if (!s || s.indexOf("data:") === 0 || s.indexOf("javascript:") === 0) return "";
  if (s.indexOf("//") === 0) return "https:" + s;
  if (/^https?:\/\//i.test(s)) return s;
  const origin = String(base || SITE.base).replace(/\/+$/, "");
  if (s.charAt(0) === "/") {
    const m = /^(https?:\/\/[^/]+)/i.exec(origin);
    return (m ? m[1] : origin) + s;
  }
  return origin + "/" + s;
}

const NAMED = {
  agrave: "à", acirc: "â", auml: "ä", ccedil: "ç", egrave: "è",
  eacute: "é", ecirc: "ê", euml: "ë", icirc: "î", iuml: "ï",
  ocirc: "ô", ouml: "ö", ugrave: "ù", ucirc: "û", uuml: "ü",
  Agrave: "À", Eacute: "É", Egrave: "È", Ccedil: "Ç",
  laquo: "«", raquo: "»", hellip: "…", mdash: "—", ndash: "–",
  rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", deg: "°",
};

function cleanText(raw) {
  return String(raw || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, function (_, h) {
      return String.fromCodePoint(parseInt(h, 16));
    })
    .replace(/&#(\d+);/g, function (_, n) {
      return String.fromCodePoint(parseInt(n, 10));
    })
    .replace(/&([a-zA-Z]+);/g, function (m, name) {
      return name in NAMED ? NAMED[name] : m;
    })
    .replace(/\s+/g, " ")
    .trim();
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

function metaContent(page, property) {
  const re = new RegExp(
    "<meta[^>]+(?:property|name)\\s*=\\s*[\"']" +
      property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
      "[\"'][^>]*>",
    "i"
  );
  const m = re.exec(page);
  return m ? cleanText(attrOf(m[0], "content")) : "";
}

function qualityOf(label) {
  const s = String(label || "");
  if (/2160|4k/i.test(s)) return "Q4K";
  const m = s.match(/(\d{3,4})\s*p\b/i) || s.match(/[_\/-](\d{3,4})(?:[._\/-]|$)/);
  if (!m) return "UNKNOWN";
  const px = parseInt(m[1], 10);
  const table = { Q360: 360, Q480: 480, Q720: 720, Q1080: 1080, Q1440: 1440, Q4K: 2160 };
  let best = "UNKNOWN";
  let gap = Infinity;
  for (const k in table) {
    const d = Math.abs(table[k] - px);
    if (d < gap) {
      gap = d;
      best = k;
    }
  }
  return px >= 100 && px <= 4320 ? best : "UNKNOWN";
}

function hexEncode(str) {
  const utf8 = unescape(encodeURIComponent(String(str)));
  let out = "";
  for (let i = 0; i < utf8.length; i++) {
    out += utf8.charCodeAt(i).toString(16).padStart(2, "0");
  }
  return out;
}

function hexDecode(hex) {
  const s = String(hex || "");
  let utf8 = "";
  for (let i = 0; i + 1 < s.length; i += 2) {
    utf8 += String.fromCharCode(parseInt(s.substring(i, i + 2), 16));
  }
  try {
    return decodeURIComponent(escape(utf8));
  } catch (e) {
    return utf8;
  }
}

// ---------------------------------------------------------------------
// Cartes du catalogue
// ---------------------------------------------------------------------

const NAV_PATH =
  /\/(login|signin|signup|register|account|profile|settings|upload|premium|join|logout|search|tags?|categor(?:y|ies)|channels?|models?|pornstars?|actors?|studios?|playlists?|community|forum|blog|about|contact|privacy|terms|dmca|2257|faq|help)(\/|$|\?)/i;

function looksLikeVideoUrl(url) {
  if (!url) return false;
  let path = url;
  try {
    path = url.replace(/^https?:\/\/[^/]+/i, "");
  } catch (e) {}
  if (!path || path === "/") return false;
  // Même hôte que le site (alias domaine tournant turkporno82/83).
  const hostOf = function (u) { return ((/^https?:\/\/([^/]+)/i.exec(u || "") || [])[1] || "").replace(/^www\./, ""); };
  const urlHost = hostOf(url).replace(/\d+\.lat$/, ".lat");
  const baseHost = hostOf(SITE.base).replace(/\d+\.lat$/, ".lat");
  if (urlHost && baseHost && urlHost !== baseHost) return false;
  if (path.indexOf("://") >= 0) return false;
  path = path.split(/[?#]/)[0];
  // Tuiles de rubriques/genres, pas des fiches (ex. MovieBox /web/tv-series?genre=).
  if (/^\/(web|browse|collections?|genres?|category|categories|tags?|channels?|models?|actors?|pornstars?|studios?)\//i.test(path) &&
      !new RegExp("^/(" + path.split("/")[1] + ")").test(SITE.videoPath || "")) return false;
  if (/^\/(web|browse|collections?|genres?|category|categories|tags?)$/i.test(path)) return false;
  if (SITE.videoPath) {
    const generic = SITE.videoPath === "^/[^/]+/$" || SITE.videoPath === "^/[^/]+$";
    if (new RegExp(SITE.videoPath, "i").test(path)) {
      // Slug générique : exclure les sections du site.
      if (generic && /^\/(popular|trending|latest|newest|videos?|movies|genre|genres|category|categories|tag|tags|home|create-account|login|register|id|fr|en|de|es|it|pt|ru|ja|ko|zh|most-viewed|most-rating|director|performer|gallery|phototype|pages?|live|pornstars?|studios?|channels?|models?|actors?|search|about|contact|privacy|terms|dmca|upload|premium)\/?$/i.test(path)) return false;
      return true;
    }
    if (!generic) return false;
  }
  if (NAV_PATH.test(path)) return false;
  // Une fiche a presque toujours un identifiant ou un slug long.
  return path.length >= 8;
}

function itemFromParts(href, title, poster) {
  const url = absUrl(href);
  const cleanTitle = cleanText(title);
  if (!url || !cleanTitle || cleanTitle.length < 3) return null;
  if (!looksLikeVideoUrl(url)) return null;
  if (/^(home|accueil|menu|next|prev|previous|suivant|précédent)$/i.test(cleanTitle)) {
    return null;
  }
  let img = absUrl(poster);
  if (/logo|favicon|sprite|placeholder|blank|avatar/i.test(img)) img = "";
  return {
    id: url,
    title: cleanTitle,
    url: url,
    posterUrl: img || null,
    type: SITE.type || "MOVIE",
  };
}

// 1) Sélecteurs observés sur le site (configuration), via le pont HTML
//    natif quand il est disponible.
function cardsFromSelectors(page, pageUrl) {
  const out = [];
  if (typeof html === "undefined" || !html.select) return out;
  for (const selector of SITE.itemSelectors || []) {
    let elements = [];
    try {
      elements = JSON.parse(html.select(page, selector, pageUrl)) || [];
    } catch (e) {
      continue;
    }
    for (const el of elements) {
      const frag = String((el && el.html) || "");
      const href =
        (el && el.href) ||
        attrOf((frag.match(/<a\b[^>]*>/i) || [""])[0], "href");
      const imgTag = (frag.match(/<img\b[^>]*>/i) || [""])[0];
      const poster =
        attrOf(imgTag, "data-src") ||
        attrOf(imgTag, "data-original") ||
        attrOf(imgTag, "data-lazy-src") ||
        (el && el.src) ||
        attrOf(imgTag, "src") ||
        ((attrOf(imgTag, "srcset") || "").split(",")[0].trim().split(/\s+/)[0]);
      const title =
        attrOf(imgTag, "alt") ||
        attrOf((frag.match(/<a\b[^>]*>/i) || [""])[0], "title") ||
        (el && el.text) ||
        frag;
      const item = itemFromParts(href, title, poster);
      if (item) out.push(item);
    }
    if (out.length >= 8) break;
  }
  return out;
}

// 2) Repli générique : tout lien contenant une image, ou un titre long.
function cardsFromAnchors(page) {
  const out = [];
  const re = /<a\b([^>]*)>([\s\S]{0,8000}?)<\/a>/gi;
  let m;
  while ((m = re.exec(page)) !== null) {
    const attrs = m[1] || "";
    const inner = m[2] || "";
    const href = attrOf("<a " + attrs + ">", "href");
    if (!href) continue;
    const imageTags = inner.match(/<img\b[^>]*>/gi) || [""];
    let imgTag = imageTags[0];
    for (const candidate of imageTags) {
      const candidateSrc = attrOf(candidate, "data-src") || attrOf(candidate, "data-original") || attrOf(candidate, "src");
      if (candidateSrc && !/18plus|placeholder|blank|favicon|logo|sprite/i.test(candidateSrc)) { imgTag = candidate; break; }
    }
    const sourceTag = (inner.match(/<source\b[^>]*>/i) || [""])[0];
    const srcset = attrOf(sourceTag, "srcset") || attrOf(imgTag, "srcset");
    const poster =
      attrOf(imgTag, "data-src") ||
      attrOf(imgTag, "data-original") ||
      attrOf(imgTag, "data-lazy-src") ||
      attrOf(imgTag, "src") ||
      (srcset ? srcset.split(",")[0].trim().split(/\s+/)[0] : "");
    const titleTag = (inner.match(/<[^>]+class="[^"]*(?:poster-title|card-title|item-title|video-title|title)[^"]*"[^>]*>/i) || [""])[0];
    const heading = (inner.match(/<h[1-4]\b[^>]*>([\s\S]*?)<\/h[1-4]>/i) || [])[1] || "";
    const title =
      attrOf(titleTag, "title") ||
      attrOf(imgTag, "alt") ||
      attrOf("<a " + attrs + ">", "title") ||
      cleanText(heading) ||
      cleanText(inner).replace(/^\d+(?:[.,]\d+)?\s+/, "").replace(/\s+\d{4}\s+·.*$/, "");
    if (!poster && cleanText(title).length < 12) continue;
    const item = itemFromParts(href, title, poster);
    if (item) out.push(item);
  }
  return out;
}

function dedupeItems(items) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    if (!item || seen.has(item.url)) continue;
    seen.add(item.url);
    out.push(item);
    if (out.length >= 60) break;
  }
  return out;
}

function parseCards(page, pageUrl) {
  if (SITE.id.indexOf("porndig") >= 0) {
    const specific = [];
    const sectionRe = /<section\b[^>]*class=["'][^"']*video_item_wrapper[^"']*["'][^>]*>/gi;
    let section;
    while ((section = sectionRe.exec(page)) !== null) {
      const fragment = page.slice(section.index, section.index + 6000);
      const anchor = /<a\b[^>]*href=["']([^"']*\/videos\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/i.exec(fragment);
      const image = /<img\b[^>]*(?:data-src|src)=["'](https?:\/\/image-cdn\.porndig\.com\/[^"']+)["'][^>]*>/i.exec(fragment);
      const title = anchor ? cleanText(anchor[2]) : "";
      const item = anchor ? itemFromParts(anchor[1], title, image ? image[1] : "") : null;
      if (item) specific.push(item);
    }
    if (specific.length >= 8) return dedupeItems(specific);
  }
  if (SITE.id.indexOf("youjizz") >= 0) {
    const specific = [];
    const frameRe = /<a\b[^>]*class=["'][^"']*frame\s+video[^"']*["'][^>]*href=["']([^"']+)["'][^>]*>/gi;
    let match;
    while ((match = frameRe.exec(page)) !== null) {
      const fragment = page.slice(match.index, match.index + 2500);
      const image = /<img\b[^>]*data-original=["']([^"']+)["'][^>]*>/i.exec(fragment);
      const heading = /<a\b[^>]*class=["'][^"']*agego-content-title[^"']*["'][^>]*>([\s\S]*?)<\/a>/i.exec(fragment);
      const item = itemFromParts(match[1], heading ? heading[1] : "", image ? image[1] : "");
      if (item) specific.push(item);
    }
    if (specific.length >= 8) return dedupeItems(specific);
  }
  let items = dedupeItems(cardsFromSelectors(page, pageUrl));
  const missingPosters = items.filter(function (item) { return !item.posterUrl; }).length;
  if (items.length < 8 || missingPosters > 0) {
    const fallback = dedupeItems(cardsFromAnchors(page));
    const richer = {};
    for (const item of fallback) richer[item.url] = item;
    items = items.map(function (item) {
      const other = richer[item.url];
      return !item.posterUrl && other && other.posterUrl
        ? Object.assign({}, item, { posterUrl: other.posterUrl })
        : item;
    });
    items = dedupeItems(items.concat(fallback));
  }
  return items;
}

// ---------------------------------------------------------------------
// Rubriques et catalogue
// ---------------------------------------------------------------------

function extraCategories() {
  if (SITE.noExtraCategories) return [];
  const type = (SITE.types && SITE.types[0]) || "MOVIE";
  const common = [
    ["Tendances", "/trending"], ["Récents", "/latest"], ["Populaires", "/popular"],
    ["Nouveautés", "/new"], ["Top", "/top"], ["Catégories", "/categories"]
  ];
  const fr = [["Films", "/films"], ["Séries", "/series"], ["Animation", "/animation"], ["Documentaires", "/documentaires"]];
  const anime = [["Anime", "/anime"], ["Épisodes récents", "/latest-episodes"], ["En cours", "/ongoing"], ["Terminés", "/completed"]];
  const list = type === "ANIME" ? anime.concat(common) : fr.concat(common);
  return list.map(function (c) { return { key: "extra:" + c[1], title: c[0], url: SITE.base + c[1] }; });
}


// Playlist M3U personnelle (lien fourni par l'utilisatrice) : chaînes live.
let _m3uCache = null;
async function m3uEntries() {
  if (_m3uCache) return _m3uCache;
  const headers = JSON.stringify(headersFor(SITE.base + "/"));
  let body = "";
  if (typeof http !== "undefined" && http.getFull) {
    const raw = await http.getFull(SITE.m3uUrl, headers);
    try { const res = JSON.parse(raw); body = (res && res.body) || ""; } catch (e) { body = String(raw || ""); }
  } else {
    body = await http.get(SITE.m3uUrl, headers);
  }
  const entries = [];
  let pending = null;
  for (const line of String(body).split(/\r?\n/)) {
    const l = line.trim();
    if (l.indexOf("#EXTINF") === 0) {
      const comma = l.lastIndexOf(",");
      const title = comma >= 0 ? l.slice(comma + 1).trim() : "Chaîne";
      const gm = /group-title="([^"]*)"/.exec(l);
      const lm = /tvg-logo="([^"]*)"/.exec(l);
      pending = { title: title || "Chaîne", group: (gm && gm[1].trim()) || "Autres", logo: (lm && lm[1]) || null };
    } else if (pending && /^https?:\/\//i.test(l)) {
      pending.url = l;
      pending.index = entries.length;
      entries.push(pending);
      pending = null;
    }
  }
  _m3uCache = entries;
  return entries;
}
function m3uCard(e) {
  return {
    id: "m3u-" + e.index,
    title: e.title,
    url: SITE.base + "/channel/" + e.index,
    posterUrl: e.logo,
    type: "MOVIE",
  };
}
function m3uPage(list, p) {
  const per = 60;
  const start = (p - 1) * per;
  return { items: list.slice(start, start + per).map(m3uCard), page: p, hasNextPage: start + per < list.length };
}

async function categories() {
  if (SITE.m3uUrl) {
    try {
      const entries = await m3uEntries();
      const counts = {};
      for (const e of entries) counts[e.group] = (counts[e.group] || 0) + 1;
      const prio = ["France", "France Sport", "Africa", "Canal+ Africa", "Arabic Premium"];
      const groups = Object.keys(counts).sort(function (a, b) {
        const pa = prio.indexOf(a), pb = prio.indexOf(b);
        if (pa >= 0 || pb >= 0) return (pa < 0 ? 99 : pa) - (pb < 0 ? 99 : pb);
        return a.localeCompare(b);
      });
      return [{ key: "m3u:", title: "Toutes les chaînes" }].concat(
        groups.map(function (g) { return { key: "m3u:" + g, title: g }; })
      );
    } catch (e) {
      return [{ key: "m3u:", title: "Toutes les chaînes" }];
    }
  }
  const base = (SITE.categories || []).map(function (c) {
    return { key: c.key, title: c.title };
  });
  const seen = new Set(base.map(function (c) { return c.title.toLowerCase(); }));
  for (const c of extraCategories()) {
    if (!seen.has(c.title.toLowerCase())) base.push({ key: c.key, title: c.title });
  }
  return base;
}

function categoryUrl(category, page) {
  const found = (SITE.categories || []).concat(extraCategories()).find(function (c) {
    return c.key === category;
  });
  let url = found ? found.url : SITE.base + "/";
  const p = Math.max(1, Number(page) || 1);
  if (url.indexOf("{page}") >= 0) return url.replace("{page}", String(p));
  if (p <= 1) return url;
  switch (SITE.pageMode) {
    case "append":
      return url.replace(/\/?$/, "/") + p + (SITE.pageSuffix || "/");
    case "path-page":
      return url.replace(/\/?$/, "/") + "page/" + p + (SITE.pageSuffix || "");
    case "query-page":
      return url + (url.indexOf("?") >= 0 ? "&" : "?") + "page=" + p;
    case "query-p":
      return url + (url.indexOf("?") >= 0 ? "&" : "?") + "p=" + p;
    case "query-from-videos":
      return url + (url.indexOf("?") >= 0 ? "&" : "?") + "from_videos=" + p;
    case "offset-30":
      return url + (url.indexOf("?") >= 0 ? "&" : "?") + "page=" + (p - 1) * 30;
    case "wordpress":
      return p === 1 ? url : url.replace(/\/?$/, "/") + "page/" + p + "/";
    case "suffix-dash-page-html":
      return p === 1 ? url : url.replace(/\.html$/, "-" + p + ".html");
    case "suffix-page-html":
      return url.replace(/-\d+\.html$/, "-" + p + ".html").replace(/\.html$/, "-" + p + ".html");
    default:
      return url.replace(/\/?$/, "/") + p + (SITE.pageSuffix || "/");
  }
}

async function getMainPage(page, category) {
  const p = Math.max(1, Number(page) || 1);
  if (SITE.m3uUrl) {
    const entries = await m3uEntries();
    const group = String(category || "").indexOf("m3u:") === 0 ? String(category).slice(4) : "";
    return m3uPage(group ? entries.filter(function (e) { return e.group === group; }) : entries, p);
  }
  if (SITE.api === "redgifs") {
    const order = category || "trending";
    const data = await redgifsApi(
      "/gifs/search?type=g&order=" + encodeURIComponent(order) +
        "&count=30&page=" + p
    );
    const items = ((data && data.gifs) || []).map(redgifsItem).filter(Boolean);
    return { items: items, page: p, hasNextPage: items.length >= 15 };
  }
  const url = categoryUrl(category, p);
  try {
    const body = await fetchPage(url, SITE.base + "/");
    let items = parseCards(body, url);
    // Rubrique générique absente sur ce site : montrer le vrai catalogue
    // plutôt qu'un genre vide, en attendant sa rubrique réelle.
    if (!items.length && String(category || "").indexOf("extra:") === 0) {
      const home = await fetchPage(SITE.base + "/", SITE.base + "/");
      items = parseCards(home, SITE.base + "/");
    }
    log("catalogue " + url + " -> " + items.length + " cartes");
    return { items: items, page: p, hasNextPage: items.length >= 8 };
  } catch (e) {
    if (isChallenge(e)) throw e;
    log("catalogue indisponible : " + e);
    return { items: [], page: p, hasNextPage: false };
  }
}

// ---------------------------------------------------------------------
// Recherche
// ---------------------------------------------------------------------

function fillSearchTemplate(template, query, page) {
  const q = String(query || "").trim();
  return template
    .replace(/\{base\}/g, SITE.base)
    .replace(/\{qPlus\}/g, encodeURIComponent(q).replace(/%20/g, "+"))
    .replace(/\{qSlug\}/g, encodeURIComponent(q.replace(/\s+/g, "-").toLowerCase()))
    .replace(/\{q\}/g, encodeURIComponent(q))
    .replace(/\{page\}/g, String(Math.max(1, Number(page) || 1)));
}

async function search(query, page, filters) {
  const q = String(query || "").trim();
  const p = Math.max(1, Number(page) || 1);
  if (!q) return { items: [], page: p, hasNextPage: false };
  if (SITE.m3uUrl) {
    const entries = await m3uEntries();
    const needle = q.toLowerCase();
    return m3uPage(entries.filter(function (e) { return e.title.toLowerCase().indexOf(needle) >= 0; }), p);
  }
  if (SITE.api === "redgifs") {
    const data = await redgifsApi(
      "/gifs/search?type=g&order=score&count=40&page=" + p +
        "&query=" + encodeURIComponent(q)
    );
    const items = ((data && data.gifs) || []).map(redgifsItem).filter(Boolean);
    return { items: items, page: p, hasNextPage: items.length >= 15 };
  }

  const configured =
    p > 1 && SITE.searchPageUrls && SITE.searchPageUrls.length
      ? SITE.searchPageUrls
      : SITE.searchUrls || [];
  const templates = configured.slice();
  // Replis courants, essayés seulement si le motif du site échoue.
  templates.push(
    "{base}/search/{q}",
    "{base}/search?q={q}",
    "{base}/?s={q}",
    "{base}/?q={q}",
    "{base}/videos?search={q}"
  );

  let homepageUrls = null;
  for (let i = 0; i < templates.length; i++) {
    let url = fillSearchTemplate(templates[i], q, p);
    if (p > 1 && templates[i].indexOf("{page}") < 0) {
      if (SITE.pageMode === "append" && url.indexOf("?") < 0) {
        url = url.replace(/\/?$/, "/") + p + "/";
      } else if (SITE.pageMode === "query-from-videos") {
        url += (url.indexOf("?") >= 0 ? "&" : "?") + "from_videos=" + p;
      } else if (SITE.pageMode === "wordpress") {
        const parts = url.split("?");
        url = parts[0].replace(/\/?$/, "/") + "page/" + p + "/" +
          (parts[1] ? "?" + parts[1] : "");
      } else if (SITE.pageMode === "offset-30") {
        url += (url.indexOf("?") >= 0 ? "&" : "?") + "page=" + (p - 1) * 30;
      } else {
        url += (url.indexOf("?") >= 0 ? "&" : "?") + "page=" + p;
      }
    }
    try {
      const body = await fetchPage(url, SITE.base + "/");
      const items = parseCards(body, url);
      if (items.length === 0) continue;
      if (i >= configured.length && items.length < 3) continue;
      // Un motif inconnu rend souvent la page d'accueil en 200 : si
      // presque tout recoupe l'accueil, ce n'est pas une recherche.
      if (i >= configured.length) {
        if (!homepageUrls) {
          try {
            const home = await fetchPage(SITE.base + "/", SITE.base + "/");
            homepageUrls = new Set(
              parseCards(home, SITE.base + "/").map(function (it) {
                return it.url;
              })
            );
          } catch (e) {
            if (isChallenge(e)) throw e;
            homepageUrls = new Set();
          }
        }
        const overlap = items.filter(function (it) {
          return homepageUrls.has(it.url);
        }).length;
        if (homepageUrls.size > 0 && overlap / items.length > 0.8) continue;
      }
      log("recherche " + url + " -> " + items.length + " cartes");
      return { items: items, page: p, hasNextPage: items.length >= 8 };
    } catch (e) {
      if (isChallenge(e)) throw e;
      log("recherche en échec sur " + url + " : " + e);
    }
  }
  return { items: [], page: p, hasNextPage: false };
}

// ---------------------------------------------------------------------
// Fiche détaillée
// ---------------------------------------------------------------------

function episodeNumberFrom(url, text, fallback) {
  const s = String(url || "") + " " + String(text || "");
  const m = /[?&]ep(?:isode)?=(\d+)/i.exec(s) || /episode[-_/ ]?(\d+)/i.exec(s) ||
    /\bep\.?\s*(\d+)\b/i.exec(s) || /[-_/](\d+)\/?(?:[?#]|$)/.exec(String(url || ""));
  const n = m ? Number(m[1]) : 0;
  return n > 0 && n <= 5000 ? n : fallback;
}
function makeEpisode(url, number, title, poster, durationMin) {
  return { id: url, number: number, season: 1, title: title + " — Épisode " + number,
    thumbnailUrl: poster, durationMs: durationMin ? durationMin * 60000 : null,
    data: hexEncode(JSON.stringify({ url: url, episode: number })) };
}
function episodesFromLinks(body, pageUrl, title, poster, durationMin) {
  const cfg = SITE.episodes || {};
  const linkRe = new RegExp(cfg.linkPath || "^/watch/", "i");
  const out = []; const seen = new Set();
  const re = /<a\b([^>]*)>([\s\S]{0,500}?)<\/a>/gi; let m;
  while ((m = re.exec(body)) !== null) {
    const url = absUrl(attrOf("<a " + m[1] + ">", "href"), pageUrl);
    if (!url || seen.has(url) || url === pageUrl) continue;
    if (!linkRe.test(url.replace(/^https?:\/\/[^/]+/i, ""))) continue;
    seen.add(url);
    out.push(makeEpisode(url, episodeNumberFrom(url, cleanText(m[2]), out.length + 1), title, poster, durationMin));
  }
  out.sort(function (a, b) { return a.number - b.number; });
  const nums = new Set(out.map(function (e) { return e.number; }));
  if (nums.size !== out.length) out.forEach(function (e, i) {
    e.number = i + 1; e.title = title + " — Épisode " + e.number;
    e.data = hexEncode(JSON.stringify({ url: e.id, episode: e.number }));
  });
  return out;
}
function episodesFromQuery(body, pageUrl, title, poster, durationMin) {
  const cfg = SITE.episodes || {};
  const codeM = new RegExp(cfg.codeFrom || "/(\\d+)", "i").exec(pageUrl);
  if (!codeM) return [];
  let max = 0;
  for (const re of [/[?&]ep(?:isode)?=(\d+)/gi, /data-(?:ep|episode|number)\s*=\s*["'](\d+)["']/gi,
      /"episode(?:s|Count|_count)?"\s*:\s*(\d+)/gi, /\bepisode\s+(\d+)\b/gi]) {
    let m; while ((m = re.exec(body)) !== null) { const n = Number(m[1]); if (n > max && n <= 2000) max = n; }
  }
  if (max < 1) max = 1;
  const out = [];
  for (let n = 1; n <= max; n++) {
    const url = (cfg.episodeUrl || "{base}/watch/{code}?ep={ep}")
      .replace(/\{base\}/g, SITE.base).replace(/\{code\}/g, encodeURIComponent(codeM[1]))
      .replace(/\{ep\}/g, String(n));
    out.push(makeEpisode(url, n, title, poster, durationMin));
  }
  return out;
}
function buildSeasons(body, pageUrl, title, poster, durationMin) {
  let episodes = [];
  if (SITE.episodes && SITE.episodes.mode === "links") episodes = episodesFromLinks(body, pageUrl, title, poster, durationMin);
  else if (SITE.episodes && SITE.episodes.mode === "query") episodes = episodesFromQuery(body, pageUrl, title, poster, durationMin);
  if (episodes.length === 0) episodes = [{ id: pageUrl, number: 1, season: 1, title: title,
    thumbnailUrl: poster, durationMs: durationMin ? durationMin * 60000 : null,
    data: hexEncode(JSON.stringify({ url: pageUrl })) }];
  return [{ number: 1, name: episodes.length > 1 ? "Épisodes" : "Vidéo", episodes: episodes }];
}
function cardsFromDataId(page, pageUrl) {
  if (!SITE.cardIdPath) return [];
  const out = []; const seen = new Set();
  const chunks = String(page).split(/<article|<div\b[^>]*class="[^"]*card[^"]*"/i);
  for (const chunk of chunks.slice(1, 80)) {
    const idM = /data-(?:anime-)?id\s*=\s*["'](\d+)["']/i.exec(chunk) || /\/anime\/(\d+)/.exec(chunk) || /"id"\s*:\s*(\d+)/.exec(chunk);
    if (!idM || seen.has(idM[1])) continue;
    const imgTag = (chunk.match(/<img\b[^>]*>/i) || [""])[0];
    const poster = attrOf(imgTag, "data-src") || attrOf(imgTag, "src");
    const title = attrOf(imgTag, "alt") || cleanText((chunk.match(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/i) || [])[1] || "");
    if (!title || title.length < 3) continue;
    seen.add(idM[1]);
    const url = SITE.base + SITE.cardIdPath.replace("{id}", idM[1]);
    out.push({ id: url, title: title, url: url, posterUrl: absUrl(poster, pageUrl) || null, type: SITE.type || "ANIME" });
  }
  return out;
}

// MovieBox : API du site (detail + subject/play), genres et saisons réels.
function isMovieBox() { return /movieboxhd\.net/i.test(SITE.base); }
function movieBoxIds(pageUrl) {
  const slug = (String(pageUrl).split("/play/")[1] || "").split(/[/?#]/)[0];
  const id = ((/[?&]id=(\d+)/.exec(pageUrl) || [])[1] || "");
  return { slug: slug, id: id };
}
async function movieBoxLoad(pageUrl) {
  const ids = movieBoxIds(pageUrl);
  if (!ids.id || !ids.slug) return null;
  const api = SITE.base + "/wefeed-h5api-bff/detail?subjectId=" + ids.id +
    "&detailPath=" + encodeURIComponent(ids.slug);
  const data = (JSON.parse(await fetchPage(api, pageUrl)) || {}).data || {};
  const sub = data.subject || {};
  const poster = (sub.cover && sub.cover.url) || null;
  const seasonsRaw = ((data.resource || {}).seasons || []);
  let seasons = seasonsRaw.map(function (season) {
    const se = Number(season.se) || 1;
    const maxEp = Math.max(1, Number(season.maxEp) || 1);
    const episodes = [];
    for (let ep = 1; ep <= maxEp; ep++) {
      episodes.push({ id: pageUrl + "#s" + se + "e" + ep, number: ep, season: se,
        title: "Épisode " + ep, thumbnailUrl: poster, durationMs: null,
        data: hexEncode(JSON.stringify({ url: pageUrl, se: se, ep: ep })) });
    }
    return { number: se, name: "Saison " + se, episodes: episodes };
  });
  if (!seasons.length) {
    seasons = [{ number: 1, name: "Vidéo", episodes: [{ id: pageUrl, number: 1, season: 1,
      title: sub.title || SITE.name, thumbnailUrl: poster,
      durationMs: sub.duration ? sub.duration * 1000 : null,
      data: hexEncode(JSON.stringify({ url: pageUrl, se: 0, ep: 0 })) }] }];
  }
  return { id: pageUrl, url: pageUrl, title: sub.title || SITE.name,
    synopsis: sub.description || "", posterUrl: poster, bannerUrl: poster,
    type: sub.subjectType === 2 ? "SERIES" : "MOVIE",
    genres: String(sub.genre || "").split(",").map(function (g) { return g.trim(); }).filter(Boolean),
    durationMin: sub.duration ? Math.round(sub.duration / 60) : null,
    seasons: seasons };
}
async function movieBoxLinks(pageUrl, info) {
  const ids = movieBoxIds(pageUrl);
  if (!ids.id || !ids.slug) return [];
  const se = info && info.se != null ? info.se : 0;
  const ep = info && info.ep != null ? info.ep : 0;
  let data = {};
  // Films : se=0/ep=0 ; séries : saison/épisode réels. Essayer les deux.
  for (const pair of [[se, ep], [0, 0], [1, 1]]) {
    const api = SITE.base + "/wefeed-h5api-bff/subject/play?subjectId=" + ids.id +
      "&se=" + pair[0] + "&ep=" + pair[1] + "&detailPath=" + encodeURIComponent(ids.slug) +
      "&streamSignType=1&supportCodecs%5Bh264%5D=1&supportCodecs%5Bhevc%5D=2";
    data = (JSON.parse(await fetchPage(api, pageUrl)) || {}).data || {};
    if ((data.streams || []).length || (data.hls || []).length) break;
  }
  const out = [];
  for (const stream of (data.streams || []).concat(data.hls || [])) {
    if (!stream.url || stream.vipLocked) continue;
    const res = String(stream.resolutions || "").split(",")[0];
    out.push(linkObject(stream.url, res ? res + "p" : stream.url, pageUrl));
  }
  return out;
}

async function load(url) {
  if (SITE.id === "dev.endlesssea.ext.porndig") log("fiche porndig");
  const pageUrl = absUrl(url);
  if (SITE.m3uUrl) {
    const m = /\/channel\/(\d+)/.exec(pageUrl);
    const entries = await m3uEntries();
    const e = m ? entries[Number(m[1])] : null;
    if (!e) return null;
    return {
      id: "m3u-" + e.index, url: pageUrl, title: e.title,
      synopsis: e.group, posterUrl: e.logo, bannerUrl: e.logo,
      type: "MOVIE", genres: [e.group], durationMin: null,
      seasons: [{ number: 1, name: "Direct", episodes: [{
        id: "m3u-" + e.index, number: 1, season: 1, title: e.title,
        thumbnailUrl: e.logo, durationMs: null,
        data: hexEncode(JSON.stringify({ url: e.url, m3u: true })),
      }] }],
    };
  }
  if (SITE.api === "redgifs" && pageUrl.indexOf("/watch/") >= 0) {
    const id = pageUrl.split("/watch/")[1].split(/[/?#]/)[0].toLowerCase();
    const data = await redgifsApi("/gifs/" + encodeURIComponent(id));
    const gif = (data && data.gif) || {};
    const item = redgifsItem(gif) || { title: id, posterUrl: null };
    return {
      id: id,
      url: pageUrl,
      title: item.title,
      synopsis: cleanText(gif.description || ""),
      posterUrl: item.posterUrl,
      bannerUrl: item.posterUrl,
      type: "MOVIE",
      genres: Array.isArray(gif.tags) ? gif.tags.slice(0, 8) : [],
      durationMin: gif.duration ? Math.max(1, Math.round(gif.duration / 60)) : null,
      seasons: [{
        number: 1,
        name: "Vidéo",
        episodes: [{
          id: id,
          number: 1,
          season: 1,
          title: item.title,
          thumbnailUrl: item.posterUrl,
          durationMs: gif.duration ? gif.duration * 1000 : null,
          data: hexEncode(JSON.stringify({ url: pageUrl })),
        }],
      }],
    };
  }
  if (!pageUrl) return null;
  if (isMovieBox()) {
    try { const detail = await movieBoxLoad(pageUrl); if (detail) return detail; }
    catch (e) { log("moviebox detail : " + e); }
  }
  let body = "";
  try {
    body = await fetchPage(pageUrl, SITE.base + "/");
  } catch (e) {
    if (isChallenge(e)) throw e;
    log("fiche indisponible : " + e);
    return null;
  }

  const h1 = (body.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || "";
  const titleTag = (body.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "";
  const title =
    metaContent(body, "og:title") ||
    cleanText(h1) ||
    cleanText(titleTag).replace(/\s*[|\-–—]\s*[^|\-–—]*$/, "") ||
    SITE.name;
  const poster =
    absUrl(metaContent(body, "og:image") || metaContent(body, "twitter:image")) ||
    null;
  const synopsis =
    metaContent(body, "og:description") || metaContent(body, "description");

  const genres = [];
  const tagRe = /<a\b[^>]+href="[^"]*(?:\/(?:tag|tags|category|categories|genre|genres)\/|[?&]genre=)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi;
  let tm;
  while ((tm = tagRe.exec(body)) !== null && genres.length < 6) {
    const g = cleanText(tm[1]);
    if (g && g.length >= 2 && g.length <= 40 &&
        !/^(?:(?:all\s+)?(?:tags?|categories?|genres?))(?:\s*[›»>:].*)?$/i.test(g) &&
        !/[›»>]/.test(g) && !/\bcategory$/i.test(g) && genres.indexOf(g) < 0) {
      genres.push(g);
    }
  }

  // Genres dans le JSON embarqué (MovieBox et SPA similaires).
  const genreJson = /"(?:genre|genres|category|categories)"\s*:\s*(?:"([^"]{2,80})"|\[([^\]]{2,200})\])/gi;
  let gm;
  while ((gm = genreJson.exec(body)) !== null && genres.length < 6) {
    const raw = gm[1] || (gm[2] || "").replace(/"/g, "");
    for (const part of raw.split(/[,/|]/)) {
      const g = cleanText(part);
      if (g && g.length >= 2 && g.length <= 40 && !/^\d+$/.test(g) && genres.indexOf(g) < 0) genres.push(g);
      if (genres.length >= 6) break;
    }
  }
  if (!genres.length) {
    const known = "Action|Adventure|Animation|Comedy|Crime|Documentary|Drama|Family|Fantasy|History|Horror|Music|Mystery|Romance|Sci-Fi|Thriller|War|Western|Anime";
    const listRe = new RegExp('"((?:' + known + ')(?:,(?:' + known + '))*)"', "i");
    const lm = listRe.exec(body);
    if (lm) for (const g of lm[1].split(",")) if (genres.indexOf(g) < 0) genres.push(g);
  }
  if (!genres.length && /\.(?:redtube|tube8)$/.test(SITE.id)) genres.push("Adult");

  const durationText =
    metaContent(body, "video:duration") ||
    ((body.match(/itemprop="duration"[^>]+content="([^"]+)"/i) || [])[1] || "");
  let durationMin = null;
  const iso = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/i.exec(durationText);
  if (iso && (iso[1] || iso[2] || iso[3])) {
    durationMin = Math.round(
      (Number(iso[1] || 0) * 3600 + Number(iso[2] || 0) * 60 + Number(iso[3] || 0)) / 60
    );
  } else if (/^\d+$/.test(durationText)) {
    durationMin = Math.round(Number(durationText) / 60);
  }

  return {
    id: pageUrl,
    url: pageUrl,
    title: title,
    synopsis: synopsis || "",
    posterUrl: poster,
    bannerUrl: poster,
    type: SITE.type || "MOVIE",
    genres: genres.slice(0, 6),
    durationMin: durationMin,
    seasons: buildSeasons(body, pageUrl, title, poster, durationMin),
  };
}

// ---------------------------------------------------------------------
// Liens de lecture
// ---------------------------------------------------------------------

function directLinksFrom(page, pageUrl) {
  const unescaped = String(page || "")
    .replace(/\\\//g, "/")
    .replace(/\\u0026/g, "&")
    .replace(/\\u002[fF]/g, "/")
    .replace(/&amp;/g, "&");
  const found = [];
  const seen = new Set();

  function add(raw) {
    const url = absUrl(String(raw || "").replace(/["'<>\\ ]+$/, ""), pageUrl);
    if (!url || seen.has(url)) return;
    if (!/\.(m3u8|mp4|webm)\/?(\?|#|$)/i.test(url)) return;
    if (/preview|trailer|thumb|sprite|storyboard|favicon/i.test(url)) return;
    seen.add(url);
    found.push(url);
  }

  let m;
  const mediaRe = /(?:https?:)?\/\/[^\s"'<>\\]+?\.(?:m3u8|mp4|webm)\/?(?:\?[^\s"'<>\\]*)?/gi;
  while ((m = mediaRe.exec(unescaped)) !== null) add(m[0]);

  const sourceRe = /<(?:video|source)\b[^>]+src\s*=\s*["']([^"']+)["']/gi;
  while ((m = sourceRe.exec(unescaped)) !== null) add(m[1]);

  const jsonRe = /"(?:contentUrl|file|src|url|hls|stream)"\s*:\s*"([^"]+\.(?:m3u8|mp4|webm)[^"]*)"/gi;
  while ((m = jsonRe.exec(unescaped)) !== null) add(m[1]);

  const relRe = /(?:src|file|url|hls)\s*:\s*["']([^"']+\.(?:m3u8|mp4|webm)[^"']*)["']/gi;
  while ((m = relRe.exec(unescaped)) !== null) add(m[1]);

  found.sort(function (a, b) {
    const ah = /\.m3u8/i.test(a) ? 1 : 0;
    const bh = /\.m3u8/i.test(b) ? 1 : 0;
    if (ah !== bh) return bh - ah;
    const aq = parseInt((a.match(/(\d{3,4})p/i) || [])[1] || "0", 10);
    const bq = parseInt((b.match(/(\d{3,4})p/i) || [])[1] || "0", 10);
    return bq - aq;
  });

  return found.slice(0, 12).map(function (url) {
    const q = qualityOf(url);
    return {
      url: url,
      streamType: /\.m3u8/i.test(url) ? "HLS" : "MP4",
      quality: q,
      server: SITE.name + (q !== "UNKNOWN" ? " " + q.replace("Q", "") + "p" : ""),
      headers: { Referer: pageUrl, Origin: SITE.base },
      subtitles: [],
      audioLang: "VO",
    };
  });
}

function embedUrlsFrom(page, pageUrl) {
  const out = [];
  const seen = new Set();
  let m;
  const iframeRe = /<iframe\b[^>]+(?:src|data-src)\s*=\s*["']([^"']+)["']/gi;
  while ((m = iframeRe.exec(page)) !== null) {
    const url = absUrl(m[1], pageUrl);
    if (!url || seen.has(url)) continue;
    if (/recaptcha|google|facebook|twitter|instagram|ads|doubleclick|popads|exoclick|mayzaent|pemsrv|magsrv|mnaspm|greentrafsa/i.test(url)) continue;
    if (/\.(jpg|jpeg|png|webp|gif|svg)(\?|#|$)/i.test(url)) continue;
    if (false) {
      continue;
    }
    seen.add(url);
    out.push(url);
  }
  const dataRe = /data-(?:embed|video|src|player)\s*=\s*["']((?:https?:)?\/\/[^"']+)["']/gi;
  while ((m = dataRe.exec(page)) !== null) {
    const url = absUrl(m[1], pageUrl);
    if (url && !seen.has(url) &&
        !/\.(?:js|css|jpg|jpeg|png|webp|gif|svg)(?:\?|#|$)/i.test(url) &&
        !/(?:^|\.)adtng\.com\//i.test(url)) {
      seen.add(url);
      out.push(url);
    }
  }
  const onclickRe = /onclick\s*=\s*["'][^"']*?\(\s*['"](https?:\/\/[^'"]+)['"]/gi;
  while ((m = onclickRe.exec(page)) !== null) {
    const url = absUrl(m[1], pageUrl);
    if (url && !seen.has(url) && !/\.(jpg|jpeg|png|webp|gif|svg)(\?|#|$)/i.test(url)) {
      seen.add(url);
      out.push(url);
    }
  }
  const jsSrcRe = /(?:\.src|src)\s*=\s*["'](https?:\/\/[^"']+)["']/gi;
  while ((m = jsSrcRe.exec(page)) !== null) {
    const url = absUrl(m[1], pageUrl);
    if (url && !seen.has(url) && /\/(e|embed|player|watch)\//i.test(url) &&
        !/\.(jpg|jpeg|png|webp|gif|svg|js|css)(\?|#|$)/i.test(url)) {
      seen.add(url); out.push(url);
    }
  }
  out.sort(function (a, b) {
    const score = function (u) { return /\/(player|embed|watch|e)\//i.test(u) ? 0 : 1; };
    return score(a) - score(b);
  });
  return out.slice(0, 12);
}

// ---------------------------------------------------------------------
// Extracteurs de flux spécifiques, d'après les motifs observés sur les
// sites réels et la configuration de leurs lecteurs.
// ---------------------------------------------------------------------

function linkObject(url, qualityLabel, referer) {
  const q = qualityOf(qualityLabel || url);
  return {
    url: url,
    streamType: /\.m3u8/i.test(url) ? "HLS" : "MP4",
    quality: q,
    server: SITE.name + (q !== "UNKNOWN" ? " " + q.replace("Q", "") + "p" : ""),
    headers: { Referer: referer || SITE.base + "/", Origin: SITE.base },
    subtitles: [],
    audioLang: "VO",
  };
}

// Lecteurs KVS : flashvars video_url / video_alt_url<n> (+ _text pour le
// libellé), parfois obfusqués en "function/0/..." avec un license_code.
function kvsLicenseToken(licenseCode) {
  const license = String(licenseCode || "").replace(/\$/g, "");
  if (!license || /\D/.test(license)) return [];
  const digits = license.split("").map(function (c) { return Number(c); });
  const masked = license.replace(/0/g, "1");
  const center = Math.floor(masked.length / 2);
  const front = Number(masked.substring(0, center + 1));
  const back = Number(masked.substring(center));
  if (!isFinite(front) || !isFinite(back)) return [];
  const scaled = String(4 * Math.abs(front - back)).substring(0, center + 1);
  const token = [];
  for (let i = 0; i < scaled.length; i++) {
    for (let offset = 0; offset < 4; offset++) {
      const digit = digits[i + offset];
      if (digit == null) return [];
      token.push((digit + Number(scaled[i])) % 10);
    }
  }
  return token;
}

function kvsDeobfuscate(url, license) {
  if (url.indexOf("function/0/") !== 0) return url;
  const raw = url.substring("function/0/".length);
  const token = kvsLicenseToken(license);
  if (token.length < 32) return "";
  const schemeEnd = raw.indexOf("://");
  const hostEnd = schemeEnd < 0 ? -1 : raw.indexOf("/", schemeEnd + 3);
  if (hostEnd < 0) return "";
  const rest = raw.substring(hostEnd);
  const qIndex = rest.indexOf("?");
  const path = qIndex >= 0 ? rest.substring(0, qIndex) : rest;
  const query = qIndex >= 0 ? rest.substring(qIndex) : "";
  const parts = path.split("/");
  if (parts.length < 4 || parts[3].length < 32) return "";
  const hash = parts[3].substring(0, 32);
  const indices = [];
  for (let i = 0; i < 32; i++) indices.push(i);
  let accum = 0;
  for (let source = 31; source >= 0; source--) {
    accum += token[source];
    const target = (source + accum) % 32;
    const swap = indices[source];
    indices[source] = indices[target];
    indices[target] = swap;
  }
  let rebuilt = "";
  for (const idx of indices) rebuilt += hash[idx];
  parts[3] = rebuilt + parts[3].substring(32);
  return raw.substring(0, hostEnd) + parts.join("/") + query;
}

function kvsLinks(page, pageUrl) {
  const vars = {};
  const re = /(video_(?:alt_)?url\d*(?:_text)?)\s*:\s*(['"])(.*?)\2/g;
  let m;
  while ((m = re.exec(page)) !== null) {
    if (!(m[1] in vars)) vars[m[1]] = String(m[3] || "").trim();
  }
  const licenseMatch = /license_code\s*:\s*(['"])([^'"]*)\1/.exec(page);
  const license = licenseMatch ? licenseMatch[2] : "";
  const out = [];
  for (const key in vars) {
    if (!/^video_(alt_)?url\d*$/.test(key)) continue;
    const real = kvsDeobfuscate(vars[key], license);
    if (!real || !/^https?:\/\//i.test(real)) continue;
    if (!/get_file|\.(mp4|m4v|mov|mkv|webm|m3u8|mpd)(\?|#|$)/i.test(real)) continue;
    out.push(linkObject(real, vars[key + "_text"] || real, pageUrl));
  }
  return out;
}

// SpankBang : stream_data { '1080p': ['...'], 'm3u8': ['...'] }
function streamDataLinks(page, pageUrl) {
  const out = [];
  for (const q of ["4k", "2160p", "1080p", "720p", "480p", "360p", "240p", "m3u8"]) {
    const re = new RegExp(
      "['\"]" + q + "['\"]\\s*:\\s*\\[\\s*['\"]([^'\"]+)['\"]",
      "i"
    );
    const m = re.exec(page);
    if (m && m[1]) out.push(linkObject(absUrl(m[1], pageUrl), q, SITE.base + "/"));
  }
  return out;
}

// YouJizz : {"quality":"720","filename":"host/path.mp4"}
function youjizzLinks(page, pageUrl) {
  const out = [];
  const re = /"quality"\s*:\s*"([^"]*)"\s*,\s*"filename"\s*:\s*"((?:[^"]|\\")*)"/gi;
  let m;
  while ((m = re.exec(page)) !== null) {
    const file = String(m[2] || "").replace(/\\/g, "");
    if (!file) continue;
    const url = /^https?:\/\//i.test(file) ? file : "https://" + file.replace(/^\/+/, "");
    out.push(linkObject(url, m[1] + "p", SITE.base + "/"));
  }
  return out;
}

// Sxyprn : data-vnfo JSON, chemins relatifs signés par un jeton dérivé
// des segments, puis redirection vers le flux final.
function sxyDigitSum(s) {
  let sum = 0;
  for (const c of String(s || "")) if (c >= "0" && c <= "9") sum += Number(c);
  return sum;
}

function base64UrlOf(str) {
  const bytes = unescape(encodeURIComponent(str));
  const alphabet =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes.charCodeAt(i);
    const b = i + 1 < bytes.length ? bytes.charCodeAt(i + 1) : 0;
    const c = i + 2 < bytes.length ? bytes.charCodeAt(i + 2) : 0;
    out += alphabet[a >> 2];
    out += alphabet[((a & 3) << 4) | (b >> 4)];
    out += i + 1 < bytes.length ? alphabet[((b & 15) << 2) | (c >> 6)] : "=";
    out += i + 2 < bytes.length ? alphabet[c & 63] : "=";
  }
  return out.replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, ".");
}

async function sxyprnLinks(page, pageUrl) {
  const m = /data-vnfo\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(page);
  if (!m) return [];
  let data = null;
  try {
    data = JSON.parse(cleanText(m[1] || m[2] || "").replace(/&quot;/g, '"'));
  } catch (e) {
    try {
      data = JSON.parse((m[1] || m[2] || "").replace(/&quot;/g, '"'));
    } catch (e2) {}
  }
  if (!data) return [];
  const hostMatch = /^https?:\/\/([^/]+)/i.exec(pageUrl);
  const host = hostMatch ? hostMatch[1] : "sxyprn.com";
  const out = [];
  for (const key in data) {
    const parts = String(data[key] || "").split("/");
    if (parts.length < 8) continue;
    const seg6 = sxyDigitSum(parts[6]);
    const seg7 = sxyDigitSum(parts[7]);
    const token = base64UrlOf(seg6 + "-" + host + "-" + seg7);
    parts[1] = parts[1] + "8/" + token;
    const ts = parseInt(parts[5], 10);
    if (isFinite(ts)) parts[5] = String(ts - (seg6 + seg7));
    const cdnUrl = "https://" + host + parts.join("/");
    try {
      const headers = JSON.stringify(headersFor(pageUrl));
      const raw = await http.getFull(cdnUrl, headers);
      const res = JSON.parse(raw);
      const location =
        (res.headers && (res.headers.location || res.headers.Location)) ||
        res.finalUrl ||
        "";
      if (location && location !== cdnUrl) {
        out.push(linkObject(absUrl(location, pageUrl), key, pageUrl));
      }
    } catch (e) {
      if (isChallenge(e)) throw e;
      log("sxyprn redirection en échec : " + e);
    }
  }
  return out;
}

// FullPorner : iframe /player/<id>/<drapeau qualités> -> xiaoshenke.net
function fullpornerLinks(page, pageUrl) {
  const out = [];
  const re = /\/(?:video|player)\/([^/"']+)\/(\d+)/g;
  let m;
  while ((m = re.exec(page)) !== null) {
    const flag = parseInt(m[2], 10);
    if (!flag || flag > 15) continue;
    const reversedId = String(m[1]).split("").reverse().join("");
    for (const pair of [[1, 360], [2, 480], [4, 720], [8, 1080]]) {
      if (flag & pair[0]) {
        const link = linkObject(
          "https://xiaoshenke.net/vid/" + reversedId + "/" + pair[1],
          pair[1] + "p",
          "https://xiaoshenke.net/"
        );
        link.headers = { Referer: "https://xiaoshenke.net/" };
        out.push(link);
      }
    }
    if (out.length > 0) break;
  }
  return out;
}

// Allpornstream : payload RSC initialPost ... "link":[[...,"https://..."]]
// Les liens pointent vers des hébergeurs : on les rend comme lecteurs
// embarqués à résoudre par les extracteurs natifs.
function allpornstreamEmbeds(page) {
  const start = page.indexOf("initialPost");
  if (start < 0) return [];
  const slice = page
    .substring(start, start + 200000)
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, "\\");
  const linkMatch = /"link":\[(.*?)\],"direct"/.exec(slice);
  if (!linkMatch) return [];
  const out = [];
  const re = /\["[^"]*","(https:\/\/[^"]+)"\]/g;
  let m;
  while ((m = re.exec(linkMatch[1])) !== null) {
    if (out.indexOf(m[1]) < 0) out.push(m[1]);
  }
  return out;
}

// Javtiful : script#watch-config { playback: { endpoint, ticket } },
// POST ticket -> { sources: [{src, size}], renewTicket? }
async function javtifulLinks(page, pageUrl) {
  const scriptMatch =
    /<script[^>]+id=["']watch-config["'][^>]*>([\s\S]*?)<\/script>/i.exec(page);
  if (!scriptMatch) return [];
  let config = null;
  try {
    config = JSON.parse(scriptMatch[1].trim());
  } catch (e) {
    return [];
  }
  const playback = config && config.playback;
  if (!playback) return [];
  // Le site ne fournit plus endpoint : il se déduit de l'id vidéo.
  const vid = config.videoId || (pageUrl.match(/\/video\/(\d+)\//) || [])[1];
  const endpoint = absUrl(
    playback.endpoint || (vid ? "/video/" + vid + "/playback" : ""), pageUrl);
  if (!endpoint) return [];
  let ticket = String(playback.ticket || "");
  for (let attempt = 0; attempt < 2; attempt++) {
    let body = "";
    try {
      const headers = headersFor(pageUrl, {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        Accept: "application/json",
        "X-Requested-With": "XMLHttpRequest",
        Origin: SITE.base,
      });
      body = await http.post(
        endpoint,
        "ticket=" + encodeURIComponent(ticket),
        JSON.stringify(headers)
      );
    } catch (e) {
      if (isChallenge(e)) throw e;
      log("javtiful playback en échec : " + e);
      return [];
    }
    let data = null;
    try {
      data = JSON.parse(body);
    } catch (e) {}
    if (!data) return [];
    if (data.renewTicket && attempt === 0 && !(data.sources || []).length) {
      ticket = String(data.renewTicket);
      continue;
    }
    const out = [];
    for (const source of data.sources || []) {
      const src = absUrl(source && source.src, pageUrl);
      if (src) {
        out.push(
          linkObject(src, source.size ? String(source.size) + "p" : src, pageUrl)
        );
      }
    }
    return out;
  }
  return [];
}

// RedGIFs : API v2 avec jeton temporaire.
let redgifsToken = "";
let redgifsTokenAt = 0;

async function redgifsAuth() {
  if (redgifsToken && Date.now() - redgifsTokenAt < 600000) return redgifsToken;
  const body = await fetchPage("https://api.redgifs.com/v2/auth/temporary", SITE.base + "/");
  const data = JSON.parse(body);
  if (!data || !data.token) throw new Error("jeton RedGIFs absent");
  redgifsToken = "Bearer " + data.token;
  redgifsTokenAt = Date.now();
  return redgifsToken;
}

async function redgifsApi(path) {
  const token = await redgifsAuth();
  const headers = JSON.stringify(
    headersFor(SITE.base + "/", { Authorization: token, Accept: "application/json" })
  );
  const raw = await http.get(
    "https://api.redgifs.com/v2" + path,
    headers
  );
  return JSON.parse(raw);
}

function redgifsItem(gif) {
  if (!gif || !gif.id) return null;
  const tags = Array.isArray(gif.tags) ? gif.tags.slice(0, 3).join(" ") : "";
  return {
    id: String(gif.id),
    title: cleanText(tags) || String(gif.id),
    url: SITE.base + "/watch/" + gif.id,
    posterUrl:
      (gif.urls && (gif.urls.thumbnail || gif.urls.poster)) || null,
    type: "MOVIE",
  };
}

// ---------------------------------------------------------------------
// HanimeTV : handshake chiffré AES-256-GCM + signature SHA-256,
// en JavaScript pur (le moteur de l'application n'expose pas WebCrypto).
// ---------------------------------------------------------------------

function utf8Bytes(str) {
  const s = unescape(encodeURIComponent(String(str)));
  const out = [];
  for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i) & 0xff);
  return out;
}

function bytesToUtf8(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return decodeURIComponent(escape(s));
}

function sha256Bytes(input) {
  const K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2,
  ];
  let h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const bytes = input.slice();
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(Math.floor(bitLen / Math.pow(2, i * 8)) & 0xff);
  const rotr = (x, n) => ((x >>> n) | (x << (32 - n))) >>> 0;
  for (let block = 0; block < bytes.length; block += 64) {
    const w = new Array(64);
    for (let i = 0; i < 16; i++) {
      const j = block + i * 4;
      w[i] = ((bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3]) >>> 0;
    }
    for (let i = 16; i < 64; i++) {
      const s0 = (rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)) >>> 0;
      const s1 = (rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)) >>> 0;
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
      const ch = ((e & f) ^ (~e & g)) >>> 0;
      const t1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const t2 = (S0 + maj) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h = h.map((v, i) => (v + [a, b, c, d, e, f, g, hh][i]) >>> 0);
  }
  const out = [];
  for (const v of h) out.push((v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff);
  return out;
}

const AES_SBOX = (
  "637c777bf26b6fc53001672bfed7ab76ca82c97dfa5947f0add4a2af9ca472c0" +
  "b7fd9326363ff7cc34a5e5f171d8311504c723c31896059a071280e2eb27b275" +
  "09832c1a1b6e5aa0523bd6b329e32f8453d100ed20fcb15b6acbbe394a4c58cf" +
  "d0efaafb434d338545f9027f503c9fa851a3408f929d38f5bcb6da2110fff3d2" +
  "cd0c13ec5f974417c4a77e3d645d197360814fdc222a908846eeb814de5e0bdb" +
  "e0323a0a4906245cc2d3ac629195e479e7c8376d8dd54ea96c56f4ea657aae08" +
  "ba78252e1ca6b4c6e8dd741f4bbd8b8a703eb5664803f60e613557b986c11d9e" +
  "e1f8981169d98e949b1e87e9ce5528df8ca1890dbfe6426841992d0fb054bb16"
).match(/../g).map((x) => parseInt(x, 16));

function aes256EncryptBlock(key, block) {
  const Nk = 8, Nr = 14;
  const w = key.slice();
  const rcon = [1, 2, 4, 8, 16, 32, 64];
  for (let i = Nk; i < 4 * (Nr + 1); i++) {
    let t = w.slice((i - 1) * 4, i * 4);
    if (i % Nk === 0) {
      t = [AES_SBOX[t[1]] ^ rcon[i / Nk - 1], AES_SBOX[t[2]], AES_SBOX[t[3]], AES_SBOX[t[0]]];
    } else if (i % Nk === 4) {
      t = t.map((b) => AES_SBOX[b]);
    }
    for (let j = 0; j < 4; j++) w.push(w[(i - Nk) * 4 + j] ^ t[j]);
  }
  const s = block.slice();
  const addRound = (round) => {
    for (let i = 0; i < 16; i++) s[i] ^= w[round * 16 + i];
  };
  const xtime = (x) => ((x << 1) ^ (x & 0x80 ? 0x1b : 0)) & 0xff;
  addRound(0);
  for (let round = 1; round <= Nr; round++) {
    for (let i = 0; i < 16; i++) s[i] = AES_SBOX[s[i]];
    const t = s.slice();
    // ShiftRows : l'état est en colonnes (index = colonne*4 + ligne)
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++) s[c * 4 + r] = t[((c + r) % 4) * 4 + r];
    if (round < Nr) {
      for (let c = 0; c < 4; c++) {
        const a = s.slice(c * 4, c * 4 + 4);
        s[c * 4] = xtime(a[0]) ^ (xtime(a[1]) ^ a[1]) ^ a[2] ^ a[3];
        s[c * 4 + 1] = a[0] ^ xtime(a[1]) ^ (xtime(a[2]) ^ a[2]) ^ a[3];
        s[c * 4 + 2] = a[0] ^ a[1] ^ xtime(a[2]) ^ (xtime(a[3]) ^ a[3]);
        s[c * 4 + 3] = (xtime(a[0]) ^ a[0]) ^ a[1] ^ a[2] ^ xtime(a[3]);
      }
    }
    addRound(round);
  }
  return s;
}

function ghashMultiply(xBytes, hBytes) {
  // Multiplication dans GF(2^128), polynôme GCM, via BigInt.
  const toBig = (bytes) => {
    let v = 0n;
    for (const b of bytes) v = (v << 8n) | BigInt(b);
    return v;
  };
  let x = toBig(xBytes);
  let y = toBig(hBytes);
  let z = 0n;
  const R = 0xe1000000000000000000000000000000n;
  for (let i = 0; i < 128; i++) {
    if ((x >> BigInt(127 - i)) & 1n) z ^= y;
    const lsb = y & 1n;
    y >>= 1n;
    if (lsb) y ^= R;
  }
  const out = [];
  for (let i = 15; i >= 0; i--) out.push(Number((z >> BigInt(i * 8)) & 0xffn));
  return out;
}

function gcmCrypt(key, iv, data, aad, decrypt) {
  const H = aes256EncryptBlock(key, new Array(16).fill(0));
  const j0 = iv.concat([0, 0, 0, 1]);
  const out = [];
  let counter = 2;
  for (let offset = 0; offset < data.length; offset += 16) {
    const ctrBlock = iv.concat([
      (counter >>> 24) & 0xff, (counter >>> 16) & 0xff,
      (counter >>> 8) & 0xff, counter & 0xff,
    ]);
    const keystream = aes256EncryptBlock(key, ctrBlock);
    const chunk = data.slice(offset, offset + 16);
    for (let i = 0; i < chunk.length; i++) out.push(chunk[i] ^ keystream[i]);
    counter++;
  }
  const cipherForTag = decrypt ? data : out;
  let tagState = new Array(16).fill(0);
  const absorb = (bytes) => {
    for (let offset = 0; offset < bytes.length; offset += 16) {
      const chunk = bytes.slice(offset, offset + 16);
      while (chunk.length < 16) chunk.push(0);
      tagState = ghashMultiply(tagState.map((b, i) => b ^ chunk[i]), H);
    }
  };
  absorb(aad);
  absorb(cipherForTag);
  const lenBlock = [];
  const aadBits = aad.length * 8;
  const ctBits = cipherForTag.length * 8;
  for (let i = 7; i >= 0; i--) lenBlock.push(Math.floor(aadBits / Math.pow(2, i * 8)) & 0xff);
  for (let i = 7; i >= 0; i--) lenBlock.push(Math.floor(ctBits / Math.pow(2, i * 8)) & 0xff);
  tagState = ghashMultiply(tagState.map((b, i) => b ^ lenBlock[i]), H);
  const s = aes256EncryptBlock(key, j0);
  const tag = tagState.map((b, i) => b ^ s[i]);
  return { data: out, tag: tag };
}

function base64UrlEncodeBytes(bytes) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += alphabet[a >> 2];
    out += alphabet[((a & 3) << 4) | (b >> 4)];
    if (i + 1 < bytes.length) out += alphabet[((b & 15) << 2) | (c >> 6)];
    if (i + 2 < bytes.length) out += alphabet[c & 63];
  }
  return out;
}

function base64UrlDecodeBytes(str) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const clean = String(str || "").replace(/=+$/, "");
  const out = [];
  let buffer = 0, bits = 0;
  for (const ch of clean) {
    const value = alphabet.indexOf(ch);
    if (value < 0) continue;
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((buffer >> bits) & 0xff);
    }
  }
  return out;
}

function randomBytes(n) {
  const out = [];
  try {
    const arr = new Uint8Array(n);
    crypto.getRandomValues(arr);
    return Array.from(arr);
  } catch (e) {}
  for (let i = 0; i < n; i++) out.push(Math.floor(Math.random() * 256));
  return out;
}

async function hanimeLinks(pageUrl) {
  const slug = pageUrl.split("/videos/hentai/")[1].split(/[/?#]/)[0];
  if (!slug) return [];
  const key = sha256Bytes(utf8Bytes("htv-insecure-handshake-v1"));
  const aad = utf8Bytes("htv-insecure-v1");
  const time = String(Math.floor(Date.now() / 1000));
  const signature = sha256Bytes(
    utf8Bytes(time + ",Xkdi29," + SITE.base + ",mn2," + time)
  ).map((b) => b.toString(16).padStart(2, "0")).join("");
  const payload = JSON.stringify({
    timestamp_unix: Number(time),
    directive: "htv_player_handshake",
    slug: slug,
  });
  const iv = randomBytes(12);
  const encrypted = gcmCrypt(key, iv, utf8Bytes(payload), aad, false);
  const inner = JSON.stringify({
    v: 1,
    alg: "AES-256-GCM",
    iv: base64UrlEncodeBytes(iv),
    tag: base64UrlEncodeBytes(encrypted.tag),
    data: base64UrlEncodeBytes(encrypted.data),
  });
  const token = base64UrlEncodeBytes(utf8Bytes(inner));
  const headers = headersFor(SITE.base + "/", {
    "Content-Type": "application/json",
    Accept: "application/json",
    "x-signature-version": "web2",
    "x-signature": signature,
    "x-time": time,
    "x-csrf-token": "null",
    Origin: SITE.base,
  });
  const url = "https://auth.hanime.tv/api/v11/handshake";
  const body = JSON.stringify({ token: token });
  let xToken = "";
  if (typeof http.postFull === "function") {
    const res = JSON.parse(await http.postFull(url, body, JSON.stringify(headers)));
    xToken =
      (res.headers && (res.headers["x-token"] || res.headers["X-Token"])) || "";
    if (!xToken && res.body) {
      try { xToken = JSON.parse(res.body)["x-token"] || ""; } catch (e) {}
    }
  } else {
    const raw = await http.post(url, body, JSON.stringify(headers));
    try { xToken = JSON.parse(raw)["x-token"] || ""; } catch (e) {}
  }
  if (!xToken) {
    log("hanime : x-token absent (le pont HTTP ne rend pas les en-têtes du POST)");
    return [];
  }
  const outer = JSON.parse(bytesToUtf8(base64UrlDecodeBytes(xToken)));
  const decrypted = gcmCrypt(
    key,
    base64UrlDecodeBytes(outer.iv),
    base64UrlDecodeBytes(outer.data),
    aad,
    true
  );
  const data = JSON.parse(bytesToUtf8(decrypted.data));
  const out = [];
  for (const source of data.sources || []) {
    if (!source || !source.src || source.kind === "backup") continue;
    out.push(
      linkObject(
        source.src,
        source.height ? String(source.height) + "p" : source.label || source.src,
        SITE.base + "/"
      )
    );
  }
  return out;
}



// Liens sortants vers des hébergeurs connus (XMoviesForYou, Sxyprn...)
function externalHostLinks(page) {
  const hosts = [
    "streamtape", "mixdrop", "dood", "bigwarp", "voe", "filemoon",
    "uqload", "streamwish", "vidhide", "lulustream", "vidara",
    "upstream", "supervideo", "vidoza", "vidmoly", "mp4upload",
    "sendvid", "pixeldrain", "dailymotion", "vk.com", "earnvids",
    "filelions", "embedwish", "strwish", "myvidplay", "smoothpre",
    "videzz", "yourupload", "multiup", "lecteurvideo", "ansembed",
    "ds2play", "ds2video", "bysebuho", "f16px", "audinifer", "okhd", "tulipvid", "embedorigin", "my3cloud", "vinovo", "seen.st", "flyfile", "peeplayer", "playmogo", "framestream", "cdnly", "gogvid",
  ];
  const out = [];
  const re = /href\s*=\s*["'](https?:\/\/[^"']+)["']/gi;
  let m;
  while ((m = re.exec(page)) !== null) {
    const url = cleanText(m[1]);
    const host = (/^https?:\/\/([^/]+)/i.exec(url) || [])[1] || "";
    if (hosts.some((h) => host.indexOf(h) >= 0) && out.indexOf(url) < 0) {
      out.push(url);
    }
  }
  return out;
}

// JavGuru : "iframe_url":"<base64>" dans la fiche
function iframeUrlEmbeds(page) {
  const out = [];
  const re = /"iframe_url"\s*:\s*"([^"]*)"/gi;
  let m;
  while ((m = re.exec(page)) !== null) {
    try {
      const decoded = bytesToUtf8(base64UrlDecodeBytes(
        m[1].replace(/\+/g, "-").replace(/\//g, "_")
      ));
      if (/^https?:\/\//i.test(decoded) && out.indexOf(decoded) < 0) {
        out.push(decoded);
      }
    } catch (e) {}
  }
  return out;
}

// PornWatch : serveurs dans l'attribut data-servers (JSON) et liens
// a.hlm-btn de la fiche.
function dataServersEmbeds(page) {
  const out = [];
  const attrRe = /data-servers\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  let m;
  while ((m = attrRe.exec(page)) !== null) {
    const raw = (m[1] || m[2] || "").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\\\//g, "/");
    const urlRe = /https?:\/\/[^\s"'<>\\]+/gi;
    let u;
    while ((u = urlRe.exec(raw)) !== null) {
      const url = u[0].replace(/\\\//g, "/");
      if (out.indexOf(url) < 0) out.push(url);
    }
  }
  const btnRe = /<a\b[^>]*class\s*=\s*["'][^"']*hlm-btn[^"']*["'][^>]*>/gi;
  while ((m = btnRe.exec(page)) !== null) {
    const href = /href\s*=\s*["']([^"']+)["']/i.exec(m[0]);
    if (href) {
      const url = absUrl(href[1], SITE.base + "/");
      if (url && out.indexOf(url) < 0) out.push(url);
    }
  }
  return out;
}

// TubePornClassic : /api/videofile.php?video_id=<id> rend un video_url
// encodé base64 avec homoglyphes cyrilliques.
async function tubePornClassicLinks(pageUrl) {
  const idMatch = /\/videos\/(\d+)\//.exec(pageUrl);
  if (!idMatch) return [];
  const apiUrl =
    SITE.base + "/api/videofile.php?video_id=" + idMatch[1] +
    "&lifetime=8640000";
  const body = await fetchPage(apiUrl, pageUrl);
  const match = /"video_url"\s*:\s*"(.*?)"/.exec(body);
  if (!match) return [];
  const clean = match[1]
    .replace(/\\u0410/g, "A").replace(/\\u0412/g, "B")
    .replace(/\\u0421/g, "C").replace(/\\u0415/g, "E")
    .replace(/\\u041d/g, "H").replace(/\\u041a/gi, "K")
    .replace(/\\u041c/gi, "M").replace(/\\u041e/gi, "O")
    .replace(/\\u0420/g, "P").replace(/\\u0422/g, "T")
    .replace(/\\u0425/g, "X").replace(/\\u0430/g, "a")
    .replace(/\\u0441/g, "c").replace(/\\u0445/g, "x")
    .replace(/\\u0443/g, "y")
    .replace(/А/g, "A").replace(/В/g, "B").replace(/С/g, "C")
    .replace(/Е/g, "E").replace(/М/g, "M").replace(/О/g, "O")
    .replace(/Р/g, "P")
    .replace(/,/g, "/").replace(/~/g, "=")
    .replace(/-/g, "+").replace(/_/g, "/").trim();
  let path = "";
  try {
    path = bytesToUtf8(base64UrlDecodeBytes(
      clean.replace(/\+/g, "-").replace(/\//g, "_")
    ));
  } catch (e) {}
  if (!path) return [];
  const full = /^https?:\/\//i.test(path) ? path : SITE.base + path;
  try {
    const raw = await http.getFull(full, JSON.stringify(headersFor(SITE.base + "/")));
    const res = JSON.parse(raw);
    const location =
      (res.headers && (res.headers.location || res.headers.Location)) ||
      res.finalUrl || full;
    return [linkObject(location, "720p", SITE.base + "/")];
  } catch (e) {
    if (isChallenge(e)) throw e;
    return [linkObject(full, "720p", SITE.base + "/")];
  }
}

async function eighteenEuLinks(page, pageUrl) {
  const out = [];
  const watches = [];
  const wre = /href\s*=\s*["']([^"']*\/watch\/[^"']+)["']/gi; let wm;
  while ((wm = wre.exec(page)) !== null) {
    const u = absUrl(wm[1].replace(/&amp;/g, "&"), pageUrl);
    if (!watches.includes(u)) watches.push(u);
  }
  if (/\/watch\//.test(pageUrl) && !watches.includes(pageUrl)) watches.unshift(pageUrl);
  for (const watchUrl of watches.slice(0, 3)) {
    try {
      const body = watchUrl === pageUrl ? page : await fetchPage(watchUrl, pageUrl);
      let slug = (/__slug\s*=\s*["']([^"']+)["']/.exec(body) || [])[1] || "";
      if (!slug) slug = (watchUrl.split("/watch/")[1] || "").split(/[/?#]/)[0];
      const eps = [];
      const re = /data-ep\s*=\s*["']([^"']+)["']/gi; let m;
      while ((m = re.exec(body)) !== null) if (!eps.includes(m[1])) eps.push(m[1]);
      const ep2 = /["']ep(?:isode)?["']\s*:\s*["']?([A-Za-z0-9_-]+)/gi;
      while ((m = ep2.exec(body)) !== null) if (!eps.includes(m[1])) eps.push(m[1]);
      for (const ep of eps.slice(0, 6)) {
        try {
          const api = SITE.base + "/api/v1/episodes/" + encodeURIComponent(ep) +
            "/sources?slug=" + encodeURIComponent(slug);
          const data = JSON.parse(await fetchPage(api, watchUrl));
          for (const src of (data && data.sources) || []) {
            if (src && (src.file || src.url)) out.push(linkObject(src.file || src.url, src.label || src.quality || "", watchUrl));
          }
        } catch (e) {}
        if (out.length) break;
      }
    } catch (e) {}
    if (out.length) break;
  }
  return out;
}

async function siteSpecificLinks(page, pageUrl) {
  // PornHat publie des adresses finissant en .mp4/ qui redirigent en réalité
  // vers une playlist HLS adaptative. Résoudre ici la redirection évite que le
  // lecteur et le téléchargeur traitent à tort la playlist comme un fichier MP4.
  if (SITE.id.indexOf("pornhat") >= 0 && typeof http.getFull === "function") {
    const advertised = directLinksFrom(page, pageUrl);
    if (advertised.length > 0) {
      try {
        const raw = await http.getFull(
          advertised[0].url,
          JSON.stringify(headersFor(pageUrl, { Range: "bytes=0-4095" }))
        );
        const res = JSON.parse(raw);
        const contentType = String((res.headers &&
          (res.headers["content-type"] || res.headers["Content-Type"])) || "");
        const isHls = /mpegurl/i.test(contentType) || /^#EXTM3U/m.test(res.body || "");
        const link = advertised[0];
        link.url = res.finalUrl || link.url;
        if (isHls) link.streamType = "HLS";
        return [link];
      } catch (e) { log("pornhat redirect : " + e); }
    }
  }
  if (/18eu\.net/i.test(SITE.base)) {
    const links = await eighteenEuLinks(page, pageUrl);
    if (links.length) return links;
  }
  const candidates = [];
  try {
    candidates.push.apply(candidates, kvsLinks(page, pageUrl));
  } catch (e) { log("kvs : " + e); }
  if (SITE.id.indexOf("spankbang") >= 0) {
    try { candidates.push.apply(candidates, streamDataLinks(page, pageUrl)); }
    catch (e) { log("stream_data : " + e); }
  }
  if (SITE.id.indexOf("youjizz") >= 0) {
    try { candidates.push.apply(candidates, youjizzLinks(page, pageUrl)); }
    catch (e) { log("youjizz : " + e); }
  }
  if (SITE.id.indexOf("fullporner") >= 0) {
    try { candidates.push.apply(candidates, fullpornerLinks(page, pageUrl)); }
    catch (e) { log("fullporner : " + e); }
  }
  if (candidates.length > 0) return candidates;

  if (SITE.id.indexOf("javtiful") >= 0) {
    const links = await javtifulLinks(page, pageUrl);
    if (links.length > 0) return links;
  }
  if (SITE.id.indexOf("tubepornclassic") >= 0) {
    const links = await tubePornClassicLinks(pageUrl);
    if (links.length > 0) return links;
  }
  if (SITE.id.indexOf("sxyprn") >= 0) {
    const links = await sxyprnLinks(page, pageUrl);
    if (links.length > 0) return links;
  }
  return [];
}


// ---------------------------------------------------------------------
// Extracteurs d'hébergeurs intégrés : tous les serveurs, sans dépendre
// du pack extracteurs. Packer Dean Edwards, base64, iframes imbriquées,
// motifs Doodstream / Streamtape / Pixeldrain / Dailymotion.
// ---------------------------------------------------------------------

function unpackPacker(page) {
  const out = [];
  const re = /eval\(function\(p,a,c,k,e,[dr]\)\{[\s\S]*?\}\('([\s\S]*?)',(\d+),(\d+),'([^']*)'\.split\('\|'\)/g;
  let m;
  while ((m = re.exec(page)) !== null) {
    try {
      let payload = m[1].replace(/\\'/g, "'").replace(/\\\\/g, "\\");
      const radix = Number(m[2]);
      const count = Number(m[3]);
      const words = m[4].split("|");
      const encode = function (n) {
        return (n < radix ? "" : encode(Math.floor(n / radix))) +
          ((n = n % radix) > 35 ? String.fromCharCode(n + 29) : n.toString(36));
      };
      const dict = {};
      for (let i = count - 1; i >= 0; i--) {
        dict[encode(i)] = words[i] || encode(i);
      }
      payload = payload.replace(/\b\w+\b/g, function (w) {
        return dict[w] || w;
      });
      out.push(payload);
    } catch (e) {}
  }
  return out.join("\n");
}

function base64Blobs(page) {
  const out = [];
  const re = /["']([A-Za-z0-9+/=_-]{40,})["']/g;
  let m;
  let n = 0;
  while ((m = re.exec(page)) !== null && n < 40) {
    try {
      const decoded = bytesToUtf8(base64UrlDecodeBytes(m[1]));
      if (/https?:\/\//.test(decoded) && /\.(m3u8|mp4|webm)/i.test(decoded)) {
        out.push(decoded);
        n++;
      }
    } catch (e) {}
  }
  return out.join("\n");
}

async function hostSpecificLinks(embed, body, pageUrl) {
  const out = [];
  const host = (/^https?:\/\/([^/]+)/i.exec(embed) || [])[1] || "";
  // Doodstream : /pass_md5/<id>/<token> puis suffixe aléatoire.
  const pass = /\/pass_md5\/([^"'\s]+)/.exec(body);
  if (pass) {
    try {
      const base = "https://" + host + "/pass_md5/" + pass[1];
      const got = await fetchPage(base, embed);
      const suffix = Math.random().toString(36).slice(2, 12);
      const token = pass[1].split("/").pop();
      if (/^https?:\/\//.test(got.trim())) {
        out.push(linkObject(got.trim() + suffix + "?token=" + token, "", embed));
      }
    } catch (e) {}
  }
  // Streamtape : get_video dans le JS de la page.
  const gv = /get_video\?[^"'\s]+/.exec(body.replace(/&amp;/g, "&"));
  if (gv && /streamtape/i.test(host)) {
    out.push(linkObject("https://" + host + "/" + gv[0], "", embed));
  }
  // Pixeldrain : API publique.
  const pd = /pixeldrain\.com\/u\/([A-Za-z0-9]+)/.exec(embed);
  if (pd) {
    out.push(linkObject("https://pixeldrain.com/api/file/" + pd[1] + "?download", "", embed));
  }
  // Dailymotion : métadonnées publiques.
  const dm = /dailymotion\.com\/(?:embed\/video|video)\/([A-Za-z0-9]+)/.exec(embed);
  if (dm) {
    try {
      const meta = JSON.parse(await fetchPage(
        "https://www.dailymotion.com/player/metadata/video/" + dm[1], embed));
      const quals = (meta && meta.qualities) || {};
      for (const q of Object.keys(quals)) {
        for (const item of quals[q] || []) {
          if (item && item.url) out.push(linkObject(item.url, q + "p", embed));
        }
      }
    } catch (e) {}
  }
  // Lecteur JWPlayer avec API JSON : var API_URL = "https://.../url.php?id=.."
  const apiUrl = /API_URL\s*=\s*["'](https?:\/\/[^"']+)["']/.exec(body);
  if (apiUrl) {
    try {
      const data = JSON.parse(await fetchPage(apiUrl[1].replace(/&amp;/g, "&"), embed));
      const urls = [];
      if (data && data.url) urls.push(data.url);
      if (data && data.file) urls.push(data.file);
      for (const src of (data && data.sources) || []) if (src && (src.file || src.url)) urls.push(src.file || src.url);
      for (const u of urls) out.push(linkObject(u, "", embed));
    } catch (e) {}
  }
  // Lecteur JWPlayer POST ajax_sources.php {vid:hash, alternative, ord}
  if (/ajax_sources\.php/.test(body)) {
    const baseM = /baseURL\s*=\s*["']([^"']+)["']/.exec(body);
    const hashM = /var\s+hash\s*=\s*["']([^"']+)["']/.exec(body);
    const altM = /alternative\s*[:=]\s*["']?([A-Za-z0-9_-]*)/.exec(body);
    if (baseM && hashM) {
      let alternative = altM ? altM[1] : "";
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const form = "vid=" + encodeURIComponent(hashM[1]) +
            "&alternative=" + encodeURIComponent(alternative) + "&ord=" + attempt;
          const raw = await http.post(absUrl(baseM[1], embed) + "ajax_sources.php", form,
            JSON.stringify({ "Content-Type": "application/x-www-form-urlencoded",
              Referer: embed, "X-Requested-With": "XMLHttpRequest" }));
          const data = JSON.parse(raw);
          for (const src of (data && data.source) || []) {
            if (src && src.file) out.push(linkObject(src.file, src.label || "", embed));
          }
          if (out.length || !data || data.status !== false) break;
          if (data.alternative !== undefined) alternative = String(data.alternative);
        } catch (e) { break; }
      }
    }
  }
  return out;
}

async function resolveEmbedDeep(embed, pageUrl, depth) {
  const out = [];
  const seen = new Set();
  const addAll = function (links) {
    for (const link of links || []) {
      if (link && link.url && !seen.has(link.url)) {
        seen.add(link.url);
        out.push(link);
      }
    }
  };
  let body = "";
  try {
    body = await fetchPage(embed, pageUrl);
  } catch (e) {
    if (isChallenge(e)) throw e;
    return out;
  }
  const enriched = body + "\n" + unpackPacker(body) + "\n" + base64Blobs(body);
  addAll(directLinksFrom(enriched, embed));
  addAll(await hostSpecificLinks(embed, enriched, pageUrl));
  if (out.length === 0 && depth < 2) {
    for (const inner of embedUrlsFrom(enriched, embed).slice(0, 6)) {
      if (inner === embed) continue;
      addAll(await resolveEmbedDeep(inner, embed, depth + 1));
      if (out.length >= 12) break;
    }
  }
  // Dernier recours : pack extracteurs de l'application s'il est là.
  if (out.length === 0 && typeof extractors !== "undefined" && extractors.resolve) {
    try {
      addAll(JSON.parse(await extractors.resolve(embed, pageUrl)) || []);
    } catch (e) {
      if (isChallenge(e)) throw e;
    }
  }
  return out;
}



async function expandQualities(links, pageUrl) {
  const out = links.slice();
  const seen = new Set(out.map(function (l) { return l.url; }));
  for (const link of links) {
    if (!/\.m3u8(\?|$)/i.test(link.url)) continue;
    try {
      const body = await fetchPage(link.url, pageUrl);
      const lines = body.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        if (!/#EXT-X-STREAM-INF/i.test(lines[i])) continue;
        const res = (/RESOLUTION=\d+x(\d+)/i.exec(lines[i]) || [])[1];
        const bw = (/BANDWIDTH=(\d+)/i.exec(lines[i]) || [])[1];
        let uri = "";
        for (let j = i + 1; j < lines.length; j++) {
          if (lines[j].trim() && lines[j].trim()[0] !== "#") { uri = lines[j].trim(); break; }
        }
        if (!uri) continue;
        const url = absUrl(uri, link.url);
        if (seen.has(url)) continue;
        seen.add(url);
        out.push(linkObject(url, res ? res + "p" : (bw ? Math.round(Number(bw) / 1000) + "kbps" : ""), pageUrl));
      }
    } catch (e) {}
  }
  return out;
}

async function loadLinks(payloadJson) {
  let req = {};
  try {
    req = JSON.parse(payloadJson || "{}");
  } catch (e) {}
  let info = {};
  try {
    info = JSON.parse(hexDecode(req.data || "")) || {};
  } catch (e) {}
  const pageUrl = absUrl(info.url || req.url || "");
  if (!pageUrl) return [];
  if (info.m3u) {
    return [{ url: pageUrl, streamType: "HLS", quality: "Live", server: SITE.name || "Playlist", headers: {}, subtitles: [], audioLang: null }];
  }

  if (isMovieBox()) {
    try { const links = await movieBoxLinks(pageUrl, info); if (links.length) return links; }
    catch (e) { log("moviebox play : " + e); }
  }
  if (SITE.id.indexOf("hanimetv") >= 0) {
    const links = await hanimeLinks(pageUrl);
    if (links.length > 0) return links;
  }

  if (SITE.api === "redgifs") {
    const id = pageUrl.split("/watch/")[1].split(/[/?#]/)[0].toLowerCase();
    const data = await redgifsApi("/gifs/" + encodeURIComponent(id));
    const urls = (data && data.gif && data.gif.urls) || {};
    const out = [];
    if (urls.hd) out.push(linkObject(urls.hd, "1080p", SITE.base + "/"));
    if (urls.sd) out.push(linkObject(urls.sd, "480p", SITE.base + "/"));
    return out;
  }

  let body = "";
  try {
    body = await fetchPage(pageUrl, SITE.base + "/");
  } catch (e) {
    if (isChallenge(e)) throw e;
    log("page du lecteur illisible : " + e);
    return [];
  }

  const collected = [];
  const seenAll = new Set();
  function collect(links) {
    for (const link of links || []) {
      if (!link || !link.url) continue;
      // Certains lecteurs KVS publient la même ressource avec et sans slash
      // après l'extension. Cette forme canonique évite les doublons sans
      // toucher aux paramètres signés.
      const key = String(link.url).replace(/\.(m3u8|mp4|webm)\/(?=([?#]|$))/i, ".$1");
      if (!seenAll.has(key)) { seenAll.add(key); collected.push(link); }
    }
  }
  const specific = await siteSpecificLinks(body, pageUrl);
  collect(specific);
  // Un extracteur spécifique connaît mieux le lecteur que le balayage HTML
  // générique (qui retrouve souvent les mêmes URL sans leur jeton signé).
  if (specific.length > 0) return collected;
  collect(directLinksFrom(body, pageUrl));

  // Une source directe est déjà résolue : ne pas explorer les iframes et
  // data-src publicitaires de la page. Cela évite de présenter des bandes-
  // annonces comme épisodes et réduit fortement les requêtes inutiles.
  if (collected.length > 0) return collected;

  // Pas de flux direct : confier les lecteurs embarqués aux
  // extracteurs natifs de l'application (pack extracteurs).
  const embeds = embedUrlsFrom(body, pageUrl)
    .concat(allpornstreamEmbeds(body))
    .concat(externalHostLinks(body))
    .concat(iframeUrlEmbeds(body))
    .concat(dataServersEmbeds(body));
  log("aucun flux direct, " + embeds.length + " lecteur(s) embarqué(s)");
  const out = collected;
  const seen = seenAll;
  // Tous les serveurs, en parallèle par paquets de 4 pour ne pas ramer.
  for (let i = 0; i < embeds.length; i += 4) {
    const batch = embeds.slice(i, i + 4);
    const results = await Promise.all(batch.map(async function (embed) {
      try {
        return await resolveEmbedDeep(embed, pageUrl, 0);
      } catch (e) {
        if (isChallenge(e)) throw e;
        log("extracteur en échec pour " + embed + " : " + e);
        return [];
      }
    }));
    for (const links of results) {
      for (const link of links) {
        if (!seen.has(link.url)) {
          seen.add(link.url);
          out.push(link);
        }
      }
    }
  }
  return out;
}

// Export global explicite : si le moteur évalue ce fichier comme un
// module, les déclarations de haut niveau restent locales et
// l'application ne voit aucune fonction.

// Compatibilité pack JS officiel : l'application peut nous appeler
// comme extracteur, et nous appelons le pack en dernier recours.
async function resolveExtractor(url, referer) {
  const links = await resolveEmbedDeep(url, referer || SITE.base, 0);
  return JSON.stringify(links);
}
function settings() { return []; }
try { globalThis.categories = categories; } catch (e) {}
try { globalThis.getMainPage = getMainPage; } catch (e) {}
try { globalThis.search = search; } catch (e) {}
try { globalThis.load = load; } catch (e) {}
try { globalThis.loadLinks = loadLinks; } catch (e) {}
try { globalThis.resolveExtractor = resolveExtractor; } catch (e) {}
try { globalThis.settings = settings; } catch (e) {}
