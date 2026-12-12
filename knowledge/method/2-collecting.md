# 2. Collecting

How to run it: [SKILL.md, Step 2](../../skills/ai-visibility-audit/SKILL.md#step-2-answers). This page is about why it is done this way and what it cost.

## A clean user, as far as a script can get

The answer a buyer sees comes from an assistant that knows nothing about the brand's project. A subagent inside the person's coding session is not that user: it inherits project files, memory and connectors that may name the brand. So the skill runs each question as its own `claude -p` call from an empty temp folder, with web search and web fetch as the only tools, no MCP servers and no saved session, and refuses to start when a `CLAUDE.md` sits above the temp folder.

That is still not the Claude app. The model may differ, the app may have other tools, and there is no location. Every report names the model used and says "Claude only, one sample per question" next to each number.

## The other engines are collected by hand

ChatGPT, Gemini, Perplexity, Google AI Mode and Copilot go in a paste pack: each question, how to open the engine without the person's history, and the file each answer goes to. API answers are not what buyers see, and filling the pack through a browser session the agent controls would not be either.

The seodraft.app audit did not fill the paste pack. Every number in this folder is Claude only. Other engines may matter more to a brand's buyers than Claude does; we have not measured them.

## What it cost

From the audit's `_log.jsonl`: 25 runs, USD 1.28 in total, about USD 0.05 per question, 2.4 turns on average, 432 seconds of run time summed over the runs.

Questions that need more searching take more turns and cost more. The skill caps each run with `--max-turns 6` and `--max-usd 0.5`, and runs three in parallel.

## Searched or answered from memory

An answer with links searched the web; one without answered from training. Almost everything searched: 21 of 22 discovery answers. Searched answers change when the pages they read change, so the content gap (step 4) is where the work is. The one answer that did not search will move slowly whatever is published.

## What to keep

The answers word for word, one file per question and engine, never edited. Every later step reads them, and a second run in a few weeks is only comparable if the first one is intact.
