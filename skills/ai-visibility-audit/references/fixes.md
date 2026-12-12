# Fixes

The fix list is the part of the report people act on. It has 5 to 15 entries, each one specific enough to start today and tied to the evidence that justifies it.

## Ranking

1. Count the questions each fix can move, using the content map's points: 2 for a lost `alternatives`, `vs` or `price` question, 1 for any other, +1 for `open` questions and for pages answers already cite.
2. Blockers first, whatever their count: a search bot (bingbot included) blocked in robots.txt or by the CDN, key pages empty without JavaScript, noindex on a page that should answer, a wrong price answers repeat, most own citations pointing to URLs that redirect or fail. Until those are fixed, nothing else moves.
3. Then by points. Ties go to the cheaper fix: updating a page before writing one, editing a page before asking a third party.
4. Start from the biggest `lost_reason`. If most losses are `absent`, the first fixes are about being on the pages answers read; if most are `cited-not-picked`, they are about the pages of the site that are already read.

## Each fix says

- **What to do,** as an action on a named page or source.
- **Which questions it can move,** by id, with the market.
- **The evidence:** the answers, cited URLs or check results behind it, pointing to the report section.
- **Article or task:** articles link to their row in the content map; everything else is a task.

## Good and bad

Good (invented brand):

- "Update /blog/invoice-reminders into a guide on chasing late invoices, with templates by days overdue. Moves p02, p05 (us-en). The two answers that picked Billwise both cite its template article; ours explains the feature and never answers the question."
- "Write 'Alternativas a Facturo' for ar-es with prices in pesos and dollars. Moves p09, p12. Facturo's own Spanish comparison page is cited in both and does not name Ledgerly."
- "Allow OAI-SearchBot and ChatGPT-User in robots.txt; both are blocked at /blog/ (site-mcp.json)."
- "Fix the price on g2.com/products/ledgerly: it still says $9; two branded answers quote it."
- "Get onto 'The 9 best invoicing apps for freelancers' at example-review.com, cited in 4 lost answers that name Billwise and Facturo."

Bad, never write these:

- "Create high-quality content." (no page, no question, no evidence)
- "Improve E-E-A-T." / "Build authority." (not an action)
- "Add an llms.txt to rank in ChatGPT." (a claim no audit can support)
- "Publish 20 blog posts a month." (a volume, not a fix)

## Honesty

- A fix can move a question; it cannot guarantee a pick. Say "can move", never "will rank".
- Answers from memory (no cited sources) move slowly; label fixes that rely on them as slow.
- If the audit rests on Claude alone, say that the fixes are ranked on one engine's answers.
