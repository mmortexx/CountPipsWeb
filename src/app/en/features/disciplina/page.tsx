import type { Metadata } from "next";
import { DisciplinaBody } from "../../../features/disciplina/page";
import { SITE_URL, hreflangDe } from "@/lib/site";
import { PUBLICACION_ISO, ULTIMA_ACTUALIZACION_ISO, fechaDeRuta } from "@/lib/fechas";

const READING_TIME_MIN = 3;

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/en/` },
    { "@type": "ListItem", position: 2, name: "Features", item: `${SITE_URL}/en/features/` },
    { "@type": "ListItem", position: 3, name: "Discipline", item: `${SITE_URL}/en/features/disciplina/` },
  ],
};

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Discipline that acts, not lectures",
  description:
    "The Guardian measures every trade against your rules with a risk light and, if you turn it on, a hard brake stops accepting new trades when you hit your limit.",
  url: `${SITE_URL}/en/features/disciplina/`,
  mainEntityOfPage: `${SITE_URL}/en/features/disciplina/`,
  author: { "@type": "Organization", name: "CountPips" },
  publisher: { "@type": "Organization", name: "CountPips" },
  inLanguage: "en",
  timeRequired: `PT${READING_TIME_MIN}M`,
  datePublished: PUBLICACION_ISO,
  dateModified: fechaDeRuta("/features/disciplina") ?? ULTIMA_ACTUALIZACION_ISO,
  image: `${SITE_URL}/en/features/disciplina/opengraph-image`,
  about: [
    { "@type": "Thing", name: "trading discipline" },
    { "@type": "Thing", name: "risk management" },
    { "@type": "Thing", name: "drawdown limits" },
    { "@type": "Thing", name: "guardian" },
    { "@type": "Thing", name: "trade journal" },
  ],
};

export const metadata: Metadata = {
  title: { absolute: "Trading discipline with a risk limit — CountPips" },
  description:
    "The Guardian measures every trade against your rules: a risk light and, if you turn it on, a hard brake at your limit. Indiscipline measured in money.",
  alternates: {
    canonical: `${SITE_URL}/en/features/disciplina/`,
    languages: hreflangDe("/features/disciplina"),
  },
  openGraph: {
    title: "Trading discipline with a risk limit — CountPips",
    description: "A risk light and an optional hard brake. Discipline that acts, not lectures.",
    url: `${SITE_URL}/en/features/disciplina/`,
    type: "website",
    siteName: "CountPips",
    locale: "en_GB",
    alternateLocale: ["es_ES"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Trading discipline with a risk limit — CountPips",
    description: "A risk light and an optional hard brake. Discipline that acts, not lectures.",
  },
};

export default function DisciplinaEnPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <DisciplinaBody />
    </>
  );
}
