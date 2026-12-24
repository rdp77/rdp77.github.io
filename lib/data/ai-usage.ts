import { cacheLife } from "next/cache";
import { HEATMAP_WEEKS, MS_PER_DAY } from "@/lib/constants";
import { profile as me } from "@/lib/profile";
import { reportError } from "@/lib/report";
import { getJson, type Widget } from "@/lib/utils";
import { sampleProfile } from "./samples/ai-usage";

/** The parts of a public Tokscale profile this card uses. */
export type Profile = {
  updatedAt: string;
  contributions: {
    date: string;
    totals: { tokens: number; cost: number };
    clients?: { client: string; tokens: Record<string, number> }[];
  }[];
  modelUsage: { model: string; tokens: number; cost: number }[];
};
// Level -1 marks a slot after today.
type Day = {
  date: string;
  tokens: number;
  cost: number;
  tokenLevel: number;
  costLevel: number;
};
export type Line = { name: string; tokens: number; cost: number | null };
export type AiUsage = {
  tokens: number;
  cost: number;
  since: string;
  updatedAt: string;
  weeks: Day[][];
  groups: (Line & { models: Line[] })[];
  rest: Line | null;
  activeDays: number;
  longestStreak: number;
  busiest: { date: string; tokens: number };
  apps: { name: string; percent: number }[];
};

const TOP_MODELS = 5;
const WIB_MS = 7 * 3_600_000;
// Model name prefix and public maker name.
const MAKERS = [
  ["claude", "Anthropic"],
  ["gpt", "OpenAI"],
  ["gemini", "Google"],
  ["gemma", "Google"],
  ["deepseek", "DeepSeek"],
  ["glm", "Z.ai"],
  ["minimax", "MiniMax"],
  ["mimo", "Xiaomi"],
  ["qwen", "Alibaba"],
  ["kimi", "Moonshot AI"],
  ["grok", "xAI"],
  ["hy3", "Tencent"],
  ["longcat", "Meituan"],
] as const;
// Tokscale client id and app name. Any other app is counted as "other".
const APPS: Record<string, string> = {
  claude: "Claude Code",
  codex: "Codex",
  copilot: "GitHub Copilot",
  cursor: "Cursor",
  gemini: "Gemini CLI",
  opencode: "OpenCode",
};

const add = (name: string, lines: Omit<Line, "name">[]): Line => ({
  name,
  tokens: lines.reduce((n, l) => n + l.tokens, 0),
  cost: lines.every((l) => l.cost === null) ? null : lines.reduce((n, l) => n + (l.cost ?? 0), 0),
});

// "cc/claude-haiku-4.5-20251001" -> "claude-haiku-4-5"
function cleanName(raw: string) {
  const name = raw
    .slice(raw.lastIndexOf("/") + 1)
    .toLowerCase()
    .replace(/-\d{8}$/, "");
  return name.startsWith("claude") ? name.replaceAll(".", "-") : name;
}

// 0 for no usage, then 1-4 by quartile of the days that have some.
function levels(values: number[]) {
  const used = values.filter((v) => v > 0);
  return (v: number) =>
    v > 0 ? Math.ceil((4 * used.filter((u) => u <= v).length) / used.length) : 0;
}

// Weeks × 7 days, Sunday first, ending today in WIB.
function buildWeeks(days: Profile["contributions"], now: Date): Day[][] {
  const today = Math.floor((now.getTime() + WIB_MS) / MS_PER_DAY);
  const start = today - ((today + 4) % 7) - HEATMAP_WEEKS * 7;
  const byDate = new Map(days.map((d) => [d.date, d.totals]));
  const tokenLevel = levels(days.map((d) => d.totals.tokens));
  const costLevel = levels(days.map((d) => d.totals.cost));
  return Array.from({ length: HEATMAP_WEEKS + 1 }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => {
      const n = start + w * 7 + i;
      const date = new Date(n * MS_PER_DAY).toISOString().slice(0, 10);
      if (n > today) return { date, tokens: 0, cost: 0, tokenLevel: -1, costLevel: -1 };
      const { tokens, cost } = byDate.get(date) ?? { tokens: 0, cost: 0 };
      return { date, tokens, cost, tokenLevel: tokenLevel(tokens), costLevel: costLevel(cost) };
    }),
  );
}

function buildActivity(days: Profile["contributions"]) {
  const active = days
    .filter((d) => d.totals.tokens > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  let streak = 0;
  let longestStreak = 0;
  let previous = Number.NaN;
  let busiest = { date: "", tokens: 0 };
  for (const { date, totals } of active) {
    const n = Date.parse(date) / MS_PER_DAY;
    streak = n === previous + 1 ? streak + 1 : 1;
    previous = n;
    longestStreak = Math.max(longestStreak, streak);
    if (totals.tokens > busiest.tokens) busiest = { date, tokens: totals.tokens };
  }
  return { since: active[0]?.date ?? "", activeDays: active.length, longestStreak, busiest };
}

function buildApps(days: Profile["contributions"]): AiUsage["apps"] {
  const totals = new Map<string, number>();
  for (const { client, tokens } of days.flatMap((d) => d.clients ?? [])) {
    const name = APPS[client] ?? "other";
    const sum = Object.values(tokens).reduce((a, b) => a + b, 0);
    totals.set(name, (totals.get(name) ?? 0) + sum);
  }
  const all = [...totals.values()].reduce((a, b) => a + b, 0);
  return [...totals]
    .filter(([, n]) => n > 0)
    .sort(([a, x], [b, y]) => Number(a === "other") - Number(b === "other") || y - x)
    .map(([name, n]) => ({ name, percent: (n / all) * 100 }));
}

export function buildUsage(p: Profile, now: Date): AiUsage {
  const byName = new Map<string, Line & { maker: string }>();
  const others: Line[] = [];
  for (const { model, tokens, cost } of p.modelUsage) {
    if (tokens <= 0) continue;
    const name = cleanName(model);
    const maker = MAKERS.find(([prefix]) => name.startsWith(prefix))?.[1];
    // Tokscale reports a model without a known price as costing 0.
    const line = { name, tokens, cost: cost > 0 ? cost : null };
    // Anything unrecognised may be a private alias, so its name is never shown.
    if (maker) byName.set(name, { maker, ...add(name, [line, byName.get(name) ?? []].flat()) });
    else others.push(line);
  }
  const named = [...byName.values()].sort((a, b) => b.tokens - a.tokens);
  const top = named.slice(0, TOP_MODELS);
  others.push(...named.slice(TOP_MODELS));
  const groups = [...new Set(top.map((m) => m.maker))].map((maker) => {
    const models = top
      .filter((m) => m.maker === maker)
      .map(({ name, tokens, cost }) => ({ name, tokens, cost }));
    return { ...add(maker, models), models };
  });
  const total = add("total", [...top, ...others]);
  return {
    tokens: total.tokens,
    cost: total.cost ?? 0,
    ...buildActivity(p.contributions),
    apps: buildApps(p.contributions),
    updatedAt: p.updatedAt,
    weeks: buildWeeks(p.contributions, now),
    groups: groups.sort((a, b) => b.tokens - a.tokens),
    rest: others.length ? add("other", others) : null,
  };
}

/** Totals that `tokscale submit` published from the laptop; public, so no key is needed. */
export async function getAiUsage(): Promise<Widget<AiUsage>> {
  "use cache";
  const now = new Date();
  try {
    const p = await getJson<Partial<Profile>>(`https://tokscale.ai/api/users/${me.github}`);
    if (!p.updatedAt || !p.contributions?.length || !p.modelUsage?.length)
      throw new Error("Tokscale profile is empty or has an unexpected format");
    const { updatedAt, contributions, modelUsage } = p;
    const data = buildUsage({ updatedAt, contributions, modelUsage }, now);
    // The laptop submits about once a day, so a few checks a day are enough.
    cacheLife({ stale: 300, revalidate: 6 * 3600, expire: 7 * 86_400 });
    return { data, sample: false };
  } catch (err) {
    reportError("ai-usage", err);
    // Sample data is only cached briefly, so real totals return once Tokscale recovers.
    cacheLife("minutes");
    return { data: buildUsage(sampleProfile(now), now), sample: true };
  }
}
