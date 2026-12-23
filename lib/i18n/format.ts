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

/** WakaTime sends durations as English text, like "3 hrs 12 mins". */
export const localDuration = (text: string, lang: Lang) =>
  lang === "en"
    ? text
    : text.replace(/(\d[\d,]*) (hr|min|sec)s?\b/g, (_, n: string, unit: string) => {
        const word = { hr: "jam", min: "menit", sec: "detik" }[unit];
        return `${n.replaceAll(",", ".")} ${word}`;
      });

// Short labels that arrive as data. Anything not listed is shown as it came.
const terms = new Map([
  ["Mon", "Sen"],
  ["Tue", "Sel"],
  ["Wed", "Rab"],
  ["Thu", "Kam"],
  ["Fri", "Jum"],
  ["Sat", "Sab"],
  ["Sun", "Min"],
  ["Coding", "Ngoding"],
  ["AI Coding", "Ngoding AI"],
  ["Code Reviewing", "Code review"],
  ["Writing Docs", "Menulis dokumentasi"],
  ["Writing Tests", "Menulis tes"],
  ["Learning", "Belajar"],
  ["Researching", "Riset"],
  ["Meeting", "Rapat"],
  ["Communicating", "Komunikasi"],
  ["Designing", "Desain"],
  ["Planning", "Perencanaan"],
  ["Other", "Lainnya"],
  ["Sample data", "Data contoh"],
  ["(direct)", "(langsung)"],
  ["merged", "digabung"],
  ["open", "terbuka"],
  ["closed", "ditutup"],
  ["Contract call", "Panggilan kontrak"],
  ["mobile", "ponsel"],
  ["AI Model", "Model AI"],
  ["Online Status", "Status Online"],
  ["Provider 1", "Penyedia 1"],
  ["Provider 2", "Penyedia 2"],
]);
export const localTerm = (text: string, lang: Lang) =>
  lang === "en" ? text : (terms.get(text) ?? text);

/** Heatmap labels, like "3 contributions · 2026-12-01". */
export const localCount = (label: string, lang: Lang) =>
  lang === "en"
    ? label
    : label
        .replace(/\bcontributions?\b/, "kontribusi")
        .replace(/\btxs?\b/, "transaksi")
        .replace("Sample", "Contoh");

/** Plain decimals that arrive as text, like "0.0512 ETH". */
export const localDecimal = (text: string, lang: Lang) =>
  lang === "en" ? text : text.replace(/(\d)\.(\d)/g, "$1,$2");
