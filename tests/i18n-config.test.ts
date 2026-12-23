import { describe, expect, it } from "vitest";
import {
  isLang,
  langPath,
  langRedirects,
  langRewrites,
  PUBLIC_PATH,
  pathLang,
  switchPath,
  stripLang,
} from "@/lib/i18n/config";
import { fill } from "@/lib/i18n/format";

describe("locale paths", () => {
  it.each([
    ["/", "/"],
    ["/en", "/"],
    ["/id", "/"],
    ["/en/about", "/about"],
    ["/id/resume/ats", "/resume/ats"],
    ["/ideas", "/ideas"],
    ["/identity", "/identity"],
  ])("stripLang %s", (a, b) => expect(stripLang(a)).toBe(b));

  it.each([
    ["en", "/", "/"],
    ["id", "/", "/id"],
    ["en", "/about", "/about"],
    ["id", "/about", "/id/about"],
  ] as const)("langPath %s %s", (l, p, out) => expect(langPath(l, p)).toBe(out));

  it("reads the language from a path", () => {
    expect(pathLang("/id/about")).toBe("id");
    expect(pathLang("/id")).toBe("id");
    expect(pathLang("/ideas")).toBe("en");
  });

  it("switches language on the same page, or home from a 404", () => {
    expect(switchPath("id", "/about")).toBe("/id/about");
    expect(switchPath("en", "/id/about")).toBe("/about");
    expect(switchPath("id", "/_not-found")).toBe("/id");
    expect(switchPath("en", "/_not-found")).toBe("/");
  });

  it("accepts only supported languages", () => {
    expect(isLang("id")).toBe(true);
    expect(isLang("fr")).toBe(false);
    expect(isLang(undefined)).toBe(false);
  });

  it("only rewrites public pages", () => {
    const re = new RegExp(`^/${PUBLIC_PATH}$`);
    for (const p of ["/about", "/resume/ats", "/ideas", "/nope"]) expect(re.test(p), p).toBe(true);
    for (const p of [
      "/id",
      "/id/about",
      "/en/about",
      "/api/ideas/1/vote",
      "/monitoring",
      "/_next/x",
    ])
      expect(re.test(p), p).toBe(false);
  });

  it("serves English without a prefix and redirects /en away", () => {
    expect(langRewrites[0]).toEqual({ source: "/", destination: "/en" });
    expect(langRewrites[1].destination).toBe("/en/:path");
    expect(langRedirects).toEqual([
      { source: "/en", destination: "/", permanent: true },
      { source: "/en/:path+", destination: "/:path+", permanent: true },
    ]);
  });
});

it("fill replaces known variables only", () => {
  expect(fill("{n} dari {total}", { n: 1, total: 3 })).toBe("1 dari 3");
  expect(fill("{x}", {})).toBe("{x}");
});
