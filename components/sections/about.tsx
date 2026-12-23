import { skills, achievements, profile } from "@/lib/profile";
import { langPath } from "@/lib/i18n/config";
import { content } from "@/lib/i18n/content";
import { fill, localDate } from "@/lib/i18n/format";
import { getDict, getLang } from "@/lib/i18n/server";
import { Section, TechIcon, btnPrimary } from "@/components/ui/primitives";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/motion";
import Link from "next/link";
import { Eye } from "lucide-react";
import { AsciiAvatar } from "@/components/ascii-avatar";

const toc = ["story", "skills", "experience", "education", "achievements"] as const;

function Timeline({
  items,
}: {
  items: { title: string; sub: string; when: string; body?: string }[];
}) {
  return (
    <ol className="border-l border-line">
      {items.map((it) => (
        <li key={it.title + it.when} className="relative pb-8 pl-6 last:pb-0">
          <span className="absolute top-1.5 -left-[5px] size-2.5 bg-violet" aria-hidden />
          <p className="font-mono text-xs text-faint">{it.when}</p>
          <h3 className="mt-1 font-medium">{it.title}</h3>
          <p className="text-sm text-muted">{it.sub}</p>
          {it.body && <p className="mt-2 text-sm text-muted">{it.body}</p>}
        </li>
      ))}
    </ol>
  );
}

export async function About() {
  const [lang, dict] = await Promise.all([getLang(), getDict()]);
  const t = dict.about;
  const { story, experience, education } = content(lang);
  const groups = ["Award", "Certification"] as const;
  return (
    <Section h1 id="about" title={t.title}>
      <div className="grid gap-12 lg:grid-cols-[220px_1fr]">
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <nav aria-label={t.tocAria}>
            <p className="mb-3 font-mono text-xs text-faint">{t.toc}</p>
            <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm lg:block lg:space-y-2">
              {toc.map((id) => (
                <li key={id}>
                  <a className="text-muted hover:text-fg" href={`#${id}`}>
                    {t[id]}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <Link href={langPath(lang, "/resume")} className={`${btnPrimary} mt-6 text-sm`}>
            <Eye size={16} aria-hidden />
            {t.resume}
          </Link>
        </aside>

        <div className="min-w-0 space-y-16">
          <Reveal>
            <section id="story" aria-labelledby="story-h">
              <h2 id="story-h" className="h2 text-2xl">
                {t.story}
              </h2>
              <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-start">
                <AsciiAvatar
                  alt={fill(t.photo, { name: profile.name })}
                  className="size-40 sm:size-48"
                />
                <div className="max-w-2xl space-y-4 text-muted">
                  {story.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
              </div>
            </section>
          </Reveal>

          <section id="skills" aria-labelledby="skills-h">
            <h2 id="skills-h" className="h2 text-2xl">
              {t.skills}
            </h2>
            <Stagger className="mt-6 grid gap-5 sm:grid-cols-2">
              {Object.entries(skills).map(([cat, list]) => (
                <StaggerItem key={cat}>
                  <div className="border border-line p-5">
                    <p className="mb-3 font-mono text-xs text-faint">{cat}</p>
                    <ul className="flex flex-wrap gap-x-4 gap-y-2">
                      {list.map((s) => (
                        <li key={s.name} className="flex items-center gap-2 text-sm">
                          <TechIcon icon={s.icon} size={16} label="" />
                          {s.name}
                        </li>
                      ))}
                    </ul>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          </section>

          <Reveal>
            <section id="experience" aria-labelledby="exp-h">
              <h2 id="exp-h" className="h2 mb-6 text-2xl">
                {t.experience}
              </h2>
              <Timeline
                items={experience.map((e) => ({
                  title: e.position,
                  sub: e.company,
                  when: localDate(e.duration, lang),
                  body: e.description,
                }))}
              />
            </section>
          </Reveal>

          <Reveal>
            <section id="education" aria-labelledby="edu-h">
              <h2 id="edu-h" className="h2 mb-6 text-2xl">
                {t.education}
              </h2>
              <Timeline
                items={education.map((e) => ({
                  title: t.degrees[e.degree as keyof typeof t.degrees] ?? e.degree,
                  sub: e.school,
                  when: localDate(e.duration, lang),
                  body: e.description,
                }))}
              />
            </section>
          </Reveal>

          <Reveal>
            <section id="achievements" aria-labelledby="ach-h">
              <h2 id="ach-h" className="h2 mb-6 text-2xl">
                {t.achievements}
              </h2>
              {groups.map((g) => (
                <div key={g} className="mb-6">
                  <h3 className="font-mono text-sm text-violet">
                    {g === "Award" ? t.awards : t.certifications}
                  </h3>
                  <ul className="mt-2 divide-y divide-line border-y border-line">
                    {achievements
                      .filter((a) => a.type === g)
                      .map((a, i) => (
                        <li key={a.name + i} className="py-3">
                          <p className="font-medium">{a.name}</p>
                          <p className="text-sm text-muted">
                            {a.issuer}
                            {a.date && <> · {localDate(a.date, lang)}</>}
                            {a.credential && (
                              <>
                                {" "}
                                · <span className="font-mono text-xs">{a.credential}</span>
                              </>
                            )}
                          </p>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </section>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}
