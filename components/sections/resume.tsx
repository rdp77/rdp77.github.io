import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { btnSecondary } from "@/components/ui/primitives";
import { getResume } from "@/lib/data/resume";
import { langPath } from "@/lib/i18n/config";
import { fill } from "@/lib/i18n/format";
import { getDict, getLang } from "@/lib/i18n/server";
import { profile, resumes, type ResumeVersion } from "@/lib/profile";

export async function Resume({ version }: Readonly<{ version: ResumeVersion }>) {
  const [lang, dict] = await Promise.all([getLang(), getDict()]);
  const t = dict.resume;
  const { embed, source, fallback } = await getResume(version, lang);
  return (
    // Fills the screen below the sticky nav (3.5rem / 4rem plus its 1px border).
    <section
      aria-labelledby="resume-title"
      className="flex h-[calc(100svh-3.5rem-1px)] min-h-[32rem] flex-col md:h-[calc(100svh-4rem-1px)]"
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-6 py-3">
        <h1 id="resume-title" className="h2 text-2xl">
          {t.title}
        </h1>
        <nav aria-label={t.versions} className="flex border-b border-line">
          {(["designed", "ats"] as const).map((key) => (
            <Link
              key={key}
              href={langPath(lang, resumes[key].href)}
              aria-current={key === version ? "page" : undefined}
              className="-mb-px flex min-h-11 items-center border-b-2 border-transparent px-4 text-sm font-medium text-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 aria-[current=page]:border-violet aria-[current=page]:text-fg"
            >
              {t[key]}
            </Link>
          ))}
        </nav>
        <a
          href={source}
          target="_blank"
          rel="noopener noreferrer"
          className={`${btnSecondary} max-sm:w-full sm:ml-auto`}
        >
          <ExternalLink size={16} aria-hidden />
          {t.open}
        </a>
      </div>
      {fallback && embed && (
        <p role="status" className="px-6 pb-3 text-sm text-muted">
          {t.fallback}
        </p>
      )}
      {embed ? (
        <div className="relative min-h-0 flex-1 border-t border-line">
          <p className="absolute inset-x-0 top-1/2 px-6 text-center text-sm text-muted">
            {t.loading}
          </p>
          <iframe
            key={embed}
            src={embed}
            title={fill(t.frame, { name: profile.name, version: t[version] })}
            className="relative size-full"
            allowFullScreen
          />
        </div>
      ) : (
        <p role="status" className="mx-6 border border-dashed border-line p-6 text-sm text-muted">
          {t.failed}
        </p>
      )}
    </section>
  );
}
