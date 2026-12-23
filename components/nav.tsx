"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { Menu, X, User, Clapperboard, LayoutDashboard, FolderGit2, Mail } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/i18n-provider";
import { LangSwitcher } from "@/components/lang-switcher";
import { langPath, stripLang } from "@/lib/i18n/config";
import { profile } from "@/lib/profile";
import { Container } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

const routes = [
  { href: "/about", icon: User, key: "about" },
  { href: "/creators", icon: Clapperboard, key: "creators" },
  { href: "/", icon: LayoutDashboard, key: "dashboard" },
  { href: "/projects", icon: FolderGit2, key: "projects" },
  { href: "/contact", icon: Mail, key: "contact" },
] as const;

export function Nav() {
  const { lang, t } = useI18n();
  const path = stripLang(usePathname());
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  const isActive = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  return (
    <header className="sticky top-0 z-40 bg-bg/80 backdrop-blur-md">
      <Container className="relative flex flex-wrap items-center justify-between gap-x-6 border-b border-line md:flex-nowrap">
        <Link
          href={langPath(lang, "/")}
          className="flex h-14 items-center gap-2 font-mono text-sm font-medium md:h-16"
          onClick={() => setOpen(false)}
        >
          <Image
            src="/icon.svg"
            alt=""
            width={24}
            height={24}
            className="size-6 brightness-0 invert"
            priority
          />
          {profile.handle}
        </Link>
        <nav aria-label={t.nav.primary} className="hidden md:ml-auto md:flex">
          {routes.map((r) => {
            const active = isActive(r.href);
            return (
              <Link
                key={r.href}
                href={langPath(lang, r.href)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex h-11 items-center px-3 text-sm font-medium whitespace-nowrap transition-colors md:h-16",
                  active ? "text-fg" : "text-muted hover:text-fg",
                )}
              >
                <span
                  className={cn(
                    "absolute inset-x-1 inset-y-2 -z-10 rounded-sm transition-colors",
                    active ? "bg-tint" : "group-hover:bg-tint",
                  )}
                  aria-hidden
                />
                {active && <span className="mr-2 size-1.5 bg-violet" aria-hidden />}
                {t.nav[r.key]}
                <span
                  className={cn(
                    "absolute inset-x-3 bottom-0 h-0.5 origin-left bg-violet transition-transform duration-200",
                    active
                      ? "scale-x-100"
                      : "scale-x-0 group-hover:scale-x-100 group-hover:bg-line",
                  )}
                  aria-hidden
                />
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-1">
          {/* Next keeps the old page for Back, so close the menu or it comes back open. */}
          <LangSwitcher onNavigate={() => setOpen(false)} />
          <button
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t.nav.close : t.nav.open}
            onClick={() => setOpen((o) => !o)}
            className="-mr-2 grid size-11 place-items-center rounded-sm hover:bg-tint md:hidden"
          >
            <AnimatePresence mode="wait" initial={false}>
              <m.span
                key={open ? "x" : "m"}
                initial={{ opacity: 0, rotate: -90, scale: 0.7 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: 90, scale: 0.7 }}
                transition={{ duration: 0.15 }}
              >
                {open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
              </m.span>
            </AnimatePresence>
          </button>
        </div>
        <AnimatePresence>
          {open && (
            <m.nav
              id="mobile-menu"
              aria-label={t.nav.mobile}
              className="absolute inset-x-0 top-full overflow-hidden border-b border-line bg-bg md:hidden"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <m.ul
                className="px-6 py-2"
                initial="hidden"
                animate="show"
                variants={{
                  hidden: {},
                  show: { transition: { staggerChildren: 0.05, delayChildren: 0.06 } },
                }}
              >
                {routes.map((r) => {
                  const active = isActive(r.href);
                  return (
                    <m.li
                      key={r.href}
                      variants={{ hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0 } }}
                      className="border-b border-line last:border-b-0"
                    >
                      <Link
                        href={langPath(lang, r.href)}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex h-12 items-center gap-3 text-base font-medium",
                          active ? "text-fg" : "text-muted active:text-fg",
                        )}
                      >
                        <r.icon
                          size={18}
                          className={active ? "text-violet" : "text-muted"}
                          aria-hidden
                        />
                        {t.nav[r.key]}
                      </Link>
                    </m.li>
                  );
                })}
              </m.ul>
            </m.nav>
          )}
        </AnimatePresence>
      </Container>
    </header>
  );
}
