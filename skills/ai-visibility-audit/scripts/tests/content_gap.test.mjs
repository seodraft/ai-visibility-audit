import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { buildGap, candidatePages, loadPageHeadings, loadSitemap, pageHeadings, pageTokens, parseSitemap, siteVocabulary } from "../content_gap.mjs";
import { scoreFolder } from "../score_answers.mjs";
import { loadBrand, normalizeBrand } from "../lib.mjs";

const fixtures = fileURLToPath(new URL("./fixtures", import.meta.url));
const dir = join(fixtures, "audit");

test("a sitemap index is followed into its children; image locs are skipped", async () => {
  const sitemap = await loadSitemap(join(fixtures, "sitemap", "index.xml"));
  assert.equal(sitemap.sitemapsRead.length, 3);
  assert.equal(sitemap.errors.length, 0);
  assert.deepEqual(sitemap.urls, [
    "https://ledgerly.example/blog/invoice-reminders",
    "https://ledgerly.example/blog/facturo-alternatives-freelance-invoicing",
    "https://ledgerly.example/blog/tax-deadlines",
    "https://ledgerly.example/",
    "https://ledgerly.example/pricing",
  ]);
});

test("a remote index is fetched with the injected fetch; failing, non-sitemap and non-http children are reported, never read", async () => {
  const pages = {
    "https://x.example/sitemap.xml": "<sitemapindex><sitemap><loc>https://x.example/a.xml</loc></sitemap><sitemap><loc>https://x.example/gone.xml</loc></sitemap><sitemap><loc>file:///etc/passwd</loc></sitemap><sitemap><loc>/b.xml</loc></sitemap></sitemapindex>",
    "https://x.example/a.xml": "<urlset><url><loc>https://x.example/blog/one?a=1&amp;b=2&#39;</loc></url></urlset>",
    "https://x.example/b.xml": "<!doctype html><html><body>Not found</body></html>",
  };
  const fetchImpl = async (url) => ({ ok: Boolean(pages[url]), status: pages[url] ? 200 : 404, text: async () => pages[url] || "" });
  const sitemap = await loadSitemap("https://x.example/sitemap.xml", { fetchImpl });
  assert.deepEqual(sitemap.urls, ["https://x.example/blog/one?a=1&b=2'"]);
  assert.deepEqual(sitemap.errors.map((e) => e.sitemap), ["file:///etc/passwd", "https://x.example/gone.xml", "https://x.example/b.xml"]);
  assert.match(sitemap.errors[2].error, /not a sitemap/);
  assert.equal(parseSitemap(pages["https://x.example/sitemap.xml"]).isIndex, true);
});

test("candidate pages need two shared slug words; the brand's own name does not count", () => {
  const urls = ["https://l.example/blog/ledgerly-invoicing", "https://l.example/blog/freelance-invoicing-guide", "https://l.example/blog/invoicing"];
  const found = candidatePages("best invoicing app for freelance designers", urls, ["ledgerly"]);
  assert.deepEqual(found.map((c) => c.url), ["https://l.example/blog/freelance-invoicing-guide"]);
  assert.deepEqual(candidatePages("cómo cobrar en dólares desde argentina", ["https://s.example/blog/cobrar-dolares-argentina"]).map((c) => c.shared), [["cobrar", "dolar", "argentina"]]);
});

test("words most of the site's URLs share don't make a candidate; a competitor's name alone does", () => {
  const urls = ["/blog/seo-tips", "/blog/seo-audit", "/blog/seo-for-saas", "/blog/seo-checklist", "/blog/content-calendar", "/alternatives/surfer"].map((p) => `https://s.example${p}`);
  const vocabulary = siteVocabulary(urls);
  assert.ok(vocabulary.common.has("blog") && vocabulary.common.has("seo"));
  assert.deepEqual(candidatePages("best seo blog tool", urls, [], 3, vocabulary), []);
  assert.deepEqual(candidatePages("surfer seo alternative for a startup blog", urls, [], 3, vocabulary, ["surfer"]).map((c) => c.url), ["https://s.example/alternatives/surfer"]);
});

test("the gap marks each lost question cited, candidate or missing and ranks competitor pages", async () => {
  const brand = loadBrand(dir);
  const previous = {
    rows: [
      { engine: "claude", id: "p01", recommended: ["Billwise"], lost_reason: "cited-not-picked" },
      { engine: "chatgpt", id: "p01", recommended: ["Facturo", "Billwise"], lost_reason: "absent" },
      { engine: "claude", id: "p02", recommended: ["Billwise"], lost_reason: "absent" },
      { engine: "claude", id: "p03", recommended: [], lost_reason: "open" },
    ],
  };
  const results = scoreFolder({ dir, answersDir: join(dir, "answers"), previous });
  const { urls } = await loadSitemap(join(fixtures, "sitemap", "index.xml"));
  const gap = buildGap(results, brand, urls);
  const byId = Object.fromEntries(gap.questions.map((q) => [q.id, q]));
  assert.deepEqual(Object.keys(byId).sort(), ["p01", "p02", "p03"]);
  assert.equal(byId.p01.coverage, "cited");
  assert.equal(byId.p01.first_move, "fix-cited-page");
  assert.deepEqual(byId.p01.recommended_instead.sort(), ["Billwise", "Facturo"]);
  assert.equal(byId.p02.coverage, "candidate");
  assert.equal(byId.p02.own_candidates[0].url, "https://ledgerly.example/blog/facturo-alternatives-freelance-invoicing");
  assert.equal(byId.p03.coverage, "missing");
  assert.equal(byId.p03.first_move, "confirm-then-write");
  assert.deepEqual(byId.p03.competitor_pages.map((c) => [c.owner, c.kind]), [["Billwise", "article"]]);
  assert.deepEqual(byId.p03.offsite_sources, ["https://youtube.com/watch?v=abc123"]);
  assert.deepEqual(gap.competitor_pages.map((p) => [p.url, p.questions]), [
    ["https://billwise.com/blog/best-invoicing-apps", ["p01"]],
    ["https://blog.billwise.com/es/precios-facturacion", ["p03"]],
    ["https://facturo.io/vs/billwise", ["p02"]],
  ]);
});

test("before the lists are filled, a question with no mention counts as lost", async () => {
  const brand = loadBrand(dir);
  const results = scoreFolder({ dir, answersDir: join(dir, "answers") });
  const gap = buildGap(results, brand, []);
  const p01 = gap.questions.find((q) => q.id === "p01");
  assert.equal(p01.outcome, "split");
  assert.match(p01.outcome_basis, /named/);
  assert.equal(gap.questions.find((q) => q.id === "p02").outcome, "lost");
});

test("own pages match by title and H1 in the question's language; one word of a competitor's name is not enough", () => {
  // An invented payments site migrated to /es/ with English slugs: slugs say nothing about what the Spanish pages answer.
  const brand = normalizeBrand({ brand: "Cobrely", domain: "cobrely.example", markets: ["ar-es", "us-en"], competitors: { "Mercado Pago": "mercadopago.example", Stripe: "stripe.example" } });
  const site = "https://cobrely.example";
  const headings = {
    [`${site}/blog/what-is-pago-facil`]: { status: 200, title: "What is Pago Fácil", lang: "en" },
    [`${site}/es/blog/what-is-pago-facil`]: { status: 200, title: "Qué es Pago Fácil y cómo cobrar en efectivo", lang: "es" },
    [`${site}/es/blog/payment-gateways-argentina`]: { status: 200, title: "Pasarelas de pago en Argentina | Cobrely", h1: "Las mejores pasarelas para cobrar suscripciones en Argentina", lang: "es" },
    [`${site}/es/blog/what-is-mercado-pago`]: { status: 200, title: "Qué es Mercado Pago", lang: "es" },
    [`${site}/es/compare/stripe`]: { status: 200, title: "Cobrely o Stripe: comparativa", lang: "es" },
    [`${site}/es/pricing`]: { status: 200, title: "Precios por medio de pago", lang: "es" },
    [`${site}/es/blog/payment-link`]: { status: 200, title: "Cómo enviar un link de pago", lang: "es" },
    [`${site}/es/blog/recurring-payment`]: { status: 200, title: "Qué es un pago recurrente", lang: "es" },
    [`${site}/es/blog/card-declines`]: { status: 200, title: "Por qué se rechaza un pago con tarjeta", lang: "es" },
  };
  const ask = (id, market, prompt) => ({ engine: "claude", id, market, prompt, type: "best", words: "category", brand_named: false, recommended: ["Mercado Pago"], recommended_as_matched: ["Mercado Pago"], lost_reason: "absent", cited_urls: [] });
  const results = {
    rows: [
      ask("p01", "ar-es", "mejor pasarela de pagos para cobrar suscripciones en argentina"),
      ask("p02", "ar-es", "mercado pago o stripe, cuál conviene en argentina"),
      ask("p03", "us-en", "what is pago facil"),
    ],
  };
  const gap = buildGap(results, brand, Object.keys(headings), headings);
  const urls = (id) => gap.questions.find((q) => q.id === id).own_candidates.map((c) => c.url);
  assert.equal(gap.own_pages_with_headings, 9);
  // "pago" is on most of the site's titles, so it decides nothing; the page about gateways for subscriptions wins.
  assert.deepEqual(urls("p01"), [`${site}/es/blog/payment-gateways-argentina`]);
  assert.equal(gap.questions[0].own_candidates[0].matched_on, "title");
  // Naming "Mercado Pago" brings the page about it, never every page with "pago" in the title.
  assert.ok(urls("p02").includes(`${site}/es/blog/what-is-mercado-pago`));
  assert.ok(!urls("p02").some((u) => u.includes("pago-facil") || u.includes("payment-link")));
  // An English question gets the English page, not the Spanish one with the same slug.
  assert.deepEqual(urls("p03"), [`${site}/blog/what-is-pago-facil`]);
});

test("page headings come from the raw HTML; only pages read as themselves are cached, the rest are fetched again", async () => {
  assert.deepEqual(pageHeadings('<!-- <html lang="en"> --><html lang="es-AR"><head><title>C&oacute;mo cobrar &amp; pagar | X</title><script>var t="<h1>no</h1>"</script></head><body><h1 class="a">Las <em>mejores</em> pasarelas</h1></body></html>'), {
    title: "Cómo cobrar & pagar | X",
    h1: "Las mejores pasarelas",
    lang: "es-ar",
  });
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    const name = url.split("/").pop();
    if (name === "down") throw new Error("timeout");
    if (name === "busy") return { ok: false, status: 429, url, headers: new Headers(), text: async () => "" };
    const title = name === "shield" ? "Just a moment..." : name;
    return { ok: true, status: 200, url: name === "moved" ? "https://other.example/x" : url, headers: new Headers({ "content-type": "text/html; charset=utf-8" }), text: async () => `<title>${title}</title>` };
  };
  const at = (...names) => names.map((p) => `https://a.example/${p}`);
  const cache = { "https://a.example/old": { status: 200, ok: true, title: "Old" }, "https://a.example/limited": { status: 429 }, "https://a.example/down": { status: 0 } };
  const first = await loadPageHeadings(at("old", "limited", "down", "new", "busy", "shield", "moved", "later"), { fetchImpl, cache, maxPages: 6 });
  assert.deepEqual(calls.sort(), at("busy", "down", "limited", "moved", "new", "shield"));
  assert.equal(first.fetched, 6);
  assert.equal(first.skipped, 1);
  const p = (name) => first.pages[`https://a.example/${name}`];
  assert.equal(p("old").title, "Old");
  assert.equal(p("limited").title, "limited");
  assert.equal(p("busy").status, 429);
  assert.equal(p("shield").title, undefined);
  assert.equal(p("moved").moved_to, "https://other.example/x");
  assert.equal(p("later"), undefined);
  // The next run fetches only what was not read as itself.
  calls.length = 0;
  await loadPageHeadings(at("old", "limited", "down", "new", "busy", "shield", "moved", "later"), { fetchImpl, cache: first.pages });
  assert.deepEqual(calls.sort(), at("busy", "down", "later", "moved", "shield"));
});

test("a title that says nothing adds the slug's words; a two-word question needs more than a piece of a competitor's name", () => {
  assert.deepEqual(pageTokens({ url: "https://c.example/es/cobrar-suscripciones", title: "Cobrely" }), { tokens: ["cobrely", "cobrar", "suscripcion"], on: "title+slug" });
  const pages = [
    { url: "https://c.example/es/blog/recurring", title: "Qué es un pago recurrente", lang: "es" },
    { url: "https://c.example/es/blog/mp", title: "Qué es Mercado Pago", lang: "es" },
  ];
  const names = [["mercado", "pago"]];
  assert.deepEqual(candidatePages("mercado pago", pages, [], 3, siteVocabulary(pages), names, "es").map((c) => c.url), ["https://c.example/es/blog/mp"]);
  assert.equal(candidatePages("pago recurrente", pages, [], 3, siteVocabulary(pages), names, "es")[0].url, "https://c.example/es/blog/recurring");
});
