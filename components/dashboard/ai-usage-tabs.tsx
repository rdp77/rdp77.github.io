"use client";

import { Tabs } from "radix-ui";
import { TabList, TabTrigger } from "@/components/ui/tabs";

/** Tabs whose panels are rendered on the server; the first one starts open. */
export function UsageTabs({
  label,
  tabs,
}: Readonly<{ label: string; tabs: { id: string; name: string; panel: React.ReactNode }[] }>) {
  return (
    <Tabs.Root defaultValue={tabs[0]?.id}>
      <TabList label={label}>
        {tabs.map((t) => (
          <TabTrigger key={t.id} value={t.id}>
            {t.name}
          </TabTrigger>
        ))}
      </TabList>
      {tabs.map((t) => (
        <Tabs.Content key={t.id} value={t.id} tabIndex={-1} className="pt-5 outline-none">
          {t.panel}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
