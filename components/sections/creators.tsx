"use client";

import { ArrowDown, Lightbulb } from "lucide-react";
import { m } from "motion/react";
import { Tabs } from "radix-ui";
import { Instagram } from "@/components/creators/instagram";
import { Text } from "@/components/creators/shared";
import { TikTok } from "@/components/creators/tiktok";
import { YouTube } from "@/components/creators/youtube";
import { Ideas } from "@/components/sections/ideas";
import { btnSecondary, Section } from "@/components/ui/primitives";
import { TabList, TabTrigger } from "@/components/ui/tabs";
import type { Dict } from "@/lib/i18n/dict";

// Replace a tab's `content` with a real embed later; nothing else changes.
export function Creators({ t, v }: Readonly<{ t: Dict["creators"]; v: Dict["validation"] }>) {
  const tabs = [
    { id: "tiktok", label: "TikTok", content: <TikTok /> },
    { id: "youtube", label: "YouTube", content: <YouTube /> },
    { id: "instagram", label: "Instagram", content: <Instagram /> },
  ];
  return (
    <Text value={t}>
      <Section h1 id="creators" title={t.title}>
        <div className="-mt-6 mb-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-muted">{t.intro}</p>
          <a href="#ideas" className={`${btnSecondary} shrink-0 whitespace-nowrap`}>
            <Lightbulb className="size-4" aria-hidden />
            {t.suggest}
            <ArrowDown className="size-4" aria-hidden />
          </a>
        </div>
        <Tabs.Root defaultValue="tiktok">
          <TabList label={t.platforms}>
            {tabs.map((tab) => (
              <TabTrigger key={tab.id} value={tab.id}>
                {tab.label}
              </TabTrigger>
            ))}
          </TabList>
          {tabs.map((tab) => (
            <Tabs.Content key={tab.id} value={tab.id} tabIndex={-1} className="pt-6 outline-none">
              <m.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                {tab.content}
              </m.div>
            </Tabs.Content>
          ))}
        </Tabs.Root>
        <Ideas t={t.ideas} v={v} />
      </Section>
    </Text>
  );
}
