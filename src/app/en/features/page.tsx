import type { Metadata } from "next";
import { FeaturesBody } from "../../features/page";
import { SITE_URL, hreflangDe } from "@/lib/site";
import { PUBLICACION_ISO, ULTIMA_ACTUALIZACION_ISO, fechaDeRuta } from "@/lib/fechas";
import { METRICAS } from "@/lib/producto";

const READING_TIME_MIN = 3;

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/en/` },
    { "@type": "ListItem", position: 2, name: "Features", item: `${SITE_URL}/en/features/` },
  ],
};

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Everything you need to trade with discipline",
  description:
    "CountPips features, real screenshots of the app and how it is used. Metrics, discipline and security each have their own page.",
  url: `${SITE_URL}/en/features/`,
  mainEntityOfPage: `${SITE_URL}/en/features/`,
  author: { "@type": "Organization", name: "CountPips" },
  publisher: { "@type": "Organization", name: "CountPips" },
  inLanguage: "en",
  timeRequired: `PT${READING_TIME_MIN}M`,
  datePublished: PUBLICACION_ISO,
  dateModified: fechaDeRuta("/features") ?? ULTIMA_ACTUALIZACION_ISO,
  image: `${SITE_URL}/en/features/opengraph-image`,
  about: [
    { "@type": "Thing", name: "trading journal" },
    { "@type": "Thing", name: "trading metrics" },
    { "@type": "Thing", name: "trading discipline" },
    { "@type": "Thing", name: "local-first" },
    { "@type": "Thing", name: "Windows app" },
  ],
};

export const metadata: Metadata = {
  title: "Trading journal features",
  description:
    "CountPips features, real screenshots of the app and how it is used. Metrics, discipline and security each have their own page.",
  alternates: {
    canonical: `${SITE_URL}/en/features/`,
    languages: hreflangDe("/features"),
  },
  openGraph: {
    title: "Trading journal features — CountPips",
    description: "Explore every CountPips feature in depth.",
    url: `${SITE_URL}/en/features/`,
    type: "website",
    siteName: "CountPips",
    locale: "en_GB",
    alternateLocale: ["es_ES"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Trading journal features — CountPips",
    description: `${METRICAS} institutional metrics, discipline measured in money, a live playbook and your data on your machine.`,
  },
};

export default function FeaturesEnPage() {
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
      <FeaturesBody />
    </>
  );
}
