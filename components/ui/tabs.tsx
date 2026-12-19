import { Tabs } from "radix-ui";

// Shared underline tabs (Creators platforms, GitHub activity, ideas review). Radix handles the
// roles and arrow-key navigation; this only fixes the look in one place.
export function TabList({
  label,
  children,
}: Readonly<{ label: string; children: React.ReactNode }>) {
  return (
    <Tabs.List
      aria-label={label}
      className="flex [scrollbar-width:none] overflow-x-auto overflow-y-hidden border-b border-line [&::-webkit-scrollbar]:hidden"
    >
      {children}
    </Tabs.List>
  );
}

export function TabTrigger({
  value,
  count,
  children,
}: Readonly<{ value: string; count?: number; children: React.ReactNode }>) {
  return (
    <Tabs.Trigger
      value={value}
      className="-mb-px border-b-2 border-transparent px-4 py-2.5 text-sm font-medium whitespace-nowrap text-muted outline-none hover:text-fg focus-visible:bg-tint data-[state=active]:border-violet data-[state=active]:text-fg"
    >
      {children}
      {count != null && <span className="ml-1.5 font-mono opacity-70">{count}</span>}
    </Tabs.Trigger>
  );
}
