# Third-party listings with old prices

When someone asks an assistant about a brand by name, the answer often quotes a directory, a review site or a press article instead of the brand's own pricing page. If that listing is out of date, the answer is wrong, and it cites its source.

## What it looked like

**seodraft.app (3 branded questions, Claude only, one sample, 12 December 2026).**

- Every price in the three branded answers was wrong: a USD 9 base plan, a trial without a card, USD 5 per extra workspace, bring your own data account. The real plans were USD 10, 29 and 79 a month, a 7-day trial with a card, flat plans, data included.
- Every one of those facts traced to two directory listings that still showed the previous plan: a software directory and an MCP server directory. None came from seodraft.app.
- One answer said it could not find a pricing page on the brand's site. The page existed, with the prices as text and in Offer JSON-LD. The answer's search did not return it.
- The home page was the only own page cited in the whole audit, and where it was read, the positioning came through correctly.

## How to check

1. Ask the branded questions in the skill's set: what is it, how much does it cost, is it safe, the main comparison.
2. In `geo/accuracy.md`, write every claim about price, plans, limits and features, the truth with the page that shows it, and the URL the answer cited. A wrong claim with a cited source is fixable at that source.
3. Run `site_check.mjs` on the pricing page: prices must be text in the raw HTML (not an image, a slider or a widget), ideally also in JSON-LD.
4. Search the brand's name plus "pricing" on Bing and Brave yourself and see which page comes first.

## What to do

1. **Correct each listing the answers cite**, with the current plans, trial terms and what is included. Claim the profile where the directory allows it. List them in the fix list as tasks, each with the answers that quote it.
2. **Make the pricing page quotable:** prices as text in the HTML, with currency, period and the trial terms in words, plus Offer JSON-LD.
3. **State the facts that answers say are missing.** If an answer says the brand "doesn't publish" a price, a fee or a limit, it has to be in the page's text, not only behind a calculator.
4. **Make sure the index has the pricing page** (the checks in [the content gap](../method/4-content-gap.md#why-existing-pages-go-unread-what-to-check)): a page the search does not return cannot compete with a directory that it does.
5. **Correct press facts with the publication** when a single article is the only source for a wrong number.

## What we don't know yet

- The brand has not been audited again, so we do not know how fast a corrected listing reaches the answers.
- These are branded answers: they show what a buyer who already knows the name is told. They do not enter the visibility rates.
- One audit, Claude only. Other engines may quote other listings.

Case: [seodraft.app](../case-studies/seodraft-app.md).
