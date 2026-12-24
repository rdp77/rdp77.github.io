// Sends daily and per-model AI token totals from the local OmniRoute database to KV, for the dashboard.
// node --env-file=$HOME/.config/ai-usage-sync.env scripts/ai-usage-sync.mjs [--dry-run]
// Needs KV_REST_API_URL and KV_REST_API_TOKEN (not for --dry-run). OMNIROUTE_DB overrides the database path.
// Only the totals from summarize() leave this machine: no prompts, accounts, API keys or gateway names.
import { homedir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { summarize } from "./lib/ai-usage.mjs";

const PRICES = "https://models.dev/api.json";
const KEY = "usage:ai";
const timeout = () => AbortSignal.timeout(30_000);

async function getPrices() {
  const res = await fetch(PRICES, { signal: timeout() });
  if (!res.ok) throw new Error(`Price list failed: ${res.status}`);
  const prices = await res.json();
  if (!prices?.anthropic?.models) throw new Error("Price list has an unexpected format");
  return prices;
}

/** @param {string} url @param {string} token @param {string} value */
async function save(url, token, value) {
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(["SET", KEY, value]),
    signal: timeout(),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body || body.error)
    throw new Error(`KV write failed: ${body?.error ?? res.status}`);
}

/**
 * @param {{ dbPath: string, kvUrl?: string, kvToken?: string, dryRun: boolean, now: Date }} options
 */
export async function sync({ dbPath, kvUrl, kvToken, dryRun, now }) {
  if (!dryRun && !(kvUrl && kvToken))
    throw new Error("KV_REST_API_URL and KV_REST_API_TOKEN are required");
  const prices = await getPrices();
  const db = new DatabaseSync(dbPath, { readOnly: true });
  let payload;
  try {
    const rows = db
      .prepare(
        `SELECT timestamp, model, tokens_input, tokens_output, tokens_cache_read, tokens_cache_creation
         FROM usage_history WHERE success = 1`,
      )
      .iterate();
    payload = summarize(
      /** @type {Iterable<import("./lib/ai-usage.mjs").Row>} */ (/** @type {unknown} */ (rows)),
      prices,
      now,
    );
  } finally {
    db.close();
  }
  if (payload.days.length === 0) throw new Error("No usage found, keeping the stored totals");
  if (!dryRun && kvUrl && kvToken) await save(kvUrl, kvToken, JSON.stringify(payload));
  return payload;
}

if (import.meta.main) {
  const dryRun = process.argv.includes("--dry-run");
  try {
    const payload = await sync({
      dbPath: process.env.OMNIROUTE_DB ?? join(homedir(), ".omniroute", "storage.sqlite"),
      kvUrl: process.env.KV_REST_API_URL,
      kvToken: process.env.KV_REST_API_TOKEN,
      dryRun,
      now: new Date(),
    });
    if (dryRun) console.log(JSON.stringify(payload, null, 1));
    else console.log(`Saved ${payload.days.length} days, ${payload.models.length} models`);
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
