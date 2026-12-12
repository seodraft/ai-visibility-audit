import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyUrl, contentTokens, extractUrls, normalizeBrand, ownedBy, parsePrompts, registrableDomain, siteSection } from "../lib.mjs";

test("prompts parse by header, with or without a market column", () => {
  const ours = parsePrompts("| id | market | prompt | type | words |\n|---|---|---|---|---|\n| p01 | AR-es | mejor app \\| barata | price | buyer |\n");
  assert.deepEqual(ours.map(({ id, market, prompt, type }) => ({ id, market, prompt, type })), [{ id: "p01", market: "ar-es", prompt: "mejor app | barata", type: "price" }]);

  // OpenAEO's table: no market column, branded inferred from the b prefix.
  const openaeo = parsePrompts("| id | prompt | type | words |\n|---|---|---|---|\n| p01 | best crm | best | category |\n| b01 | what is Acme | | |\n", "us-en");
  assert.deepEqual(openaeo.map((p) => [p.id, p.market, p.type]), [["p01", "us-en", "best"], ["b01", "us-en", "branded"]]);
});

test("an OpenAEO brand.json (one country market, string competitors) normalizes", () => {
  const brand = normalizeBrand({ brand: "Acme", domain: "https://www.acme.io/", market: "AR", competitors: { Zeta: "zeta.com" } });
  assert.equal(brand.domain, "acme.io");
  assert.deepEqual(brand.markets.map((m) => m.id), ["ar-es"]);
  assert.deepEqual(brand.competitors.Zeta, { domain: "zeta.com", aliases: [], exact_aliases: [], other_domains: [], case_sensitive: false });
});

test("extractUrls keeps order, strips trailing punctuation and utm tags, dedups", () => {
  const urls = extractUrls("See [Guide](https://a.com/x?utm_source=chatgpt.com) and https://a.com/x. Also (https://en.wikipedia.org/wiki/Foo_(bar)), https://b.com/y;");
  assert.deepEqual(urls.map((u) => u.url), ["https://a.com/x", "https://en.wikipedia.org/wiki/Foo_(bar)", "https://b.com/y"]);
  assert.equal(urls[0].label, "Guide");
});

test("domains: second-level country TLDs and subdomain ownership", () => {
  assert.equal(registrableDomain("blog.giro.com.ar"), "giro.com.ar");
  assert.equal(registrableDomain("www.example.co.uk"), "example.co.uk");
  assert.equal(registrableDomain("docs.seodraft.app"), "seodraft.app");
  assert.ok(ownedBy("blog.acme.io", "acme.io"));
  assert.ok(!ownedBy("notacme.io", "acme.io"));
});

test("siteSection groups own URLs by host and language prefix", () => {
  assert.equal(siteSection("https://www.acme.io/en/blog/x"), "acme.io/en/");
  assert.equal(siteSection("https://acme.io/pt-br/precos"), "acme.io/pt-br/");
  assert.equal(siteSection("https://acme.io/blog/x"), "acme.io/");
  assert.equal(siteSection("https://acme.io/go/x"), "acme.io/");
  assert.equal(siteSection("https://docs.acme.io/es/start"), "docs.acme.io/es/");
});

test("classifyUrl reads the page type from host and path", () => {
  assert.equal(classifyUrl("https://www.reddit.com/r/x/comments/1"), "forum");
  assert.equal(classifyUrl("https://acme.io/vs/zeta"), "comparison");
  assert.equal(classifyUrl("https://acme.io/blog/mejores-apps-de-facturacion"), "listicle");
  assert.equal(classifyUrl("https://acme.io/es/precios"), "pricing");
  assert.equal(classifyUrl("https://acme.io/guias/como-facturar"), "article");
  assert.equal(classifyUrl("https://acme.io/"), "home");
});

test("contentTokens folds accents and drops English and Spanish stopwords", () => {
  assert.deepEqual(contentTokens("¿Cuál es la mejor app para cobrar en dólares?"), ["app", "cobrar", "dolar"]);
  assert.deepEqual(contentTokens("best tools for invoices"), ["tool", "invoic"]);
});
