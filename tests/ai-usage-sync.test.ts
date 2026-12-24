import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { sync } from "../scripts/ai-usage-sync.mjs";

const KV = "https://kv.test";
const now = new Date("2026-12-24T15:00:00Z");
const prices = { anthropic: { models: { "claude-x": { cost: { input: 4, output: 20 } } } } };
let dir: string;
let dbPath: string;
let calls: { url: string; init?: RequestInit }[];

function seed(rows: [model: string, success: number][]) {
  const db = new DatabaseSync(dbPath);
  db.exec(`CREATE TABLE usage_history (timestamp TEXT, model TEXT, api_key_name TEXT, success INTEGER,
    tokens_input INTEGER, tokens_output INTEGER, tokens_cache_read INTEGER, tokens_cache_creation INTEGER)`);
  const add = db.prepare("INSERT INTO usage_history VALUES (?, ?, 'SECRET', ?, 1000, 10, 0, 0)");
  for (const [model, success] of rows) add.run("2026-12-24T01:00:00.000Z", model, success);
  db.close();
}

function stubFetch({ priceStatus = 200, kv = () => Response.json({ result: "OK" }) } = {}) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url: String(url), init });
      return String(url).startsWith(KV) ? kv() : Response.json(prices, { status: priceStatus });
    }),
  );
}

const run = (over = {}) => sync({ dbPath, kvUrl: KV, kvToken: "t", dryRun: false, now, ...over });
const kvCalls = () => calls.filter((c) => c.url.startsWith(KV));

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "ai-usage-"));
  dbPath = join(dir, "storage.sqlite");
  calls = [];
});
afterEach(() => {
  vi.unstubAllGlobals();
  rmSync(dir, { recursive: true, force: true });
});

it("writes the summary to KV", async () => {
  seed([
    ["claude-x", 1],
    ["claude-x", 1],
    ["claude-x", 0],
  ]);
  stubFetch();
  const payload = await run();
  expect(payload.models[0].calls).toBe(2);
  const [{ init }] = kvCalls();
  expect(init?.method).toBe("POST");
  expect(new Headers(init?.headers).get("authorization")).toBe("Bearer t");
  expect(JSON.parse(String(init?.body))).toEqual(["SET", "usage:ai", JSON.stringify(payload)]);
  expect(String(init?.body)).not.toContain("SECRET");
});

it("does not touch KV when the price list fails", async () => {
  seed([["claude-x", 1]]);
  stubFetch({ priceStatus: 500 });
  await expect(run()).rejects.toThrow("500");
  expect(kvCalls()).toHaveLength(0);
});

it("does not touch KV when there is no usage", async () => {
  seed([]);
  stubFetch();
  await expect(run()).rejects.toThrow("No usage");
  expect(kvCalls()).toHaveLength(0);
});

it.each([
  ["an error body", () => Response.json({ error: "WRONGPASS" })],
  ["a server error", () => new Response("down", { status: 500 })],
])("rejects when KV answers with %s", async (_, kv) => {
  seed([["claude-x", 1]]);
  stubFetch({ kv });
  await expect(run()).rejects.toThrow("KV");
});

it("does not write or need KV settings in a dry run", async () => {
  seed([["claude-x", 1]]);
  stubFetch();
  const payload = await run({ dryRun: true, kvUrl: undefined, kvToken: undefined });
  expect(payload.models[0].tokens).toBe(1010);
  expect(calls.map((c) => c.url)).toEqual(["https://models.dev/api.json"]);
});

it("asks for the KV settings before doing any work", async () => {
  seed([["claude-x", 1]]);
  stubFetch();
  await expect(run({ kvUrl: undefined })).rejects.toThrow("KV_REST_API_URL");
  expect(calls).toHaveLength(0);
});
