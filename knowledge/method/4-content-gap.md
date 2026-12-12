# 4. Content gap

How to run it: [SKILL.md, Step 5](../../skills/ai-visibility-audit/SKILL.md#step-5-content-gap) and [references/content-gap.md](../../skills/ai-visibility-audit/references/content-gap.md).

## Why this step exists

An assistant that searches reads a handful of pages and writes its answer from them. For a lost question, those pages are the real competition, more than the competitor brands. The content gap lists them for every lost question and asks one thing of the site: does a page here already answer this?

## The finding we did not expect

Before the audit, we expected the gap to be content: questions the site has no page for. It was mostly not. Of the 22 questions seodraft.app lost, the site had a page that answered 10, partly answered 8 and had nothing for 4. No discovery answer cited any own page.

When that happens, new articles are not the first move. The first move is finding why engines do not reach or trust the pages that exist. For seodraft.app the reason is probably the search index: no site check found a blocker (bots allowed, server-rendered pages, prices as text, schema), and a branded answer said it could not find a pricing page that exists. A reading, not a measurement: nobody checked the index directly.

The skill now says it plainly: when the site answers most lost questions and no answer read it, the gap is not content.

## Why existing pages go unread: what to check

The skill checks each of these; none needs a new article.

- **The index.** Search the site on Bing and Brave (`site:` plus a topic, and "<brand> pricing"), check Bing Webmaster Tools and Search Console, and submit the current sitemap. A page the search does not return cannot be read.
- **Old versions of the site.** `own_citations` in `results.json` counts own citations by version of the site (host plus language prefix), and `site_check.mjs` with `--results` fetches every cited own URL and classifies it `ok`, `redirected` or `broken`. After a migration, a rename or a domain change, answers can keep citing the old URLs and the old name. Put former domains in `other_domains` and former names in `aliases` (or `exact_aliases` when the name is a common word) in `brand.json`, or those citations and mentions are not counted as the brand's.
- **One page, one host.** The same pages served on two hosts, or a canonical or sitemap that names another domain, split what the index knows.
- **Facts the page does not state.** A price or a fee shown only by a calculator or a script is not in the raw HTML an answer reads.
- **A language that is not read.** When the site publishes in two languages, compare the own citations per market. A market whose answers never cite the pages written for it is reading the wrong version, or none; check `lang`, `hreflang` and the indexing of that section before writing more in that language.

## Finding the own page is manual work

The script proposes own pages whose title and H1 share words with the question, in the question's language; it reads titles because slugs often say nothing about what a page answers. It is a first pass and it misses a lot. In the seodraft.app audit it proposed candidates for 13 of the 22 lost questions; the right pages for most of the rest were found by reading the sitemap's lists of articles and lessons. Words common to the whole site ("seo" on an SEO site) also made every page a candidate there; they no longer count.

Before marking a question `missing`, read the sitemap list yourself, and open every page before writing a verdict.

## What the answers read instead

Look across questions, not one at a time. In the seodraft.app audit:

- **Lists on established domains.** dev.to was the most cited domain (7 of 17 English answers).
- **Competitors' own pages.** Two competitors' own "Surfer alternatives" lists were read in the Surfer questions, in English and in Spanish.
- **Nothing.** One answer had no sources: it was written from memory and will move slowly.

In other categories, press, forums and review sites can play the same role. Lists, press and forums become tasks (get listed, correct a fact, answer a thread). Articles that beat a cited page become rows of the [content map](5-content-map.md).

## Writing the verdict

For each lost question: `answers`, `partial` or `missing`, and what the cited pages have that the site lacks (the answer in the first lines, a table, prices with a date, local terms, a named alternative). These notes are the brief. They are one reader's judgment; say so in the report.
