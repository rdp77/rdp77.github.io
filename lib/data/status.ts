import { cacheLife } from "next/cache";

export type Health = "healthy" | "degraded" | "offline" | "unmonitored";
export type Service = {
  name: string;
  health: Health;
  ms: number | null;
  /** Set when one service has several providers, in the order they are tried. */
  providers?: (Service & { role: "Primary" | "Fallback" })[];
};

// Probed live (cached).
const targets = (): { name: string; url?: string }[] => [
  { name: "GitHub", url: "https://api.github.com/zen" },
  { name: "WakaTime", url: "https://wakatime.com/api/v1/" },
  { name: "Vercel Analytics", url: "https://api.vercel.com/" },
  { name: "Etherscan", url: "https://api.etherscan.io/v2/chainlist" },
  { name: "Spotify", url: "https://api.spotify.com/v1/" },
  { name: "YouTube", url: "https://www.googleapis.com/youtube/v3/" },
  { name: "Online Status", url: "https://api.lanyard.rest/v1/users/493350564785029142" },
  { name: "Web3Forms", url: "https://api.web3forms.com/" },
];

// Same order as the chat's providers in app/api/chat/route.ts.
// Names are generic on purpose: they show on the site and in chat answers about service status.
async function probeAi(): Promise<Service> {
  const [primary, fallback] = await Promise.all([
    probe({ name: "Provider 1", url: "https://ai.wreative.id/v1/models" }),
    probe({ name: "Provider 2", url: "https://api.groq.com/openai/v1/models" }),
  ]);
  const health =
    primary.health !== "offline"
      ? primary.health
      : fallback.health !== "offline"
        ? "degraded"
        : "offline";
  return {
    name: "AI Model",
    health,
    ms: null,
    providers: [
      { ...primary, role: "Primary" },
      { ...fallback, role: "Fallback" },
    ],
  };
}

async function probe(t: { name: string; url?: string }): Promise<Service> {
  if (!t.url) return { name: t.name, health: "unmonitored", ms: null };
  const start = performance.now();
  try {
    const res = await fetch(t.url, {
      method: "GET",
      signal: AbortSignal.timeout(5000),
      redirect: "follow",
    });
    const ms = Math.round(performance.now() - start);
    // 401/403 still means the service answered.
    const up = res.status < 500;
    return { name: t.name, health: !up ? "offline" : ms > 1500 ? "degraded" : "healthy", ms };
  } catch {
    return { name: t.name, health: "offline", ms: null };
  }
}

export async function getStatus(): Promise<Service[]> {
  "use cache";
  cacheLife("minutes");
  return Promise.all([probeAi(), ...targets().map(probe)]);
}
