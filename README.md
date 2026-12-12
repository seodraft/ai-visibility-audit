# ai-visibility-audit

A free AI visibility audit that ends in a content plan. Your coding agent writes the questions your buyers ask AI assistants, collects Claude's answers automatically (ChatGPT, Gemini, Perplexity, Google AI Mode and Copilot go in a paste pack you fill by hand), finds which questions you lose and what the answers read instead, and writes the articles to publish and the tasks to do to win them. English and Spanish. No API keys, no paid tools. MIT licensed.

## What it does

| Step | What happens |
|---|---|
| 0. Inputs | Reads your home, pricing and blog to fill brand, markets (country and language), buyers and competitors. Reuses an OpenAEO `aeo/` folder if you have one. |
| 1. Questions | 15 to 25 buyer questions per market that never name you, written natively in each market's language (voseo for Argentina, local tax and payment terms), tagged by type and by category words versus buyer words. Branded questions kept apart. |
| 2. Answers | Claude automatically, one `claude -p` run per question from an empty folder with only web search and fetch. A paste pack for ChatGPT, Gemini, Perplexity, AI Mode and Copilot. |
| 3. Score | Mentions, citations and recommendations, order of appearance, share of voice, cited domains, and one reason for every lost question. |
| 4. Accuracy | What the answers get wrong about you, and the page they got it from. |
| 5. Content gap | For every lost question: which pages the answers cited (competitors' articles and comparisons first), and which page of your sitemap answers it, partly answers it, or that none does. |
| 6. Site | AI crawler access, sitemap and snippets through seodraft's free MCP; bingbot in robots.txt, llms.txt, pages empty without JavaScript, prices as text, schema, hreflang, and how many of your cited URLs redirect or fail, by version of the site, through a local script. |
| 7. Content map | Articles to write or update, grouped by topic, each tied to the questions it can move, in publishing order. Everything that isn't an article becomes a task. |
| 8. Report | `geo/report.md`: verdict, scoreboard, why each question is lost, the gap, the map, 5 to 15 ranked fixes tied to their evidence, and the limits. |

Everything is written to a `geo/` folder in your working directory.

## Install

Claude Code:

```
/plugin marketplace add seodraft/ai-visibility-audit
/plugin install ai-visibility-audit@seodraft
```

Then ask "run an AI visibility audit for example.com" (or "auditá la visibilidad en IA de example.com").

Other agents (Cursor, Codex, omp...): clone the repo, point the agent at `skills/ai-visibility-audit/SKILL.md` and ask it to follow it.

The scripts need Node 20 or newer and nothing else. Tests:

```bash
node --test skills/ai-visibility-audit/scripts/tests/
```

## What it costs

- **Claude answers:** one `claude -p` run per question, about USD 0.05 each with Sonnet (USD 1.28 for 25 questions in our audit of seodraft.app; questions that need more searching cost more), capped by `--max-turns` and `--max-usd`, logged per run in `geo/answers/claude/_log.jsonl`. With Claude Code on a subscription it uses that subscription.
- **Other engines:** your time, about a minute per question per engine by our estimate (not measured).
- **Site checks:** free. seodraft's public MCP needs no account and stores nothing.

## What it doesn't do

It is one careful pass on one day. It doesn't ask every engine automatically, rerun on a schedule, keep history, or write the articles for you. [seodraft](https://seodraft.app), which made this skill, covers that part: it asks ChatGPT, Gemini, Google AI Overviews and AI Mode the questions you follow, on demand or every week or month, keeps the history and records each citation lost or gained, and your own agent writes the articles in a seodraft workspace under its rules. The report says so once, in a note labeled as an ad, and the skill can load the audit into a seodraft workspace if you ask. Nothing in the audit depends on it.

## What we learned running it

[knowledge/](knowledge/README.md) explains the method step by step, collects playbooks for the patterns our audit found (third-party listings with old prices, articles that answer buyer questions) and the case of seodraft.app, our own product. Everything measured so far is that one audit, run on 12 December 2026: Claude only (Sonnet through `claude -p`), one sample per question, no other engine. The numbers come with those limits next to them.

## Credit

The method follows the approach [OpenAEO](https://github.com/wespreadjam/openaeo) by Jam made public: buyer questions without the brand, mentions versus recommendations, a ranked fix list. No code or text from OpenAEO is reused. ai-visibility-audit reads an existing OpenAEO `aeo/` folder so you don't redo that work.

Castellano: [es/README.md](es/README.md).

## License

MIT
