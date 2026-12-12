#!/usr/bin/env node
// A tiny client for seodraft's free MCP server (https://seodraft.app/tools/mcp):
// no account, no key, rate limited per IP. For agents that have not added the
// server as an MCP connection. Node 20+, standard library only.
//
//   node seodraft_mcp.mjs tools
//   node seodraft_mcp.mjs call <tool> '<json arguments>'
//   node seodraft_mcp.mjs site <url> [--pricing url] [--content-path /blog/] [--out geo/site-mcp.json]

import { writeFileSync } from "node:fs";
import { isMain, parseArgs } from "./lib.mjs";

export const FREE_MCP_URL = process.env.SEODRAFT_FREE_MCP_URL || "https://seodraft.app/tools/mcp";

/**
 * A streamable-HTTP MCP response is either plain JSON or a server-sent event
 * stream; returns the JSON-RPC message that answers `id`.
 */
export function parseRpcBody(body, contentType, id) {
  const messages = [];
  if (/text\/event-stream/i.test(contentType || "")) {
    for (const block of body.split(/\r?\n\r?\n/)) {
      const data = block
        .split(/\r?\n/)
        .filter((l) => l.startsWith("data:"))
        .map((l) => l.slice(5).trimStart())
        .join("\n");
      if (data) messages.push(JSON.parse(data));
    }
  } else if (body.trim()) {
    const parsed = JSON.parse(body);
    messages.push(...(Array.isArray(parsed) ? parsed : [parsed]));
  }
  return messages.find((m) => m.id === id) ?? null;
}

/** Turns a tools/call result into the tool's JSON (or text) and an error flag. */
export function toolOutput(result) {
  const text = (result?.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n");
  let data = text;
  try {
    data = JSON.parse(text);
  } catch {
    // tools answer JSON; an error answers "429: rate limited" as text
  }
  return { isError: Boolean(result?.isError), data };
}

export class FreeMcpClient {
  constructor(url = FREE_MCP_URL, fetchImpl = fetch) {
    this.url = url;
    this.fetch = fetchImpl;
    this.nextId = 1;
    this.session = null;
  }

  async rpc(method, params, { notify = false } = {}) {
    const id = notify ? undefined : this.nextId++;
    const res = await this.fetch(this.url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        "mcp-protocol-version": "2025-06-18",
        ...(this.session ? { "mcp-session-id": this.session } : {}),
      },
      body: JSON.stringify({ jsonrpc: "2.0", method, ...(params ? { params } : {}), ...(notify ? {} : { id }) }),
      signal: AbortSignal.timeout(60000),
    });
    this.session = res.headers.get("mcp-session-id") || this.session;
    const body = await res.text();
    if (notify) return null;
    if (!res.ok && !body.trim().startsWith("{") && !body.includes("data:")) throw new Error(`HTTP ${res.status}: ${body.slice(0, 200)}`);
    const message = parseRpcBody(body, res.headers.get("content-type"), id);
    if (!message) throw new Error(`no JSON-RPC answer for ${method} (HTTP ${res.status})`);
    if (message.error) throw new Error(`${method}: ${message.error.message}`);
    return message.result;
  }

  async connect() {
    await this.rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "ai-visibility-audit", version: "0.1.0" } });
    await this.rpc("notifications/initialized", undefined, { notify: true });
    return this;
  }

  async tools() {
    return (await this.rpc("tools/list", {})).tools;
  }

  async call(name, args) {
    return toolOutput(await this.rpc("tools/call", { name, arguments: args }));
  }
}

/** One call that never throws: a rate limit or a server error is recorded, and the next check still runs. */
async function safeCall(client, name, args) {
  try {
    return await client.call(name, args);
  } catch (error) {
    return { isError: true, data: String(error.message || error) };
  }
}

/** The site checks of Step 6 that run on the free MCP, in one call each. */
export async function siteChecks(client, { url, pricing, contentPath }) {
  const out = { server: client.url, checked_at: new Date().toISOString(), url };
  out.ai_crawlers = await safeCall(client, "check_ai_crawlers", { url, ...(contentPath ? { contentPath } : {}) });
  out.sitemap = await safeCall(client, "check_sitemap", { url });
  out.home_title_and_description = await safeCall(client, "check_title_and_description", { url });
  if (pricing) out.pricing_title_and_description = await safeCall(client, "check_title_and_description", { url: pricing });
  return out;
}

const USAGE = "usage: seodraft_mcp.mjs tools | call <tool> '<json>' | site <url> [--pricing url] [--content-path /blog/] [--out file]";

if (isMain(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2));
  const [command, ...rest] = args._;
  if (!["tools", "call", "site"].includes(command) || (command !== "tools" && !rest[0])) {
    console.error(USAGE);
    process.exit(2);
  }
  const client = await new FreeMcpClient().connect();
  if (command === "tools") {
    for (const t of await client.tools()) console.log(`${t.name}: ${t.description}\n`);
  } else if (command === "call") {
    const [name, json] = rest;
    const out = await client.call(name, json ? JSON.parse(json) : {});
    console.log(JSON.stringify(out.data, null, 2));
    if (out.isError) process.exit(1);
  } else {
    const url = rest[0];
    const report = await siteChecks(client, { url, pricing: args.pricing, contentPath: args["content-path"] });
    const out = args.out || "geo/site-mcp.json";
    writeFileSync(out, JSON.stringify(report, null, 2) + "\n");
    for (const [k, v] of Object.entries(report)) {
      if (v && typeof v === "object" && "data" in v) {
        const findings = v.data?.findings || [];
        console.log(`${k}: ${v.isError ? `error ${JSON.stringify(v.data)}` : `${v.data?.verdict ?? "ok"} · ${findings.length} findings`}`);
        for (const f of findings.slice(0, 8)) console.log(`  ${f.severity} ${f.code}${typeof f.message === "string" ? `: ${f.message}` : ""}`);
      }
    }
    console.log(`wrote ${out}`);
  }
}

