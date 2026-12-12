# 1. Questions

How to run it: [SKILL.md, Step 1](../../skills/ai-visibility-audit/SKILL.md#step-1-questions) and [references/questions.md](../../skills/ai-visibility-audit/references/questions.md). This page is about the choices behind them.

## What the questions are for

An audit asks one thing: when a buyer who has never heard of the brand asks an assistant what to use, is the brand in the answer? Only questions that never name the brand can answer that. A question with the brand in it tests whether the model knows the company, which is a different and smaller finding; those go in the branded set, kept out of every rate, and feed the accuracy check.

## The decisions that matter

**Whose words.** The questions should sound like the buyer before they know the category's vocabulary. The skill tags each question `category` (the industry's words) or `buyer` (the situation in plain words) so the two can be compared. The usual expectation is that brands win the category question and lose the buyer one.

In the seodraft.app audit that gap could not appear: the brand was recommended in 0 of 7 English category questions and 0 of 10 buyer questions. Keep the tag anyway. When the brand wins nothing, the words split has nothing to compare, and the report should say so instead of reading a gap into zeros.

**One market at a time.** A market is a country and a language. Spanish questions are written for each country (voseo and local terms for Argentina, tú for Mexico), not translated from English. When a site publishes in two languages, audit both: a brand can do differently in each, and with one market you cannot tell "not read in Spanish" from "not read at all". In the seodraft.app audit the 5 Spanish questions came out like the 17 English ones (0 of 5), so that audit says nothing about Spanish specifically.

**The country goes in the question.** The Claude run has no location, so a question without a country is answered for whatever country the model assumes, or comes back asking which one. Outside the US, write the country or a term only that country uses.

**The mix of types.** `best`, `persona`, `alternatives`, `vs`, `price`, `howto`. The ones closest to buying (`alternatives`, `vs`, `price`) weigh double in the content map. In the seodraft.app audit, 8 of 22 answers recommended no product at all, and 5 of those 8 were `howto` or `price` questions (4 and 1).

**A person reviews the list.** A wrong question set wastes every step after it. When nobody reviews the questions before collection, the report says so in its assumptions and limits; that is the honest minimum. The seodraft.app audit files record no review.

## What to watch for

- **Questions that describe the brand's job.** In the seodraft.app audit, three answers described what seodraft does without naming it (a calendar run by Claude, an agent opening PRs with checks, "use the AI you already pay for"). Those are the cheapest questions to take, and they only show up if the questions are written from the buyer's problem.
- **Questions that put the category under suspicion.** In fraud-prone or regulated categories (money, health, crypto), an answer can warn against the whole category instead of recommending anyone. Ask the trust question on purpose, so the audit sees what a buyer is told.
- **Branded questions in regulated categories.** Always include "is <brand> safe". It shows whether the site states what a buyer needs to trust it, such as the company's regulatory status.
