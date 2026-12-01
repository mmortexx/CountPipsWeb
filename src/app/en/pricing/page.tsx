import type { Metadata } from "next";
import { pricingFaq, jsonLdFaq } from "@/lib/faq";
import { PricingBody } from "../../pricing/page";
import { SITE_URL, hreflangDe } from "@/lib/site";
import { localesAlternos } from "@/lib/locale";
import { PRECIO_CORE, PRECIO_PRO } from "@/lib/precios";
import { fmtMoney } from "@/lib/trading/format";
import { VENTA } from "@/lib/venta";
import { preciosConVenta } from "@/lib/rutas-internacionales";

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/en/` },
    { "@type": "ListItem", position: 2, name: "Pricing", item: `${SITE_URL}/en/pricing/` },
  ],
};

// Generado desde la misma lista que pinta el acordeón, para no publicar una
// respuesta que la página no da (src/lib/faq.ts).
const faqSchema = jsonLdFaq(pricingFaq("en"));

/** One description for search, social cards and X. */
const DESCRIPCION = `Trading journal for Windows, no subscription. Planned launch prices, as a one-time payment: Core ${fmtMoney(PRECIO_CORE, "en", { decimals: 0 })} and Pro ${fmtMoney(PRECIO_PRO, "en", { decimals: 0 })}. Try the demo first.`;

export const metadata: Metadata = {
  title: "Trading journal pricing",
  description: VENTA ? preciosConVenta("en").descripcion : DESCRIPCION,
  alternates: {
    canonical: `${SITE_URL}/en/pricing/`,
    languages: hreflangDe("/pricing"),
  },
  openGraph: {
    title: "Trading journal pricing — CountPips",
    description: VENTA ? preciosConVenta("en").descripcion : DESCRIPCION,
    url: `${SITE_URL}/en/pricing/`,
    type: "website",
    siteName: "CountPips",
    locale: "en_GB",
    alternateLocale: localesAlternos("/pricing", "en"),
  },
  twitter: {
    card: "summary_large_image",
    title: "Trading journal pricing — CountPips",
    description: VENTA ? preciosConVenta("en").descripcion : DESCRIPCION,
  },
};

export default function PricingEnPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <PricingBody />
    </>
  );
}
