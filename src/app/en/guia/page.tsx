import type { Metadata } from "next";
import { GuiaBody, esquemasGuia } from "../../guia/page";
import { SITE_URL, hreflangDe } from "@/lib/site";
import { GUIA } from "@/lib/guia";

const TITULO = `${GUIA.claveEn} — CountPips`;

export const metadata: Metadata = {
  title: { absolute: TITULO },
  description: GUIA.descripcionEn,
  alternates: { canonical: `${SITE_URL}/en/guia/`, languages: hreflangDe("/guia") },
  openGraph: {
    title: TITULO,
    description: GUIA.descripcionEn,
    url: `${SITE_URL}/en/guia/`,
    type: "article",
    siteName: "CountPips",
    locale: "en_GB",
    alternateLocale: ["es_ES"],
  },
  twitter: { card: "summary_large_image", title: TITULO, description: GUIA.descripcionEn },
};

export default function GuiaEnPage() {
  return (
    <>
      {esquemasGuia("en").map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
      ))}
      <GuiaBody />
    </>
  );
}
