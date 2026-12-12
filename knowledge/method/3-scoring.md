# 3. Scoring

How to run it: [SKILL.md, Step 3](../../skills/ai-visibility-audit/SKILL.md#step-3-score) and [references/scoring.md](../../skills/ai-visibility-audit/references/scoring.md).

## Three numbers, not one

| | The answer... |
|---|---|
| **Named** | says the brand's name |
| **Recommended** | presents it as a good choice for the person asking |
| **Cited** | links to a page on the brand's own site |

They separate in practice: an answer can read one of the brand's pages and recommend other companies, or name the brand in a list without recommending it. A single "visibility" number hides both. In the seodraft.app audit the three numbers happened to be the same, 0 of 22, which is itself worth saying: the answers never got close enough to the brand to reject it.

The script finds names and links. A person reads every answer and fills the `recommended` list, because only a reader can tell a recommendation from a warning or a bare list of what exists.

## One reason per lost question

Every discovery answer that does not recommend the brand gets one `lost_reason`. Each leads to a different first move, which is why the labels matter more than the score. In the seodraft.app audit, 22 lost: 14 `absent`, 8 `open`, and none `cited-not-picked`, `named-not-picked` or `misdescribed`.

`absent` dominates when the engines do not read the site (see the [content gap](4-content-gap.md)). `open`, no product recommended, is the cheapest group to work on: nobody holds the answer yet. `cited-not-picked` means a page is trusted as a source and does not make the brand's case.

No lost answer was `misdescribed`. Wrong facts showed up in branded answers instead, which is what the accuracy step is for.

## Who wins instead

Brands recommended in 2 or more answers that are not in `brand.json` get added and scored again. Eight were added after the first pass in the seodraft.app audit. What the answer picks is the competition, whatever the brand's own list says; in some categories that is not a peer at all but a platform, a bank or a generic tool.

## A category under suspicion

An `open` answer that warns against the whole category is not neutral ground. Label it `open`, write the warning in `notes`, and say it in the report: the next answer will say the same until a trusted page explains how the legitimate version works.

## Reporting it

Discovery answers only, per market and per engine. "Recommended in 2 of 20 (Claude only, one sample per question)". Share of voice next to each competitor. The words split, when there is something to compare. With one sample per question, a difference of one or two answers is noise ([step 7](7-not-fooling-yourself.md)).
