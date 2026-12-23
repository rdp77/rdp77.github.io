import type { Metadata } from "next";
import { type Lang, langPath } from "@/lib/i18n/config";
import { content } from "@/lib/i18n/content";
import { dicts } from "@/lib/i18n/dict";
import { fill } from "@/lib/i18n/format";
import { profile, siteUrl, experience, education, skills } from "@/lib/profile";

const ID = { person: `${siteUrl}/#person`, site: `${siteUrl}/#website` };
const desc = (lang: Lang) =>
  fill(dicts[lang].seo.site, {
    name: profile.name,
    handle: profile.handle,
    role: profile.role,
  });
const locale = { en: "en_US", id: "id_ID" } as const;

/** Absolute URL of a prefix-free path; the English home page has no trailing slash. */
export const absUrl = (lang: Lang, path: string) =>
  `${siteUrl}${langPath(lang, path)}`.replace(/\/$/, "");

/** Canonical and hreflang links for a page that exists in both languages. */
export const alternates = (lang: Lang, path: string) => ({
  canonical: langPath(lang, path),
  languages: { en: path, id: langPath("id", path), "x-default": path },
});

const keywords = [
  "Moh Ravi Dwi Putra",
  "Ravi Dwi Putra",
  "rdp77",
  "Software Engineer",
  "Forward Deployed Engineer",
  "FDE",
  "Back End Developer",
  "Full Stack Developer",
  "Laravel",
  "Next.js",
  "React",
  "Flutter",
  "GraphQL",
  "Web3",
  "Surabaya",
  "Indonesia",
  "Portfolio",
];

// Set explicitly: a page's own openGraph replaces the parent's, file-based image included.
const ogImage = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: `${profile.name} · ${profile.role}`,
};

/** Per-page metadata with canonical, OG and Twitter wired consistently. */
export function pageMeta(lang: Lang, title: string, description: string, path: string): Metadata {
  return {
    title,
    description,
    alternates: alternates(lang, path),
    openGraph: {
      type: "website",
      url: absUrl(lang, path),
      title: `${title} · ${profile.name}`,
      description,
      siteName: profile.name,
      locale: locale[lang],
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} · ${profile.name}`,
      description,
      images: [ogImage],
    },
  };
}

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function breadcrumb(lang: Lang, ...items: [name: string, path: string][]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [[dicts[lang].seo.home, "/"], ...items].map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: absUrl(lang, path),
    })),
  };
}

export const siteGraph = (lang: Lang) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": ID.site,
      url: siteUrl,
      name: `${profile.name} · ${profile.role}`,
      description: desc(lang),
      inLanguage: lang,
      publisher: { "@id": ID.person },
    },
    {
      "@type": "Person",
      "@id": ID.person,
      name: profile.name,
      alternateName: [profile.handle, "Ravi Dwi Putra"],
      url: siteUrl,
      image: `${siteUrl}/avatar.webp`,
      jobTitle: profile.role,
      description: desc(lang),
      homeLocation: {
        "@type": "Place",
        name: "Surabaya, East Java, Indonesia",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Surabaya",
          addressRegion: "East Java",
          addressCountry: "ID",
        },
      },
      nationality: { "@type": "Country", name: "Indonesia" },
      worksFor: { "@type": "Organization", name: experience[0].company },
      alumniOf: education
        .slice(0, 2)
        .map((e) => ({ "@type": "EducationalOrganization", name: e.school })),
      knowsAbout: Object.values(skills)
        .flat()
        .map((s) => s.name),
      knowsLanguage: ["en", "id"],
      sameAs: profile.socials.map((s) => s.href),
      mainEntityOfPage: { "@id": ID.site },
    },
  ],
});

export const profilePage = (lang: Lang) => ({
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: absUrl(lang, "/about"),
  inLanguage: lang,
  name: fill(dicts[lang].seo.aboutPerson, { name: profile.name }),
  mainEntity: { "@id": ID.person },
});

export const projectsList = (lang: Lang) => ({
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  url: absUrl(lang, "/projects"),
  inLanguage: lang,
  name: fill(dicts[lang].seo.projectsBy, { name: profile.name }),
  author: { "@id": ID.person },
  mainEntity: {
    "@type": "ItemList",
    numberOfItems: content(lang).projects.length,
    itemListElement: content(lang).projects.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "CreativeWork",
        name: p.name,
        description: p.description,
        image: `${siteUrl}${p.image}`,
        author: { "@id": ID.person },
      },
    })),
  },
});

export const contactPage = (lang: Lang) => ({
  "@context": "https://schema.org",
  "@type": "ContactPage",
  url: absUrl(lang, "/contact"),
  inLanguage: lang,
  name: fill(dicts[lang].seo.contactPerson, { name: profile.name }),
  mainEntity: { "@id": ID.person },
});

export const siteMetadata = (lang: Lang): Metadata => ({
  metadataBase: new URL(siteUrl),
  title: { default: `${profile.name} · ${profile.role}`, template: `%s · ${profile.name}` },
  description: desc(lang),
  keywords,
  authors: [{ name: profile.name, url: siteUrl }],
  creator: profile.name,
  publisher: profile.name,
  category: "technology",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  other: {
    "geo.region": "ID-JI",
    "geo.placename": "Surabaya",
    "geo.position": "-7.2575;112.7521",
    ICBM: "-7.2575, 112.7521",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon-96.png", type: "image/png", sizes: "96x96" },
      // Last so SVG-capable browsers pick it; switches colour itself via prefers-color-scheme.
      { url: "/icon.svg", type: "image/svg+xml", sizes: "any" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
  appleWebApp: { title: profile.handle },
  openGraph: {
    type: "website",
    url: absUrl(lang, "/"),
    siteName: profile.name,
    title: `${profile.name} · ${profile.role}`,
    description: desc(lang),
    locale: locale[lang],
    images: [ogImage],
  },
  twitter: {
    card: "summary_large_image",
    title: `${profile.name} · ${profile.role}`,
    description: desc(lang),
    images: [ogImage],
  },
});
