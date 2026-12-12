# 6. Measure and repeat

How to run it: the end of [SKILL.md, Step 8](../../skills/ai-visibility-audit/SKILL.md#step-8-report-and-fixes) and "Size and cost" in [references/questions.md](../../skills/ai-visibility-audit/references/questions.md).

## The second run is the only proof

An audit is a snapshot. A fix is only known to work when the same question, asked the same way, gets a different answer afterwards. The seodraft.app audit has no second run yet, so nothing here claims that a fix moved an answer.

## How to run it again

- Same questions, same ids, word for word. A reworded question is a new question.
- Same engine, same model, same way of collecting (`claude -p` from an empty folder, or the same person filling the paste pack logged out).
- Into a new folder: `geo/answers-<date>/`, scored with `--answers geo/answers-<date>`. The first `results.json` stays untouched.
- Two to four weeks after the fixes ship. Searched answers can change within weeks when the pages they read change; answers from memory move much more slowly.

Never compare runs collected differently: another engine, another model, logged in against logged out, another country.

## What counts as a change

With one sample per question, one or two answers of difference is noise. A move counts when:

- it is several questions in the same direction, in the questions the fix targeted, and
- the answers now read the page the fix changed (the citation is in the answer), or stopped repeating the wrong fact the fix corrected.

The second condition is the useful one. A citation to the updated page, or a correct price where the old one was, ties the change to the fix. A rate going from 2 to 4 of 20 with no change in what the answers read is not evidence of anything.

## Measuring stability

If the person wants to know how stable one answer is, ask the 5 questions closest to buying twice more (`geo/answers-s2/`, `geo/answers-s3/`) and report "named in 2 of 3 samples". More questions with one sample each are worth more than fewer questions with many samples, for the same cost.

## What to record

The date, the model, the cost and the engines of every run, next to the numbers. When a run shows a change, add it to the playbook it tests, and when it shows none, add that too.
