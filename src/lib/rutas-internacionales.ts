import type { Metadata } from "next";
import { SITE_URL, hreflangDe } from "@/lib/site";
import { fmtMoney } from "@/lib/trading/format";
import { PRECIO_CORE, PRECIO_PRO } from "@/lib/precios";
import { METRICAS } from "@/lib/producto";
import { localesAlternos, ogLocaleDe } from "@/lib/locale";

interface MetaIdioma {
  /** Título de la pestaña y del buscador: la búsqueda que persigue, como en es y en. */
  homeTitle: string;
  /** Lema de portada: titular de la tarjeta social y, tras la marca, título para compartir. */
  lema: string;
  /** Qué es: abre la descripción y es el antetítulo de la tarjeta. */
  queEs: string;
  /** Qué trae, en una frase: sigue a `queEs` en la descripción y es el subtítulo de la tarjeta. */
  queTrae: string;
  /** Invitación final de la descripción. */
  invitacion: string;
  /** Titular de la tarjeta de precios. */
  planes: string;
  /** «Precios previstos de lanzamiento», que precede a las cifras. */
  previstos: string;
  pricingTitle: string;
  pricingDescription: string;
  pricingTwitterDesc: string;
  breadcrumbHome: string;
  breadcrumbPricing: string;
}

type IdiomaNuevo = "pt" | "fr" | "de" | "it";

/** «Core … · Pro …» con los precios de `precios.ts` en el formato de cada idioma. */
const cifras = (lang: IdiomaNuevo) =>
  `Core ${fmtMoney(PRECIO_CORE, lang, { decimals: 0 })} · Pro ${fmtMoney(PRECIO_PRO, lang, { decimals: 0 })}`;

/** El francés separa los dos puntos con un espacio fino que no se parte. */
const dosPuntos = (lang: IdiomaNuevo) => (lang === "fr" ? "\u00a0:" : ":");

export const META_POR_IDIOMA: Record<IdiomaNuevo, MetaIdioma> = {
  pt: {
    homeTitle: "App de diário de trading para Windows — CountPips",
    lema: "Opere como uma mesa institucional.",
    queEs: "Diário de trading para Windows",
    queTrae: `${METRICAS} métricas, um guardião de disciplina e seus dados na sua máquina.`,
    invitacion: "Experimente a demo do diário de trade, sem cadastro.",
    planes: "Dois planos: Core e Pro.",
    previstos: "Preços previstos de lançamento",
    pricingTitle: "Preços do diário de trading",
    pricingDescription:
      `Demo interativa sem cadastro. Preços previstos de lançamento: ${cifras("pt")}.`,
    pricingTwitterDesc:
      `Demo interativa sem cadastro. Core ${fmtMoney(PRECIO_CORE, "pt", { decimals: 0 })} · Pro ${fmtMoney(PRECIO_PRO, "pt", { decimals: 0 })} como preços previstos de lançamento.`,
    breadcrumbHome: "Início",
    breadcrumbPricing: "Preços",
  },
  fr: {
    homeTitle: "Application de journal de trading pour Windows — CountPips",
    lema: "Tradez comme un desk institutionnel.",
    queEs: "Journal de trading pour Windows",
    queTrae: `${METRICAS} métriques, un gardien de discipline et vos données sur votre machine.`,
    invitacion: "Essayez la démo sans inscription.",
    planes: "Deux formules\u00a0: Core et Pro.",
    previstos: "Tarifs de lancement prévus",
    pricingTitle: "Tarifs du journal de trading",
    pricingDescription:
      `Démo interactive sans inscription. Tarifs de lancement prévus\u00a0: ${cifras("fr")}.`,
    pricingTwitterDesc:
      `Démo interactive sans inscription. Core ${fmtMoney(PRECIO_CORE, "fr", { decimals: 0 })} · Pro ${fmtMoney(PRECIO_PRO, "fr", { decimals: 0 })} comme tarifs de lancement prévus.`,
    breadcrumbHome: "Accueil",
    breadcrumbPricing: "Tarifs",
  },
  de: {
    homeTitle: "Trading-Tagebuch-App für Windows — CountPips",
    lema: "Traden wie ein institutioneller Desk.",
    queEs: "Trading-Journal für Windows",
    queTrae: `${METRICAS} Kennzahlen, ein Disziplin-Wächter und Ihre Daten auf Ihrem Rechner.`,
    invitacion: "Testen Sie die Demo ohne Registrierung.",
    planes: "Zwei Stufen: Core und Pro.",
    previstos: "Geplante Einführungspreise",
    pricingTitle: "Trading-Journal Preise",
    pricingDescription:
      `Interaktive Demo ohne Registrierung. Geplante Einführungspreise: ${cifras("de")}.`,
    pricingTwitterDesc:
      `Interaktive Demo ohne Registrierung. Core ${fmtMoney(PRECIO_CORE, "de", { decimals: 0 })} · Pro ${fmtMoney(PRECIO_PRO, "de", { decimals: 0 })} als geplante Einführungspreise.`,
    breadcrumbHome: "Startseite",
    breadcrumbPricing: "Preise",
  },
  it: {
    homeTitle: "App di diario di trading per Windows — CountPips",
    lema: "Opera come un desk istituzionale.",
    queEs: "Diario di trading per Windows",
    queTrae: `${METRICAS} metriche, un guardiano della disciplina e i tuoi dati sulla tua macchina.`,
    invitacion: "Prova la demo senza registrazione.",
    planes: "Due livelli: Core e Pro.",
    previstos: "Prezzi di lancio previsti",
    pricingTitle: "Prezzi del diario di trading",
    pricingDescription:
      `Demo interattiva senza registrazione. Prezzi di lancio previsti: ${cifras("it")}.`,
    pricingTwitterDesc:
      `Demo interattiva senza registrazione. Core ${fmtMoney(PRECIO_CORE, "it", { decimals: 0 })} · Pro ${fmtMoney(PRECIO_PRO, "it", { decimals: 0 })} come prezzi di lancio previsti.`,
    breadcrumbHome: "Home",
    breadcrumbPricing: "Prezzi",
  },
};

/** «CountPips — lema», para compartir. */
const eslogan = (meta: MetaIdioma) => `CountPips — ${meta.lema}`;

/** Buscador, Open Graph y X: una sola descripción; el lema ya dice «institucional». */
function descripcionHome(lang: IdiomaNuevo): string {
  const m = META_POR_IDIOMA[lang];
  return `${m.queEs}${dosPuntos(lang)} ${m.queTrae} ${m.invitacion}`;
}

/** Textos de la tarjeta social de portada, de la misma fuente que la página. */
export function tarjetaPortada(lang: IdiomaNuevo) {
  const m = META_POR_IDIOMA[lang];
  return { lang, antetitulo: m.queEs, titulo: m.lema, subtitulo: m.queTrae };
}

/** Textos de la tarjeta social de precios. */
export function tarjetaPrecios(lang: IdiomaNuevo) {
  const m = META_POR_IDIOMA[lang];
  return { lang, antetitulo: m.breadcrumbPricing, titulo: m.planes, subtitulo: `${m.previstos}${dosPuntos(lang)} ${cifras(lang)}.` };
}

export function metadataHome(lang: IdiomaNuevo): Metadata {
  const meta = META_POR_IDIOMA[lang];
  return {
    title: { absolute: meta.homeTitle },
    description: descripcionHome(lang),
    alternates: {
      canonical: `${SITE_URL}/${lang}/`,
      languages: hreflangDe("/"),
    },
    openGraph: {
      title: eslogan(meta),
      description: descripcionHome(lang),
      url: `${SITE_URL}/${lang}/`,
      type: "website",
      siteName: "CountPips",
      locale: ogLocaleDe(lang),
      alternateLocale: localesAlternos("/", lang),
    },
    twitter: {
      card: "summary_large_image",
      title: eslogan(meta),
      description: descripcionHome(lang),
    },
  };
}

export function metadataPricing(lang: IdiomaNuevo): Metadata {
  const meta = META_POR_IDIOMA[lang];
  return {
    title: meta.pricingTitle,
    description: meta.pricingDescription,
    alternates: {
      canonical: `${SITE_URL}/${lang}/pricing/`,
      languages: hreflangDe("/pricing"),
    },
    openGraph: {
      title: `${meta.pricingTitle} — CountPips`,
      description: meta.pricingDescription,
      url: `${SITE_URL}/${lang}/pricing/`,
      type: "website",
      siteName: "CountPips",
      locale: ogLocaleDe(lang),
      alternateLocale: localesAlternos("/pricing", lang),
    },
    twitter: {
      card: "summary_large_image",
      title: `${meta.pricingTitle} — CountPips`,
      description: meta.pricingTwitterDesc,
    },
  };
}

export function breadcrumbPricingSchema(lang: IdiomaNuevo) {
  const meta = META_POR_IDIOMA[lang];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: meta.breadcrumbHome, item: `${SITE_URL}/${lang}/` },
      { "@type": "ListItem", position: 2, name: meta.breadcrumbPricing, item: `${SITE_URL}/${lang}/pricing/` },
    ],
  };
}

