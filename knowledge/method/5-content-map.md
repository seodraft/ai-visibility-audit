# 5. Content map

How to run it: [SKILL.md, Step 7](../../skills/ai-visibility-audit/SKILL.md#step-7-content-map) and [references/content-map.md](../../skills/ai-visibility-audit/references/content-map.md).

## From lost questions to a plan

A list of lost questions is not something a team can publish against. The map groups them by the job the buyer is doing (a cluster), gives each cluster a hub page, and ties every article to the question ids it can move and the cited pages it has to beat. Everything that moves a question without being an article (a list to get onto, a redirect, a price on a directory) becomes a task.

## Ranking

The skill scores each article by the questions it can move: 2 points for a lost `alternatives`, `vs` or `price` question, 1 for the rest, +1 when nobody wins the question or the article updates a page the answers already cite, −1 when the answers had no sources. Ties go to the cheaper article. Blockers (a bot blocked, pages empty without JavaScript, most own citations pointing to dead URLs) go before everything, whatever their score.

The points are a convention, not a measured weight. They encode two assumptions: questions close to buying are the ones competitors fight for, and open questions have no incumbent.

## What the map looked like

The seodraft.app map had 4 clusters and 16 pieces: 12 updates of existing pages and 4 new ones. Most of the work was updating pages that already existed, which matches the [content gap](4-content-gap.md): the site had pages for most questions.

## When the brand already has a plan

If the brand has a content plan before the audit, read it in step 0 and compare. Say in the report what the audit confirmed, what it added and what it contradicts. Often the audit changes the order more than the list: the topics that lose the most questions in AI answers may not be the ones the plan put first.

## Two traps

- **Writing more in a language engines don't read.** While no answer reads a site's pages in one language, a new article in that language is unlikely to move an answer either. Fix the reading first ([content gap](4-content-gap.md#why-existing-pages-go-unread-what-to-check)).
- **One page for two markets.** A Spanish market gets a page written for it (currency, regulations, local terms). A missing local page is an opening; translating the English one is not the move.
