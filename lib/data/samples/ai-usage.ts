import type { Payload } from "@/scripts/lib/ai-usage.mjs";
import { MS_PER_DAY } from "@/lib/constants";

const DAYS = 150;

/** Made-up totals for when KV has nothing. Dates follow `now` so the heatmap is never empty. */
export function samplePayload(now: Date): Payload {
  let s = 7;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const date = (ago: number) =>
    new Date(now.getTime() - ago * MS_PER_DAY).toISOString().slice(0, 10);
  const days = Array.from({ length: DAYS }, (_, i): Payload["days"][number] => {
    const tokens = rnd() < 0.3 ? 0 : Math.round(rnd() * 20_000_000);
    return [date(DAYS - 1 - i), tokens, tokens / 1_500_000];
  });
  return {
    v: 1,
    updatedAt: now.toISOString(),
    since: days[0][0],
    days,
    models: [
      {
        maker: "Anthropic",
        model: "claude-opus-5-6",
        tokens: 620_000_000,
        cost: 540,
        calls: 6200,
      },
      {
        maker: "Anthropic",
        model: "claude-haiku-5-5",
        tokens: 210_000_000,
        cost: 26,
        calls: 3100,
      },
      { maker: "Google", model: "gemma4:31b", tokens: 90_000_000, cost: null, calls: 1800 },
      { maker: "other", model: "other", tokens: 40_000_000, cost: null, calls: 900 },
    ],
  };
}
