# Content gap

An answer engine that searches reads a handful of pages and writes its answer from them. For a question the brand loses, those pages are the competition, more than the competitor brands themselves. This step finds them and compares them with what the site has.

## What the script gives you

`content_gap.mjs` writes `geo/content-gap.json`. For every discovery question the brand did not win in any engine (`lost`) or won in some (`split`):

- `recommended_instead`: the brands picked.
- `own_pages_cited`, `competitor_pages`, `third_party_pages`: every cited URL, with its owner and a page type read from the URL (`article`, `comparison`, `listicle`, `pricing`, `docs`, `forum`, `video`, `review-site`, `reference`, `social`, `home`, `page`).
- `own_candidates`: own pages from the site's sitemaps whose title and H1 share words with the question: two words with at least one distinctive, or a tracked competitor's whole name (an "alternatives to X" page), or one word of a two-word question that is not just a piece of a competitor's name. Words on more than 15% of the site's pages in that language, and on more than three, ("blog", "seo" on an SEO site, "pago" on a payments site) do not count, and rarer words weigh more in `score`. Pages in another language than the question's market (by `<html lang>`, else by a `/es/`-style path) are skipped. A page whose title could not be read falls back to its URL slug, and a title of one word (just the brand) gets the slug's words added; `matched_on` says which was used.
- `coverage`: `cited` (the answer already reads an own page), `candidate` (a title suggests an own page might answer it) or `missing` (nothing matched).
- At the end, `competitor_pages` and `third_party_pages` ranked by how many lost questions cite each one.

Before the `recommended` lists are filled, the script falls back to "named" and says so in `outcome_basis`. Fill the lists first.

The page types and the title match are a first pass. Titles fix the worst slug problem (English slugs on Spanish pages, a typo in a slug): matching by slug can propose the same generic page for many unrelated questions. `missing` still only means no title matched: a post can answer a question its title never names. Before you mark a question `missing`, read the list of articles in the sitemap yourself. Open every page before you write a verdict. The titles are cached in `geo/site-pages.json`; pages that failed, were rate limited, got a bot challenge or redirected to another host are fetched again on the next run. Delete the file to read every title again after the site changes.

## What you do

For each question, open the top cited pages (competitors' articles and comparisons first, then third-party lists) and the own candidates, then decide:

| Verdict | Meaning | Move |
|---|---|---|
| **answers** | an own page answers this exact question as well as the cited pages | the page is not the problem: look at Step 6 (can engines read it?) and at offsite sources |
| **partial** | an own page touches the topic but not this question, or answers it worse | update that page (name the section to add) |
| **missing** | nothing on the site answers it | write a new page, of the type the answers cite |

Write down, for each lost question, what the cited pages have that the site lacks. Be concrete; these become the brief:

- **Answer position:** does the cited page answer in its first lines, under a heading phrased like the question?
- **Format:** a comparison table, a price table, numbered steps, a list of options with a verdict each.
- **Facts:** prices with the currency and the date, limits, supported countries, fees, named alternatives.
- **Freshness:** a visible date, a current year in the title, recent prices.
- **First-hand proof:** screenshots, own data, a worked example, an author who has done it.
- **Market fit:** local currency, local regulations and terms, examples from the country. In Spanish-speaking markets, answers often cite a page in English or from another country because no local page answers the question: that is an opening.

Then look across questions:

- Which competitor articles keep coming back? A competitor's comparison page cited in several answers usually decides those answers, and it usually describes the brand badly or not at all.
- Which third-party lists, threads and videos keep coming back? Those are not articles to write; they are tasks (be listed, answer the thread, reach the author).
- Which lost questions have no cited sources at all? Those were answered from memory; one page will not move them soon. Say so.
- **The site answers most lost questions and no answer read it.** Then the gap is not content. The seodraft.app audit ended here: 18 of its 22 lost questions had an own page, and no answer cited one. Look for why engines don't find or trust those pages before proposing new articles: the same pages served on two hosts, a canonical or sitemap naming another domain, facts (prices, fees) missing from the raw HTML, a site the search index barely knows (search "<brand> pricing" yourself on Bing and Brave), reputation left under a former name. Those become the first tasks.

## The file

`geo/content-gap.md`, in the person's language:

```markdown
| id | question | picked instead | what the answers read | own page | verdict | what is missing |
|---|---|---|---|---|---|---|
| p02 | how do i stop chasing clients for late payments | Billwise, Facturo | billwise.com/blog/late-payment-email-templates (article), reddit r/freelance thread | /blog/invoice-reminders | partial | email templates by days overdue; the page explains the feature, not the problem |
| p09 | alternativas a facturo más baratas | Billwise | facturo.io/es/vs/billwise (comparison), g2 alternatives list | — | missing | a Spanish comparison with prices in pesos and dólares |
```

Below the table, the cited pages ranked by how many lost questions they appear in, split into competitor pages and third-party pages.
