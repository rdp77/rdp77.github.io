import type { Lang } from "./config";

export const intl: Record<Lang, "en-US" | "id-ID"> = { en: "en-US", id: "id-ID" };

/** Fills {name} placeholders; unknown ones stay visible. */
export const fill = (text: string, vars: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (all, key) => String(vars[key] ?? all));
