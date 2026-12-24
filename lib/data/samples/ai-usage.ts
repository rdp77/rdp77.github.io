import type { Profile } from "../ai-usage";
import { MS_PER_DAY } from "@/lib/constants";

const DAYS = 150;

/** Made-up totals for when Tokscale cannot be read. Dates follow `now` so the heatmap is never empty. */
export function sampleProfile(now: Date): Profile {
  let s = 7;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const contributions = Array.from({ length: DAYS }, (_, i) => {
    const tokens = rnd() < 0.3 ? 0 : Math.round(rnd() * 20_000_000);
    const date = new Date(now.getTime() - (DAYS - 1 - i) * MS_PER_DAY).toISOString().slice(0, 10);
    const clients = [
      { client: "claude", tokens: { input: tokens * 0.8 } },
      { client: "codex", tokens: { input: tokens * 0.2 } },
    ];
    return { date, totals: { tokens, cost: tokens / 1_500_000 }, clients };
  });
  return {
    updatedAt: now.toISOString(),
    contributions,
    modelUsage: [
      { model: "claude-opus-5-6", tokens: 620_000_000, cost: 540 },
      { model: "claude-haiku-5-5", tokens: 210_000_000, cost: 26 },
      { model: "gemma4:31b", tokens: 90_000_000, cost: 0 },
      { model: "other", tokens: 40_000_000, cost: 0 },
    ],
  };
}
