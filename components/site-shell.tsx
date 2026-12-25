import { Inter, JetBrains_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { Nav } from "@/components/nav";
import { ThemeShell } from "@/components/theme-shell";
import { Footer } from "@/components/footer";
import { Cursor } from "@/components/cursor";
import { SeasonEffect } from "@/components/season-effect";
import { TerminalProvider, TerminalFab, Terminal } from "@/components/terminal/terminal";
import { Motion } from "@/components/ui/motion";
import { JsonLd, siteGraph } from "@/lib/seo";
import { I18nProvider } from "@/components/i18n-provider";
import type { Lang } from "@/lib/i18n/config";
import { dicts } from "@/lib/i18n/dict";
import "@/app/globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});
const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

/** The whole document around a page. Shared by the locale layout and the global 404. */
export function SiteShell({ lang, children }: Readonly<{ lang: Lang; children: React.ReactNode }>) {
  const t = dicts[lang];
  return (
    <html
      lang={lang}
      suppressHydrationWarning
      className={`${inter.variable} ${mono.variable} antialiased`}
    >
      <body suppressHydrationWarning>
        <I18nProvider lang={lang} t={t.global}>
          <TerminalProvider>
            <JsonLd data={siteGraph(lang)} />
            <a
              href="#main"
              className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:bg-inverse-bg focus:px-4 focus:py-2 focus:text-inverse-fg"
            >
              {t.global.skip}
            </a>
            <Motion>
              <ThemeShell>
                <Nav />
                <main id="main" className="flex-1">
                  {children}
                </main>
                <Footer lang={lang} t={t.footer} />
              </ThemeShell>
            </Motion>
            <SeasonEffect />
            <Cursor />
            <Analytics />
            <TerminalFab />
            <Terminal />
          </TerminalProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
