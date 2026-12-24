import { WakatimeCard } from "./wakatime";
import { EthereumCard } from "./ethereum";
import { AnalyticsCard } from "./analytics";
import { GithubCard } from "./github";
import { AiUsageCard } from "./ai-usage";
import { StatusCard } from "./status";
import { SpotifyCard } from "./spotify";
import { IpCard } from "./ip";
import { SetupCard } from "./setup";
import { getDict } from "@/lib/i18n/server";

// Add a widget: write lib/data/<x>.ts + components/dashboard/<x>.tsx, then render it here.
// Server widgets read their own text; client widgets get only theirs, to keep the payload small.
// No Suspense here: every widget is cached and prerendered, and a boundary would make React stream
// the large cards in after a short skeleton, which shifts the page.
export async function Dashboard() {
  const t = (await getDict()).home;
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
      <IpCard t={t.ip} />
      <WakatimeCard />
      <SpotifyCard t={t.spotify} />
      <GithubCard />
      <AiUsageCard />
      <AnalyticsCard />
      <StatusCard />
      <SetupCard />
      <EthereumCard />
    </div>
  );
}
