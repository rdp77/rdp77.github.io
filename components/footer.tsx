import Link from "next/link";
import { Heart, Coffee, Wallet } from "lucide-react";
import { type Lang, langPath } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { profile } from "@/lib/profile";
import { Container } from "@/components/ui/primitives";
import { Reveal } from "@/components/ui/motion";
import { EmailLink } from "@/components/email-link";
import { SocialIcon } from "@/components/social-icon";

// Shown on the Creators page instead.
const creatorPlatforms = ["Instagram", "TikTok", "YouTube"];
const col =
  "group inline-flex items-center gap-2.5 text-sm text-muted transition-colors hover:text-fg";
const ico =
  "shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:text-violet motion-reduce:transition-none";
const donateIcon: Record<string, React.ReactNode> = {
  "GitHub Sponsors": <Heart size={16} />,
  "Buy Me a Coffee": <Coffee size={16} />,
  Yapp: <Wallet size={16} />,
};

export function Footer({ lang, t }: Readonly<{ lang: Lang; t: Dict["footer"] }>) {
  return (
    <footer className="border-t border-line">
      <Container className="grid gap-10 py-16 md:grid-cols-[2fr_1fr_1fr]">
        <Reveal className="min-w-0">
          <h2 className="mb-3 font-mono text-xs text-faint">{t.contact}</h2>
          <EmailLink />
        </Reveal>
        <Reveal delay={0.08}>
          <h2 className="mb-3 font-mono text-xs text-faint">{t.social}</h2>
          <ul className="space-y-2">
            {profile.socials
              .filter((s) => !creatorPlatforms.includes(s.label))
              .map((s) => (
                <li key={s.label}>
                  <a className={col} href={s.href} target="_blank" rel="noopener noreferrer">
                    <span className={ico}>
                      <SocialIcon label={s.label} size={16} />
                    </span>
                    {s.label}
                  </a>
                </li>
              ))}
          </ul>
        </Reveal>
        <Reveal delay={0.16}>
          <h2 className="mb-3 font-mono text-xs text-faint">{t.donate}</h2>
          <ul className="space-y-2">
            {profile.donate.map((s) => (
              <li key={s.label}>
                <a className={col} href={s.href} target="_blank" rel="noopener noreferrer">
                  <span className={ico}>{donateIcon[s.label]}</span>
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </Reveal>
      </Container>
      <Container className="flex flex-wrap justify-between gap-2 border-t border-line py-6 text-xs text-faint">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>© {profile.name}</span>
          <Link
            href={langPath(lang, "/privacy")}
            className="py-2 underline-offset-4 hover:text-fg hover:underline"
          >
            {t.privacy}
          </Link>
          <Link
            href={langPath(lang, "/terms")}
            className="py-2 underline-offset-4 hover:text-fg hover:underline"
          >
            {t.terms}
          </Link>
        </div>
        <span>{t.credit}</span>
      </Container>
    </footer>
  );
}
