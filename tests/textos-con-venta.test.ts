import { beforeEach, describe, expect, it, vi } from "vitest";
import { createElement, type ComponentType } from "react";
import { renderToString } from "react-dom/server";
import { PRECIO_CORE, PRECIO_PRO } from "@/lib/precios";
import { fmtMoney } from "@/lib/trading/format";
import { configuracionVenta, type Venta } from "@/lib/venta";
import { VENTA_SANDBOX } from "./utils/venta-sandbox";

let ruta = "/";
vi.mock("next/navigation", () => ({ usePathname: () => ruta, useRouter: () => ({ push() {}, replace() {} }) }));

const ABIERTA = configuracionVenta(VENTA_SANDBOX) as Venta;
const IDIOMAS = [
  ["/", "es"],
  ["/en/", "en"],
  ["/pt/", "pt"],
  ["/fr/", "fr"],
  ["/de/", "de"],
  ["/it/", "it"],
] as const;

/* Lo que dice «previsto», «aún no» o «no es una oferta» en cualquiera de los seis idiomas. */
const PREVISTO = /previst|prévu|geplant|planned|indicative|lanzamiento|launch|lançamento|lancement|einführung|lancio|no es una oferta|not an offer|aún no|not on sale/i;

beforeEach(() => {
  ruta = "/";
});

/** Los componentes se cargan de nuevo con la venta que toque, porque `VENTA` se fija al importar. */
async function conVenta(venta: Venta | null) {
  vi.resetModules();
  vi.doMock("@/lib/venta", async (original) => ({ ...(await original<typeof import("@/lib/venta")>()), VENTA: venta }));
  const { LanguageProvider } = await import("@/lib/i18n");
  const pinta = async (modulo: string, nombre: string, pathname: string, props: object = {}) => {
    ruta = pathname;
    const Componente = ((await import(modulo)) as Record<string, ComponentType<object>>)[nombre];
    return renderToString(createElement(LanguageProvider, null, createElement(Componente, props)));
  };
  const vista = async (modulo: string, nombre: string, pathname: string, props: object = {}) => {
    const html = await pinta(modulo, nombre, pathname, props);
    return html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "\n").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");
  };
  return { vista, pinta, rutas: await import("@/lib/rutas-internacionales"), herramientas: await import("@/lib/herramientas") };
}

describe("con la venta cerrada, los textos son los de siempre", () => {
  it("la portada y la comparativa dicen «previsto»", async () => {
    const { vista } = await conVenta(null);
    expect(await vista("@/components/marketing/Hero", "Hero", "/")).toContain("Aún no está a la venta: pago único previsto, sin suscripción.");
    expect(await vista("@/components/marketing/Hero", "Hero", "/fr/")).toContain("Pas encore en vente : paiement unique prévu, sans abonnement.");
    expect(await vista("@/components/marketing/Comparison", "Comparison", "/en/")).toContain("Planned one-time payment");
    expect(await vista("@/components/marketing/SecuritySection", "SecuritySection", "/")).toContain("Pago único previsto");
  });

  it("la calculadora de ahorro sigue en «precios de lanzamiento» y la compra sale desactivada", async () => {
    const { vista, pinta } = await conVenta(null);
    const calculadora = await vista("@/components/marketing/SavingsCalculator", "SavingsCalculator", "/");
    expect(calculadora).toContain("Un escenario de coste. No es una oferta.");
    expect(calculadora).toContain("son referencias previstas de lanzamiento");
    expect(calculadora).toContain("Referencia prevista");
    const precios = await pinta("@/components/marketing/Pricing", "Pricing", "/en/");
    expect(precios.match(/<button type="button" disabled=""[^>]*>Available soon<\/button>/g)).toHaveLength(2);
    expect(precios).toContain("purchase opens soon on this page");
    expect(precios).not.toMatch(/<a [^>]*href="[^"]*beta/);
    expect(await vista("@/components/marketing/FinalCTANew", "FinalCTANew", "/", { enPrecios: true })).toContain("La compra se abrirá muy pronto.");
    expect(await vista("@/components/tj/NotFoundClient", "NotFoundClient", "/")).toContain("precios de lanzamiento previstos.");
  });

  it("las rutas internacionales y la calculadora de ahorro no cambian", async () => {
    const { rutas, herramientas } = await conVenta(null);
    expect(rutas.tarjetaPrecios("de", null).subtitulo).toBe(`Geplante Einführungspreise: Core ${fmtMoney(PRECIO_CORE, "de", { decimals: 0 })} · Pro ${fmtMoney(PRECIO_PRO, "de", { decimals: 0 })}.`);
    expect(rutas.tarjetaPrecios("fr", null).subtitulo).toMatch(/^Tarifs de lancement prévus\u00a0: Core .+ · Pro .+\.$/);
    expect(rutas.metadataPricing("it", null).description).toMatch(/^Demo interattiva senza registrazione\. Prezzi di lancio previsti: Core /);
    expect(rutas.metadataPricing("pt", null).twitter?.description).toMatch(/como preços previstos de lançamento\.$/);
    expect(rutas.metadataPricing("pt").description).toBe(rutas.metadataPricing("pt", null).description);
    const ahorro = herramientas.textosAhorro(null);
    expect(ahorro.h1Es).toBe("Una referencia, no una oferta.");
    expect(ahorro.subtituloEn).toBe(
      `Core ${fmtMoney(PRECIO_CORE, "en", { decimals: 0 })} and Pro ${fmtMoney(PRECIO_PRO, "en", { decimals: 0 })} are planned launch prices. Enter a monthly alternative to compare scenarios; the result is not a purchase offer.`,
    );
    expect(herramientas.HERRAMIENTAS.find((h) => h.slug === "ahorro-vs-suscripcion")?.descripcionEn).toBe(
      "Compare a monthly cost with the planned CountPips launch prices; the result is not a purchase offer.",
    );
  });
});

describe("con la venta abierta, nada dice «previsto»", () => {
  it.each(IDIOMAS)("la portada, la comparativa y la beta en %s", async (pathname) => {
    const { vista } = await conVenta(ABIERTA);
    for (const [modulo, nombre] of [
      ["@/components/marketing/Hero", "Hero"],
      ["@/components/marketing/Comparison", "Comparison"],
      ["@/components/marketing/SecuritySection", "SecuritySection"],
    ] as const) {
      expect(await vista(modulo, nombre, pathname), `${nombre} ${pathname}`).not.toMatch(PREVISTO);
    }
  });

  it("la calculadora, los precios y la 404 en español e inglés", async () => {
    const { vista, pinta } = await conVenta(ABIERTA);
    for (const pathname of ["/", "/en/"]) {
      for (const [modulo, nombre] of [
        ["@/components/marketing/SavingsCalculator", "SavingsCalculator"],
        ["@/components/tj/NotFoundClient", "NotFoundClient"],
      ] as const) {
        const t = await vista(modulo, nombre, pathname);
        expect(t, `${nombre} ${pathname}`).not.toMatch(PREVISTO);
        expect(t.length, `${nombre} ${pathname}`).toBeGreaterThan(200);
      }
    }
    expect(await vista("@/components/marketing/Hero", "Hero", "/")).toContain("A la venta: pago único, sin suscripción.");
    expect(await vista("@/components/marketing/Hero", "Hero", "/en/")).toContain("On sale now: one-time payment, no subscription.");
    const precios = await pinta("@/components/marketing/Pricing", "Pricing", "/");
    expect(precios).toContain("tarjeta o PayPal a través de Paddle");
    for (const pathname of ["/", "/en/"]) {
      const cierre = await vista("@/components/marketing/FinalCTANew", "FinalCTANew", pathname, { enPrecios: true });
      expect(cierre, `cierre de precios ${pathname}`).not.toMatch(PREVISTO);
      expect(cierre).not.toMatch(/muy pronto|opens soon/);
    }
    /* «Comprar» lleva a la página de compra del idioma, con su plan. */
    const botones = [...precios.matchAll(/<a [^>]*href="([^"]*)"[^>]*>Comprar (Core|Pro)<\/a>/g)].map((m) => [m[1], m[2]]);
    expect(botones).toEqual([["/comprar/?plan=core", "Core"], ["/comprar/?plan=pro", "Pro"]]);
    expect(precios).not.toMatch(/<button [^>]*>Comprar/);
    const fr = await pinta("@/components/marketing/Pricing", "Pricing", "/fr/pricing/");
    expect([...fr.matchAll(/href="([^"]*comprar[^"]*)"/g)].map((m) => m[1])).toEqual(["/fr/comprar/?plan=core", "/fr/comprar/?plan=pro"]);
  });

  it.each(["pt", "fr", "de", "it"] as const)("la página y la tarjeta de precios en %s", async (lang) => {
    const { rutas } = await conVenta(ABIERTA);
    const meta = rutas.metadataPricing(lang, ABIERTA);
    for (const texto of [meta.description, meta.openGraph?.description, meta.twitter?.description, rutas.tarjetaPrecios(lang, ABIERTA).subtitulo]) {
      expect(texto).toBeTruthy();
      expect(texto).not.toMatch(PREVISTO);
      expect(texto).toMatch(/\d/);
    }
    expect(meta.description).not.toBe(rutas.metadataPricing(lang, null).description);
    expect(meta.title).toBe(rutas.metadataPricing(lang, null).title);
  });

  it.each(IDIOMAS)("la cabecera de la página de precios en %s", async (_pathname, lang) => {
    const { rutas } = await conVenta(ABIERTA);
    const t = rutas.preciosConVenta(lang);
    expect(t.subtitulo).not.toMatch(PREVISTO);
    expect(t.subtitulo).toContain("Paddle");
    expect(t.subtitulo).toContain(String(PRECIO_CORE));
    expect(t.subtitulo).toContain(String(PRECIO_PRO));
    expect(t.descripcion).not.toMatch(PREVISTO);
    expect(t.tarjeta).not.toMatch(PREVISTO);
  });

  it("la calculadora de ahorro deja de ser «una referencia»", async () => {
    const { herramientas } = await conVenta(ABIERTA);
    const a = herramientas.textosAhorro(ABIERTA);
    for (const texto of Object.values(a)) expect(texto).not.toMatch(PREVISTO);
    expect(a.subtituloEs).toContain(fmtMoney(PRECIO_CORE, "es", { decimals: 0 }));
    expect(a.subtituloEn).toContain(fmtMoney(PRECIO_PRO, "en", { decimals: 0 }));
  });
});

/* Lo que no depende de los botones tiene que ser verdad con la venta abierta y cerrada. */
describe("textos que son verdad con y sin venta", () => {
  it("el estado del programa en Acerca de no dice que falta la tienda si ya se vende", async () => {
    const cerrada = await conVenta(null);
    expect(await cerrada.vista("@/components/marketing/Changelog", "Changelog", "/about/")).toContain("Antes de abrir la venta faltan la tienda");
    expect(await cerrada.vista("@/components/marketing/Changelog", "Changelog", "/en/about/")).toContain("Before sales open it still needs the store");
    const abierta = await conVenta(ABIERTA);
    for (const pathname of ["/about/", "/en/about/"]) {
      const t = await abierta.vista("@/components/marketing/Changelog", "Changelog", pathname);
      expect(t, pathname).not.toMatch(/Antes de abrir la venta|Before sales open/);
      expect(t, pathname).toMatch(/Ya está a la venta en la página de precios\.|It is now on sale on the pricing page\./);
    }
  });

  it("el subtítulo de /cookies dice lo mismo que su cuerpo: sin cookies propias cuando Paddle entra", async () => {
    const cerrada = await (await conVenta(null)).vista("@/app/cookies/page", "CookiesBody", "/cookies/");
    expect(cerrada).toContain("Sin cookies y sin analítica. Las preferencias");
    expect(cerrada).not.toMatch(/Paddle/);
    const abierta = await conVenta(ABIERTA);
    const es = await abierta.vista("@/app/cookies/page", "CookiesBody", "/cookies/");
    const en = await abierta.vista("@/app/cookies/page", "CookiesBody", "/en/cookies/");
    expect(es).toContain("Sin cookies propias y sin analítica.");
    expect(es).not.toMatch(/Sin cookies y sin analítica/);
    expect(en).toContain("No first-party cookies and no analytics.");
    expect(en).not.toMatch(/No cookies and no analytics/);
  });

  it.each(IDIOMAS)("en precios (%s), «qué datos no se piden» no promete «ni datos financieros»: los de pago los recoge Paddle", async (_p, lang) => {
    const { pricingFaq } = await import("@/lib/faq");
    for (const v of [null, ABIERTA]) {
      const respuesta = pricingFaq(lang, v)[2].a;
      expect(respuesta, lang).not.toMatch(/financier|financial|financeir|Finanzdaten|finanziari/i);
      expect(respuesta, lang).toContain("Paddle");
    }
  });
});

describe("el valor exportado es la función con la venta de la compilación", () => {
  it("sin variables de venta, VENTA es null y los datos salen con la venta cerrada", async () => {
    const { herramientas, rutas } = await conVenta(null);
    const ahorro = herramientas.HERRAMIENTAS.find((h) => h.slug === "ahorro-vs-suscripcion");
    expect(ahorro?.subtituloEs).toBe(herramientas.textosAhorro(null).subtituloEs);
    expect(rutas.metadataPricing("de").description).toBe(rutas.metadataPricing("de", null).description);
  });

  it("con venta, los datos salen con la venta abierta", async () => {
    const { herramientas, rutas } = await conVenta(ABIERTA);
    const ahorro = herramientas.HERRAMIENTAS.find((h) => h.slug === "ahorro-vs-suscripcion");
    expect(ahorro?.subtituloEs).toBe(herramientas.textosAhorro(ABIERTA).subtituloEs);
    expect(rutas.tarjetaPrecios("it").subtitulo).toBe(rutas.tarjetaPrecios("it", ABIERTA).subtitulo);
  });
});
