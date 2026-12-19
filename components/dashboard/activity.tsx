"use client";

import { Tabs } from "radix-ui";
import { TabList, TabTrigger } from "@/components/ui/tabs";
import { EmptyState, Badge } from "@/components/ui/primitives";
import type { GH } from "@/lib/data/github";

const tabs = [
  { id: "commits", label: "Commits" },
  { id: "prs", label: "Pull requests" },
  { id: "issues", label: "Issues" },
] as const;

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

export function ActivityTabs({ activity }: { activity: GH["activity"] }) {
  return (
    <Tabs.Root defaultValue="commits">
      <TabList label="Recent GitHub activity">
        {tabs.map((t) => (
          <TabTrigger key={t.id} value={t.id}>
            {t.label}
          </TabTrigger>
        ))}
      </TabList>
      {tabs.map((t) => (
        <Tabs.Content key={t.id} value={t.id} tabIndex={-1} className="pt-2 outline-none">
          {activity[t.id].length === 0 ? (
            <EmptyState>No public {t.label.toLowerCase()} yet.</EmptyState>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {activity[t.id].map((e) => (
                <li key={e.url} className="flex items-center gap-3 py-2">
                  {e.state && (
                    <Badge tone={e.state === "merged" ? "ok" : "neutral"}>{e.state}</Badge>
                  )}
                  <a
                    href={e.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-w-0 flex-1 truncate hover:underline"
                  >
                    {e.text}
                  </a>
                  <span className="hidden font-mono text-xs text-faint sm:inline">{e.repo}</span>
                  <span className="font-mono text-xs text-faint">{day(e.date)}</span>
                </li>
              ))}
            </ul>
          )}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
