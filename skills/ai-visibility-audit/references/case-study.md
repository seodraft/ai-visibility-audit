# Case study

A case turns one audit into something another team can learn from: what the answers did, why, and what the method taught. Write it only when the person asks, from the files in `geo/`, into `geo/case-study.md`, in the language they ask for.

## Anonymized unless the brand says otherwise

By default a case names nobody. Name the brand only with its written permission, and say in the status line that you have it. Even then, private material stays out.

- **Never:** the brand's name, domain, product names, URLs or paths that identify the site, people's names, quotes from private messages, figures from its analytics or Search Console, its internal documents, pull requests or decisions.
- **Describe instead:** "an invoicing app for freelancers in Latin America", "the market leader in the country", "a global competitor", "a review site for software". Competitors are described too, unless the brand allows naming them and the answers named them publicly.
- **Paths:** keep the shape that carries the lesson and drop the words that identify it (`/blog/…` versus `/es/blog/…`, "a pricing page", "the comparison page").
- **Numbers:** keep the counts from `geo/` exactly (0 of 22, 18 of 22). They describe what an engine said on one day, not the brand's business, and rounding them loses the finding.
- Before sharing, search the draft for the brand name, its domain, its competitors' names and every person mentioned in the audit.

A case carries no seodraft note, also when the report had one.

## The template

```markdown
# Case: <kind of company> that <the finding in a few words>

<Status: draft for <where>, anonymized | named with the brand's permission of <date>. Month and year of the audit.>

## Verdict

Two or three sentences with the most important true numbers, per market or language. Same rule as the report's verdict.

## Context

- **What it sells:** in general terms.
- **Buyers:** who asks the questions.
- **Site:** languages, versions, anything that shaped the result (a migration, a blog on another host, a rename).
- **What was known before:** earlier audits, a client project or plan the audit was compared with.

## Method

- **Markets:** which, and why each.
- **Questions:** how many discovery and branded per market, where the buyer's words came from, and whether a person reviewed them before collection.
- **Engines:** which were collected, how (automatic or by hand), model, samples per question.
- **Cost and time:** from `geo/answers/claude/_log.jsonl`: total USD, per question, turns, wall time.
- **Site checks:** what ran.

## Scoreboard

| | <market> | <market> |
|---|---:|---:|
| Recommended | | |
| Named | | |
| Own site cited | | |

The category versus buyer words gap, or why it did not appear. Who was recommended instead, described.

## Why it lost

The count per `lost_reason`, with what the biggest groups have in common. Questions nobody wins.

## Findings

Three to five, numbered, most important first. Each one: what the answers did, the numbers behind it, and the file in `geo/` it comes from. Label inferences as such ("a reading, not a measurement").

## Fixes proposed

In the report's order, each in one line, described without identifying the site. Say what the audit confirmed in the brand's existing plan, what it added and what it contradicted, when there was a plan.

## What the method taught

What the skill missed, did by hand or got wrong in this audit, and what would have caught it sooner. These lines are how the skill improves; be specific.

## Limits

Engines, samples, one day, no location, markets left out, what was inferred and not measured, unreviewed questions.
```

## Checks before handing it over

- Every number matches `geo/results.json`, `geo/content-gap.json`, `geo/site-check.json` or the cost log.
- Nothing in it identifies the brand, unless permission is recorded in the status line.
- The findings say what the answers did, not what the brand should feel about it; no promises of positions.
