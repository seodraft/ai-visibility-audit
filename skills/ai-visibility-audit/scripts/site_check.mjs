#!/usr/bin/env node
// Site checks the seodraft free MCP does not run: bingbot in robots.txt,
// llms.txt content, pages that are empty without JavaScript, prices as text,
// JSON-LD types, canonical, noindex, language and hreflang, and the status
// of the brand's own URLs the answers cited, by version of the site. Node
// 20+, standard library only.
//
//   node site_check.mjs <domain|url> [--pricing url] [--pages url,url] [--content-path /blog/] [--results geo/results.json] [--out geo/site-check.json]

import { writeFileSync } from "node:fs";
import { decodeEntities, hostOf, isMain, ownedBy, parseArgs, readJson, siteSection } from "./lib.mjs";

const USER_AGENT = "Mozilla/5.0 (compatible; ai-visibility-audit/0.1; +https://github.com/seodraft/ai-visibility-audit)";
/** Under this many words of raw-HTML text, a crawler that runs no JavaScript sees an empty page. */
export const THIN_WORDS = 150;

/** The text a crawler reads in the raw HTML, before any script runs. */
export function visibleText(html) {
  const body = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|template|svg|head)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  return decodeEntities(body).replace(/\s+/g, " ").trim();
}

function attr(tag, name) {
  const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return m ? decodeEntities(m[2] ?? m[3] ?? m[4] ?? "") : null;
}

function tags(html, name) {
  return [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "gi"))].map((m) => m[0]);
}

/** Every @type declared in the page's JSON-LD blocks, nested ones included. */
export function jsonLdTypes(html) {
  const types = new Set();
  const prices = new Set();
  const errors = [];
  for (const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const walk = (node) => {
        if (Array.isArray(node)) return node.forEach(walk);
        if (!node || typeof node !== "object") return;
        const t = node["@type"];
        for (const v of Array.isArray(t) ? t : t ? [t] : []) types.add(String(v));
        for (const key of ["price", "lowPrice", "highPrice"]) {
          if (node[key] !== undefined && node[key] !== "") prices.add(`${node.priceCurrency ? `${node.priceCurrency} ` : ""}${node[key]}`);
        }
        Object.values(node).forEach(walk);
      };
      walk(JSON.parse(m[1].trim()));
    } catch {
      errors.push("invalid JSON-LD block");
    }
  }
  return { types: [...types].sort(), prices: [...prices].slice(0, 20), errors };
}

const PRICE = /(?:US\$|USD\s?|U\$S\s?|AR\$|ARS\s?|R\$|MXN\s?|\$|€|£)\s?\d[\d.,]*(?:\s?(?:USD|ARS|EUR|MXN))?|\d[\d.,]*\s?(?:USD|EUR|ARS|MXN|€|dólares|dolares|pesos)\b/gi;

/** Price-looking strings in raw text: what an answer engine can quote. */
export function pricesIn(text) {
  return [...new Set((text.match(PRICE) || []).map((p) => p.trim()))].slice(0, 20);
}

/** What one page shows a crawler that does not run JavaScript. */
export function analyzePage(html, { url, headers = {} } = {}) {
  const text = visibleText(html);
  const words = text ? text.split(" ").length : 0;
  const metas = tags(html, "meta");
  const links = tags(html, "link");
  const robotsMeta = metas.filter((t) => /name\s*=\s*["']?(robots|googlebot|bingbot)["']?/i.test(t)).map((t) => attr(t, "content") || "");
  const xRobots = headers["x-robots-tag"] || "";
  const canonicalTag = links.find((t) => /rel\s*=\s*["']?canonical["']?/i.test(t));
  const canonicalRaw = canonicalTag ? attr(canonicalTag, "href") : null;
  let canonical = null;
  try {
    canonical = canonicalRaw ? new URL(canonicalRaw, url).toString() : null;
  } catch {
    canonical = canonicalRaw;
  }
  const htmlTag = tags(html, "html")[0] || "";
  const hreflang = links
    .filter((t) => /rel\s*=\s*["']?alternate["']?/i.test(t) && /hreflang/i.test(t))
    .map((t) => ({ lang: attr(t, "hreflang"), href: attr(t, "href") }));
  const shell = /<div[^>]+id\s*=\s*["'](root|app|__next|__nuxt|svelte)["'][^>]*>\s*<\/div>/i.test(html);
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeEntities(titleMatch[1]).trim() : null;
  const sameAsCanonical = canonical && url ? stripSlash(canonical) === stripSlash(url) : null;
  let canonicalHostDiffers = null;
  try {
    canonicalHostDiffers = canonical && url ? new URL(canonical).hostname !== new URL(url).hostname : null;
  } catch {
    canonicalHostDiffers = null;
  }
  return {
    url,
    title,
    words,
    thin: words < THIN_WORDS,
    empty_app_shell: shell,
    // A CDN challenge page ("Just a moment...") is what a bot gets instead of the page. Normal Cloudflare
    // pages can load /cdn-cgi/challenge-platform scripts too, so only the title, the form and the header count.
    bot_challenge: /challenge/i.test(headers["cf-mitigated"] || "") || /^(just a moment|attention required)/i.test(title || "") || /id=["']challenge-form["']/i.test(html),
    lang: attr(htmlTag, "lang"),
    hreflang,
    canonical,
    canonical_is_self: sameAsCanonical,
    canonical_host_differs: canonicalHostDiffers,
    noindex: [...robotsMeta, xRobots].some((v) => /noindex/i.test(v)),
    json_ld: jsonLdTypes(html),
    prices: pricesIn(text),
  };
}

function stripSlash(u) {
  try {
    const p = new URL(u);
    p.hash = "";
    return p.toString().replace(/\/$/, "");
  } catch {
    return u;
  }
}

/** llms.txt as an agent reads it: a Markdown file with an H1, a summary and links. */
export function analyzeLlmsTxt(text, domain) {
  const links = [...text.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map((m) => m[1]);
  const looksHtml = /^\s*<(!doctype|html)/i.test(text);
  return {
    bytes: Buffer.byteLength(text),
    looks_like_html: looksHtml,
    has_h1: /^#\s+\S/m.test(text),
    has_summary: /^>\s+\S/m.test(text),
    sections: (text.match(/^##\s+\S/gm) || []).length,
    links: links.length,
    own_links: links.filter((l) => ownedBy(hostOf(l), domain)).length,
  };
}

/** Finds the pricing page among the home page's links. */
export function findPricingLink(html, base) {
  for (const tag of tags(html, "a")) {
    const href = attr(tag, "href");
    if (!href) continue;
    try {
      const url = new URL(href, base);
      if (!ownedBy(url.hostname, hostOf(base))) continue;
      if (/\/(pricing|precios|planes|plans|tarifas|comisiones)(\/|$|\.)/i.test(url.pathname)) {
        url.hash = "";
        return url.toString();
      }
    } catch {
      // skip unparsable hrefs
    }
  }
  return null;
}

/**
 * robots.txt as groups of user agents and their rules. Consecutive
 * user-agent lines share one group; a group named twice is merged.
 */
export function parseRobots(text) {
  const groups = [];
  let current = null;
  let lastWasAgent = false;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    const m = line.match(/^([a-z-]+)\s*:\s*(.*)$/i);
    if (!m) continue;
    const field = m[1].toLowerCase();
    const value = m[2].trim();
    if (field === "user-agent") {
      if (!lastWasAgent || !current) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (current && (field === "allow" || field === "disallow") && value) current.rules.push({ allow: field === "allow", path: value });
    }
  }
  return groups;
}

function robotsPatternMatches(pattern, path) {
  const anchored = pattern.endsWith("$");
  const body = (anchored ? pattern.slice(0, -1) : pattern).replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  return new RegExp(`^${body}${anchored ? "$" : ""}`).test(path);
}

/**
 * Whether a crawler may fetch `path`, the way Bing and Google read
 * robots.txt: the groups named for the crawler (in `agents` order, first
 * one found wins), else `*`; then the longest matching rule, Allow on a tie.
 */
export function robotsVerdict(groups, agents, path) {
  let matched = null;
  for (const agent of [...agents.map((a) => a.toLowerCase()), "*"]) {
    const named = groups.filter((g) => g.agents.includes(agent));
    if (named.length) {
      matched = { agent, rules: named.flatMap((g) => g.rules) };
      break;
    }
  }
  if (!matched) return { allowed: true, group: null, rule: null };
  let best = null;
  for (const rule of matched.rules) {
    if (!robotsPatternMatches(rule.path, path)) continue;
    if (!best || rule.path.length > best.path.length || (rule.path.length === best.path.length && rule.allow && !best.allow)) best = rule;
  }
  return { allowed: best ? best.allow : true, group: matched.agent, rule: best ? `${best.allow ? "Allow" : "Disallow"}: ${best.path}` : null };
}

/** Bing reads a bingbot group first, then msnbot, then `*`. */
const BINGBOT = ["bingbot", "msnbot"];

/** The path robots.txt rules apply to, or null for a page on another host (it has its own robots.txt). */
function pathOf(url, base) {
  try {
    const u = new URL(url, base);
    return hostOf(u.hostname) === hostOf(base) ? u.pathname + u.search : null;
  } catch {
    return null;
  }
}

/** Same page once `www.`, the scheme, a trailing slash and a final `index.html` are set aside. */
function samePage(a, b) {
  const norm = (u) => {
    try {
      const p = new URL(u);
      return `${hostOf(p.hostname)}${p.pathname.replace(/\/index\.html?$/i, "").replace(/\/+$/, "")}${p.search}`;
    } catch {
      return u;
    }
  };
  return norm(a) === norm(b);
}

/**
 * The cited own URLs counted by outcome and by version of the site. Each
 * entry carries how many times the answers cited it, so the counts are
 * citations, next to the number of distinct URLs.
 */
export function summarizeCited(entries) {
  const empty = () => ({ urls: { total: 0, ok: 0, redirected: 0, broken: 0 }, citations: { total: 0, ok: 0, redirected: 0, broken: 0 } });
  const total = empty();
  const bySection = {};
  for (const e of entries) {
    for (const bucket of [total, (bySection[e.section] ||= empty())]) {
      bucket.urls.total++;
      bucket.urls[e.outcome]++;
      bucket.citations.total += e.citations;
      bucket.citations[e.outcome] += e.citations;
    }
  }
  return { ...total, by_section: Object.fromEntries(Object.entries(bySection).sort((a, b) => b[1].citations.total - a[1].citations.total || a[0].localeCompare(b[0]))) };
}

/** How many distinct cited own URLs are checked; the rest are listed as unchecked. */
export const MAX_CITED_URLS = 80;

async function get(fetchImpl, url, method = "GET") {
  try {
    const res = await fetchImpl(url, { method, redirect: "follow", headers: { "user-agent": USER_AGENT, accept: "text/html,text/plain,*/*" }, signal: AbortSignal.timeout(20000) });
    const headers = Object.fromEntries([...res.headers.entries()].map(([k, v]) => [k.toLowerCase(), v]));
    return { status: res.status, finalUrl: res.url || url, headers, body: method === "HEAD" ? "" : await res.text() };
  } catch (error) {
    return { status: 0, finalUrl: url, headers: {}, body: "", error: String(error.message || error) };
  }
}

/** Runs every check against a site. `fetchImpl` is injectable for tests. */
export async function siteCheck({ site, pricing = null, pages = [], contentPath = null, citedOwnUrls = [], fetchImpl = fetch }) {
  const base = /^https?:\/\//.test(site) ? site.replace(/\/$/, "") : `https://${site}`;
  const domain = hostOf(base);
  const findings = [];
  const add = (severity, code, message, url = null) => findings.push({ severity, code, message, ...(url ? { url } : {}) });

  const llms = {};
  for (const file of ["llms.txt", "llms-full.txt"]) {
    const res = await get(fetchImpl, `${base}/${file}`);
    const ok = res.status === 200 && !/text\/html/i.test(res.headers["content-type"] || "");
    llms[file] = { status: res.status, content_type: res.headers["content-type"] || null, ...(ok ? analyzeLlmsTxt(res.body, domain) : {}) };
  }
  if (llms["llms.txt"].status !== 200) add("info", "no-llms-txt", "No /llms.txt. Cheap to add; it helps coding agents more than chat answers.");
  else if (llms["llms.txt"].looks_like_html || /text\/html/i.test(llms["llms.txt"].content_type || "")) add("warning", "llms-txt-is-html", "/llms.txt answers HTML (often a soft 404 or the home page), not Markdown.");
  else if (!llms["llms.txt"].has_h1 || llms["llms.txt"].own_links === 0) add("info", "llms-txt-thin", "/llms.txt lacks an H1 or links to the site's own pages.");

  // bingbot is not among the bots seodraft's check_ai_crawlers reads; Copilot answers from Bing's index.
  const robotsRes = await get(fetchImpl, new URL("/robots.txt", base).toString());
  const robotsGroups = robotsRes.status === 200 ? parseRobots(robotsRes.body) : [];
  // A 4xx robots.txt means no rules; a 5xx or no answer leaves the verdict unknown (crawlers then hold back).
  const robotsUnknown = robotsRes.status >= 500 || robotsRes.status === 0;
  const robots = { status: robotsRes.status, bingbot: [] };
  const checkBingbot = (urls) => {
    for (const path of [...new Set(urls.map((u) => pathOf(u, base)).filter(Boolean))]) {
      const verdict = robotsUnknown ? { allowed: null, group: null, rule: null } : robotsVerdict(robotsGroups, BINGBOT, path);
      robots.bingbot.push({ path, ...verdict });
      if (verdict.allowed === false) add("critical", "bingbot-blocked", `robots.txt blocks bingbot at ${path} (${verdict.rule}, group ${verdict.group}): Bing cannot index it, or see where it redirects, and Copilot answers from Bing's index.`, new URL(path, base).toString());
    }
    if (robotsUnknown) add("warning", "robots-unreachable", `robots.txt answered ${robotsRes.status || robotsRes.error}: crawlers that cannot read it may stop crawling the site, so bingbot's access is unknown.`, new URL("/robots.txt", base).toString());
  };

  const home = await get(fetchImpl, base);
  const report = { site: base, checked_at: new Date().toISOString(), robots, llms, pages: [], cited_own_urls: [], cited_own_summary: null, findings };
  if (home.status !== 200) {
    add("critical", "home-unreachable", `Home answered ${home.status || home.error}.`, base);
    checkBingbot([base, ...(contentPath ? [contentPath] : []), ...(pricing ? [pricing] : []), ...pages, ...citedOwnUrls]);
    return report;
  }
  const pricingUrl = pricing || findPricingLink(home.body, home.finalUrl);
  const targets = [
    { role: "home", url: base, res: home },
    ...(pricingUrl ? [{ role: "pricing", url: pricingUrl }] : []),
    ...pages.map((url) => ({ role: "page", url })),
  ];
  for (const target of targets) {
    const res = target.res || (await get(fetchImpl, target.url));
    if (res.status !== 200) {
      report.pages.push({ role: target.role, url: target.url, status: res.status, error: res.error || null });
      add(target.role === "page" ? "warning" : "critical", "page-error", `${target.role} answered ${res.status || res.error}.`, target.url);
      continue;
    }
    const page = { role: target.role, status: res.status, ...analyzePage(res.body, { url: res.finalUrl, headers: res.headers }) };
    report.pages.push(page);
    if (page.noindex) add("critical", "noindex", `${target.role} carries noindex: search-backed engines drop it.`, page.url);
    if (page.bot_challenge) {
      add("critical", "bot-challenged", `${target.role} answered a bot challenge page, not the content: check the CDN's bot settings (the script's own requests can be challenged where real crawlers are not; confirm in the CDN logs).`, page.url);
    } else if (page.thin) {
      add(page.empty_app_shell ? "critical" : "warning", "needs-javascript", `${target.role} has ${page.words} words in its raw HTML${page.empty_app_shell ? " and an empty app shell" : ""}: crawlers that run no JavaScript see little or nothing.`, page.url);
    } else if (page.empty_app_shell) {
      add("warning", "empty-app-shell", `${target.role} has an empty app root (${page.words} words come from the rest of the page): the main content may only render with JavaScript.`, page.url);
    }
    if (!page.canonical) add("info", "no-canonical", `${target.role} declares no canonical URL.`, page.url);
    else if (page.canonical_host_differs) add("warning", "canonical-other-host", `${target.role} names ${page.canonical}, on another host, as canonical: its signals go to that host.`, page.url);
    else if (page.canonical_is_self === false) add("info", "canonical-elsewhere", `${target.role} names ${page.canonical} as canonical.`, page.url);
    if (!page.lang) add("info", "no-lang", `${target.role} has no <html lang>.`, page.url);
    if (page.json_ld.errors.length) add("warning", "invalid-json-ld", `${target.role} has a JSON-LD block that does not parse.`, page.url);
    if (target.role === "home" && !page.json_ld.types.some((t) => /Organization|Corporation|SoftwareApplication|WebApplication|Product|LocalBusiness|FinancialService/.test(t))) {
      add("info", "no-entity-schema", "Home declares no Organization, Product or SoftwareApplication JSON-LD.", page.url);
    }
    if (target.role === "pricing" && page.prices.length === 0) {
      if (page.json_ld.prices.length) add("info", "prices-only-in-json-ld", `The pricing page states its prices only in JSON-LD (${page.json_ld.prices.slice(0, 3).join(", ")}), not in its text.`, page.url);
      else add("warning", "prices-not-text", "The pricing page's raw HTML holds no price an engine can quote.", page.url);
    }
  }
  if (!pricingUrl) add("info", "no-pricing-page", "No pricing page linked from the home page (pass --pricing if it exists).");
  // The cited URLs too: a blocked old URL keeps Bing from seeing where it redirects.
  checkBingbot([base, ...(contentPath ? [contentPath] : []), ...(pricingUrl ? [pricingUrl] : []), ...pages, ...citedOwnUrls]);

  // One entry per citation comes in; each distinct URL is checked once and carries its citation count. Most cited first, so a cap drops the least cited.
  const citations = new Map();
  for (const url of citedOwnUrls) citations.set(url, (citations.get(url) || 0) + 1);
  const distinct = [...citations.keys()].sort((a, b) => citations.get(b) - citations.get(a));
  for (const url of distinct.slice(0, MAX_CITED_URLS)) {
    // GET, never HEAD: servers often answer HEAD without their redirect rules, or refuse it.
    const res = await get(fetchImpl, url);
    const broken = res.status >= 400 || res.status === 0;
    const outcome = broken ? "broken" : samePage(url, res.finalUrl) ? "ok" : "redirected";
    report.cited_own_urls.push({ url, section: siteSection(url), citations: citations.get(url), status: res.status, final_url: res.finalUrl, outcome });
    if (broken) add("warning", "cited-url-broken", `An answer cites ${url}, which answers ${res.status || res.error}. Redirect it to the closest live page.`, url);
  }
  if (distinct.length > MAX_CITED_URLS) report.cited_own_unchecked = distinct.slice(MAX_CITED_URLS);
  const summary = (report.cited_own_summary = summarizeCited(report.cited_own_urls));
  const moved = summary.citations.redirected + summary.citations.broken;
  if (moved) {
    const [top, topCount] = Object.entries(summary.by_section).sort((a, b) => b[1].citations.redirected + b[1].citations.broken - (a[1].citations.redirected + a[1].citations.broken))[0];
    const most = moved * 2 >= summary.citations.total;
    add(
      most ? "warning" : "info",
      "cited-urls-moved",
      `${summary.citations.redirected} of ${summary.citations.total} own citations point to URLs that now redirect and ${summary.citations.broken} to URLs that fail (${topCount.citations.redirected + topCount.citations.broken} of them in ${top})${report.cited_own_unchecked ? `; ${report.cited_own_unchecked.length} less cited URLs were not checked` : ""}.${most ? " Most citations reach the site through old URLs: the engines' index holds an older version of it. Check that the search indexes know the current URLs before writing new pages." : ""}`,
    );
  }
  const order = { critical: 0, warning: 1, info: 2 };
  findings.sort((a, b) => order[a.severity] - order[b.severity]);
  return report;
}

if (isMain(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2));
  const site = args._[0];
  if (!site) {
    console.error("usage: node site_check.mjs <domain|url> [--pricing url] [--pages url,url] [--content-path /blog/] [--results geo/results.json] [--out geo/site-check.json]");
    process.exit(2);
  }
  const results = args.results ? readJson(args.results, null) : null;
  // One entry per citation: own_urls_cited lists each URL once per answer.
  const cited = results ? results.rows.flatMap((r) => r.own_urls_cited || []) : [];
  const report = await siteCheck({ site, pricing: args.pricing || null, pages: args.pages ? args.pages.split(",") : [], contentPath: args["content-path"] || null, citedOwnUrls: cited });
  const out = args.out || "geo/site-check.json";
  writeFileSync(out, JSON.stringify(report, null, 2) + "\n");
  for (const p of report.pages) console.log(`${p.role} ${p.status} ${p.url} · ${p.words ?? "-"} words · lang ${p.lang ?? "-"} · hreflang ${p.hreflang?.length ?? 0} · schema ${p.json_ld?.types.join(",") || "-"} · prices ${p.prices?.slice(0, 4).join(" ") || "-"}`);
  const blocked = report.robots.bingbot.filter((b) => b.allowed === false).map((b) => b.path);
  const unknown = report.robots.bingbot.some((b) => b.allowed === null);
  console.log(`robots.txt ${report.robots.status} · bingbot: ${report.robots.bingbot.length} paths checked, ${unknown ? "verdict unknown" : blocked.length ? `blocked at ${blocked.join(", ")}` : "none blocked"}`);
  console.log(`llms.txt ${report.llms["llms.txt"].status} · llms-full.txt ${report.llms["llms-full.txt"].status}`);
  const s = report.cited_own_summary;
  if (s?.urls.total) {
    const line = (c) => `${c.total} citations (ok ${c.ok}, redirected ${c.redirected}, broken ${c.broken})`;
    console.log(`own citations: ${line(s.citations)} of ${s.urls.total} URLs${report.cited_own_unchecked ? ` · ${report.cited_own_unchecked.length} URLs not checked` : ""}`);
    for (const [section, b] of Object.entries(s.by_section)) console.log(`  ${section} ${line(b.citations)}`);
  }
  for (const f of report.findings) console.log(`${f.severity} ${f.code}: ${f.message}`);
  console.log(`wrote ${out}`);
}
