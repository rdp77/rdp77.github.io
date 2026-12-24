// Turns OmniRoute call records into the totals the dashboard shows. Pure: no file or network access.

/**
 * @typedef {{ timestamp: string, model: string, tokens_input: number | null, tokens_output: number | null,
 *   tokens_cache_read: number | null, tokens_cache_creation: number | null }} Row
 * @typedef {{ input: number, output: number, cache_read?: number, cache_write?: number }} Rates
 * @typedef {Rates & { tiers?: (Rates & { tier: { type: string, size: number } })[] }} Cost
 * @typedef {Record<string, { models: Record<string, { cost?: Cost }> }>} ModelsDev
 * @typedef {{ maker: string, model: string, tokens: number, cost: number | null, calls: number }} ModelTotal
 * @typedef {{ v: 1, updatedAt: string, since: string, days: [date: string, tokens: number, cost: number][],
 *   models: ModelTotal[] }} Payload
 */

// Model name prefix, public maker name, provider id on models.dev.
const MAKERS = [
  ["claude", "Anthropic", "anthropic"],
  ["gpt", "OpenAI", "openai"],
  ["gemini", "Google", "google"],
  ["gemma", "Google", "google"],
  ["deepseek", "DeepSeek", "deepseek"],
  ["glm", "Z.ai", "zai"],
  ["minimax", "MiniMax", "minimax"],
  ["mimo", "Xiaomi", "xiaomi"],
  ["qwen", "Alibaba", "alibaba"],
  ["kimi", "Moonshot AI", "moonshotai"],
  ["grok", "xAI", "xai"],
  ["hy3", "Tencent", ""],
  ["longcat", "Meituan", ""],
];
const WIB_MS = 7 * 3_600_000;

/** @param {string} raw */
function cleanName(raw) {
  const name = raw
    .slice(raw.lastIndexOf("/") + 1)
    .toLowerCase()
    .replace(/-\d{8}$/, "");
  return name.startsWith("claude") ? name.replaceAll(".", "-") : name;
}

/** @param {string} raw */
const priceKey = (raw) => cleanName(raw).replaceAll(".", "-");

/** @param {ModelsDev} prices @param {string} provider @returns {Map<string, Cost>} */
function priceIndex(prices, provider) {
  const index = new Map();
  for (const [id, { cost }] of Object.entries(prices[provider]?.models ?? {}))
    if (cost && !index.has(priceKey(id))) index.set(priceKey(id), cost);
  return index;
}

/** @param {Cost} cost @param {number} input @returns {Rates} */
function ratesFor(cost, input) {
  const tiers = (cost.tiers ?? [])
    .filter((t) => t.tier.type === "context" && t.tier.size < input)
    .sort((a, b) => b.tier.size - a.tier.size);
  return tiers[0] ?? cost;
}

/**
 * Uncached input. Input normally includes all cache tokens, but some providers record the writes,
 * or both reads and writes, on top of it.
 * @param {number} input @param {number} read @param {number} write
 */
function freshInput(input, read, write) {
  if (read + write <= input) return input - read - write;
  return read <= input ? input - read : input;
}

/** @param {Cost} cost @param {{ fresh: number, output: number, read: number, write: number }} n */
function callCost(cost, { fresh, output, read, write }) {
  const rates = ratesFor(cost, fresh + read + write);
  return (
    (fresh * rates.input +
      output * rates.output +
      read * (rates.cache_read ?? rates.input) +
      write * (rates.cache_write ?? rates.input)) /
    1e6
  );
}

/**
 * @param {Iterable<Row>} rows
 * @param {ModelsDev} prices
 * @param {Date} now
 * @returns {Payload}
 */
export function summarize(rows, prices, now) {
  const fallback = priceIndex(prices, "openrouter");
  const indexes = new Map(MAKERS.map(([, , id]) => [id, priceIndex(prices, id)]));
  /** @type {Map<string, [string, number, number]>} */
  const days = new Map();
  /** @type {Map<string, ModelTotal>} */
  const models = new Map();
  /** @type {Map<string, { total: ModelTotal, price: Cost | undefined }>} */
  const known = new Map();

  /** @param {string} raw */
  const lookup = (raw) => {
    const name = cleanName(raw);
    const maker = MAKERS.find(([prefix]) => name.startsWith(prefix));
    // Anything unrecognised may be a private alias, so its name never leaves this machine.
    const model = maker ? name : "other";
    const key = priceKey(name);
    const price = maker && (indexes.get(maker[2])?.get(key) ?? fallback.get(key));
    const total = models.get(model) ?? {
      maker: maker ? maker[1] : "other",
      model,
      tokens: 0,
      cost: price ? 0 : null,
      calls: 0,
    };
    models.set(model, total);
    return { total, price };
  };

  for (const row of rows) {
    const entry = known.get(row.model) ?? lookup(row.model);
    known.set(row.model, entry);
    const { total, price } = entry;
    const output = row.tokens_output ?? 0;
    const read = row.tokens_cache_read ?? 0;
    const write = row.tokens_cache_creation ?? 0;
    const n = { fresh: freshInput(row.tokens_input ?? 0, read, write), output, read, write };
    const tokens = n.fresh + output + read + write;
    const cost = price ? callCost(price, n) : 0;
    total.tokens += tokens;
    total.calls += 1;
    if (price) total.cost = (total.cost ?? 0) + cost;

    const date = new Date(Date.parse(row.timestamp) + WIB_MS).toISOString().slice(0, 10);
    const day = days.get(date) ?? [date, 0, 0];
    day[1] += tokens;
    day[2] += cost;
    days.set(date, day);
  }

  const sorted = [...days.values()].sort((a, b) => a[0].localeCompare(b[0]));
  return {
    v: 1,
    updatedAt: now.toISOString(),
    since: sorted[0]?.[0] ?? "",
    days: sorted,
    models: [...models.values()].sort((a, b) => b.tokens - a.tokens),
  };
}
