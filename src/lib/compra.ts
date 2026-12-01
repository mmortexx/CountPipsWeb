/**
 * La página de compra (`/comprar?plan=core|pro`): lo que no depende del
 * navegador, para poder probarlo sin él. El marco de pago es de Paddle; el
 * resumen del pedido lo pinta la página con los totales que Paddle avisa.
 */
import type { Metadata } from "next";
import { asset } from "./asset";
import { DIAS_DEVOLUCION } from "./legal/plazos";
import { TABLA_IDIOMAS, prefijoDeIdioma, type Lang } from "./locale";
import { RUTA_COMPRA, esRutaDeCompra, rutaDeGracias } from "./ruta-compra";
import { PRECIO_CORE, PRECIO_PRO } from "./precios";
import { fmtMoney } from "./trading/format";
import type { Venta } from "./venta";

export type PlanCompra = "core" | "pro";
export const PLANES: readonly PlanCompra[] = ["core", "pro"];
export const PRECIO_DE_PLAN: Record<PlanCompra, number> = { core: PRECIO_CORE, pro: PRECIO_PRO };

export { RUTA_COMPRA, esRutaDeCompra, rutaDeGracias };

/** El h1 de la página de compra y su título. */
export const TITULO_COMPRA: Record<Lang, string> = {
  es: "Finalizar la compra",
  en: "Checkout",
  pt: "Finalizar a compra",
  fr: "Finaliser l’achat",
  de: "Kauf abschließen",
  it: "Completa l’acquisto",
};

const DESCRIPCION_COMPRA: Record<Lang, string> = {
  es: "Compra CountPips Core o Pro con tarjeta o PayPal a través de Paddle, nuestro revendedor.",
  en: "Buy CountPips Core or Pro by card or PayPal through Paddle, our reseller.",
  pt: "Compre o CountPips Core ou Pro com cartão ou PayPal pela Paddle, nossa revendedora.",
  fr: "Achetez CountPips Core ou Pro par carte ou PayPal via Paddle, notre revendeur.",
  de: "Kaufen Sie CountPips Core oder Pro per Karte oder PayPal über Paddle, unseren Wiederverkäufer.",
  it: "Acquista CountPips Core o Pro con carta o PayPal tramite Paddle, il nostro rivenditore.",
};

/** Metadatos de la página de compra: fuera del buscador, como las demás páginas de venta. */
export function metadataCompra(lang: Lang): Metadata {
  return {
    title: { absolute: `${TITULO_COMPRA[lang]} — CountPips` },
    description: DESCRIPCION_COMPRA[lang],
    robots: { index: false, follow: false },
  };
}

/** Lo que es cada plan en una frase: la tarjeta de precios y el resumen del pedido. */
export const LEMA_DE_PLAN: Record<PlanCompra, Record<Lang, string>> = {
  core: {
    es: "El núcleo del diario para construir una operativa medible.",
    en: "The journal core for building a measurable trading process.",
    pt: "O núcleo do diário para construir uma operação mensurável.",
    fr: "Le socle du journal pour bâtir un processus de trading rigoureux.",
    de: "Der Journal-Kern für einen messbaren Trading-Prozess.",
    it: "Il cuore del diario per costruire un’operatività misurabile.",
  },
  pro: {
    es: "Para prop firms, varias cuentas, fiscalidad y análisis avanzado.",
    en: "For prop firms, multiple accounts, tax and advanced analysis.",
    pt: "Para prop firms, várias contas, tributação e análise avançada.",
    fr: "Pour les prop firms, les comptes multiples, la fiscalité et l’analyse avancée.",
    de: "Für Prop-Firms, mehrere Konten, Steuern und erweiterte Analysen.",
    it: "Per prop firm, conti multipli, fiscalità e analisi avanzata.",
  },
};

/** Cómo se paga, con la devolución: bajo la tarjeta de precios y en la página de compra. */
export const PAGO_SEGURO: Record<Lang, string> = {
  es: `Pago seguro con tarjeta o PayPal a través de Paddle, nuestro revendedor. El precio está en dólares: antes de pagar verás el importe final en tu moneda, con los impuestos de tu país. Tienes ${DIAS_DEVOLUCION} días para pedir la devolución completa, sin preguntas.`,
  en: `Secure payment by card or PayPal through Paddle, our reseller. Prices are in US dollars: before you pay you will see the final amount in your currency, with your country’s taxes. You have ${DIAS_DEVOLUCION} days to ask for a full refund, no questions asked.`,
  pt: `Pagamento seguro com cartão ou PayPal pela Paddle, nossa revendedora. O preço está em dólares: antes de pagar, você verá o valor final na sua moeda, com os impostos do seu país. Você tem ${DIAS_DEVOLUCION} dias para pedir o reembolso total, sem perguntas.`,
  fr: `Paiement sécurisé par carte ou PayPal via Paddle, notre revendeur. Le prix est en dollars\u00A0: avant de payer, vous verrez le montant final dans votre devise, taxes de votre pays comprises. Vous avez ${DIAS_DEVOLUCION} jours pour demander un remboursement intégral, sans justification.`,
  de: `Sichere Zahlung per Karte oder PayPal über Paddle, unseren Wiederverkäufer. Der Preis ist in US-Dollar: Vor dem Bezahlen sehen Sie den Endbetrag in Ihrer Währung, mit den Steuern Ihres Landes. Sie haben ${DIAS_DEVOLUCION} Tage Zeit, eine volle Erstattung ohne Angabe von Gründen zu verlangen.`,
  it: `Pagamento sicuro con carta o PayPal tramite Paddle, il nostro rivenditore. Il prezzo è in dollari: prima di pagare vedrai l’importo finale nella tua valuta, con le imposte del tuo paese. Hai ${DIAS_DEVOLUCION} giorni per chiedere il rimborso completo, senza domande.`,
};

/** El modo de pago, en la tarjeta de precios y en el resumen del pedido. */
export const PAGO_UNICO: Record<Lang, string> = {
  es: "Pago único",
  en: "One-time payment",
  pt: "Pagamento único",
  fr: "Paiement unique",
  de: "Einmalzahlung",
  it: "Pagamento unico",
};

/** Un plan que no existe (o ninguno) es Core: la página nunca se queda sin pedido. */
export function planDeConsulta(search: string): PlanCompra {
  const plan = new URLSearchParams(search).get("plan")?.trim().toLowerCase();
  return plan === "pro" ? "pro" : "core";
}

/**
 * El enlace de «Comprar», ya con idioma, prefijo del sitio y barra final. Va en
 * un `<a>` corriente con `data-sin-transicion`: la política de contenido viaja
 * en la `<meta>` de cada página y solo la de compra admite Paddle, así que a la
 * compra se entra cargando el documento, nunca por navegación de cliente.
 */
export const hrefCompra = (plan: PlanCompra, lang: Lang) => `${asset(`${prefijoDeIdioma(lang)}${RUTA_COMPRA}/`)}?plan=${plan}`;


export function planDePrecio(venta: Venta, priceId: string): PlanCompra | null {
  return PLANES.find((p) => venta.precios[p] === priceId) ?? null;
}

export type Totales = {
  plan: PlanCompra;
  moneda: string;
  subtotal: number;
  descuento: number;
  impuestos: number;
  total: number;
};

const esCifra = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;

/**
 * Los totales del pedido que trae un evento de Paddle.js (`checkout.loaded`,
 * `checkout.updated`…), o `null` si no son de un plan de esta venta o vienen
 * incompletos: la página sigue con su precio en vez de pintar un total roto.
 * Paddle los da en unidades (99, 2.66), no en céntimos.
 */
export function totalesDeEvento(venta: Venta, data: unknown): Totales | null {
  if (!data || typeof data !== "object") return null;
  const d = data as { items?: unknown; totals?: unknown; currency_code?: unknown };
  if (!Array.isArray(d.items) || d.items.length !== 1) return null;
  const item = d.items[0] as { price_id?: unknown; quantity?: unknown } | null;
  if (item?.quantity !== 1) return null;
  const priceId = item.price_id;
  const plan = typeof priceId === "string" ? planDePrecio(venta, priceId) : null;
  if (!plan) return null;
  if (typeof d.currency_code !== "string" || !/^[A-Z]{3}$/.test(d.currency_code)) return null;
  const t = d.totals as { subtotal?: unknown; discount?: unknown; tax?: unknown; total?: unknown } | null | undefined;
  if (!t || !esCifra(t.subtotal) || !esCifra(t.discount) || !esCifra(t.tax) || !esCifra(t.total)) return null;
  return { plan, moneda: d.currency_code, subtotal: t.subtotal, descuento: t.discount, impuestos: t.tax, total: t.total };
}

/**
 * Un importe del resumen. En dólares, con la convención de la web
 * (`fmtMoney`); en otra moneda, la de `Intl` para el idioma. Sin céntimos si
 * ninguna cifra del pedido los tiene.
 */
export function importe(valor: number, moneda: string, lang: Lang, decimales: 0 | 2): string {
  if (moneda === "USD") return fmtMoney(valor, lang, { decimals: decimales });
  return new Intl.NumberFormat(TABLA_IDIOMAS.find((i) => i.codigo === lang)?.intlLocale, {
    style: "currency",
    currency: moneda,
    useGrouping: "always",
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(valor);
}

export const decimalesDe = (t: Totales): 0 | 2 =>
  [t.subtotal, t.descuento, t.impuestos, t.total].every((n) => Number.isInteger(n)) ? 0 : 2;
