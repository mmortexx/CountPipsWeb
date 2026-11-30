import type { Metadata } from "next";
import { TEST_APP, TestBody } from "../../test/page";
import { QUESTIONS } from "@/lib/trading/disciplineQuestions";
import { SITE_URL, hreflangDe } from "@/lib/site";

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/en/` },
    { "@type": "ListItem", position: 2, name: "Discipline test", item: `${SITE_URL}/en/test/` },
  ],
};

const appSchema = {
  ...TEST_APP,
  browserRequirements: "Requires JavaScript",
  name: "Trading discipline test",
  description: `${QUESTIONS.length} questions on risk, plan, record, composure and consistency: your profile by axis and what to fix first.`,
  about: { "@type": "Thing", name: "Trading discipline" },
  inLanguage: "en",
  url: `${SITE_URL}/en/test/`,
};

export const metadata: Metadata = {
  title: "Trading discipline test",
  description:
    "Fifteen questions on risk, plan, record, composure and consistency. Your profile across each axis, a weighted overall score, and what to fix first. No email.",
  alternates: {
    canonical: `${SITE_URL}/en/test/`,
    languages: hreflangDe("/test"),
  },
  openGraph: {
    title: "Trading discipline test — CountPips",
    description:
      "Measure yourself across five axes: risk, plan, record, composure and consistency. Full profile and where to start.",
    url: `${SITE_URL}/en/test/`,
    type: "website",
    siteName: "CountPips",
    locale: "en_GB",
    alternateLocale: ["es_ES"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Trading discipline test — CountPips",
    description: "Fifteen questions, five axes, a weighted score and what to fix first. No email.",
  },
};

export default function TestEnPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }}
      />
      <TestBody />
    </>
  );
}
