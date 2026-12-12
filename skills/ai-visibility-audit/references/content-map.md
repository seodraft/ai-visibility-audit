# Content map

The content map turns the gap into a publishing plan: which articles to write or update, grouped by topic, in what order, and which questions each one can move. Everything that is not an article becomes a task.

## Building it

1. **Start from the gap.** Every `partial` and `missing` question from `geo/content-gap.md` needs a page. `answers` questions need tasks, not pages.
2. **Group questions by the job the buyer is doing,** not by keyword. "Stop chasing late invoices", "invoice reminder email template" and "cómo cobro una factura atrasada" are one topic. A topic is a cluster.
3. **Give each cluster a hub.** The page that answers the broad question and links to the rest: an existing page when one is close (update it), a new one when none is. Each member is one article, existing (`update`) or new (`write`).
4. **One article, one main question.** An article can move several questions, but it is built around one, phrased the way buyers ask it, answered in the first lines.
5. **Match the page type the answers read.** If the lost answers cite comparisons, write a comparison; if they cite step-by-step guides, write a guide. An "alternatives to X" question is won by an honest alternatives page, not a feature page.
6. **One market, one page.** A Spanish market gets a page written for it (currency, regulations, local terms), not a translation of the English page. Note the market of every member.
7. **Add the internal links.** Each member links to its hub and the hub to each member.

## Ranking

Order clusters, and articles within each, by the questions they can move:

- 2 points per lost question of type `alternatives`, `vs` or `price` (closest to buying), 1 per other type.
- +1 when the question is `open` (nobody wins it yet) or the article updates a page answers already cite (`cited-not-picked`).
- −1 when the lost answers had no cited sources (answered from memory: slow to move).

Ties go to the cheaper article: an update before a new page.

## Tasks

Everything that moves a question without being an article on the site:

- **Offsite:** get onto a list, a review site or a directory the answers cite; answer a forum thread; brief a YouTube creator; correct a wrong fact on a third-party page.
- **Technical:** robots or CDN rules blocking an AI crawler, pages empty without JavaScript, noindex, broken URLs the answers cite, missing sitemap entries.
- **Facts and schema:** prices stated as text, Organization and Product JSON-LD, a dated changelog, plain statements of who the product is for and where it works.

Each task names the questions it can move and the evidence behind it, like an article.

## `geo/content-map.md`

In the person's language:

```markdown
## 1. Getting paid on time (hub: /blog/invoice-reminders, update)

Questions it can move: p02, p05, p11, p17 (score 7). The answers read Billwise's template articles and one Reddit thread.

| # | action | working title | market | main question | also moves | type | must have |
|---|---|---|---|---|---|---|---|
| 1.1 | update | How to stop chasing late invoices | us-en | p02 | p05 | guide | answer in the first 60 words; templates by days overdue |
| 1.2 | write | Late payment email templates (3, 7 and 30 days) | us-en | p05 | p11 | template | copyable templates; when to add a late fee |
| 1.3 | write | Cómo cobrar una factura atrasada sin perder al cliente | ar-es | p17 | — | guide | intereses por mora en Argentina; modelos de mensaje |

## Tasks

| # | task | area | moves | evidence |
|---|---|---|---|---|
| T1 | Get listed on g2.com's invoicing alternatives page | geo | p09, p12 | cited in 4 lost answers |
```

## `geo/content-map.json`

The same plan as data, for the hand-off and for the next run:

```json
{
  "summary": "Three clusters around getting paid, pricing and switching from Facturo. Nine articles (four updates), six tasks.",
  "clusters": [
    {
      "name": "Getting paid on time",
      "targetTerm": "how to stop chasing late invoices",
      "rationale": "Lost in p02, p05, p11, p17; answers read Billwise's templates and r/freelance.",
      "priority": 1,
      "questions": ["p02", "p05", "p11", "p17"],
      "hub": { "page": "/blog/invoice-reminders" },
      "members": [
        { "page": "/blog/invoice-reminders", "action": "update", "market": "us-en", "questions": ["p02", "p05"] },
        { "topic": "late payment email templates", "action": "write", "market": "us-en", "questions": ["p05", "p11"] },
        { "topic": "cómo cobrar una factura atrasada", "action": "write", "market": "ar-es", "questions": ["p17"] }
      ]
    }
  ],
  "tasks": [
    { "title": "Get listed on g2.com's invoicing alternatives page", "area": "geo", "questions": ["p09", "p12"], "body": "Cited in 4 lost answers (p09, p12...). Claim the profile, then ask the editor..." }
  ]
}
```

`area` is one of `technical`, `schema`, `content`, `geo`, `links`, `measurement`, `other` (the areas seodraft's tasks use).
