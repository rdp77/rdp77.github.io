import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { isLang, type Lang } from "./config";
import { dicts } from "./dict";

/** Language of the current page. Server Components and server helpers only. */
export async function getLang(): Promise<Lang> {
  const value = await lang();
  if (!isLang(value)) notFound();
  return value;
}

export const getDict = async () => dicts[await getLang()];
