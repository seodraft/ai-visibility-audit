import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { mkdtempSync, cpSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { scoreAnswer, scoreFolder } from "../score_answers.mjs";
import { loadPrompts, normalizeBrand } from "../lib.mjs";

const dir = fileURLToPath(new URL("./fixtures/audit", import.meta.url));
const fixtureDir = dir;
const answersDir = join(dir, "answers");
const row = (results, engine, id) => results.rows.find((r) => r.engine === engine && r.id === id);

test("names in order of appearance, aliases included, logs ignored", () => {
  const results = scoreFolder({ dir, answersDir });
  assert.equal(results.rows.length, 5);
  const p01 = row(results, "claude", "p01");
  assert.deepEqual(p01.named_in_order, ["Billwise", "Ledgerly", "Facturo"]);
  assert.equal(p01.brand_position_among_named, 2);
  assert.equal(p01.own_site_cited, true);
  assert.deepEqual(p01.own_urls_cited, ["https://ledgerly.example/blog/invoice-reminders"]);
  assert.deepEqual(p01.cited_domains, ["ledgerly.example", "g2.com", "billwise.com"]);
});

test("a look-alike company's sentence does not count as the brand; URLs are not mentions", () => {
  const p02 = row(scoreFolder({ dir, answersDir }), "claude", "p02");
  assert.equal(p02.brand_named, false);
  assert.equal(p02.mentions_skipped_as_other_company, 1);
  assert.deepEqual(p02.named_in_order, ["Facturo", "Billwise"]);
  assert.deepEqual(p02.cited_urls.map((c) => c.owner), [null, "Facturo"]);
});

test("subdomains belong to their competitor; markets come from prompts.md", () => {
  const p03 = row(scoreFolder({ dir, answersDir }), "claude", "p03");
  assert.equal(p03.market, "ar-es");
  assert.equal(p03.cited_urls[0].owner, "Billwise");
  assert.deepEqual(p03.named_in_order, []);
});

test("branded answers stay out of the market numbers", () => {
  const results = scoreFolder({ dir, answersDir });
  assert.equal(results.markets["us-en"].answers, 3);
  assert.equal(results.markets["ar-es"].answers, 1);
  assert.equal(results.markets["us-en"].named, "1/3");
  assert.equal(results.markets["us-en"].own_site_cited, "1/3");
});

test("agent lists survive a rerun and drive recommendation numbers", () => {
  const previous = {
    rows: [
      { engine: "claude", id: "p01", recommended: ["Bill Wise", "ledgerly"], lost_reason: null },
      { engine: "claude", id: "p02", recommended: ["Billwise", "Zoho Invoice"], lost_reason: "absent" },
      { engine: "chatgpt", id: "p01", recommended: ["Facturo", "Billwise", "Zoho Invoice"], lost_reason: "absent" },
      { engine: "claude", id: "p03", recommended: [], lost_reason: "open" },
    ],
  };
  const results = scoreFolder({ dir, answersDir, previous });
  const us = results.markets["us-en"];
  assert.equal(us.recommended, "1/3");
  assert.equal(us.recommended_first, "0/3");
  assert.equal(us.mean_position_when_recommended, 2);
  assert.deepEqual(us.lost_reasons, { open: 0, absent: 2, "cited-not-picked": 0, "named-not-picked": 0, misdescribed: 0 });
  assert.deepEqual(us.untracked_recommended, { "Zoho Invoice": 2 });
  assert.equal(us.share_of_voice.Billwise, "42.9% (3)");
  assert.deepEqual(row(results, "claude", "p01").recommended_as_matched, ["Billwise", "Ledgerly"]);
  assert.deepEqual(results.markets["ar-es"].open_answers, ["claude/p03"]);
});

test("unknown labels and labels on won answers are reported", () => {
  const previous = { rows: [{ engine: "claude", id: "p01", recommended: ["Ledgerly"], lost_reason: "absent" }, { engine: "claude", id: "p02", recommended: ["Billwise"], lost_reason: "too-pricey" }] };
  const { warnings } = scoreFolder({ dir, answersDir, previous });
  assert.ok(warnings.some((w) => w.startsWith("claude/p01: lost_reason set")));
  assert.ok(warnings.some((w) => w.includes('unknown lost_reason "too-pricey"')));
});

test("a renamed brand: the old domain counts as own, a common-word name only matches with its case", () => {
  const brand = normalizeBrand({ brand: "Girar", domain: "girar.example", other_domains: ["giro.com.ar"], exact_aliases: ["Giro"], markets: ["ar-es"] });
  const prompts = new Map();
  const renamed = scoreAnswer({ engine: "claude", id: "p01", text: "Podés mandar la plata con Giro, ver https://blog.giro.com.ar/guia" }, brand, prompts);
  assert.equal(renamed.brand_named, true);
  assert.equal(renamed.own_site_cited, true);
  const lower = scoreAnswer({ engine: "claude", id: "p03", text: "hacé un giro a tu cuenta del banco" }, brand, prompts);
  assert.equal(lower.brand_named, false);
});

test("a look-alike's name in the same sentence suppresses the mention, even with a domain's dots around", () => {
  const brand = normalizeBrand({ brand: "Ledgerly", domain: "ledgerly.example", not_confused_with: [{ name: "Ledgerly Bank", domain: "ledgerlybank.example" }] });
  const prompts = new Map();
  assert.equal(scoreAnswer({ engine: "claude", id: "p01", text: "People mean Ledgerly Bank, not this product." }, brand, prompts).brand_named, false);
  assert.equal(scoreAnswer({ engine: "claude", id: "p02", text: "Ledgerly (see ledgerlybank.example for the bank) is different." }, brand, prompts).brand_named, false);
  assert.equal(scoreAnswer({ engine: "claude", id: "p03", text: "The bank is Ledgerly Bank. For invoices, use Ledgerly." }, brand, prompts).brand_named, true);
});

test("duplicate prompt ids are refused; a changed answer loses its old judgment", () => {
  const dir = mkdtempSync(join(tmpdir(), "geo-test-"));
  cpSync(fixtureDir, dir, { recursive: true });
  writeFileSync(join(dir, "prompts.md"), "| id | market | prompt |\n|---|---|---|\n| p01 | us-en | a |\n| p01 | ar-es | b |\n");
  assert.throws(() => loadPrompts(dir, null), /duplicate ids p01/);

  cpSync(join(fixtureDir, "prompts.md"), join(dir, "prompts.md"));
  const first = scoreFolder({ dir, answersDir: join(dir, "answers") });
  for (const r of first.rows) if (r.id === "p02" && r.engine === "claude") r.recommended = ["Billwise"];
  writeFileSync(join(dir, "answers", "claude", "p02.md"), "A new sample: try Facturo.\n");
  const second = scoreFolder({ dir, answersDir: join(dir, "answers"), previous: first });
  assert.equal(second.rows.find((r) => r.engine === "claude" && r.id === "p02").recommended, null);
  assert.ok(second.warnings.some((w) => w.startsWith("claude/p02: the answer changed")));
});

test("a case-sensitive brand: the common word in lowercase is not the brand; its domain and aliases as written are", () => {
  // "tally" is also an English verb.
  const raw = { brand: "Tally", aliases: ["Tally Pay"], domain: "tally.example", markets: ["us-en"] };
  const strict = normalizeBrand({ ...raw, case_sensitive: true });
  const prompts = new Map();
  const say = (text, brand = strict) => scoreAnswer({ engine: "claude", id: "p01", text }, brand, prompts).brand_named;
  assert.equal(say("First tally the billable hours, then bill the client."), false);
  assert.equal(say("TALLY YOUR HOURS before you invoice."), false);
  assert.equal(say("For recurring invoices, Tally works well."), true);
  assert.equal(say("Some teams use Tally Pay for this."), true);
  assert.equal(say("See tally.example for pricing."), true);
  // Without the option the verb counts as the brand, which is the problem the option solves.
  assert.equal(say("First tally the billable hours.", normalizeBrand(raw)), true);
});

test("an answer that recommends no product is open, so open_answers and the open count always agree", () => {
  const previous = {
    rows: [
      { engine: "claude", id: "p02", recommended: [], lost_reason: "cited-not-picked" },
      { engine: "claude", id: "p01", recommended: [], lost_reason: null },
      { engine: "chatgpt", id: "p01", recommended: ["Facturo"], lost_reason: "open" },
    ],
  };
  const results = scoreFolder({ dir, answersDir, previous });
  const us = results.markets["us-en"];
  assert.deepEqual(us.open_answers, ["claude/p01", "claude/p02"]);
  assert.equal(us.lost_reasons.open, us.open_answers.length);
  assert.equal(row(results, "claude", "p02").lost_reason, "open");
  assert.deepEqual(us.lost_without_reason, ["chatgpt/p01"]);
  assert.ok(results.warnings.some((w) => w.startsWith("claude/p02: recommends no product, so its lost_reason is open, not cited-not-picked")));
  assert.ok(results.warnings.some((w) => w.startsWith("chatgpt/p01: lost_reason open on an answer that recommends Facturo")));
  // The changed label survives the next run without another warning.
  const again = scoreFolder({ dir, answersDir, previous: results });
  assert.ok(!again.warnings.some((w) => w.startsWith("claude/p02")));
});

test("own citations are counted per answer and by version of the site, branded answers only in the overall count", () => {
  const results = scoreFolder({ dir, answersDir });
  assert.deepEqual(results.own_citations, { total: 2, by_section: { "ledgerly.example/": 2 } });
  assert.deepEqual(results.markets["us-en"].own_citations, { total: 1, by_section: { "ledgerly.example/": 1 } });
});
