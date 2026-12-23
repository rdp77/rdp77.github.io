import type { Viewport } from "next";
import { SiteShell } from "@/components/site-shell";
import { langs } from "@/lib/i18n/config";
import { getLang } from "@/lib/i18n/server";
import { siteMetadata } from "@/lib/seo";

export const generateMetadata = async () => siteMetadata(await getLang());

export const viewport: Viewport = {
  themeColor: "#0d0d0d",
};

export const generateStaticParams = () => langs.map((lang) => ({ lang }));

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  return <SiteShell lang={await getLang()}>{children}</SiteShell>;
}
