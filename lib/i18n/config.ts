// Locale routing. English has no prefix in public URLs; Indonesian lives under /id.
export const langs = ["en", "id"] as const;
export type Lang = (typeof langs)[number];
export const defaultLang: Lang = "en";

export const isLang = (v: string | undefined): v is Lang => langs.some((l) => l === v);

/** Path without its language prefix: "/id/about" and "/en/about" both give "/about". */
export const stripLang = (path: string) => path.replace(/^\/(?:en|id)(?=\/|$)/, "") || "/";

/** Public URL of a prefix-free path in the given language. */
export const langPath = (lang: Lang, path: string) => {
  if (lang === defaultLang) return path;
  return path === "/" ? `/${lang}` : `/${lang}${path}`;
};

export const pathLang = (path: string): Lang => {
  const first = path.split("/")[1];
  return isLang(first) ? first : defaultLang;
};

/** The current page in another language. The 404 page has no counterpart, so it goes home. */
export const switchPath = (lang: Lang, current: string) => {
  const path = stripLang(current);
  return langPath(lang, path === "/_not-found" ? "/" : path);
};

/** Everything except locale prefixes, API routes, the Sentry tunnel and Next internals. */
export const PUBLIC_PATH = "((?!(?:en|id|api|monitoring|_next)(?:/|$)).*)";

// Real files and routes (robots.txt, /icon.svg, ...) win over these: they run after the filesystem.
export const langRewrites = [
  { source: "/", destination: "/en" },
  { source: `/:path${PUBLIC_PATH}`, destination: "/en/:path" },
];
export const langRedirects = [
  { source: "/en", destination: "/", permanent: true },
  { source: "/en/:path+", destination: "/:path+", permanent: true },
];
