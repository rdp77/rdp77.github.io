"use client";

import { Tabs } from "radix-ui";
import { TabList, TabTrigger } from "@/components/ui/tabs";
import { EmptyState, Badge } from "@/components/ui/primitives";
import { useI18n } from "@/components/i18n-provider";
import type { GH } from "@/lib/data/github";
import type { Lang } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { intl, localTerm } from "@/lib/i18n/format";

const tabs = ["commits", "prs", "issues"] as const;
type Text = Pick<Dict["home"]["github"], "recent" | "none" | (typeof tabs)[number]>;

const day = (iso: string, lang: Lang) =>
  new Date(iso).toLocaleDateString(intl[lang], {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

export function ActivityTabs({ activity, t }: Readonly<{ activity: GH["activity"]; t: Text }>) {
  const { lang } = useI18n();
  return (
    <Tabs.Root defaultValue="commits">
      <TabList label={t.recent}>
        {tabs.map((id) => (
          <TabTrigger key={id} value={id}>
            {t[id]}
          </TabTrigger>
        ))}
      </TabList>
      {tabs.map((id) => (
        <Tabs.Content key={id} value={id} tabIndex={-1} className="pt-2 outline-none">
          {activity[id].length === 0 ? (
            <EmptyState>{t.none[id]}</EmptyState>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {activity[id].map((e) => (
                <li key={e.url} className="flex items-center gap-3 py-2">
                  {e.state && (
                    <Badge tone={e.state === "merged" ? "ok" : "neutral"}>
                      {localTerm(e.state, lang)}
                    </Badge>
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
                  <span className="font-mono text-xs text-faint">{day(e.date, lang)}</span>
                </li>
              ))}
            </ul>
          )}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
