import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { btnSecondary } from "@/components/ui/primitives";
import { ResumePreview } from "@/components/resume-preview";
import { getResumeEmbed } from "@/lib/data/resume";
import { profile, resumes, type ResumeVersion } from "@/lib/profile";

export async function Resume({ version }: Readonly<{ version: ResumeVersion }>) {
  const { label, source } = resumes[version];
  const embed = await getResumeEmbed(source);
  return (
    // Fills the screen below the sticky nav (3.5rem / 4rem plus its 1px border).
    <section
      aria-labelledby="resume-title"
      className="flex h-[calc(100svh-3.5rem-1px)] min-h-[32rem] flex-col md:h-[calc(100svh-4rem-1px)]"
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-6 py-3">
        <h1 id="resume-title" className="h2 text-2xl">
          Resume
        </h1>
        <nav aria-label="Resume version" className="flex border-b border-line">
          {Object.entries(resumes).map(([key, r]) => (
            <Link
              key={key}
              href={r.href}
              aria-current={key === version ? "page" : undefined}
              className="-mb-px flex min-h-11 items-center border-b-2 border-transparent px-4 text-sm font-medium text-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 aria-[current=page]:border-violet aria-[current=page]:text-fg"
            >
              {r.label}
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
          Open in new tab
        </a>
      </div>
      {embed ? (
        <ResumePreview key={embed} src={embed} title={`Resume of ${profile.name}, ${label}`} />
      ) : (
        <p role="status" className="mx-6 border border-dashed border-line p-6 text-sm text-muted">
          The preview could not load. Use the “Open in new tab” button above to read the resume.
        </p>
      )}
    </section>
  );
}
