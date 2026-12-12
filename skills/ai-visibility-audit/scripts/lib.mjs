// Shared helpers for the ai-visibility-audit scripts. Node 20+, standard library only.

import { readFileSync, existsSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** True when the module is the script node was asked to run, through a symlink too (plugin installs). */
export function isMain(metaUrl) {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}

/** Minimal flag parser: positional args, `--key value` and bare `--flag`. */
export function parseArgs(argv, booleans = []) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) {
      out._.push(arg);
      continue;
    }
    const eq = arg.indexOf("=");
    if (eq !== -1) {
      out[arg.slice(2, eq)] = arg.slice(eq + 1);
    } else if (booleans.includes(arg.slice(2))) {
      out[arg.slice(2)] = true;
    } else {
      out[arg.slice(2)] = argv[++i];
    }
  }
  return out;
}

export function readJson(path, fallback) {
  if (!existsSync(path)) {
    if (fallback !== undefined) return fallback;
    throw new Error(`missing file: ${path}`);
  }
  return JSON.parse(readFileSync(path, "utf8"));
}

// ---------------------------------------------------------------- brand

const COUNTRY_LANGUAGE = { us: "en", gb: "en", uk: "en", ca: "en", au: "en", ie: "en", ar: "es", mx: "es", es: "es", co: "es", cl: "es", pe: "es", uy: "es", ve: "es", bo: "es", br: "pt", pt: "pt", de: "de", fr: "fr", it: "it" };

/** A market id is `<country>-<language>`, the way seodraft names markets: `us-en`, `ar-es`. */
export function normalizeMarket(raw) {
  if (typeof raw === "string") {
    const [country, language] = raw.toLowerCase().split(/[-_]/);
    const lang = language || COUNTRY_LANGUAGE[country] || "en";
    return { id: `${country}-${lang}`, country: country.toUpperCase(), language: lang };
  }
  const country = String(raw.country || raw.id?.split("-")[0] || "us").toLowerCase();
  const language = String(raw.language || raw.id?.split("-")[1] || COUNTRY_LANGUAGE[country] || "en").toLowerCase();
  return { ...raw, id: `${country}-${language}`, country: country.toUpperCase(), language };
}

/**
 * Reads brand.json. Accepts our shape (`markets`) and OpenAEO's (`market`,
 * a country code), so an existing `aeo/brand.json` can be copied as is.
 */
export function normalizeBrand(raw) {
  if (!raw || !raw.brand) throw new Error("brand.json needs a brand name");
  const markets = (raw.markets?.length ? raw.markets : [raw.market || "us"]).map(normalizeMarket);
  const competitors = {};
  for (const [name, value] of Object.entries(raw.competitors || {})) {
    const entry = typeof value === "string" ? { domain: value } : value || {};
    competitors[name] = {
      domain: hostOf(entry.domain || ""),
      aliases: entry.aliases || [],
      exact_aliases: entry.exact_aliases || [],
      other_domains: (entry.other_domains || []).map(hostOf),
      case_sensitive: Boolean(entry.case_sensitive),
    };
  }
  return {
    ...raw,
    aliases: raw.aliases || [],
    // Names that are also common words ("Giro"): matched only with this exact case.
    exact_aliases: raw.exact_aliases || [],
    // A name that is also a common word ("tally" is an English verb): the name and aliases match only with their case.
    case_sensitive: Boolean(raw.case_sensitive),
    domain: hostOf(raw.domain || ""),
    // Former or secondary domains (a rename, a country domain): citations of them are own citations.
    other_domains: (raw.other_domains || []).map(hostOf),
    markets,
    competitors,
    not_confused_with: raw.not_confused_with || [],
  };
}

export function loadBrand(dir) {
  return normalizeBrand(readJson(join(dir, "brand.json")));
}

/** Every tracked brand (the audited one first) with its names and domains. */
export function trackedBrands(brand) {
  const entry = (name, b, own) => ({ name, domain: b.domain, domains: [b.domain, ...b.other_domains].filter(Boolean), aliases: b.aliases, exactAliases: b.exact_aliases, caseSensitive: b.case_sensitive, own });
  const list = [entry(brand.brand, brand, true)];
  for (const [name, c] of Object.entries(brand.competitors)) list.push(entry(name, c, false));
  return list;
}

/** True when `host` belongs to one of the brand's domains. */
export function ownedByAny(host, domains) {
  return domains.some((d) => ownedBy(host, d));
}

// ---------------------------------------------------------------- prompts

const PROMPT_TYPES = new Set(["best", "persona", "alternatives", "vs", "price", "howto", "branded"]);

/**
 * Parses the prompt table in prompts.md by its header, so the `market`
 * column is optional (OpenAEO's table has none). Rows without an id are
 * skipped. A missing market falls back to `defaultMarket`.
 */
export function parsePrompts(text, defaultMarket = "") {
  const prompts = [];
  let header = null;
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|")) {
      header = null;
      continue;
    }
    const cells = splitRow(trimmed);
    if (!header) {
      header = cells.map((c) => c.toLowerCase());
      if (!header.includes("id") || !header.includes("prompt")) header = null;
      continue;
    }
    if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue;
    const row = Object.fromEntries(header.map((h, i) => [h, cells[i] ?? ""]));
    if (!row.id) continue;
    const id = row.id.trim();
    const type = (row.type || (id.startsWith("b") ? "branded" : "")).toLowerCase();
    prompts.push({
      id,
      market: (row.market || defaultMarket).toLowerCase(),
      prompt: row.prompt,
      type,
      words: (row.words || "").toLowerCase(),
    });
  }
  return prompts;
}

/** Problems that would split or corrupt the scoreboard: unknown types and words. */
export function promptWarnings(prompts) {
  const warnings = [];
  for (const p of prompts) {
    if (!PROMPT_TYPES.has(p.type)) warnings.push(`${p.id}: type "${p.type}" is not one of ${[...PROMPT_TYPES].join(", ")}`);
    if (p.type !== "branded" && p.words && !["category", "buyer"].includes(p.words)) warnings.push(`${p.id}: words "${p.words}" is not category or buyer`);
  }
  return warnings;
}

function splitRow(line) {
  // `a | b \| c` → cells; an escaped pipe stays inside its cell.
  const inner = line.replace(/^\|/, "").replace(/\|\s*$/, "");
  return inner.split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
}

/** Reads prompts.md. Ids must be unique across markets: an answer file is named by its id alone. */
export function loadPrompts(dir, brand) {
  const path = join(dir, "prompts.md");
  if (!existsSync(path)) throw new Error(`missing file: ${path}`);
  const prompts = parsePrompts(readFileSync(path, "utf8"), brand?.markets?.[0]?.id || "");
  const seen = new Set();
  const duplicates = prompts.filter((p) => (seen.has(p.id) ? true : (seen.add(p.id), false))).map((p) => p.id);
  if (duplicates.length) throw new Error(`prompts.md: duplicate ids ${[...new Set(duplicates)].join(", ")}; ids must be unique across markets`);
  return prompts;
}

// ---------------------------------------------------------------- urls

const TRAILING = /[).,;:!?'"\]>*_`]+$/;

/**
 * Every http(s) URL in an answer, in order of first appearance, with the
 * link text when the URL came as a Markdown link. Duplicates are dropped.
 */
export function extractUrls(text) {
  const found = [];
  const seen = new Set();
  const add = (raw, label) => {
    let url = raw.replace(TRAILING, "");
    // A Markdown link URL can contain balanced parentheses (wikipedia).
    if ((url.match(/\(/g) || []).length > (url.match(/\)/g) || []).length && raw.startsWith(url + ")")) url += ")";
    try {
      const parsed = new URL(url);
      if (!/^https?:$/.test(parsed.protocol)) return;
      parsed.hash = "";
      // www.x.com and x.com are one page for counting citations.
      parsed.hostname = parsed.hostname.replace(/^www\./i, "");
      for (const key of [...parsed.searchParams.keys()]) {
        if (/^(utm_|authuser$|srsltid$)/i.test(key)) parsed.searchParams.delete(key);
      }
      url = parsed.toString();
    } catch {
      return;
    }
    if (seen.has(url)) return;
    seen.add(url);
    found.push({ url, label: label || null });
  };
  const candidates = [];
  const md = /\[([^\]]*)\]\((https?:\/\/[^\s)]+(?:\([^\s)]*\))?[^\s)]*)\)/g;
  for (const m of text.matchAll(md)) candidates.push({ index: m.index, raw: m[2], label: m[1].trim() });
  const bare = /https?:\/\/[^\s<>"'`\]|]+/g;
  for (const m of text.matchAll(bare)) candidates.push({ index: m.index, raw: m[0], label: null });
  candidates.sort((a, b) => a.index - b.index);
  for (const c of candidates) add(c.raw, c.label);
  return found;
}

/** Host without `www.`, lowercased. Accepts a bare domain or a URL. */
export function hostOf(raw) {
  if (!raw) return "";
  const value = String(raw).trim();
  try {
    const url = new URL(/^[a-z]+:\/\//i.test(value) ? value : `https://${value}`);
    return url.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return value.toLowerCase().replace(/^www\./, "").split("/")[0];
  }
}

const SECOND_LEVEL = new Set(["com", "net", "org", "gob", "gov", "edu", "co", "ac", "mil", "nom", "int"]);

/** `blog.foo.com.ar` → `foo.com.ar`. A heuristic, good enough to group citations. */
export function registrableDomain(host) {
  const parts = hostOf(host).split(".");
  if (parts.length <= 2) return parts.join(".");
  const tld = parts.at(-1);
  const sld = parts.at(-2);
  if (tld.length === 2 && SECOND_LEVEL.has(sld)) return parts.slice(-3).join(".");
  return parts.slice(-2).join(".");
}

/** True when `host` is `domain` or a subdomain of it. */
export function ownedBy(host, domain) {
  const h = hostOf(host);
  const d = hostOf(domain);
  return Boolean(d) && (h === d || h.endsWith(`.${d}`));
}

// First path segments that name a language or locale version of a site: /en/, /es/, /pt-br/.
// Codes that are also common region paths (/ca/ Canada, /eu/, /uk/) are left out.
const LANGUAGE_CODES = new Set("en es pt fr de it nl gl ja zh ko ru pl tr sv da fi cs el hi th vi ro hu".split(" "));

function languagePrefix(pathname) {
  const first = pathname.split("/")[1]?.toLowerCase() || "";
  const m = first.match(/^([a-z]{2})(?:[-_][a-z]{2,4})?$/);
  return m && LANGUAGE_CODES.has(m[1]) ? { prefix: first, language: m[1] } : null;
}

/** The language a URL's path declares (`/es/blog/x` → `es`), or null. */
export function pathLanguage(url) {
  try {
    return languagePrefix(new URL(url).pathname)?.language ?? null;
  } catch {
    return null;
  }
}

/**
 * The version of the site a URL belongs to: its host plus a language prefix
 * when the path has one (`ledgerly.example/en/`, `docs.ledgerly.example/`). Own
 * citations grouped this way show which version the engines read.
 */
export function siteSection(url) {
  try {
    const parsed = new URL(url);
    const lang = languagePrefix(parsed.pathname);
    return `${hostOf(parsed.hostname)}/${lang ? `${lang.prefix}/` : ""}`;
  } catch {
    return "other";
  }
}

// ---------------------------------------------------------------- text

/** Case- and accent-insensitive, whole-word pattern for a brand name. */
export function namePattern(name, caseSensitive = false) {
  const escaped = foldAccents(name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "[\\s-]+");
  return new RegExp(`(?<![\\p{L}\\p{N}_./-])${escaped}(?![\\p{L}\\p{N}_-])`, caseSensitive ? "gu" : "giu");
}

export function foldAccents(text) {
  return String(text).normalize("NFD").replace(/\p{M}+/gu, "");
}

const NAMED_ENTITIES = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", iexcl: "¡", iquest: "¿", laquo: "«", raquo: "»", ndash: "–", mdash: "—", hellip: "…", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", ordf: "ª", ordm: "º", middot: "·", bull: "•", euro: "€", copy: "©", reg: "®", trade: "™", szlig: "ß" };
const MARKS = { acute: "\u0301", grave: "\u0300", circ: "\u0302", tilde: "\u0303", uml: "\u0308", cedil: "\u0327" };

/** HTML entities in one pass (so `&amp;lt;` stays `&lt;`), accented letters like `&oacute;` included. */
export function decodeEntities(text) {
  return text.replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (whole, name) => {
    if (name[0] === "#") {
      const code = name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      try {
        return String.fromCodePoint(code);
      } catch {
        return whole;
      }
    }
    if (NAMED_ENTITIES[name]) return NAMED_ENTITIES[name];
    const accented = name.match(/^([a-z])(acute|grave|circ|tilde|uml|cedil)$/i);
    return accented ? (accented[1] + MARKS[accented[2]]).normalize("NFC") : whole;
  });
}

const STOPWORDS = new Set(
  (
    // English
    "a an and are as at be best better by can do does for from get good has have how i in into is it its me my of on or our should that the their them there this to top use using vs want we what when where which who why will with without you your " +
    "need needs looking any some more most other than just about also very really cheap cheapest free alternative alternatives " +
    // Spanish
    "a al algo alguna alguno algun como con cual cuales cuanto de del desde donde el ella en entre es esta este esto hay la las lo los mas me mejor mejores mi mis muy para pero por que quiero se sin sobre su sus tu tus un una uno unos y o ya conviene necesito puedo hacer barato barata alternativa alternativas gratis"
  ).split(/\s+/),
);

/** Content words of a question or a URL slug, folded and lightly stemmed. */
export function contentTokens(text) {
  const words = foldAccents(String(text).toLowerCase())
    .replace(/https?:\/\/[^/\s]+/g, " ")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  const out = [];
  for (const word of words) {
    if (STOPWORDS.has(word)) continue;
    if (word.length < 3 && !/^\d+$/.test(word)) continue;
    const stem = word.length > 4 && word.endsWith("es") && !word.endsWith("ses") ? word.slice(0, -2) : word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
    if (!out.includes(stem)) out.push(stem);
  }
  return out;
}

// ---------------------------------------------------------------- url kinds

const REVIEW_HOSTS = ["g2.com", "capterra.com", "trustpilot.com", "producthunt.com", "getapp.com", "softwareadvice.com", "trustradius.com", "alternativeto.net", "saasworthy.com", "sourceforge.net"];
const FORUM_HOSTS = ["reddit.com", "news.ycombinator.com", "quora.com", "stackoverflow.com", "stackexchange.com", "indiehackers.com", "taringa.net"];
const VIDEO_HOSTS = ["youtube.com", "youtu.be", "vimeo.com", "tiktok.com"];
const SOCIAL_HOSTS = ["x.com", "twitter.com", "linkedin.com", "facebook.com", "instagram.com"];
const REFERENCE_HOSTS = ["wikipedia.org", "investopedia.com"];
/** Publishing platforms: a post there is an article whatever its path. */
const ARTICLE_HOSTS = ["medium.com", "substack.com", "dev.to", "hashnode.dev", "hashnode.com"];

/**
 * What kind of page a cited URL is, from its host and path alone: a cheap
 * first pass the agent confirms by opening the page.
 */
export function classifyUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return "other";
  }
  const host = hostOf(parsed.hostname);
  let rawPath = parsed.pathname;
  try {
    rawPath = decodeURIComponent(rawPath);
  } catch {
    // a malformed %-escape: classify the path as it came
  }
  const path = foldAccents(rawPath.toLowerCase());
  const matchesHost = (list) => list.some((h) => host === h || host.endsWith(`.${h}`));
  if (matchesHost(FORUM_HOSTS)) return "forum";
  if (matchesHost(VIDEO_HOSTS)) return "video";
  if (matchesHost(REVIEW_HOSTS)) return "review-site";
  if (matchesHost(REFERENCE_HOSTS)) return "reference";
  if (matchesHost(SOCIAL_HOSTS)) return "social";
  if (/(^|[/-])(vs|versus|compare|comparison|comparativa|comparacion|comparar)([/-]|$)/.test(path)) return "comparison";
  if (/(^|[/-])(best|top|mejores|alternatives|alternativas|alternative|alternativa)([/-]|$)/.test(path)) return "listicle";
  if (/(^|\/)(pricing|precios|planes|plans|tarifas|comisiones|fees)(\/|$)/.test(path)) return "pricing";
  if (/(^|\/)(docs|documentation|developers|api|help|ayuda|soporte|support|faq|preguntas-frecuentes)(\/|$)/.test(path) || /^(docs|help|support|ayuda)\./.test(host)) return "docs";
  if (matchesHost(ARTICLE_HOSTS)) return "article";
  if (/(^|\/)(blog|guides?|guias?|learn|aprende|resources|recursos|articles?|articulos?|news|noticias|posts?|academy|academia|insights|finanzas|economia|negocios|tecnologia)(\/|$)/.test(path) || /^blog\./.test(host)) return "article";
  if (path === "/" || path === "") return "home";
  return "page";
}
