"use client";

import { createContext, type ReactNode, useContext } from "react";
import type { Lang } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";

type Value = { lang: Lang; t: Dict["global"] };
const Ctx = createContext<Value | null>(null);

// Only the text every page needs. Page-specific text goes through props.
export function I18nProvider({ lang, t, children }: Readonly<Value & { children: ReactNode }>) {
  return <Ctx.Provider value={{ lang, t }}>{children}</Ctx.Provider>;
}

export function useI18n(): Value {
  const value = useContext(Ctx);
  if (!value) throw new Error("useI18n needs I18nProvider");
  return value;
}
