#!/usr/bin/env node
// Scores the saved AI answers of a geo/ folder: which tracked brands each
// answer names and in what order, which URLs and domains it cites, and, once
// the agent has filled each answer's `recommended` list and `lost_reason`,
// the recommendation numbers. Node 20+, standard library only.
//
//   node score_answers.mjs [geo] [--answers geo/answers-s2] [--out file] [--seed aeo/results.json]

import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import {
  extractUrls,
  foldAccents,
  hostOf,
  isMain,
  loadBrand,
  loadPrompts,
  namePattern,
  ownedByAny,
  parseArgs,
  promptWarnings,
  readJson,
  registrableDomain,
  siteSection,
  trackedBrands,
} from "./lib.mjs";

export const LOST_REASONS = ["open", "absent", "cited-not-picked", "named-not-picked", "misdescribed"];

/** Reads `<answersDir>/<engine>/<id>.md`; files starting with `_` are logs. */
export function readAnswers(answersDir) {
  const answers = [];
  if (!existsSync(answersDir)) return answers;
  for (const engine of readdirSync(answersDir).sort()) {
    const dir = join(answersDir, engine);
    if (!statSync(dir).isDirectory()) continue;
    for (const file of readdirSync(dir).sort()) {
      if (!file.endsWith(".md") || file.startsWith("_")) continue;
      const text = readFileSync(join(dir, file), "utf8");
      if (!text.trim()) continue;
      answers.push({ engine, id: basename(file, ".md"), text });
    }
  }
  return answers;
}

/** Sentences that mention a look-alike company (its name, domain or terms) do not count as the brand. */
function conflictTerms(brand) {
  const terms = [];
  const own = foldAccents(brand.brand).toLowerCase();
  for (const other of brand.not_confused_with) {
    // A look-alike with exactly the brand's name can only be told apart by its domain and terms.
    if (other.name && foldAccents(other.name).toLowerCase() !== own) terms.push(other.name);
    if (other.domain) terms.push(hostOf(other.domain));
    for (const term of other.terms || []) terms.push(term);
  }
  return terms.map((t) => foldAccents(t).toLowerCase()).filter(Boolean);
}

/** The sentence around a position: ends at . ! ? followed by a space, or at a line break (not at the dot of a domain). */
export function sentenceAround(text, index) {
  let start = 0;
  for (const m of text.slice(0, index).matchAll(/[.!?](?=\s)|\n/g)) start = m.index + 1;
  const rest = text.slice(index);
  const end = rest.search(/[.!?](?=\s|$)|\n/);
  return text.slice(start, end === -1 ? text.length : index + end + 1);
}

/**
 * First position of a brand in the answer text, or -1. A name is a string
 * (case-insensitive) or `{ name, exact: true }` (matched with its case).
 */
export function firstMention(text, names, conflicts = []) {
  const folded = foldAccents(text);
  let best = -1;
  let skipped = 0;
  for (const entry of names) {
    const name = typeof entry === "string" ? entry : entry?.name;
    if (!name) continue;
    for (const match of folded.matchAll(namePattern(name, Boolean(entry.exact)))) {
      const sentence = sentenceAround(folded, match.index).toLowerCase();
      if (conflicts.some((term) => sentence.includes(term))) {
        skipped++;
        continue;
      }
      if (best === -1 || match.index < best) best = match.index;
      break;
    }
  }
  return { index: best, skipped };
}

function namesOf(tracked) {
  const domainLabel = tracked.domain ? tracked.domain.split(".")[0] : "";
  const spoken = [tracked.name, ...tracked.aliases];
  const names = [...tracked.domains];
  // The domain's first label ("acme" for acme.io) only when it is long enough to be a name and is not the name itself.
  if (domainLabel.length >= 5 && !spoken.some((n) => foldAccents(n).toLowerCase() === domainLabel)) names.push(domainLabel);
  // A case-sensitive brand ("Tally", while "tally" is a verb) matches its name and aliases only as written; domains still match in any case.
  const exact = [...(tracked.caseSensitive ? spoken : []), ...tracked.exactAliases].map((name) => ({ name, exact: true }));
  return [...(tracked.caseSensitive ? [] : spoken), ...names, ...exact];
}

function key(name) {
  return foldAccents(String(name)).toLowerCase().replace(/[^a-z0-9]+/g, "");
}

/** Maps a name the agent wrote in `recommended` to the tracked brand it means. */
export function matchTracked(name, tracked) {
  const k = key(name);
  for (const t of tracked) {
    const keys = [t.name, ...t.aliases, ...t.exactAliases, ...t.domains, t.domain?.split(".")[0]].filter(Boolean).map(key);
    if (keys.includes(k)) return t.name;
  }
  return null;
}

/** One answer's machine-readable facts. */
export function scoreAnswer(answer, brand, promptById, tracked = trackedBrands(brand)) {
  const meta = promptById.get(answer.id) || {};
  const conflicts = conflictTerms(brand);
  const positions = [];
  let skipped = 0;
  for (const t of tracked) {
    const { index, skipped: s } = firstMention(answer.text, namesOf(t), t.own ? conflicts : []);
    if (t.own) skipped = s;
    if (index !== -1) positions.push([t.name, index]);
  }
  positions.sort((a, b) => a[1] - b[1]);
  const order = positions.map(([name]) => name);
  const urls = extractUrls(answer.text);
  const hosts = [...new Set(urls.map((u) => hostOf(u.url)))];
  const ownerOf = (host) => tracked.find((t) => ownedByAny(host, t.domains))?.name ?? null;
  const own = tracked.find((t) => t.own).domains;
  return {
    engine: answer.engine,
    id: answer.id,
    market: meta.market || brand.markets[0].id,
    prompt: meta.prompt || "",
    type: meta.type || (answer.id.startsWith("b") ? "branded" : ""),
    words: meta.words || "",
    named_in_order: order,
    brand_named: order.includes(brand.brand),
    brand_position_among_named: order.includes(brand.brand) ? order.indexOf(brand.brand) + 1 : null,
    own_site_cited: urls.some((u) => ownedByAny(hostOf(u.url), own)),
    own_urls_cited: urls.filter((u) => ownedByAny(hostOf(u.url), own)).map((u) => u.url),
    cited_urls: urls.map((u) => ({ url: u.url, owner: ownerOf(hostOf(u.url)) })),
    cited_domains: hosts,
    searched: urls.length > 0,
    mentions_skipped_as_other_company: skipped,
    in_prompts: promptById.has(answer.id),
  };
}

const fraction = (rows, test) => `${rows.filter(test).length}/${rows.length}`;

function groupBy(rows, field) {
  const groups = {};
  for (const r of rows) (groups[r[field] || "untagged"] ||= []).push(r);
  return groups;
}

/** Own citations (one per URL per answer) counted by version of the site: `ledgerly.example/en/`, `ledgerly.example/es/`. */
export function ownCitations(rows) {
  const bySection = {};
  let total = 0;
  for (const r of rows) {
    for (const url of r.own_urls_cited) {
      const section = siteSection(url);
      bySection[section] = (bySection[section] || 0) + 1;
      total++;
    }
  }
  return { total, by_section: Object.fromEntries(Object.entries(bySection).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) };
}

/** The numbers for a set of discovery answers (branded prompts excluded). */
export function summarize(rows, brand, tracked = trackedBrands(brand)) {
  const me = brand.brand;
  const filled = rows.filter((r) => Array.isArray(r.recommended));
  const recommends = (r) => (r.recommended_as_matched || []).includes(me);
  const split = (field) =>
    Object.fromEntries(
      Object.entries(groupBy(rows, field)).map(([k, rs]) => {
        const f = rs.filter((r) => Array.isArray(r.recommended));
        return [k, { answers: rs.length, named: fraction(rs, (r) => r.brand_named), own_site_cited: fraction(rs, (r) => r.own_site_cited), ...(f.length ? { recommended: fraction(f, recommends) } : {}) }];
      }),
    );

  const timesNamed = {};
  for (const r of rows) for (const name of r.named_in_order) timesNamed[name] = (timesNamed[name] || 0) + 1;

  const domainCounts = new Map();
  for (const r of rows) {
    const seen = new Set();
    for (const c of r.cited_urls) {
      const domain = registrableDomain(hostOf(c.url));
      if (seen.has(domain)) continue;
      seen.add(domain);
      const entry = domainCounts.get(domain) || { domain, answers: 0, owner: c.owner || "third-party" };
      entry.answers++;
      domainCounts.set(domain, entry);
    }
  }

  const summary = {
    answers: rows.length,
    named: fraction(rows, (r) => r.brand_named),
    named_first: fraction(rows, (r) => r.named_in_order[0] === me),
    own_site_cited: fraction(rows, (r) => r.own_site_cited),
    searched: fraction(rows, (r) => r.searched),
    by_engine: split("engine"),
    by_type: split("type"),
    by_words: split("words"),
    times_named: Object.fromEntries(Object.entries(timesNamed).sort((a, b) => b[1] - a[1])),
    cited_domains: [...domainCounts.values()].sort((a, b) => b.answers - a.answers || a.domain.localeCompare(b.domain)).slice(0, 25),
    answers_naming_no_tracked_brand: rows.filter((r) => r.named_in_order.length === 0).map((r) => `${r.engine}/${r.id}`),
    own_citations: ownCitations(rows),
    recommended_lists_filled: `${filled.length}/${rows.length}`,
  };
  if (!filled.length) return summary;

  const mine = filled.filter(recommends);
  const totalPicks = filled.reduce((n, r) => n + r.recommended.length, 0);
  const picks = {};
  const untracked = {};
  for (const r of filled) {
    r.recommended.forEach((name, i) => {
      const label = r.recommended_as_matched[i];
      picks[label] = (picks[label] || 0) + 1;
      if (!matchTracked(name, tracked)) untracked[label] = (untracked[label] || 0) + 1;
    });
  }
  const lost = filled.filter((r) => !recommends(r));
  // `open` means no product recommended: scoreFolder labels every empty list open, and an `open` with picks counts as unlabeled.
  const reasonOf = (r) => (r.lost_reason === "open" && r.recommended.length ? null : r.lost_reason);
  const reasons = Object.fromEntries(LOST_REASONS.map((label) => [label, lost.filter((r) => reasonOf(r) === label).length]));
  Object.assign(summary, {
    recommended: fraction(filled, recommends),
    recommended_first: fraction(filled, (r) => r.recommended_as_matched[0] === me),
    mean_position_when_recommended: mine.length ? Number((mine.reduce((n, r) => n + r.recommended_as_matched.indexOf(me) + 1, 0) / mine.length).toFixed(2)) : null,
    mentioned_not_recommended: fraction(filled, (r) => r.brand_named && !recommends(r)),
    share_of_voice: Object.fromEntries(
      Object.entries(picks)
        .sort((a, b) => b[1] - a[1])
        .map(([name, n]) => [name, `${((100 * n) / totalPicks).toFixed(1)}% (${n})`]),
    ),
    untracked_recommended: Object.fromEntries(Object.entries(untracked).sort((a, b) => b[1] - a[1])),
    open_answers: filled.filter((r) => r.recommended.length === 0).map((r) => `${r.engine}/${r.id}`),
    lost_reasons: reasons,
    lost_without_reason: lost.filter((r) => !LOST_REASONS.includes(reasonOf(r))).map((r) => `${r.engine}/${r.id}`),
  });
  return summary;
}

/**
 * Scores every answer, keeps what the agent wrote on a previous run
 * (`recommended`, `lost_reason`, `notes`) and returns the results object.
 */
export function scoreFolder({ dir, answersDir, previous = null, seed = null }) {
  const brand = loadBrand(dir);
  const prompts = loadPrompts(dir, brand);
  const promptById = new Map(prompts.map((p) => [p.id, p]));
  const tracked = trackedBrands(brand);
  const kept = new Map();
  for (const source of [seed, previous]) {
    for (const row of source?.rows || source?.answers || []) {
      kept.set(`${row.engine}/${row.id}`, { recommended: row.recommended ?? null, lost_reason: row.lost_reason ?? null, notes: row.notes ?? null, answer_sha: row.answer_sha ?? null });
    }
  }
  const warnings = promptWarnings(prompts);
  const rows = readAnswers(answersDir).map((answer) => {
    const row = scoreAnswer(answer, brand, promptById, tracked);
    row.answer_sha = createHash("sha256").update(answer.text).digest("hex").slice(0, 16);
    let agent = kept.get(`${row.engine}/${row.id}`) || {};
    // A judgment belongs to the text it was made on: a new answer (collected again) starts blank.
    if (agent.answer_sha && agent.answer_sha !== row.answer_sha && (agent.recommended || agent.lost_reason || agent.notes)) {
      warnings.push(`${row.engine}/${row.id}: the answer changed since recommended/lost_reason were filled; they were cleared, fill them again`);
      agent = {};
    }
    row.recommended = Array.isArray(agent.recommended) ? agent.recommended : null;
    row.lost_reason = agent.lost_reason ?? null;
    row.notes = agent.notes ?? null;
    if (row.recommended) {
      row.recommended_as_matched = row.recommended.map((name) => matchTracked(name, tracked) || name);
      const won = row.recommended_as_matched.includes(brand.brand);
      row.label = won ? "recommended" : row.brand_named ? "mentioned" : "absent";
      // An answer that recommends no product is open by definition, so open_answers and lost_reasons.open always agree.
      if (row.recommended.length === 0 && row.type !== "branded" && row.lost_reason !== "open") {
        if (row.lost_reason) warnings.push(`${row.engine}/${row.id}: recommends no product, so its lost_reason is open, not ${row.lost_reason}; it was changed (say in notes what else the answer shows)`);
        row.lost_reason = "open";
      }
      if (row.lost_reason === "open" && row.recommended.length) warnings.push(`${row.engine}/${row.id}: lost_reason open on an answer that recommends ${row.recommended.join(", ")}; open means no product is recommended, pick another label`);
      if (won && row.lost_reason) warnings.push(`${row.engine}/${row.id}: lost_reason set on an answer that recommends the brand`);
      if (row.lost_reason && !LOST_REASONS.includes(row.lost_reason)) warnings.push(`${row.engine}/${row.id}: unknown lost_reason "${row.lost_reason}"`);
    }
    if (!row.in_prompts) warnings.push(`${row.engine}/${row.id}: no prompt with this id in prompts.md`);
    return row;
  });

  const discovery = rows.filter((r) => r.type !== "branded");
  const markets = {};
  for (const market of [...new Set(discovery.map((r) => r.market))].sort()) {
    markets[market] = summarize(discovery.filter((r) => r.market === market), brand, tracked);
  }
  // A brand picked once per market can still be picked several times overall.
  const untracked = {};
  for (const s of Object.values(markets)) for (const [name, n] of Object.entries(s.untracked_recommended || {})) untracked[name] = (untracked[name] || 0) + n;
  const answeredIds = new Set(rows.map((r) => r.id));
  return {
    generated_at: new Date().toISOString(),
    brand: brand.brand,
    domain: brand.domain,
    answers_dir: answersDir,
    engines: [...new Set(rows.map((r) => r.engine))],
    prompts_without_answers: prompts.filter((p) => !answeredIds.has(p.id)).map((p) => p.id),
    warnings,
    untracked_recommended_all_markets: Object.fromEntries(Object.entries(untracked).sort((a, b) => b[1] - a[1])),
    // Branded answers included: which version of the site the engines read, across the whole audit.
    own_citations: ownCitations(rows),
    markets,
    rows,
  };
}

function printReport(results) {
  const lines = [];
  for (const [market, s] of Object.entries(results.markets)) {
    lines.push(`\n## ${market}: ${s.answers} discovery answers (one sample each)`);
    lines.push(`named ${s.named} · named first ${s.named_first} · own site cited ${s.own_site_cited} · searched ${s.searched} · lists filled ${s.recommended_lists_filled}`);
    if (s.recommended) {
      lines.push(`recommended ${s.recommended} · first ${s.recommended_first} · mentioned only ${s.mentioned_not_recommended} · open ${s.open_answers.length}`);
      lines.push(`lost: ${Object.entries(s.lost_reasons).map(([k, v]) => `${k} ${v}`).join(", ")}${s.lost_without_reason.length ? ` · unlabeled ${s.lost_without_reason.length}` : ""}`);
      lines.push(`share of voice: ${Object.entries(s.share_of_voice).slice(0, 8).map(([k, v]) => `${k} ${v}`).join(", ")}`);
    }
    lines.push(`times named: ${Object.entries(s.times_named).map(([k, v]) => `${k} ${v}`).join(", ") || "none"}`);
    lines.push(`top cited domains: ${s.cited_domains.slice(0, 10).map((d) => `${d.domain} ${d.answers}${d.owner !== "third-party" ? ` [${d.owner}]` : ""}`).join(", ") || "none"}`);
    if (s.own_citations.total) lines.push(`own citations by site version: ${Object.entries(s.own_citations.by_section).map(([k, v]) => `${k} ${v}`).join(", ")}`);
  }
  lines.push("");
  for (const r of results.rows) {
    const rec = r.recommended ? (r.recommended.join(" > ") || "(none)") : "?";
    lines.push(`${r.engine}/${r.id} [${r.market} ${r.type}/${r.words || "-"}] named: ${r.named_in_order.join(" > ") || "-"} · own cited: ${r.own_site_cited ? "yes" : "no"} · urls ${r.cited_urls.length} · rec: ${rec}${r.lost_reason ? ` · ${r.lost_reason}` : ""}`);
  }
  if (results.own_citations.total) lines.push(`\nown citations, all answers: ${results.own_citations.total} · ${Object.entries(results.own_citations.by_section).map(([k, v]) => `${k} ${v}`).join(", ")} (site_check.mjs --results tells which redirect or fail)`);
  const twice = Object.entries(results.untracked_recommended_all_markets).filter(([, n]) => n >= 2);
  if (twice.length) lines.push(`\nrecommended 2+ times and not in brand.json (add them, then rerun): ${twice.map(([k, v]) => `${k} ${v}`).join(", ")}`);
  if (results.prompts_without_answers.length) lines.push(`\nprompts without answers: ${results.prompts_without_answers.join(", ")}`);
  for (const w of results.warnings) lines.push(`warning: ${w}`);
  return lines.join("\n");
}

if (isMain(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2));
  const dir = args._[0] || "geo";
  const answersDir = args.answers || join(dir, "answers");
  const out = args.out || (args.answers ? join(dir, `results-${basename(answersDir)}.json`) : join(dir, "results.json"));
  const previous = readJson(out, null);
  const seed = args.seed ? readJson(args.seed) : null;
  const results = scoreFolder({ dir, answersDir, previous, seed });
  writeFileSync(out, JSON.stringify(results, null, 2) + "\n");
  console.log(printReport(results));
  console.log(`\nwrote ${out}`);
}
