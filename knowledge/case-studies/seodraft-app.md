# Case: an AI SEO writing tool that answers the questions and is never read

Named: seodraft.app is the product of the team that wrote this skill, and the audit was run on it as the skill's first test. Run on 12 December 2026; Claude only (Sonnet through `claude -p`), one sample per question. No other engine was measured.

## Verdict

Claude did not name seodraft in any of 22 buyer questions: 0 of 17 in English and 0 of 5 in Spanish. It searched the web in 21 of them and read listicles and competitors' pages, while seodraft.app had a page that answered 10 of those questions and partly answered 8 more. Asked about seodraft by name, every price Claude gave was wrong, copied from two directory listings that still showed the previous plan.

## Context

- **What it sells:** a hosted workspace where the customer's own agent (Claude, ChatGPT, Cursor) writes blog posts over MCP, and deterministic rules decide what ships.
- **Buyers:** technical founders and indie hackers who already pay for an AI assistant.
- **Site:** English and Spanish, server-rendered, with comparison pages against the main competitors, a blog, a course and free tools.
- **What was known before:** nothing. This was the first audit of the site and the first run of the skill. The people running it built both, which is a reason to read the method section closely.

## Method

- **Markets:** us-en, the main market (17 discovery and 3 branded questions), and a short ar-es pass (5 discovery questions) to see whether Spanish behaved differently.
- **Questions:** written by the agent from the site and from how founders ask about AI writing tools; the audit files do not record a review by a person before collection.
- **Engines:** Claude Sonnet through `claude -p`, one run per question from an empty folder, web search and fetch only, at most 6 turns. One sample per question. The paste pack for ChatGPT, Gemini, Perplexity, AI Mode and Copilot was generated and not filled.
- **Cost and time:** USD 1.28 for 25 runs, about USD 0.05 per question, 2.4 turns on average, 432 seconds of run time summed over the runs.
- **Site checks:** seodraft's free MCP (AI crawlers, sitemap, title and description) and the skill's local script (raw-HTML text, prices, JSON-LD, canonical, `lang` and hreflang).

## Scoreboard

Claude only, one sample per question.

| | us-en | ar-es |
|---|---:|---:|
| Recommended | 0 of 17 | 0 of 5 |
| Named | 0 of 17 | 0 of 5 |
| Own site cited | 0 of 17 | 0 of 5 |
| Searched the web | 16 of 17 | 5 of 5 |

There is no words gap to report: 0 of 7 category questions and 0 of 10 buyer questions in English. With nothing won, there is nothing to compare.

Recommended instead, counted as picks: in English (49 picks across 36 tools), Surfer 5, Frase 5, eesel 3, and NeuronWriter, Semrush and Scalenut 2 each, so the top two had 10.2% each; in Spanish, Frase 3, and SE Ranking, Semrush and Surfer 2 each.

## Why it lost

22 lost: 14 `absent` (not named, not cited) and 8 `open` (no product recommended). None `cited-not-picked`, `named-not-picked` or `misdescribed`: the answers never got close enough to the brand to reject it.

The 8 open questions: p02, p05, p14, p15, p16, p17 in English, p18 and p22 in Spanish. Three answers describe seodraft's job without naming it: a content calendar run by Claude (p05, open), an agent opening pull requests with required checks (p07, which recommended only Claude Code itself), and p14, "is it worth paying for an AI SEO writer if I already have ChatGPT Plus", answered "probably not, keep Plus" (open).

## Findings

1. **The site answers and no answer reads it.** Of the 22 lost questions, the site answered 10, partly answered 8 and had nothing for 4 (`content-gap.md`). No discovery answer cited an own page. The only own citation in the whole audit was the home page, in a branded answer, which described the product correctly from it. No site check found a blocker: all AI bots allowed, 183 URLs in the sitemap with `lastmod`, pages server-rendered with 471 to 2,135 words of raw text, prices as text and in JSON-LD. A reading, not a measurement: the search behind Claude's answers did not return seodraft.app for these questions. Nobody checked the index directly.
2. **Every price in the branded answers came from two outdated listings.** USD 9 a month, a trial with no card, USD 5 per extra workspace, bring your own data account: all from a software directory and an MCP server directory that still showed the previous plan. The real plans were USD 10, 29 and 79, a 7-day trial with a card, flat plans with data included. One answer said it "couldn't find a pricing page on SEODraft's own site"; /pricing existed with the prices in its HTML (`accuracy.md`).
3. **The answers read lists, not vendors' sites.** dev.to was the most cited domain (7 of 17 English answers), then eesel.ai and surferseo.com (5 each). Two competitors' own "Surfer alternatives" lists were read in the Surfer questions in both languages. "Best SEO MCP servers" lists were read for the MCP question; seodraft is an SEO MCP server and was on none of them.
4. **The pitch exists as an answer, without the product.** The "keep Plus" answer to p14 is seodraft's own argument (use the AI you already pay for), and it cited only vendor pages. The site had no page answering that question.
5. **A name confusion nobody addresses.** The answer to "Outrank alternatives" split two similarly named products and read three lists about the other one. The site's Outrank comparison does not mention the confusion.

## Fixes proposed

1. Check that the engines' indexes have seodraft.app: Bing Webmaster Tools, Brave, Search Console, the sitemap submitted, IndexNow on, and a search for "seodraft pricing" on each.
2. Correct the two directory listings with the current plans and trial terms.
3. Ask to be included in the "best SEO MCP servers" lists the answers read.
4. Update the Outrank comparison with the name confusion and a row for the other competitor the answers named.
5. Write "Is an AI SEO writer worth it if you already pay for ChatGPT Plus or Claude?"
6. Ask to be included in the alternatives lists the answers read.
7. Cross-post three guides on dev.to with canonical links.
8. Lead the Surfer comparison with "works inside ChatGPT, Claude and Cursor over MCP".
9. Write a priced list of the cheapest SEO content tools for startups, with seodraft disclosed.
10. Rewrite four quality and AI-search posts to answer first.

The content map had four clusters and 16 pieces: 12 updates of existing pages and 4 new ones.

## What the method taught

This audit was the skill's first run, and the skill changed after it:

- **"The site answers and nobody reads it" became a named diagnosis.** The audit ended there, and the first draft of the skill only knew how to propose new articles.
- **Matching questions to own pages by URL words was not enough.** The matcher proposed candidates for 13 of the 22 questions; the right pages for the rest were found by reading the sitemap's blog and learn lists. Words common to the whole site ("seo" on an SEO site) also made every page a candidate; they no longer count.
- **URL normalization.** `frase.io` and `www.frase.io` counted as two domains, and tracking parameters made one page into several.
- **Untracked brands were counted once per market**, so a tool named once in each language looked like two. They are now counted across markets.
- **The branded questions did the most concrete work.** Three questions found every wrong price and its source.

## Limits

One engine (Claude Sonnet through `claude -p`, not the Claude app), one sample per question, one day, no location. The Spanish pass had 5 questions: it shows a pattern, not a rate. The index explanation in finding 1 is an inference. The content-gap verdicts are one reader's judgment. The auditors built the product.
