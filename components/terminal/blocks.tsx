import { useI18n } from "@/components/i18n-provider";
import { content } from "@/lib/i18n/content";
import { fill, localDate } from "@/lib/i18n/format";
import { profile, skills } from "@/lib/profile";

// Loaded with the panel, so both languages of this prose stay out of the page bundle.
function useContent() {
  const { lang, t } = useI18n();
  return { lang, t: t.terminal, ...content(lang) };
}

// Palette copied from brainless.swerdlow.dev (Claude Code suite).
export const C = {
  fg: "#c0caf5",
  dim: "#949494",
  sub: "#8b8fa3",
  faint: "#565f89",
  arg: "#7dcfff",
  ok: "#4ea96f",
  bad: "#f7768e",
  accent: "#cd694a",
};

export const Tool = ({
  name,
  arg,
  note,
  children,
  bad,
}: {
  name: string;
  arg: string;
  note: string;
  children?: React.ReactNode;
  bad?: boolean;
}) => (
  <div className="min-w-0">
    <div className="flex items-baseline gap-2">
      <span aria-hidden style={{ color: bad ? C.bad : C.ok }}>
        ⏺
      </span>
      <span className="min-w-0 break-words">
        {name}
        <span style={{ color: C.faint }}>(</span>
        <span style={{ color: C.arg }}>{arg}</span>
        <span style={{ color: C.faint }}>)</span>
      </span>
    </div>
    <div className="flex items-baseline gap-2" style={{ color: C.sub }}>
      <span aria-hidden className="invisible">
        ⏺
      </span>
      <span aria-hidden style={{ color: C.faint }}>
        ⎿
      </span>
      <span className="min-w-0 break-words">{note}</span>
    </div>
    {children && <div className="mt-2 space-y-2 pl-[3ch]">{children}</div>}
  </div>
);

const Row = ({ k, children }: { k: string; children: React.ReactNode }) => (
  <div className="flex gap-3">
    <span className="w-[12ch] shrink-0" style={{ color: C.dim }}>
      {k}
    </span>
    <span className="min-w-0 break-words">{children}</span>
  </div>
);
const Link = ({ href }: { href: string }) => (
  <a href={href} target="_blank" rel="noreferrer" className="underline" style={{ color: C.arg }}>
    {href}
  </a>
);

export function About() {
  const { story } = useContent();
  return (
    <Tool name="Read" arg="about" note={`${profile.name} · ${profile.role}`}>
      {story.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </Tool>
  );
}

export function Projects() {
  const { projects, t } = useContent();
  return (
    <Tool name="Read" arg="projects" note={fill(t.readProjects, { n: projects.length })}>
      {projects.map((p) => (
        <div key={p.name}>
          <span className="font-semibold">{p.name}</span>{" "}
          <span style={{ color: C.dim }}>[{p.category.join(", ")}]</span>
          <div style={{ color: C.sub }}>{p.description}</div>
        </div>
      ))}
    </Tool>
  );
}

export function Experience() {
  const { experience, education, lang, t } = useContent();
  return (
    <Tool
      name="Read"
      arg="experience"
      note={fill(t.readExperience, { roles: experience.length, schools: education.length })}
    >
      {experience.map((e) => (
        <div key={e.company + e.duration}>
          <span className="font-semibold">{e.position}</span>{" "}
          <span style={{ color: C.dim }}>
            @ {e.company} · {localDate(e.duration, lang)}
          </span>
          <div style={{ color: C.sub }}>{e.description}</div>
        </div>
      ))}
      <div className="pt-1 font-semibold" style={{ color: C.accent }}>
        {t.education}
      </div>
      {education.map((e) => (
        <div key={e.school}>
          {e.school}{" "}
          <span style={{ color: C.dim }}>
            · {e.degree} · {localDate(e.duration, lang)}
          </span>
        </div>
      ))}
    </Tool>
  );
}

export function Skills() {
  const { t } = useContent();
  return (
    <Tool name="Read" arg="skills" note={fill(t.readSkills, { n: Object.keys(skills).length })}>
      {Object.entries(skills).map(([g, items]) => (
        <Row key={g} k={g.toLowerCase()}>
          {items.map((s) => s.name).join(", ")}
        </Row>
      ))}
    </Tool>
  );
}

export const Creators = () => (
  <Tool name="Read" arg="creators" note="YouTube · TikTok · Instagram">
    {profile.socials
      .filter((s) => ["YouTube", "TikTok", "Instagram"].includes(s.label))
      .map((s) => (
        <Row key={s.label} k={s.label.toLowerCase()}>
          <Link href={s.href} />
        </Row>
      ))}
  </Tool>
);

export function Contact() {
  const { t } = useContent();
  return (
    <Tool name="Read" arg="contact" note={profile.email || t.useForm}>
      {profile.socials.map((s) => (
        <Row key={s.label} k={s.label.toLowerCase()}>
          <Link href={s.href} />
        </Row>
      ))}
    </Tool>
  );
}
