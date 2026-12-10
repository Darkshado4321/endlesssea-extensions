// @manifest {"id":"dev.endlesssea.pack.extractors","name":"Pack Extracteurs","version":3,"versionName":"1.1.0","apiVersion":1,"languages":["fr"],"types":[],"author":{"name":"Darkshado4321","url":"https://github.com/Darkshado4321/endlesssea-extensions"},"description":{"fr":"30 extracteurs d'hebergeurs, mis a jour sans republier l'application.","en":"30 host extractors, updated without republishing the app."},"sourceUrl":"https://github.com/Darkshado4321/endlesssea-extensions","nsfw":false,"capabilities":{"search":false,"servers":true,"subtitles":true,"downloads":false,"auth":false}}
// @extractors [{"name":"Uqload","mainUrl":"https://uqload.net","hosts":["uqload.net","uqload.cx","uqload.ws","uqload.io","uqload.to","uqload.co","uqload.com"],"priority":10,"requiresReferer":true},{"name":"DoodStream","mainUrl":"https://dood.yt","hosts":["dood.yt","dood.to","dood.so","dood.la","dood.ws","dood.re","dood.sh","dood.watch","dood.wf","do7go.com","ds2play.com","ds2video.com","d000d.com","d0000d.com","doodstream.com","myvidplay.com"],"priority":10,"requiresReferer":true},{"name":"Voe","mainUrl":"https://voe.sx","hosts":["voe.sx","voe.to","voe.bar","voe-unblock.net","audinifer.com","alejandro.com","lauradaydo.com","dianaavoidthey.com"],"priority":10,"requiresReferer":true},{"name":"Filemoon","mainUrl":"https://filemoon.sx","hosts":["filemoon.sx","filemoon.to","filemoon.in","filemoon.nl","moonplayer.io","kerapoxy.cc","f16px.com","bysebuho.com"],"priority":10,"requiresReferer":true},{"name":"Streamtape","mainUrl":"https://streamtape.com","hosts":["streamtape.com","streamtape.to","streamtape.net","streamtape.xyz","stapadblockuser.xyz","streamta.pe"],"priority":10,"requiresReferer":true},{"name":"Sibnet","mainUrl":"https://video.sibnet.ru","hosts":["video.sibnet.ru","sibnet.ru"],"priority":10,"requiresReferer":true},{"name":"SendVid","mainUrl":"https://sendvid.com","hosts":["sendvid.com"],"priority":10,"requiresReferer":false},{"name":"Vidmoly","mainUrl":"https://vidmoly.to","hosts":["vidmoly.to","vidmoly.me","vidmoly.net"],"priority":10,"requiresReferer":true},{"name":"Vidoza","mainUrl":"https://vidoza.net","hosts":["vidoza.net","vidoza.co","videzz.net"],"priority":10,"requiresReferer":true},{"name":"OkRu","mainUrl":"https://ok.ru","hosts":["ok.ru","odnoklassniki.ru"],"priority":10,"requiresReferer":true},{"name":"MultiUp","mainUrl":"https://multiup.io","hosts":["multiup.io","multiup.us","1.multiup.us","multiup.org"],"priority":10,"requiresReferer":true},{"name":"Mixdrop","mainUrl":"https://mixdrop.ag","hosts":["mixdrop.ag","mixdrop.co","mixdrop.to","mixdrop.sx","mixdrop.ch","mixdrop.ps","mdy48tn97.com","mdfx9dc8n.net"],"priority":10,"requiresReferer":true},{"name":"Mp4Upload","mainUrl":"https://www.mp4upload.com","hosts":["mp4upload.com"],"priority":10,"requiresReferer":true},{"name":"StreamWish","mainUrl":"https://streamwish.to","hosts":["streamwish.to","streamwish.com","wishfast.top","awish.pro","dwish.pro","mwish.pro","strwish.com","embedwish.com","vidhide.com","vidhidepro.com"],"priority":10,"requiresReferer":true},{"name":"Filelions","mainUrl":"https://filelions.to","hosts":["filelions.to","filelions.online","filelions.live","filelions.site","alions.pro","dlions.pro"],"priority":10,"requiresReferer":true},{"name":"LuluStream","mainUrl":"https://lulustream.com","hosts":["lulustream.com","luluvdo.com","luluvid.com"],"priority":10,"requiresReferer":true},{"name":"Upstream","mainUrl":"https://upstream.to","hosts":["upstream.to"],"priority":10,"requiresReferer":true},{"name":"YourUpload","mainUrl":"https://www.yourupload.com","hosts":["yourupload.com"],"priority":10,"requiresReferer":true},{"name":"Pixeldrain","mainUrl":"https://pixeldrain.com","hosts":["pixeldrain.com"],"priority":10,"requiresReferer":false},{"name":"SuperVideo","mainUrl":"https://supervideo.cc","hosts":["supervideo.cc","supervideo.tv","supervideo.xyz"],"priority":10,"requiresReferer":true},{"name":"VK Video","mainUrl":"https://vk.com","hosts":["vk.com","vkvideo.ru","vk.ru","m.vk.com"],"priority":10,"requiresReferer":true},{"name":"Vidzy","mainUrl":"https://vidzy.org","hosts":["vidzy.org","vidzy.to"],"priority":10,"requiresReferer":true},{"name":"Vidara","mainUrl":"https://vidara.to","hosts":["vidara.to","vidara.so"],"priority":10,"requiresReferer":true},{"name":"Smoothpre","mainUrl":"https://smoothpre.com","hosts":["smoothpre.com","movearnpre.com","premilkyway.com","earnvids.com","minochinos.com"],"priority":10,"requiresReferer":true},{"name":"FSvid","mainUrl":"https://fsvid.lol","hosts":["fsvid.lol","fsvid.to","fsvid.cc"],"priority":10,"requiresReferer":true},{"name":"Lecteur","mainUrl":"https://lecteurvideo.com","hosts":["lecteurvideo.com","lecteur.video","my.lecteurvideo.com"],"priority":10,"requiresReferer":true},{"name":"Dailymotion","mainUrl":"https://www.dailymotion.com","hosts":["dailymotion.com","dai.ly","geo.dailymotion.com"],"priority":10,"requiresReferer":false},{"name":"MyVi","mainUrl":"https://myvi.ru","hosts":["myvi.ru","myvi.top","myvi.tv","myvi.xyz"],"priority":10,"requiresReferer":true},{"name":"MailRu","mainUrl":"https://my.mail.ru","hosts":["my.mail.ru","mail.ru"],"priority":10,"requiresReferer":true},{"name":"RuTube","mainUrl":"https://rutube.ru","hosts":["rutube.ru"],"priority":10,"requiresReferer":false}]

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

function isLikelyNonMediaAsset(url) {
  const l = url.toLowerCase();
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
  const res = await fetchPage(url, referer || url);
  if (!res) return [];
  const pageUrl = res.finalUrl || url;
  return extractMediaLinks(res.body, pageUrl, name, { Referer: pageUrl });
}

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
  const redirect = /window\.location\.href\s*=\s*['"](https?:\/\/[^'"]+)['"]/.exec(res.body);
  if (redirect) {
    const hop = await fetchPage(redirect[1], res.finalUrl);
    if (hop) res = hop;
  }
  const pageUrl = res.finalUrl || url;
  const b64 = /['"]hls['"]\s*:\s*['"]([A-Za-z0-9+/=]{24,})['"]/.exec(res.body);
  if (b64) {
    let decoded = "";
    try { decoded = atob(b64[1]); } catch (e) { decoded = ""; }
    if (decoded.startsWith("http")) {
      return single(decoded, "Voe", decoded.includes(".m3u8") ? "HLS" : "DIRECT_FILE", null, { Referer: pageUrl });
    }
  }
  return extractMediaLinks(res.body, pageUrl, "Voe", { Referer: pageUrl });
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

async function vidmoly(url, referer) {
  const normalized = url.replace("/w/", "/embed-");
  const res = await fetchPage(normalized, referer || "https://vidmoly.to/");
  if (!res) return [];
  const pageUrl = res.finalUrl || normalized;
  return extractMediaLinks(res.body, pageUrl, "Vidmoly", { Referer: pageUrl });
}

async function okRu(url, referer) {
  const res = await fetchPage(url, referer || "https://ok.ru/");
  if (!res) return [];
  const dataOptions = dom(res.body, res.finalUrl || url).attr("[data-options]", "data-options");
  if (!dataOptions) return [];
  let meta;
  try {
    const root = JSON.parse(dataOptions);
    meta = JSON.parse(root.flashvars.metadata);
  } catch (e) {
    return [];
  }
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

// ---------------------------------------------------------------------------
// Aiguillage
// ---------------------------------------------------------------------------

const HANDLERS = {
  "DoodStream": doodStream,
  "Voe": voe,
  "Filemoon": filemoon,
  "Streamtape": streamtape,
  "Sibnet": sibnet,
  "SendVid": sendVid,
  "Vidmoly": vidmoly,
  "OkRu": okRu,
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
};

/**
 * Les 12 hébergeurs restants (Uqload, Vidoza, StreamWish, Filelions,
 * LuluStream, Upstream, SuperVideo, Vidzy, Vidara, Smoothpre, FSvid, Lecteur)
 * exposent leur lecteur en clair ou derrière un simple packer : la pêche
 * générique suffit, inutile d'écrire douze fois le même code.
 */
async function resolveExtractor(name, url, referer) {
  const handler = HANDLERS[name];
  try {
    if (handler) return await handler(url, referer);
    return await genericPage(name, url, referer);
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
