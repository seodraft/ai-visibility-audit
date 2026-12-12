# Scoring

## What counts

| | The answer... | Why it is separate |
|---|---|---|
| **Named** | says the brand's name | a name in a list of "also exists", or in a warning, wins nothing |
| **Recommended** | presents the brand as a good choice for the person asking | this is the outcome that brings a buyer |
| **Cited** | links to a page on the brand's own domain | the brand can be the source of an answer that recommends someone else |

`score_answers.mjs` finds names and links. You decide recommendations.

## Filling `recommended`

For every answer, list the brands the answer presents as a good choice, in the order it gives them. `[]` when it recommends no product.

- A brand inside an "avoid", "not for you if", or a bare list of what exists without a verdict is named, not recommended.
- In "alternatives to X", X is not recommended even when it opens the answer.
- An "it depends" answer with a pick per situation recommends every pick, in order.
- A tool that is not a vendor (a spreadsheet, a government site, "hire an accountant") is not a brand: leave it out, and note it in `notes` when it is the main answer.
- Write the name as the answer writes it; the script matches it to a tracked brand by name, alias or domain.

## Labeling each lost answer

Every discovery answer that does not recommend the brand gets exactly one `lost_reason`. Each one leads to a different first move, which is why the labels matter more than the score.

| `lost_reason` | What the answer shows | First move |
|---|---|---|
| `open` | recommends no product at all | publish the clearest answer to that exact question; nobody holds it yet |
| `absent` | neither names nor cites the brand | find what it read (Step 5) and either be on those pages or publish the page type it reads |
| `cited-not-picked` | cites a page of the brand's site, recommends others | the page is trusted as a source but does not make the case: add who it is for, price, a comparison, proof |
| `named-not-picked` | names the brand, recommends others | find the reason it gives ("too expensive", "no API", "US only") and answer it on the site and where the answer read it |
| `misdescribed` | says something wrong about the brand, and that is why it is not picked | fix the source it cites, or state the fact plainly on the site (Step 4) |

When two apply, pick the one that explains the loss best: `misdescribed` over `named-not-picked`, `cited-not-picked` over `absent`. An answer with an empty `recommended` list is always `open`, even when it cites or names the brand: the script sets the label itself and warns if you wrote another one, so the list of open answers and the `open` count are the same number. Write what else it shows (it cited the brand's guide, it called the whole category risky) in `notes`. `open` on an answer that recommends someone is an error the script counts as unlabeled.

## The numbers

Discovery answers only; branded answers never enter a rate. Report every number per market and per engine.

- **Recommended:** answers that recommend the brand / answers with a filled list.
- **Named:** answers that name it / all answers.
- **Own site cited:** answers that cite its domain / all answers.
- **First pick:** answers where it is the first recommendation.
- **Position:** its place in the `recommended` list. "3rd of 5" is a different result from "1st of 2".
- **Share of voice:** its recommendations / all recommendations across the filled lists, next to each competitor's.
- **Searched or from memory:** an answer with links searched the web; one without links answered from training. Pages and third-party lists change searched answers within weeks; answers from memory move slowly, with how often and how consistently the brand is described across the web.

Split by `type` and by `words`. Put the recommended rate on category questions next to the one on buyer questions: that gap is usually the headline.

## Also report

- **Untracked brands:** recommended in 2 or more answers and not in `brand.json`. Add them and rerun.
- **Questions nobody wins:** the `open` answers, as a list. These are the cheapest to take.
- **A category under suspicion:** an `open` answer that warns against the whole category ("sites that resell concert tickets are almost always scams") is not neutral ground; nobody wins it, and the next answer will say the same until a trusted page explains how the legitimate version works. Say so in `notes` and in the report. Expect it in regulated or fraud-prone categories (money, health, crypto).
- **Who wins instead:** each brand recommended ahead of the audited one in 2 or more answers, with the count.

## Saying it honestly

- With one sample per question, write "one sample per question" next to the numbers, and treat a difference of one or two answers as noise.
- Never compare runs collected differently (another engine, another model, logged in versus out, another country).
- A new brand named in 2 of 25 answers is early, not failing. Describe what the answers show.
