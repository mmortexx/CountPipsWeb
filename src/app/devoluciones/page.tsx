import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { LegalDoc } from "@/components/legal/LegalDoc";
import { documentoDevoluciones } from "@/lib/legal/documentos";
import { SITE_URL, hreflangDe } from "@/lib/site";

/**
 * /devoluciones: la política de reembolso de la venta con Paddle. Se publica
 * siempre, como los términos: Paddle la revisa antes de aprobar la venta.
 */

const doc = documentoDevoluciones();

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Inicio", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: doc.tituloEs, item: `${SITE_URL}/devoluciones/` },
  ],
};

export const metadata: Metadata = {
  title: doc.tituloEs,
  description: doc.descripcionEs,
  alternates: {
    canonical: `${SITE_URL}/devoluciones/`,
    languages: hreflangDe("/devoluciones"),
  },
  openGraph: {
    title: `${doc.tituloEs} — CountPips`,
    description: doc.descripcionEs,
    url: `${SITE_URL}/devoluciones/`,
    type: "website",
    siteName: "CountPips",
    locale: "es_ES",
    alternateLocale: ["en_GB"],
  },
  twitter: {
    card: "summary_large_image",
    title: `${doc.tituloEs} — CountPips`,
    description: doc.descripcionEs,
  },
};

/** Exportado con nombre para que `app/en/devoluciones/page.tsx` lo reutilice. */
export function DevolucionesBody() {
  return (
    <>
      <PageHeader
        tono="documento"
        titleEs="Política de devoluciones."
        titleEn="Refund policy."
        subtitleEs="Catorce días desde la compra, reembolso completo y sin preguntas. Paddle, el revendedor que cobra la compra, gestiona la devolución."
        subtitleEn="Fourteen days from purchase, a full refund and no questions asked. Paddle, the reseller that takes the payment, handles the refund."
        breadcrumbEs="Devoluciones"
        breadcrumbEn="Refunds"
      />
      <LegalDoc doc={doc} />
    </>
  );
}

export default function DevolucionesPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <DevolucionesBody />
    </>
  );
}
