import { afterEach, describe, expect, it, vi } from "vitest";
import { DIAS_DEVOLUCION, documentoDevoluciones, documentosLegales, type DocumentoLegal } from "@/lib/legal/documentos";
import { faqEn, faqEs, pricingFaq } from "@/lib/faq";
import { columnasPie } from "@/lib/pie";
import type { Lang } from "@/lib/locale";
import { configuracionVenta } from "@/lib/venta";
import { VENTA_SANDBOX } from "./utils/venta-sandbox";

const venta = configuracionVenta(VENTA_SANDBOX);
const IDIOMAS: Lang[] = ["es", "en", "pt", "fr", "de", "it"];

/** Todo el texto de un documento, en los dos idiomas, para buscar frases en él. */
function textos(doc: DocumentoLegal): string[] {
  const salida = [doc.tituloEs, doc.tituloEn, doc.entradaEs, doc.entradaEn, doc.descripcionEs, doc.descripcionEn];
  for (const s of doc.secciones) {
    salida.push(s.tituloEs, s.tituloEn);
    for (const b of s.bloques) {
      if (b.tipo === "parrafo") salida.push(b.es, b.en);
      else if (b.tipo === "lista") salida.push(...b.es, ...b.en);
      else salida.push(...b.cabecerasEs, ...b.cabecerasEn, ...b.filas.flatMap((f) => [...f.es, ...f.en]));
    }
  }
  return salida;
}
const todo = (docs: DocumentoLegal[]) => docs.flatMap(textos).join("\n");
const seccion = (docs: DocumentoLegal[], slug: string, id: string) =>
  docs.find((d) => d.slug === slug)?.secciones.find((s) => s.id === id);

const CLAUSULA_PADDLE =
  "Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our orders. Paddle provides all customer service inquiries and handles returns.";

describe("los documentos legales con la venta cerrada", () => {
  const docs = documentosLegales(null);

  it("son los cuatro de siempre, con la disponibilidad y sin Paddle ni devoluciones", () => {
    expect(docs.map((d) => d.slug)).toEqual(["privacidad", "cookies", "terminos", "aviso-legal"]);
    expect(seccion(docs, "terminos", "availability")).toBeDefined();
    expect(seccion(docs, "terminos", "purchase")).toBeUndefined();
    expect(todo(docs)).not.toMatch(/Paddle/i);
    expect(todo(docs)).toContain("Hoy no se realiza ninguna venta a través de ella.");
  });
});

describe("los documentos legales con la venta abierta", () => {
  const docs = documentosLegales(venta);

  it("añaden la política de devoluciones, que es la misma que la de la página", () => {
    expect(docs.map((d) => d.slug)).toEqual(["privacidad", "cookies", "terminos", "aviso-legal", "devoluciones"]);
    const dev = docs.find((d) => d.slug === "devoluciones")!;
    expect(dev).toEqual(documentoDevoluciones());
    expect(dev.tituloEs).toBe("Política de devoluciones");
    expect(dev.tituloEn).toBe("Refund policy");
    expect(todo([dev])).toContain(`${DIAS_DEVOLUCION} días`);
    expect(todo([dev])).toContain("siguiente versión del programa");
  });

  it("los términos cambian la disponibilidad por la compra, con la cláusula de Paddle", () => {
    expect(seccion(docs, "terminos", "availability")).toBeUndefined();
    const compra = seccion(docs, "terminos", "purchase")!;
    const texto = textos({ ...docs[2], secciones: [compra] }).join("\n");
    expect(texto).toContain(CLAUSULA_PADDLE);
    expect(texto).toContain("Paddle.com es el comerciante de registro");
    expect(texto).toMatch(/\/devoluciones/);
    expect(todo(docs.slice(2, 3))).not.toMatch(/cuando esté a la venta|once on sale/);
  });

  it("privacidad nombra a Paddle y la tienda; el aviso legal ya no dice que no se vende", () => {
    const encargados = seccion(docs, "privacidad", "processors")!;
    const texto = textos({ ...docs[0], secciones: [encargados] }).join("\n");
    expect(texto).toMatch(/Paddle \(Paddle\.com\)/);
    expect(texto).toMatch(/número de tu compra/);
    expect(todo([docs[3]])).not.toContain("Hoy no se realiza ninguna venta");
    expect(todo([docs[3]])).toMatch(/Paddle\.com/);
    expect(todo([docs[0]])).not.toMatch(/ni datos financieros|or financial data/);
  });

  it("cookies declara el número de compra", () => {
    const tabla = seccion(docs, "cookies", "stored")!.bloques.find((b) => b.tipo === "tabla");
    expect(tabla?.tipo === "tabla" && tabla.filas.some((f) => f.es[0] === "El número de tus compras, no la clave")).toBe(true);
  });

  it("no inventan NIF, domicilio ni razón social", () => {
    const sin = todo(documentosLegales(null));
    const con = todo(docs);
    const datos = /\bNIF\b|\bCIF\b|\bVAT (?:no|number|id)\b|domicilio fiscal|registered (?:office|address)|razón social|S\.L\.|S\.A\.|\b[A-Z]\d{8}\b|\b\d{8}[A-Z]\b/i;
    expect(con).not.toMatch(datos);
    expect(sin).not.toMatch(datos);
    expect(con).not.toMatch(/calle|avenida|street/i);
  });
});

describe("pie, rutas y preguntas frecuentes según la venta", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it.each(IDIOMAS)("el pie en %s enseña Devoluciones solo con venta", (lang) => {
    const enlaces = (v: typeof venta) => columnasPie(lang, v).flatMap((c) => c.links.map((l) => l.href));
    expect(enlaces(null)).not.toContain("/devoluciones");
    expect(enlaces(venta)).toContain("/devoluciones");
  });

  it("sin venta las respuestas son las de siempre; con venta dicen la verdad nueva", () => {
    const cerradas = [...faqEs(null), ...faqEn(null), ...IDIOMAS.flatMap((l) => pricingFaq(l, null))].map((q) => q.a);
    expect(cerradas.join("\n")).toMatch(/Todavía no\./);
    expect(cerradas.join("\n")).not.toMatch(/Paddle/);

    const abiertas = [...faqEs(venta), ...faqEn(venta)];
    const texto = abiertas.map((q) => q.a).join("\n");
    expect(texto).not.toMatch(/Todavía no\.|Todavía ninguno|None yet|Not yet\.|no está abierta|nothing on this site takes|precios de lanzamiento previstos|indicative launch|Core is planned/);
    for (const q of [
      faqEs(venta).find((i) => i.q.startsWith("¿Qué métodos de pago")),
      faqEn(venta).find((i) => i.q.startsWith("What payment methods")),
    ]) {
      expect(q?.a).toMatch(/PayPal/);
    }
    for (const lang of IDIOMAS) {
      const cerrada = pricingFaq(lang, null);
      const abierta = pricingFaq(lang, venta);
      expect(abierta.length).toBe(cerrada.length);
      expect(abierta[1].a, lang).not.toBe(cerrada[1].a);
      expect(abierta[1].a, lang).toContain("Paddle");
      expect(abierta[1].a, lang).toContain(String(DIAS_DEVOLUCION));
    }
  });

  async function conEntorno(abierta: boolean) {
    vi.resetModules();
    for (const [k, v] of Object.entries(VENTA_SANDBOX)) vi.stubEnv(k, abierta ? v : "");
    const { RUTAS_FIJAS_EN } = await import("@/lib/locale");
    const sitemap = (await import("@/app/sitemap")).default;
    return { rutas: RUTAS_FIJAS_EN, urls: sitemap().map((p) => p.url) };
  }

  it("/devoluciones entra en el inglés y en el sitemap solo con venta", async () => {
    const cerrada = await conEntorno(false);
    expect(cerrada.rutas).not.toContain("/devoluciones");
    expect(cerrada.urls.some((u) => u.includes("/devoluciones"))).toBe(false);

    const abierta = await conEntorno(true);
    expect(abierta.rutas).toContain("/devoluciones");
    expect(abierta.urls.filter((u) => u.includes("/devoluciones")).length).toBe(2);
  }, 30_000);
});
