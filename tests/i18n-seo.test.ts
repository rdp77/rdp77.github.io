import { expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { siteUrl } from "@/lib/profile";
import { alternates, breadcrumb, pageMeta, projectsList, siteMetadata } from "@/lib/seo";

it("points each page at itself and its pair", () => {
  expect(alternates("id", "/about")).toEqual({
    canonical: "/id/about",
    languages: { en: "/about", id: "/id/about", "x-default": "/about" },
  });
  expect(alternates("en", "/")).toEqual({
    canonical: "/",
    languages: { en: "/", id: "/id", "x-default": "/" },
  });
});

it("localizes Open Graph", () => {
  expect(pageMeta("id", "Tentang", "d", "/about").openGraph).toMatchObject({
    locale: "id_ID",
    url: `${siteUrl}/id/about`,
  });
  expect(pageMeta("en", "About", "d", "/about").openGraph).toMatchObject({
    locale: "en_US",
    url: `${siteUrl}/about`,
  });
  expect(siteMetadata("id").description).toContain("dari Surabaya");
});

it("localizes structured data", () => {
  const items = breadcrumb("id", ["Tentang", "/about"]).itemListElement;
  expect(items.map((i) => [i.name, i.item])).toEqual([
    ["Beranda", `${siteUrl}/id`],
    ["Tentang", `${siteUrl}/id/about`],
  ]);
  expect(breadcrumb("en", ["About", "/about"]).itemListElement[0].item).toBe(siteUrl);
  expect(projectsList("id")).toMatchObject({
    inLanguage: "id",
    url: `${siteUrl}/id/projects`,
  });
});

it("lists both languages in the sitemap", () => {
  const entries = sitemap();
  const urls = entries.map((e) => new URL(e.url).pathname);
  expect(urls).toHaveLength(18);
  expect(urls).toContain("/id/resume/ats");
  expect(urls.some((u) => u.includes("review"))).toBe(false);
  expect(entries[0].alternates?.languages).toEqual({
    en: siteUrl,
    id: `${siteUrl}/id`,
    "x-default": siteUrl,
  });
});
