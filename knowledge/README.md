# Knowledge

What we learned running [the skill](../skills/ai-visibility-audit/SKILL.md). The skill says how to run an audit; this folder says why each step is there, what our audit showed, and what to do about the patterns that came back.

Castellano: [es/knowledge/](../es/knowledge/README.md) (method and playbooks).

## Where to start

- **About to run your first audit:** read [method/1-questions.md](method/1-questions.md) and [method/7-not-fooling-yourself.md](method/7-not-fooling-yourself.md), then run the skill.
- **You have a report and don't know what to do first:** find your pattern in [playbooks/](#playbooks).
- **You want to see a whole audit:** read the [seodraft.app case](case-studies/seodraft-app.md).

## The evidence behind this folder

Every number here comes from one audit: seodraft.app, our own product, run on 12 December 2026. None comes from a blog post or an industry report.

| Audit | Markets | Questions (discovery + branded) | Engine | Cost of the Claude runs |
|---|---|---|---|---|
| [seodraft.app](case-studies/seodraft-app.md) | us-en, ar-es | 22 + 3 | Claude Sonnet, `claude -p` | USD 1.28 |

The limits apply to everything below: one engine (Claude), one sample per question, one day, no location. The paste pack for ChatGPT, Gemini, Perplexity, AI Mode and Copilot was not filled, so nothing here was measured on any engine but Claude. The audit has not been run a second time yet, so no playbook can say that its fix moved an answer; they say what the answers did and what the audit proposed. One audit shows a pattern worth checking for, not a rate.

## Method

How the skill works and why, one step per page. The skill and its `references/` are the instructions; these pages explain the decisions.

1. [Questions](method/1-questions.md): buyer questions that never name the brand, one market at a time.
2. [Collecting](method/2-collecting.md): Claude from an empty folder, the other engines by hand.
3. [Scoring](method/3-scoring.md): named, recommended and cited are three numbers; one reason per lost question.
4. [Content gap](method/4-content-gap.md): what the answers read instead, and whether the site already answers.
5. [Content map](method/5-content-map.md): from lost questions to articles and tasks, in order.
6. [Measure and repeat](method/6-measure-and-repeat.md): the second run, and what counts as a change.
7. [Not fooling yourself](method/7-not-fooling-yourself.md): one sample, one engine, noise, and inferences.

## Playbooks

Only patterns that came back in our audit, each with its evidence and its limits.

| Playbook | Seen in |
|---|---|
| [Third-party listings with old prices](playbooks/stale-third-party-listings.md) | seodraft.app |
| [Articles that answer buyer questions](playbooks/articles-that-answer-buyer-questions.md) | seodraft.app |

## Case studies

Written with the [case template](../skills/ai-visibility-audit/references/case-study.md). seodraft.app is named because it is our own product.

- [seodraft.app: the tool audited itself](case-studies/seodraft-app.md)

## Adding to this folder

A new playbook needs at least one audit that shows the pattern in its `geo/` files, with the numbers and the audit's limits written next to them. A new case follows the template and its anonymization rules, and is published only with the brand's written permission. When a second run of an audit exists, add what changed to the playbook it tests, including when nothing did.
