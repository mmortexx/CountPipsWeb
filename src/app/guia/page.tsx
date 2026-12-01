import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { GuiaDoc } from "@/components/guia/GuiaDoc";
import { FinalCTANew } from "@/components/marketing/FinalCTANew";
import { SITE_URL, hreflangDe, migasSchema } from "@/lib/site";
import { ULTIMA_ACTUALIZACION_ISO, fechaDeRuta } from "@/lib/fechas";
import { GUIA, SECCIONES_GUIA, textoDe } from "@/lib/guia";

/** Día en que se escribió la guía; la modificación sale del último commit que la toca. */
export const GUIA_PUBLICADA_ISO = "2026-12-01";

/** Minutos de lectura a 220 palabras por minuto, contados sobre el propio texto. */
export function minutosDeLectura(lang: "es" | "en"): number {
  const palabras = SECCIONES_GUIA.flatMap((s) => s.bloques)
    .flatMap((b) => (b.tipo === "parrafo" ? [b[lang]] : b[lang]))
    .map(textoDe)
    .join(" ")
    .split(/\s+/).length;
  return Math.max(1, Math.round(palabras / 220));
}

export function esquemasGuia(lang: "es" | "en"): Record<string, unknown>[] {
  const es = lang === "es";
  const url = `${SITE_URL}${es ? "" : "/en"}/guia/`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: es ? GUIA.claveEs : GUIA.claveEn,
      description: es ? GUIA.descripcionEs : GUIA.descripcionEn,
      url,
      mainEntityOfPage: url,
      author: { "@type": "Organization", name: "CountPips" },
      publisher: { "@type": "Organization", name: "CountPips" },
      inLanguage: lang,
      timeRequired: `PT${minutosDeLectura(lang)}M`,
      datePublished: GUIA_PUBLICADA_ISO,
      dateModified: fechaDeRuta("/guia") ?? ULTIMA_ACTUALIZACION_ISO,
      about: [
        { "@type": "Thing", name: es ? "diario de trading" : "trading journal" },
        { "@type": "Thing", name: es ? "revisión de operaciones" : "trade review" },
        { "@type": "Thing", name: es ? "métricas de trading" : "trading metrics" },
      ],
    },
    migasSchema(lang, [{ nombre: es ? GUIA.migaEs : GUIA.migaEn, ruta: "/guia/" }]),
  ];
}

const TITULO = `${GUIA.claveEs} — CountPips`;

export const metadata: Metadata = {
  title: { absolute: TITULO },
  description: GUIA.descripcionEs,
  alternates: { canonical: `${SITE_URL}/guia/`, languages: hreflangDe("/guia") },
  openGraph: {
    title: TITULO,
    description: GUIA.descripcionEs,
    url: `${SITE_URL}/guia/`,
    type: "article",
    siteName: "CountPips",
    locale: "es_ES",
    alternateLocale: ["en_GB"],
  },
  twitter: { card: "summary_large_image", title: TITULO, description: GUIA.descripcionEs },
};

/** Exportado para que `app/en/guia/page.tsx` lo reutilice, sin los datos estructurados. */
export function GuiaBody() {
  return (
    <>
      <PageHeader
        claveEs={GUIA.claveEs}
        claveEn={GUIA.claveEn}
        tono="capitulo"
        titleEs={GUIA.lemaEs}
        titleEn={GUIA.lemaEn}
        subtitleEs={GUIA.entradillaEs}
        subtitleEn={GUIA.entradillaEn}
        breadcrumbEs={GUIA.migaEs}
        breadcrumbEn={GUIA.migaEn}
      />
      <GuiaDoc />
      <FinalCTANew variante="producto" />
    </>
  );
}

export default function GuiaPage() {
  return (
    <>
      {esquemasGuia("es").map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
      ))}
      <GuiaBody />
    </>
  );
}
