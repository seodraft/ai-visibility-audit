# 7. Not fooling yourself

The rules behind every number in an audit. The skill states them in its [Rules](../../skills/ai-visibility-audit/SKILL.md#rules) and in "Saying it honestly" in [references/scoring.md](../../skills/ai-visibility-audit/references/scoring.md). This page is why.

## One sample

An answer is one draw. Ask the same question again and the list of brands, their order and the pages read can change. With one sample per question:

- write "one sample per question" next to every number;
- treat a difference of one or two answers as noise, between markets, between competitors and between runs;
- prefer patterns that hold across many questions (no own page read in 22 discovery answers, 21 of which searched) over any single answer.

## One engine

The audit here is Claude only. Each engine searches its own way: Claude's web search returns its own results, Google's AI Overviews and AI Mode read Google's index, Copilot reads Bing's. A brand absent from Claude's answers may be present in Google's, and the reverse. "Claude recommended it in 0 of 17" is the claim; "AI doesn't recommend it" is not.

The model matters too. `claude -p` with Sonnet is not the Claude app, which may use another model and other tools. Name the model in the report.

## One day, no location

A run has a date and no location. Everything a search reads can change the next week. The country only enters through the words of the question, which is why the questions name it.

## Inference is labeled

Some findings are measured: in the seodraft.app audit, no discovery answer cited an own page, although the site had a page that answered or partly answered 18 of the 22 questions. The explanation, that the search behind Claude's answers does not return the site for those questions, is an inference; nobody checked the index directly. Write inferences as "a reading, not a measurement", and turn them into a check (search the site on Bing and Brave, look in Bing Webmaster Tools) instead of a conclusion.

The same goes for the content-gap verdicts. Whether a page "answers" a question is one reader's judgment, and the report says so.

## The person running it has a stake

The auditor writes the questions, reads the answers and labels them. Each step can lean toward the result someone wants:

- questions built from the brand's own keywords make it look known;
- a lenient reader counts a mention in a list as a recommendation;
- a strict reader counts a recommendation with a caveat as a loss.

The defenses are in the method: questions without the brand, written from the buyer's words and reviewed by a person before collection; `recommended` filled answer by answer with the rules in `references/scoring.md`; answers kept word for word so anyone can check a label.

We audited our own product with this skill ([case](../case-studies/seodraft-app.md)). It came back 0 of 22, which is at least not the result a biased auditor would pick.

## No numbers from elsewhere

No "AI traffic grew X%" from a blog post, no industry benchmark of what a good rate is. A rate means something only next to the same questions asked again later, or next to the competitors in the same answers.

## No promises

A fix can move a question. It cannot guarantee a pick. Reports say "can move", never "will rank".
