# Site checks

An engine can only recommend what it can read. These checks answer two questions: can the crawlers behind AI answers reach the pages, and when they do, do they find the facts in plain text.

## seodraft's free MCP

`https://seodraft.app/tools/mcp` is a public MCP server: no account, no key, nothing stored, rate limited per IP (a few calls per minute for the tools that fetch a site, and a cap per site per hour). It never touches a seodraft workspace and costs nothing. Connect it once:

```bash
claude mcp add --transport http seodraft-tools https://seodraft.app/tools/mcp
```

Other agents add the same URL as a streamable HTTP server. Without a connection, `scripts/seodraft_mcp.mjs` calls it directly (`tools`, `call <tool> '<json>'`, or `site <url>` for the three site checks below in one go, written to `geo/site-mcp.json`).

| Tool | Use it for | Read in the result |
|---|---|---|
| `check_ai_crawlers` | `{ "url": home, "contentPath": "/blog/" }` | each AI bot allowed or blocked at the home and the content path, grouped as `search` (feeds an assistant's citations), `user` (fetches a page a person asked for) and `training`; whether `llms.txt` exists; whether a CDN rule may block bots before robots.txt is read |
| `check_sitemap` | `{ "url": home }` | whether a crawler finds the sitemap (and via robots.txt), how many URLs, `lastmod` quality, findings by severity |
| `check_title_and_description` | `{ "url": page }` for the home, the pricing page and the own pages that lost questions point to | title and description as a snippet shows them; findings |
| `check_readability`, `check_ai_slop` | the text of a draft (Step 8 drafts) | how hard it is to read; seodraft's deterministic prose rules |
| `generate_faq_schema` | a page that really is questions and answers | FAQPage JSON-LD to add |

A `429` or a "checked too often" answer means wait a minute (or an hour for the same site); never loop on it.

How to read the crawler result: blocking a `training` bot is a business choice and does not remove the brand from answers that search. Blocking a `search` or `user` bot (OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User) means that assistant cannot read the page when it answers. Google's AI Overviews and AI Mode read Google's own index, so Googlebot access and indexing are what count there; `Google-Extended` only governs training. Copilot answers from Bing's index, and `check_ai_crawlers` does not read bingbot: `site_check.mjs` does.

## What `site_check.mjs` adds

| Check | Why it matters |
|---|---|
| bingbot in robots.txt | the rules bingbot follows (its own group, else `msnbot`, else `*`; the longest matching rule wins, Allow on a tie) at the home, `--content-path`, the pricing page, every `--pages` URL and every cited own URL on the same host (a blocked old URL keeps Bing from seeing where it redirects). A blocked path is `bingbot-blocked` (critical): Bing cannot index it, so Copilot cannot cite it. A robots.txt that answers 5xx or nothing leaves the verdict unknown (`robots-unreachable`); a 4xx means no rules. Pages on another host have their own robots.txt and are not judged here. A `<meta name="bingbot" content="noindex">` counts as noindex. robots.txt only: a CDN can still block the verified bot, so confirm in Bing Webmaster Tools |
| `llms.txt` served as HTML, and `llms-full.txt` | `check_ai_crawlers` already reads `llms.txt` (H1, summary, sections and their links). The script adds what it does not: a path that answers HTML instead of Markdown (a soft 404 or the home page) and whether `llms-full.txt` exists. Both help agents and coding assistants more than chat answers; never sell them as a ranking factor |
| Words in the raw HTML | most AI crawlers run no JavaScript. A page under ~150 words of raw text, or an empty `<div id="root">`, is blank to them. Fix with server rendering or static generation for marketing, pricing, docs and blog pages |
| Prices as text | a price inside an image, a slider or a JavaScript widget cannot be quoted, so answers quote old prices from third-party pages |
| JSON-LD types | Organization (or LocalBusiness, FinancialService) and Product or SoftwareApplication on the home page tell an engine what the company is |
| Canonical, noindex | a noindex page drops out of search-backed answers; a canonical pointing elsewhere hands the page's signals to another URL. Check the blog too: a blog moved to a new domain often still names the old one as canonical and in its sitemap, while both hosts answer 200 |
| `lang` and `hreflang` | reported per page, not judged: compare them with the markets in `brand.json`. A bilingual site with no `hreflang` lets the English page answer Spanish questions, or the reverse |
| Own URLs the answers cited | each distinct URL is fetched once with GET (servers often answer HEAD without their redirect rules) and carries how many citations it had; the most cited are checked first, up to 80. `outcome` is `ok`, `redirected` (it now lands on another URL; `www.`, the scheme, a trailing slash and a final `index.html` do not count) or `broken` (4xx, 5xx or no answer). `cited_own_summary` totals URLs and citations by outcome and by version of the site (host plus language prefix: `acme.io/en/`, `acme.io/es/`, `docs.acme.io/`). `cited-urls-moved` reports the citations that redirect or fail; when they are most of them, the engines' index holds an older version of the site, usually after a migration: check that Bing and Google know the current URLs (a `site:` search, Bing Webmaster Tools, IndexNow) before writing new pages. A broken URL still shapes answers; redirect it to the closest live page |
| Bot challenge | a page that answers "Just a moment..." or a challenge form is what a bot gets instead of the content (`bot-challenged`). The script's own requests can be challenged where verified crawlers pass: confirm in the CDN's logs before changing rules |

Pass the own pages that the content gap marked as candidates with `--pages`, including one blog post when the blog lives on its own host: when a page that should answer a lost question is empty without JavaScript, or its canonical points to another host, that is the fix, not a new article.

Some MCP findings carry only a `code` (for example `cloudflare-edge`, `llms-txt-missing` from `check_ai_crawlers`); read the tool result's other fields for the detail.

## What no script can check

- **Indexing.** Search Console (Google: AI Overviews and AI Mode) and Bing Webmaster Tools (Copilot): are the pages that matter indexed, is the sitemap submitted? IndexNow gets new pages into Bing faster.
- **Server logs.** If the person can export access logs, count visits per page from `OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Perplexity-User`, `bingbot` and `Googlebot`. A page no AI crawler fetches cannot be cited.
- **Real-bot blocking.** A CDN can let a browser through and block a verified bot, or the reverse. Confirm in the CDN's bot or firewall logs before changing rules.
- **AI referrals.** Visits from chatgpt.com, perplexity.ai, gemini.google.com, copilot.microsoft.com and claude.ai in the analytics tool, and "an AI assistant" as an option in any "how did you hear about us" field.
