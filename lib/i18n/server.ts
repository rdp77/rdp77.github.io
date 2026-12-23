import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { isLang, type Lang } from "./config";
import { pageMeta } from "@/lib/seo";
import { siteHost } from "@/lib/profile";
import { type Dict, dicts } from "./dict";
import { fill } from "./format";

/** Language of the current page. Server Components and server helpers only. */
export async function getLang(): Promise<Lang> {
  const value = await lang();
  if (!isLang(value)) notFound();
  return value;
}

export const getDict = async () => dicts[await getLang()];

type SeoPage = {
  [K in keyof Dict["seo"]]: Dict["seo"][K] extends { description: string } ? K : never;
}[keyof Dict["seo"]];

/** Metadata of a public page, from its entry in the `seo` dictionary. */
export async function pageMetadata(page: SeoPage, path: string) {
  const [lang, dict] = await Promise.all([getLang(), getDict()]);
  const { title, description } = dict.seo[page];
  return pageMeta(lang, title, fill(description, { host: siteHost }), path);
}
