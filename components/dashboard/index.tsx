import { WakatimeCard } from "./wakatime";
import { EthereumCard } from "./ethereum";
import { AnalyticsCard } from "./analytics";
import { GithubCard } from "./github";
import { StatusCard } from "./status";
import { SpotifyCard } from "./spotify";
import { IpCard } from "./ip";
import { SetupCard } from "./setup";

// Add a widget: write lib/data/<x>.ts + components/dashboard/<x>.tsx, then list it here.
const widgets = [
  IpCard,
  WakatimeCard,
  SpotifyCard,
  GithubCard,
  AnalyticsCard,
  StatusCard,
  SetupCard,
  EthereumCard,
];

// No Suspense here: every widget is cached and prerendered, and a boundary would make React stream
// the large cards in after a short skeleton, which shifts the page.
export function Dashboard() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
      {widgets.map((W, i) => (
        <W key={i} />
      ))}
    </div>
  );
}
