import Link from "next/link";
import { langPath } from "@/lib/i18n/config";
import { getDict, getLang } from "@/lib/i18n/server";

export default async function NotFound() {
  const [lang, dict] = await Promise.all([getLang(), getDict()]);
  const t = dict.notFound;
  return (
    <div className="mx-auto max-w-[1200px] px-6 py-32">
      <p className="font-mono text-sm text-faint">404</p>
      <h1 className="h2 mt-2 text-4xl">{t.title}</h1>
      <Link
        href={langPath(lang, "/")}
        className="mt-6 inline-block rounded-sm bg-inverse-bg px-5 py-2.5 text-sm font-medium text-inverse-fg"
      >
        {t.back}
      </Link>
    </div>
  );
}
