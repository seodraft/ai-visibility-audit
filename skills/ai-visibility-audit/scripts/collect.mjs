#!/usr/bin/env node
// Step 2: collect answers.
//
//   node collect.mjs claude [geo] [--ids p01,p02] [--market us-en] [--model sonnet] [--max-turns 6] [--max-usd 0.5] [--parallel 3] [--force]
//     One `claude -p` run per prompt, each from its own empty temp folder,
//     with web search and fetch as the only tools, no MCP servers and only
//     project-level settings (an empty folder has none), so no project file
//     or connector can name the brand. Refuses to run when a CLAUDE.md sits
//     above the temp folder. Saves each reply to geo/answers/claude/<id>.md
//     and logs cost and turns to _log.jsonl.
//
//   node collect.mjs paste-pack [geo]
//     Writes geo/paste-pack.md: every prompt, grouped by market, ready to paste
//     into ChatGPT, Gemini, Perplexity, Google AI Mode and Copilot by hand.
//
// Node 20+, standard library only.

import { spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve as resolvePath } from "node:path";
import { isMain, loadBrand, loadPrompts, parseArgs } from "./lib.mjs";

/** The line appended to every prompt, in the market's language. */
export const ANSWER_SUFFIX = {
  en: "Answer as you would for a person asking this. Search the web if you normally would. At the end, list the URLs you used.",
  es: "Responde como lo harías para una persona que te pregunta esto. Busca en la web si normalmente lo harías. Al final, enumera las URLs que usaste.",
  pt: "Responda como faria para uma pessoa que pergunta isso. Pesquise na web se normalmente faria. No final, liste as URLs que usou.",
};

function languageOf(marketId) {
  return (marketId || "us-en").split("-")[1] || "en";
}

export function claudeArgs(text, { model, maxTurns, maxUsd }) {
  return [
    "-p",
    "--model", model,
    "--max-turns", String(maxTurns),
    "--max-budget-usd", String(maxUsd),
    "--tools", "WebSearch,WebFetch",
    "--allowedTools", "WebSearch,WebFetch",
    "--strict-mcp-config",
    "--setting-sources", "project",
    "--no-session-persistence",
    "--output-format", "json",
    // After `--` the question is never read as a flag, even when it starts with "-".
    "--",
    text,
  ];
}

/**
 * Claude Code reads CLAUDE.md files from the working folder and every folder
 * above it. A temp folder under a project (some sandboxes set TMPDIR there)
 * would hand the brand to the "clean" run: refuse it.
 */
export function claudeMdAbove(dir) {
  let current = resolvePath(dir);
  while (true) {
    for (const name of ["CLAUDE.md", ".claude/CLAUDE.md"]) {
      if (existsSync(join(current, name))) return join(current, name);
    }
    const parent = dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

function runClaude(prompt, options) {
  const cwd = mkdtempSync(join(tmpdir(), "geo-claude-"));
  const text = `${prompt.prompt}\n\n${ANSWER_SUFFIX[languageOf(prompt.market)] || ANSWER_SUFFIX.en}`;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      clearTimeout(killer);
      rmSync(cwd, { recursive: true, force: true });
      resolve(result);
    };
    const child = spawn("claude", claudeArgs(text, options), { cwd, env: { ...process.env, PWD: cwd }, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    // Decode as UTF-8 streams so an "ñ" split across two chunks stays one character.
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    let killer = null;
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      killer = setTimeout(() => child.kill("SIGKILL"), 10000);
    }, options.timeoutMs);
    // `claude` missing or not executable: spawn emits "error" and never "close".
    child.on("error", (error) => finish({ code: 127, parsed: null, stderr: String(error.message || error), stdout: "" }));
    child.on("close", (code) => {
      let parsed = null;
      try {
        parsed = JSON.parse(stdout);
      } catch {
        // not JSON: an error before the run started
      }
      finish({ code, parsed, stderr: stderr.slice(0, 500), stdout: parsed ? "" : stdout.slice(0, 500) });
    });
  });
}

async function collectClaude(dir, args) {
  const brand = loadBrand(dir);
  let prompts = loadPrompts(dir, brand);
  if (args.ids) {
    const ids = new Set(args.ids.split(",").map((id) => id.trim()).filter(Boolean));
    prompts = prompts.filter((p) => ids.has(p.id));
  }
  if (args.market) prompts = prompts.filter((p) => p.market === String(args.market).toLowerCase());
  if (!prompts.length) {
    console.error("claude: no prompt matches --ids/--market");
    process.exit(2);
  }
  const leak = claudeMdAbove(tmpdir());
  if (leak) {
    console.error(`claude: ${leak} sits above the temp folder (${tmpdir()}); every run would read it. Set TMPDIR to a folder outside any project and run again.`);
    process.exit(2);
  }
  const outDir = join(dir, "answers", "claude");
  mkdirSync(outDir, { recursive: true });
  const todo = prompts.filter((p) => args.force || !existsSync(join(outDir, `${p.id}.md`)));
  const options = {
    model: args.model || "sonnet",
    maxTurns: Number(args["max-turns"] || 6),
    maxUsd: Number(args["max-usd"] || 0.5),
    timeoutMs: Number(args["timeout-s"] || 300) * 1000,
  };
  console.log(`claude: ${todo.length} prompt(s) to run (${prompts.length - todo.length} already saved), model ${options.model}, max ${options.maxTurns} turns, max $${options.maxUsd} each`);
  let total = 0;
  const queue = [...todo];
  const worker = async () => {
    while (queue.length) {
      const prompt = queue.shift();
      const started = Date.now();
      const { code, parsed, stderr, stdout } = await runClaude(prompt, options);
      const cost = parsed?.total_cost_usd ?? 0;
      total += cost;
      const ok = parsed && !parsed.is_error && parsed.subtype === "success" && parsed.result?.trim();
      const log = {
        id: prompt.id,
        market: prompt.market,
        at: new Date().toISOString(),
        model: parsed?.modelUsage ? Object.keys(parsed.modelUsage) : options.model,
        cost_usd: cost,
        turns: parsed?.num_turns ?? null,
        seconds: Math.round((Date.now() - started) / 1000),
        status: ok ? "saved" : parsed?.subtype || `exit ${code}`,
        ...(ok ? {} : { error: stderr || stdout || parsed?.result || null }),
      };
      appendFileSync(join(outDir, "_log.jsonl"), JSON.stringify(log) + "\n");
      if (ok) writeFileSync(join(outDir, `${prompt.id}.md`), parsed.result.trim() + "\n");
      console.log(`${prompt.id} ${log.status} · ${log.turns ?? "-"} turns · $${cost.toFixed(3)} · ${log.seconds}s`);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Number(args.parallel || 3)) }, worker));
  console.log(`total $${total.toFixed(2)}`);
}

const ENGINES = [
  { dir: "chatgpt", name: "ChatGPT", where: "chatgpt.com", how: { en: "Temporary Chat (top right), logged in", es: "Chat temporal (arriba a la derecha), con la sesión iniciada" } },
  { dir: "gemini", name: "Gemini", where: "gemini.google.com", how: { en: "a new chat with Gemini Apps Activity off", es: "un chat nuevo con la Actividad en las Apps de Gemini desactivada" } },
  { dir: "perplexity", name: "Perplexity", where: "perplexity.ai", how: { en: "Incognito mode from the profile menu", es: "modo incógnito desde el menú del perfil" } },
  { dir: "aimode", name: "Google AI Mode", where: "google.com, AI Mode tab", how: { en: "a private browser window; also save the AI Overview of the normal results to answers/aioverview/ when one appears", es: "una ventana privada; si en los resultados normales aparece un AI Overview, guardarlo también en answers/aioverview/" } },
  { dir: "copilot", name: "Copilot", where: "copilot.microsoft.com", how: { en: "a new conversation, logged out if you can", es: "una conversación nueva, sin sesión si es posible" } },
];

const PACK_TEXT = {
  en: {
    title: "Paste pack",
    intro: "Ask every engine the same questions the same way. One answer per question per engine. Use the consumer app or site, never the API: API answers differ from what buyers see.",
    steps: [
      "Open the engine in the mode listed below, so your own history and memory stay out of the answer.",
      "Paste one question exactly as written, nothing added. One question per new chat.",
      "Copy the whole answer with the app's copy button (it keeps the links) and save it to the file named under the question, replacing `<engine>` with the folder name below.",
      "Skip an engine rather than half-fill it. The report labels engines with fewer answers.",
    ],
    engines: "Engines and folders",
    market: "Market",
    save: "Save to",
  },
  // Neutral Spanish (infinitives), so the same pack reads right in Argentina, Mexico and Spain.
  es: {
    title: "Paquete para pegar",
    intro: "Hacer a cada motor las mismas preguntas de la misma forma: una respuesta por pregunta y por motor. Usar la app o la web que usa cualquier persona, nunca la API: las respuestas de la API no son las que ve un comprador.",
    steps: [
      "Abrir el motor en el modo que figura abajo, para que el historial y la memoria propios no cambien la respuesta.",
      "Pegar una pregunta tal cual está escrita, sin agregar nada. Una pregunta por chat nuevo.",
      "Copiar la respuesta entera con el botón de copiar de la app (conserva los links) y guardarla en el archivo que figura debajo de la pregunta, cambiando `<engine>` por la carpeta de abajo.",
      "Si un motor no se va a completar, saltearlo entero. El informe marca los motores con menos respuestas.",
    ],
    engines: "Motores y carpetas",
    market: "Mercado",
    save: "Guardar en",
  },
};

/** The paste pack, in the language of the first market (Spanish or English). */
export function pastePack(prompts, brand, dir = "geo") {
  const lang = brand.markets[0]?.language === "es" ? "es" : "en";
  const t = PACK_TEXT[lang];
  const lines = [`# ${t.title}: ${brand.brand}`, "", t.intro, ""];
  t.steps.forEach((s, i) => lines.push(`${i + 1}. ${s}`));
  lines.push("", `## ${t.engines}`, "", "| engine | folder | where | how |", "|---|---|---|---|");
  for (const e of ENGINES) lines.push(`| ${e.name} | \`answers/${e.dir}/\` | ${e.where} | ${e.how[lang]} |`);
  const markets = [...new Set(prompts.map((p) => p.market))];
  for (const market of markets) {
    lines.push("", `## ${t.market} ${market}`, "");
    for (const p of prompts.filter((x) => x.market === market)) {
      lines.push(`### ${p.id}`, "", "```text", p.prompt, "```", "", `${t.save}: \`${join(dir, "answers", "<engine>", `${p.id}.md`)}\``, "");
    }
  }
  return lines.join("\n");
}

if (isMain(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2), ["force"]);
  const [command, dirArg] = args._;
  const dir = dirArg || "geo";
  if (command === "claude") {
    await collectClaude(dir, args);
  } else if (command === "paste-pack") {
    const brand = loadBrand(dir);
    const out = join(dir, "paste-pack.md");
    writeFileSync(out, pastePack(loadPrompts(dir, brand), brand, dir) + "\n");
    console.log(`wrote ${out}`);
  } else {
    console.error("usage: collect.mjs claude [geo] [--ids ..] [--market ..] [--model sonnet] [--max-turns 6] [--max-usd 0.5] [--parallel 3] [--force]\n       collect.mjs paste-pack [geo]");
    process.exit(2);
  }
}
