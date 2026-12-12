import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { MAX_CITED_URLS, analyzePage, parseRobots, pricesIn, robotsVerdict, siteCheck, visibleText } from "../site_check.mjs";
import { parseRpcBody, siteChecks, toolOutput } from "../seodraft_mcp.mjs";
import { pastePack } from "../collect.mjs";
import { normalizeBrand, parsePrompts } from "../lib.mjs";

const fixture = (name) => readFileSync(fileURLToPath(new URL(`./fixtures/site/${name}`, import.meta.url)), "utf8");

function fakeFetch(routes) {
  const fetchImpl = async (url, init = {}) => {
    const route = routes[url];
    // A redirect is followed the way fetch does with redirect: "follow": the response carries the final URL.
    if (route?.redirect) return fetchImpl(route.redirect, init);
    const status = route ? (init.method === "HEAD" && route.headStatus) || route.status || 200 : 404;
    return {
      status,
      ok: status < 400,
      url,
      headers: new Headers(route?.headers || { "content-type": "text/html" }),
      text: async () => (init.method === "HEAD" ? "" : route?.body ?? "not found"),
    };
  };
  return fetchImpl;
}

test("an empty app shell is flagged as needing JavaScript; prices on the pricing page are found", async () => {
  const fetchImpl = fakeFetch({
    "https://ledgerly.example": { body: fixture("home.html") },
    "https://ledgerly.example/pricing": { body: fixture("pricing.html") },
    "https://ledgerly.example/llms.txt": { body: "# Ledgerly\n\n> Invoicing for freelancers.\n\n## Docs\n\n- [Pricing](https://ledgerly.example/pricing)\n", headers: { "content-type": "text/plain" } },
    "https://ledgerly.example/blog/live": { body: "<html></html>" },
  });
  const report = await siteCheck({
    site: "ledgerly.example",
    citedOwnUrls: ["https://ledgerly.example/blog/gone", "https://ledgerly.example/blog/live"],
    fetchImpl,
  });
  const codes = report.findings.map((f) => `${f.severity} ${f.code}`);
  assert.ok(codes.includes("critical needs-javascript"));
  assert.ok(!codes.some((c) => c.endsWith("prices-not-text")));
  assert.ok(codes.includes("warning cited-url-broken"));
  assert.ok(!codes.some((c) => c.endsWith("no-llms-txt")));
  assert.equal(report.llms["llms.txt"].own_links, 1);
  assert.equal(report.llms["llms-full.txt"].status, 404);
  const [home, pricing] = report.pages;
  assert.equal(home.canonical_is_self, true);
  assert.deepEqual(home.json_ld.types, ["Organization", "WebSite"]);
  assert.deepEqual(home.hreflang, [{ lang: "es", href: "https://ledgerly.example/es" }]);
  assert.equal(pricing.role, "pricing");
  assert.deepEqual(pricing.prices, ["$12", "US$ 29", "ARS 5.000"]);
  assert.deepEqual(report.cited_own_urls.map((c) => c.status), [404, 200]);
});

test("llms.txt that answers HTML is a soft 404, and noindex can come from a header", async () => {
  const fetchImpl = fakeFetch({
    "https://a.example": { body: `<html lang="es"><body>${"palabra ".repeat(200)}</body></html>`, headers: { "content-type": "text/html", "x-robots-tag": "noindex" } },
    "https://a.example/llms.txt": { body: "<!doctype html><html></html>", headers: { "content-type": "text/html" } },
  });
  const report = await siteCheck({ site: "https://a.example/", fetchImpl });
  const codes = report.findings.map((f) => f.code);
  assert.ok(codes.includes("llms-txt-is-html"));
  assert.ok(codes.includes("noindex"));
  assert.ok(!codes.includes("needs-javascript"));
  assert.equal(report.findings[0].severity, "critical");
});

test("visible text keeps noscript content and drops scripts and comments", () => {
  assert.equal(visibleText("<p>Hola <b>mundo</b></p><!-- x --><script>var a=1</script><noscript>Activá JavaScript</noscript>"), "Hola mundo Activá JavaScript");
  assert.equal(analyzePage("<html><body>x</body></html>", { url: "https://a.example/" }).canonical, null);
  assert.deepEqual(pricesIn("Desde USD 10 al mes o 29 dólares"), ["USD 10", "29 dólares"]);
});

test("cited URLs are checked with GET, so a server that refuses HEAD is no dead page; a canonical on another host and a bot challenge are flagged", async () => {
  const words = "palabra ".repeat(200);
  const fetchImpl = fakeFetch({
    "https://b.example": { body: `<html lang="es"><head><link rel="canonical" href="https://old.example/"></head><body>${words}</body></html>` },
    "https://b.example/blog/live": { headStatus: 403, body: "<html></html>" },
    "https://b.example/pricing": { body: "<html><head><title>Just a moment...</title></head><body></body></html>" },
  });
  const report = await siteCheck({ site: "b.example", pricing: "https://b.example/pricing", citedOwnUrls: ["https://b.example/blog/live"], fetchImpl });
  const codes = report.findings.map((f) => `${f.severity} ${f.code}`);
  assert.deepEqual(report.cited_own_urls.map((c) => c.status), [200]);
  assert.ok(!codes.some((c) => c.endsWith("cited-url-broken")));
  assert.ok(codes.includes("warning canonical-other-host"));
  assert.ok(codes.includes("critical bot-challenged"));
  assert.ok(!codes.some((c) => c.endsWith("needs-javascript")));
});

test("the MCP site checks keep going when one call fails", async () => {
  const client = {
    url: "https://mcp.example",
    call: async (name) => {
      if (name === "check_sitemap") throw new Error("tools/call: rate limited");
      return { isError: false, data: { verdict: "ok", findings: [] } };
    },
  };
  const out = await siteChecks(client, { url: "https://a.example", pricing: "https://a.example/pricing" });
  assert.deepEqual(out.sitemap, { isError: true, data: "tools/call: rate limited" });
  assert.equal(out.pricing_title_and_description.isError, false);
});

test("MCP answers parse from an event stream and from plain JSON", () => {
  const sse = 'event: message\ndata: {"jsonrpc":"2.0","id":2,"result":{"content":[{"type":"text","text":"{\\"verdict\\":\\"ok\\"}"}]}}\n\n';
  const message = parseRpcBody(sse, "text/event-stream", 2);
  assert.deepEqual(toolOutput(message.result), { isError: false, data: { verdict: "ok" } });
  const plain = parseRpcBody('{"jsonrpc":"2.0","id":3,"result":{"isError":true,"content":[{"type":"text","text":"429: rate limited"}]}}', "application/json", 3);
  assert.deepEqual(toolOutput(plain.result), { isError: true, data: "429: rate limited" });
});

test("the paste pack groups prompts by market, in the first market's language", () => {
  const brand = normalizeBrand({ brand: "Girar", domain: "girar.example", markets: ["ar-es", "us-en"] });
  const prompts = parsePrompts("| id | market | prompt |\n|---|---|---|\n| p01 | ar-es | cómo cobro de paypal |\n| p02 | us-en | paypal to pesos |\n");
  const pack = pastePack(prompts, brand);
  assert.match(pack, /^# Paquete para pegar: Girar/);
  assert.ok(pack.indexOf("## Mercado ar-es") < pack.indexOf("cómo cobro de paypal"));
  assert.ok(pack.indexOf("## Mercado us-en") < pack.indexOf("paypal to pesos"));
  assert.match(pack, /geo\/answers\/<engine>\/p02\.md/);
});

test("robots.txt: bingbot reads its own group, then msnbot, then *; the longest rule wins and Allow wins a tie", () => {
  const groups = parseRobots("User-agent: *\nDisallow: /private\n\nUser-agent: Bingbot\nUser-agent: other\nDisallow: /es/\nAllow: /es/blog/\nDisallow: /*.pdf$\n# comment\n");
  assert.deepEqual(robotsVerdict(groups, ["bingbot", "msnbot"], "/es/pricing"), { allowed: false, group: "bingbot", rule: "Disallow: /es/" });
  assert.equal(robotsVerdict(groups, ["bingbot", "msnbot"], "/es/blog/x").allowed, true);
  assert.equal(robotsVerdict(groups, ["bingbot", "msnbot"], "/guide.pdf").allowed, false);
  assert.equal(robotsVerdict(groups, ["bingbot", "msnbot"], "/guide.pdf?x=1").allowed, true);
  // bingbot has its own group, so the * rules do not apply to it.
  assert.equal(robotsVerdict(groups, ["bingbot", "msnbot"], "/private").allowed, true);
  assert.deepEqual(robotsVerdict(parseRobots("User-agent: msnbot\nDisallow: /\n\nUser-agent: *\nAllow: /\n"), ["bingbot", "msnbot"], "/").group, "msnbot");
  const tie = parseRobots("User-agent: *\nDisallow: /blog\nAllow: /blog\n");
  assert.equal(robotsVerdict(tie, ["bingbot"], "/blog/post").allowed, true);
  assert.deepEqual(robotsVerdict([], ["bingbot"], "/"), { allowed: true, group: null, rule: null });
});

test("a site that blocks bingbot at its Spanish pages is flagged; cited own URLs are counted by outcome and site version", async () => {
  const words = "palabra ".repeat(200);
  const page = `<html lang="es"><head><link rel="canonical" href="https://c.example/"></head><body>${words}</body></html>`;
  const fetchImpl = fakeFetch({
    "https://c.example": { body: page },
    "https://c.example/robots.txt": { body: "User-agent: *\nAllow: /\n\nUser-agent: bingbot\nDisallow: /es/\n", headers: { "content-type": "text/plain" } },
    "https://c.example/en/old-guide": { redirect: "https://c.example/guide" },
    "https://c.example/guide": { body: page },
    "https://c.example/en/gone": { status: 404 },
    "https://c.example/es/guia": { body: page },
    "https://www.c.example/es/precios/": { redirect: "https://c.example/es/precios" },
    "https://c.example/es/precios": { body: page },
    "https://c.example/docs": { redirect: "https://c.example/docs/index.html" },
    "https://c.example/docs/index.html": { body: page },
  });
  const cited = ["https://c.example/en/old-guide", "https://c.example/en/old-guide", "https://c.example/en/old-guide", "https://c.example/en/gone", "https://c.example/es/guia", "https://www.c.example/es/precios/", "https://c.example/docs"];
  const report = await siteCheck({ site: "c.example", pricing: "https://c.example/es/precios", contentPath: "/es/", citedOwnUrls: cited, fetchImpl });
  const codes = report.findings.map((f) => `${f.severity} ${f.code}`);
  assert.ok(codes.includes("critical bingbot-blocked"));
  // The home, the content path, the pricing page, then every cited URL on the same host.
  assert.deepEqual(report.robots.bingbot.map((b) => [b.path, b.allowed]), [
    ["/", true],
    ["/es/", false],
    ["/es/precios", false],
    ["/en/old-guide", true],
    ["/en/gone", true],
    ["/es/guia", false],
    ["/es/precios/", false],
    ["/docs", true],
  ]);

  assert.deepEqual(report.cited_own_urls.map((c) => [c.url, c.citations, c.outcome]), [
    ["https://c.example/en/old-guide", 3, "redirected"],
    ["https://c.example/en/gone", 1, "broken"],
    ["https://c.example/es/guia", 1, "ok"],
    // Only www, a trailing slash or a final index.html differ: the same page, not a redirect.
    ["https://www.c.example/es/precios/", 1, "ok"],
    ["https://c.example/docs", 1, "ok"],
  ]);
  const s = report.cited_own_summary;
  assert.deepEqual(s.citations, { total: 7, ok: 3, redirected: 3, broken: 1 });
  assert.deepEqual(s.urls, { total: 5, ok: 3, redirected: 1, broken: 1 });
  assert.deepEqual(Object.keys(s.by_section), ["c.example/en/", "c.example/es/", "c.example/"]);
  assert.deepEqual(s.by_section["c.example/en/"].citations, { total: 4, ok: 0, redirected: 3, broken: 1 });
  // 4 of 7 citations moved or failed: a warning, not an aside.
  assert.ok(codes.includes("warning cited-urls-moved"));
});

test("a robots.txt that fails leaves bingbot unknown; pages on another host are not judged by this one; the most cited URLs are checked first", async () => {
  const page = `<html lang="en"><body>${"word ".repeat(200)}</body></html>`;
  const routes = { "https://d.example": { body: page }, "https://d.example/robots.txt": { status: 503 } };
  const once = Array.from({ length: MAX_CITED_URLS }, (_, i) => `https://d.example/p${i}`);
  for (const url of once) routes[url] = { body: page };
  // Cited 5 times, listed last, and gone: the cap must not drop it.
  const hot = Array(5).fill("https://d.example/en/hot");
  const report = await siteCheck({ site: "d.example", pages: ["https://docs.d2.example/guide"], citedOwnUrls: [...once, ...hot], fetchImpl: fakeFetch(routes) });
  const codes = report.findings.map((f) => `${f.severity} ${f.code}`);
  assert.ok(codes.includes("warning robots-unreachable"));
  assert.ok(!codes.some((c) => c.endsWith("bingbot-blocked")));
  assert.equal(report.robots.bingbot[0].allowed, null);
  assert.ok(!report.robots.bingbot.some((b) => b.path === "/guide"));
  assert.equal(report.cited_own_urls[0].url, "https://d.example/en/hot");
  assert.equal(report.cited_own_urls[0].outcome, "broken");
  assert.equal(report.cited_own_unchecked.length, 1);
  assert.match(report.findings.find((f) => f.code === "cited-urls-moved").message, /1 less cited URLs were not checked/);
});
