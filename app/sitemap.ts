import type { MetadataRoute } from "next";
import { langs } from "@/lib/i18n/config";
import { absUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    "/",
    "/projects",
    "/creators",
    "/about",
    "/resume",
    "/resume/ats",
    "/contact",
    "/privacy",
    "/terms",
  ].flatMap((p) =>
    langs.map((lang) => ({
      url: absUrl(lang, p),
      lastModified,
      changeFrequency: p === "/" ? ("daily" as const) : ("monthly" as const),
      priority: p === "/" ? 1 : 0.7,
      alternates: {
        languages: { en: absUrl("en", p), id: absUrl("id", p), "x-default": absUrl("en", p) },
      },
    })),
  );
}
