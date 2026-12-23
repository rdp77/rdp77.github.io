import type { Lang } from "./config";

export const intl: Record<Lang, "en-US" | "id-ID"> = { en: "en-US", id: "id-ID" };

/** Fills {name} placeholders; unknown ones stay visible. */
export const fill = (text: string, vars: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (all, key) => String(vars[key] ?? all));

const dateWords: Record<string, string> = {
  May: "Mei",
  Aug: "Agu",
  Oct: "Okt",
  Dec: "Des",
  Present: "Sekarang",
};

/** For dates already written in English, like "Oct 2017" or "2022 – Present". */
export const localDate = (text: string, lang: Lang) =>
  lang === "en"
    ? text
    : text.replace(/\b(?:May|Aug|Oct|Dec|Present)\b/g, (word) => dateWords[word] ?? word);
