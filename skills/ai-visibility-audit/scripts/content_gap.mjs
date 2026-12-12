#!/usr/bin/env node
// Content gap: for every question the brand did not win, which pages the
// answers cited (competitors' articles and comparisons first), and which page
// of the brand's own sitemap could answer it, matched by the page's title and
// H1 in the question's language, or that none does. Reads geo/results.json;
// writes geo/content-gap.json and caches page titles in geo/site-pages.json.
// Node 20+, standard library.
//
//   node content_gap.mjs [geo] [--sitemap <url|file>] [--max-urls 5000] [--max-pages 600] [--slugs-only] [--out file]

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { classifyUrl, contentTokens, decodeEntities, hostOf, isMain, loadBrand, normalizeMarket, ownedByAny, parseArgs, pathLanguage, readJson, registrableDomain, trackedBrands } from "./lib.mjs";

const USER_AGENT = "Mozilla/5.0 (compatible; ai-visibility-audit/0.1; +https://github.com/seodraft/ai-visibility-audit)";

function xmlText(raw) {
  return raw
    .trim()
    .replace(/&amp;|&#0*38;|&#x0*26;/gi, "&")
    .replace(/&apos;|&#0*39;/gi, "'")
    .replace(/&quot;|&#0*34;/gi, '"')
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

/** Every <loc> in a sitemap XML, whether it is an index of sitemaps, and whether it is a sitemap at all. */
export function parseSitemap(xml) {
  const isIndex = /<sitemapindex[\s>]/i.test(xml);
  const isSitemap = isIndex || /<urlset[\s>]/i.test(xml);
  const loc = /<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]]+?)\s*(?:\]\]>)?\s*<\/loc>/gi;
  const locs = [...xml.matchAll(loc)].map((m) => xmlText(m[1]));
  // In an index only the <sitemap><loc> entries matter; in a urlset, skip image/video <loc>s.
  if (!isIndex) {
    const pageLocs = [...xml.matchAll(/<url>[\s\S]*?<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]]+?)\s*(?:\]\]>)?\s*<\/loc>/gi)].map((m) => xmlText(m[1]));
    return { isIndex, isSitemap, locs: pageLocs.length ? pageLocs : locs };
  }
  return { isIndex, isSitemap, locs };
}

/** Reads one sitemap or several, from URLs or local files, and follows nested indexes. */
export async function loadSitemap(source, { maxUrls = 5000, maxSitemaps = 25, fetchImpl = fetch } = {}) {
  const urls = [];
  const read = [];
  const errors = [];
  const queue = [].concat(source);
  const seen = new Set();
  const seenUrls = new Set();
  while (queue.length && read.length < maxSitemaps && urls.length < maxUrls) {
    const loc = queue.shift();
    if (seen.has(loc)) continue;
    seen.add(loc);
    let xml;
    try {
      if (/^https?:\/\//i.test(loc)) {
        const res = await fetchImpl(loc, { headers: { "user-agent": USER_AGENT }, redirect: "follow", signal: AbortSignal.timeout(20000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        xml = await res.text();
      } else {
        xml = readFileSync(loc.replace(/^file:\/\//, ""), "utf8");
      }
    } catch (error) {
      errors.push({ sitemap: loc, error: String(error.message || error) });
      continue;
    }
    const { isIndex, isSitemap, locs } = parseSitemap(xml);
    if (!isSitemap) {
      // An HTML fallback page or a gzip body answered with 200: say so, never read it as an empty site.
      errors.push({ sitemap: loc, error: "not a sitemap (no <urlset> or <sitemapindex>; gzip files are not read)" });
      continue;
    }
    read.push(loc);
    const remote = /^https?:\/\//i.test(loc);
    if (isIndex) {
      for (const child of locs) {
        if (remote) {
          // A remote index may only point to http(s) URLs, resolved against it; never to local files.
          let next = null;
          try {
            next = new URL(child, loc);
          } catch {
            // unparsable child
          }
          if (next && /^https?:$/.test(next.protocol)) queue.push(next.toString());
          else errors.push({ sitemap: child, error: "not an http(s) URL" });
        } else {
          queue.push(/^https?:\/\//i.test(child) ? child : resolve(dirname(loc), child));
        }
      }
    } else {
      for (const url of locs) {
        if (urls.length >= maxUrls) break;
        if (!seenUrls.has(url)) {
          seenUrls.add(url);
          urls.push(url);
        }
      }
    }
  }
  // Stopped by a cap with sitemaps or URLs left over: the page list is partial.
  const truncated = urls.length >= maxUrls || queue.some((q) => !seen.has(q));
  return { urls, sitemapsRead: read, errors, truncated };
}

/** Tokens of a page URL's path, the words its slug carries. */
export function pathTokens(url) {
  try {
    return contentTokens(decodeURIComponent(new URL(url).pathname).replace(/\.(html?|php|aspx?)$/, ""));
  } catch {
    return [];
  }
}

/** Title, first H1 and `<html lang>` of a page: what it says it is about, in its own language. */
export function pageHeadings(html) {
  const clean = (s) => decodeEntities(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim() || null;
  const doc = html.replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, " ");
  const title = doc.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const h1 = doc.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  const lang = doc.match(/<html\b[^>]*?\blang\s*=\s*["']?([a-z]{2,3}(?:[-_][a-z0-9]{2,8})*)/i);
  return { title: title ? clean(title[1]) : null, h1: h1 ? clean(h1[1]) : null, lang: lang ? lang[1].toLowerCase() : null };
}

/**
 * One page's headings. Only a page read as itself is `ok` and kept for
 * good: an error, a rate limit, a bot challenge or a redirect to another
 * host is recorded without headings and fetched again on the next run.
 */
async function fetchHeadings(fetchImpl, url) {
  try {
    const res = await fetchImpl(url, { headers: { "user-agent": USER_AGENT, accept: "text/html" }, redirect: "follow", signal: AbortSignal.timeout(15000) });
    if (!res.ok) return { status: res.status };
    if (res.url && hostOf(res.url) !== hostOf(url)) return { status: res.status, moved_to: res.url };
    const type = res.headers?.get?.("content-type") || "text/html";
    if (!/html/i.test(type)) return { status: res.status, ok: true };
    const headings = pageHeadings(await res.text());
    if (/^(just a moment|attention required)/i.test(headings.title || "")) return { status: res.status, challenged: true };
    return { status: res.status, ok: true, ...headings };
  } catch (error) {
    return { status: 0, error: String(error.message || error) };
  }
}

/**
 * Title, H1 and language of the site's pages, a few at a time. `cache`
 * (url → headings, from geo/site-pages.json) is reused for pages read as
 * themselves, everything else is tried again, and past `maxPages` new
 * fetches the rest keep only their slug.
 */
export async function loadPageHeadings(urls, { fetchImpl = fetch, cache = {}, concurrency = 6, maxPages = 600 } = {}) {
  const pages = { ...cache };
  const pending = urls.filter((u) => !pages[u]?.ok);
  const todo = pending.slice(0, maxPages);
  let next = 0;
  const worker = async () => {
    while (next < todo.length) {
      const url = todo[next++];
      pages[url] = await fetchHeadings(fetchImpl, url);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, todo.length) }, worker));
  return { pages, fetched: todo.length, skipped: pending.length - todo.length };
}

const asPage = (p) => (typeof p === "string" ? { url: p } : p);

/**
 * The words a page is about: its title and H1 when known, else its slug.
 * A title too thin to say anything (just the brand, an app shell) gets the
 * slug's words added.
 */
export function pageTokens(page) {
  const p = asPage(page);
  if (!p.title && !p.h1) return { tokens: pathTokens(p.url), on: "slug" };
  const tokens = contentTokens(`${p.title || ""} ${p.h1 || ""}`);
  if (tokens.length >= 2) return { tokens, on: "title" };
  return { tokens: [...new Set([...tokens, ...pathTokens(p.url)])], on: "title+slug" };
}

/** A page's language: `<html lang>`, else a /es/-style path prefix, else unknown. */
export function pageLanguage(page) {
  const p = asPage(page);
  return p.lang ? p.lang.slice(0, 2) : pathLanguage(p.url);
}

/**
 * How often each word appears across the site's pages. Words on more than
 * 15% of them ("blog", "seo" on an SEO blog, "pago" on a payments site) say
 * nothing about which page answers a question and are dropped; words on at
 * most 5% are distinctive; the rest count, weighted by how rare they are.
 */
export function siteVocabulary(pages) {
  const df = new Map();
  for (const page of pages) for (const t of new Set(pageTokens(page).tokens)) df.set(t, (df.get(t) || 0) + 1);
  const n = pages.length;
  const commonCeiling = Math.max(3, n * 0.15);
  const rareCeiling = Math.max(3, n * 0.05);
  return {
    common: new Set([...df].filter(([, k]) => k > commonCeiling).map(([t]) => t)),
    distinctive: (t) => (df.get(t) || 0) <= rareCeiling,
    weight: (t) => Math.log((n + 1) / ((df.get(t) || 0) + 1)) + 0.1,
  };
}

/**
 * Pages of the site whose title and H1 (or slug, when the page could not be
 * read) share words with the question, best first: two shared words with at
 * least one distinctive, or a whole competitor name the question uses (an
 * "alternatives to X" page), or one word when the question has only two.
 * Pages in another language than the question's are skipped. `strong`
 * holds the competitors' names, each a word or a list of words. A match is a
 * lead: the agent opens every candidate before it decides the page answers
 * the question.
 */
export function candidatePages(question, pages, brandTokens = [], limit = 3, vocabulary = siteVocabulary(pages), strong = [], language = null) {
  const all = contentTokens(question).filter((t) => !brandTokens.includes(t));
  const named = strong.map((g) => [].concat(g)).filter((g) => g.length && g.every((t) => all.includes(t)));
  const keep = new Set(named.flat());
  const q = all.filter((t) => !vocabulary.common.has(t) || keep.has(t));
  if (!q.length) return [];
  const total = q.reduce((sum, t) => sum + vocabulary.weight(t), 0);
  const scored = [];
  for (const page of pages.map(asPage)) {
    if (language && pageLanguage(page) && pageLanguage(page) !== language) continue;
    const { tokens: p, on } = pageTokens(page);
    if (!p.length) continue;
    const shared = q.filter((t) => p.some((w) => w === t || (t.length >= 5 && w.length >= 5 && (w.startsWith(t) || t.startsWith(w)))));
    if (!shared.length) continue;
    // In a two-word question one shared word is enough, unless it is only a piece of a competitor's name ("pago" of "Mercado Pago").
    const enough = (shared.length >= 2 && shared.some(vocabulary.distinctive)) || (all.length <= 2 && shared.some((t) => !keep.has(t))) || named.some((g) => g.every((t) => shared.includes(t)));
    if (!enough) continue;
    const score = shared.reduce((sum, t) => sum + vocabulary.weight(t), 0) / total;
    scored.push({ url: page.url, score: Number(score.toFixed(2)), shared, matched_on: on, ...(page.title ? { title: page.title } : {}) });
  }
  return scored.sort((a, b) => b.score - a.score || a.url.length - b.url.length).slice(0, limit);
}

/**
 * A question counts as won only when every answer to it picks the brand.
 * Each answer is judged by its `recommended` list when filled, and by
 * whether it names the brand when not filled yet.
 */
function questionOutcome(rows, brand) {
  const filled = rows.filter((r) => Array.isArray(r.recommended)).length;
  const wins = rows.filter((r) => (Array.isArray(r.recommended) ? (r.recommended_as_matched || r.recommended).includes(brand) : r.brand_named)).length;
  const basis = filled === rows.length ? "recommended" : filled === 0 ? "named (recommended lists not filled yet)" : "recommended where filled, named elsewhere";
  return { status: wins === 0 ? "lost" : wins === rows.length ? "won" : "split", basis };
}

const OFFSITE_KINDS = new Set(["forum", "video", "review-site", "social", "reference"]);

/**
 * Builds the gap from the scored results and the site's page list.
 * `headings` (url → { title, h1, lang }) lets own pages match by what they
 * say they are about; a page without headings matches by its slug.
 */
export function buildGap(results, brand, siteUrls, headings = {}) {
  const own = trackedBrands(brand)[0];
  // Exact aliases are left out on purpose: they are common words ("giro") the questions need.
  const brandTokens = [...new Set([brand.brand, ...brand.aliases, brand.domain.split(".")[0]].flatMap((n) => contentTokens(n)))];
  const ownPages = siteUrls.filter((u) => ownedByAny(hostOf(u), own.domains)).map((url) => ({ url, ...headings[url] }));
  // Word frequencies across the pages a question can match: those in its language and those of unknown language.
  const vocabularies = new Map();
  const vocabularyFor = (language) => {
    if (!vocabularies.has(language)) vocabularies.set(language, siteVocabulary(ownPages.filter((p) => [language, null].includes(pageLanguage(p)))));
    return vocabularies.get(language);
  };
  // Each competitor name as a group of words: "Mercado Pago" counts only as both words, never "pago" alone.
  const competitorNames = Object.entries(brand.competitors).flatMap(([name, c]) => [name, ...c.aliases, c.domain.split(".")[0]].map((n) => contentTokens(n)).filter((g) => g.length));
  const byId = new Map();
  for (const r of results.rows) {
    if (r.type === "branded") continue;
    if (!byId.has(r.id)) byId.set(r.id, []);
    byId.get(r.id).push(r);
  }
  const competitorPages = new Map();
  const offsitePages = new Map();
  const questions = [];
  for (const [id, rows] of byId) {
    const outcome = questionOutcome(rows, brand.brand);
    if (outcome.status === "won") continue;
    const cited = new Map();
    for (const r of rows) {
      for (const c of r.cited_urls) {
        const entry = cited.get(c.url) || { url: c.url, owner: c.owner || "third-party", kind: classifyUrl(c.url), engines: [] };
        if (!entry.engines.includes(r.engine)) entry.engines.push(r.engine);
        cited.set(c.url, entry);
      }
    }
    const citedList = [...cited.values()];
    const own = citedList.filter((c) => c.owner === brand.brand);
    const competitor = citedList.filter((c) => c.owner && c.owner !== brand.brand && c.owner !== "third-party");
    const thirdParty = citedList.filter((c) => c.owner === "third-party");
    for (const c of competitor) {
      const e = competitorPages.get(c.url) || { url: c.url, owner: c.owner, kind: c.kind, questions: [] };
      e.questions.push(id);
      competitorPages.set(c.url, e);
    }
    for (const c of thirdParty) {
      const e = offsitePages.get(c.url) || { url: c.url, domain: registrableDomain(hostOf(c.url)), kind: c.kind, questions: [] };
      e.questions.push(id);
      offsitePages.set(c.url, e);
    }
    const language = normalizeMarket(rows[0].market || brand.markets[0].id).language;
    const candidates = candidatePages(rows[0].prompt, ownPages, brandTokens, 3, vocabularyFor(language), competitorNames, language);
    const coverage = own.length ? "cited" : candidates.length ? "candidate" : "missing";
    const articleLike = [...competitor, ...thirdParty].filter((c) => ["article", "comparison", "listicle", "docs", "pricing", "page"].includes(c.kind));
    questions.push({
      id,
      market: rows[0].market,
      prompt: rows[0].prompt,
      type: rows[0].type,
      words: rows[0].words,
      outcome: outcome.status,
      outcome_basis: outcome.basis,
      lost_reasons: [...new Set(rows.map((r) => r.lost_reason).filter(Boolean))],
      recommended_instead: [...new Set(rows.flatMap((r) => (r.recommended_as_matched || []).filter((n) => n !== brand.brand)))],
      coverage,
      own_pages_cited: own.map((c) => c.url),
      own_candidates: candidates,
      competitor_pages: competitor,
      third_party_pages: thirdParty,
      page_types_cited: Object.fromEntries(Object.entries(countBy(articleLike, "kind")).sort((a, b) => b[1] - a[1])),
      offsite_sources: thirdParty.filter((c) => OFFSITE_KINDS.has(c.kind) || c.kind === "listicle").map((c) => c.url),
      // "missing" means no title or slug matched: read the sitemap's article list before writing anything new.
      first_move: coverage === "cited" ? "fix-cited-page" : coverage === "candidate" ? "update-or-confirm" : "confirm-then-write",
    });
  }
  const rank = (map) => [...map.values()].sort((a, b) => b.questions.length - a.questions.length || a.url.localeCompare(b.url));
  return {
    generated_at: new Date().toISOString(),
    brand: brand.brand,
    site_pages_read: siteUrls.length,
    own_pages_with_headings: ownPages.filter((p) => p.title || p.h1).length,
    // Sitemap URLs on hosts that are not the brand's: a blog moved or a domain missing from other_domains.
    off_domain_hosts: countBy(siteUrls.filter((u) => !ownedByAny(hostOf(u), own.domains)).map((u) => ({ host: hostOf(u) })), "host"),
    questions_not_won: questions.length,
    coverage: countBy(questions, "coverage"),
    questions,
    competitor_pages: rank(competitorPages),
    third_party_pages: rank(offsitePages),
  };
}

function countBy(list, field) {
  const out = {};
  for (const item of list) out[item[field]] = (out[item[field]] || 0) + 1;
  return out;
}

function printGap(gap, sitemap) {
  const lines = [`site pages read: ${gap.site_pages_read} from ${sitemap.sitemapsRead.length} sitemap(s)${sitemap.truncated ? " · TRUNCATED: a cap was hit, the page list is partial (raise --max-urls)" : ""}${sitemap.errors.length ? ` · errors: ${sitemap.errors.map((e) => `${e.sitemap} ${e.error}`).join("; ")}` : ""}`];
  lines.push(`own pages matched by title and H1: ${gap.own_pages_with_headings}; the rest by slug${gap.headings?.skipped ? ` (${gap.headings.skipped} past --max-pages)` : ""}`);
  const offDomain = Object.entries(gap.off_domain_hosts);
  if (offDomain.length) lines.push(`not counted as the brand's pages (add to other_domains if they are): ${offDomain.map(([h, n]) => `${h} ${n}`).join(", ")}`);
  lines.push(`questions not won: ${gap.questions_not_won} · ${Object.entries(gap.coverage).map(([k, v]) => `${k} ${v}`).join(", ")}`);
  for (const q of gap.questions) {
    lines.push(`\n${q.id} [${q.market} ${q.type}] ${q.outcome} · ${q.coverage} · ${q.prompt}`);
    if (q.recommended_instead.length) lines.push(`  picked instead: ${q.recommended_instead.join(", ")}`);
    for (const u of q.own_pages_cited) lines.push(`  own cited: ${u}`);
    for (const c of q.own_candidates) lines.push(`  own candidate (${c.score}, ${c.matched_on}): ${c.url}${c.title ? ` · ${c.title}` : ""}`);
    for (const c of q.competitor_pages) lines.push(`  ${c.owner} ${c.kind}: ${c.url}`);
    for (const c of q.third_party_pages.slice(0, 6)) lines.push(`  3p ${c.kind}: ${c.url}`);
  }
  if (gap.competitor_pages.length) {
    lines.push("\ncompetitor pages cited, by questions:");
    for (const p of gap.competitor_pages.slice(0, 15)) lines.push(`  ${p.questions.length} · ${p.owner} ${p.kind} ${p.url}`);
  }
  if (gap.third_party_pages.length) {
    lines.push("\nthird-party pages cited, by questions:");
    for (const p of gap.third_party_pages.slice(0, 15)) lines.push(`  ${p.questions.length} · ${p.kind} ${p.url}`);
  }
  return lines.join("\n");
}

if (isMain(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2), ["slugs-only"]);
  const dir = args._[0] || "geo";
  const brand = loadBrand(dir);
  const results = readJson(join(dir, "results.json"));
  // One sitemap or several (a blog on its own subdomain has its own).
  const sources = args.sitemap ? args.sitemap.split(",") : [].concat(brand.sitemap || `https://${brand.domain}/sitemap.xml`);
  const sitemap = await loadSitemap(sources.map((s) => (existsSync(s) ? resolve(s) : s)), { maxUrls: Number(args["max-urls"] || 5000) });
  // Titles and H1s of the brand's own pages, cached so a rerun fetches only what is new.
  let headings = { pages: {}, fetched: 0, skipped: 0 };
  if (!args["slugs-only"]) {
    const cachePath = join(dir, "site-pages.json");
    const ownDomains = trackedBrands(brand)[0].domains;
    const ownUrls = sitemap.urls.filter((u) => ownedByAny(hostOf(u), ownDomains));
    headings = await loadPageHeadings(ownUrls, { cache: readJson(cachePath, {}), maxPages: Number(args["max-pages"] || 600) });
    writeFileSync(cachePath, JSON.stringify(headings.pages, null, 2) + "\n");
  }
  const gap = buildGap(results, brand, sitemap.urls, headings.pages);
  gap.headings = { fetched: headings.fetched, skipped: headings.skipped };
  gap.sitemap = { sources, read: sitemap.sitemapsRead, errors: sitemap.errors, truncated: sitemap.truncated };
  const out = args.out || join(dir, "content-gap.json");
  writeFileSync(out, JSON.stringify(gap, null, 2) + "\n");
  console.log(printGap(gap, sitemap));
  console.log(`\nwrote ${out}`);
}
