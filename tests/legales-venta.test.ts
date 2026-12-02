import { afterEach, describe, expect, it, vi } from "vitest";
import { DIAS_DEVOLUCION, documentoDevoluciones, documentosLegales, type DocumentoLegal } from "@/lib/legal/documentos";
import { TITULAR, exigeTitularParaVender, faltanDatos, type DatosTitular } from "@/lib/legal/titular";
import { faqEn, faqEs, pricingFaq } from "@/lib/faq";
import { columnasPie } from "@/lib/pie";
import type { Lang } from "@/lib/locale";
import { configuracionVenta, type Venta } from "@/lib/venta";
import { VENTA_SANDBOX } from "./utils/venta-sandbox";

const venta = configuracionVenta(VENTA_SANDBOX);
const REAL = configuracionVenta({
  ...VENTA_SANDBOX,
  NEXT_PUBLIC_PADDLE_ENTORNO: "live",
  NEXT_PUBLIC_PADDLE_TOKEN: `live_${"a1B2c3".repeat(4)}abc`,
}) as Venta;
const IDIOMAS: Lang[] = ["es", "en", "pt", "fr", "de", "it"];

/** Un titular que solo existe aquí: comprueba que los datos se pintan sin publicar ninguno. */
const TITULAR_DE_PRUEBA: DatosTitular = {
  ...TITULAR,
  nombreFiscal: "Titular De Prueba Solo En Tests",
  nif: "NIF-DE-PRUEBA",
  domicilio: "Domicilio de prueba, solo en tests",
};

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
const doc = (docs: DocumentoLegal[], slug: string) => docs.find((d) => d.slug === slug)!;
const seccion = (docs: DocumentoLegal[], slug: string, id: string) => doc(docs, slug).secciones.find((s) => s.id === id);
const textoDe = (docs: DocumentoLegal[], slug: string, id: string) => {
  const s = seccion(docs, slug, id);
  return s ? textos({ ...doc(docs, slug), secciones: [s] }).join("\n") : "";
};

const CLAUSULA_PADDLE =
  "Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our orders. Paddle provides all customer service inquiries and handles returns.";

/* Paddle revisa la web antes de aprobar la venta: términos con su cláusula,
   devoluciones y privacidad tienen que estar publicados con los botones apagados. */
describe.each([
  ["cerrada", null],
  ["abierta", venta],
] as const)("los documentos legales con la venta %s", (estado, v) => {
  const docs = documentosLegales(v);

  it("son los cinco, devoluciones incluida, igual que la página", () => {
    expect(docs.map((d) => d.slug)).toEqual(["privacidad", "cookies", "terminos", "aviso-legal", "devoluciones"]);
    expect(doc(docs, "devoluciones")).toEqual(documentoDevoluciones());
  });

  it("los términos explican la compra con Paddle, los países y la licencia", () => {
    const compra = textoDe(docs, "terminos", "purchase");
    expect(compra).toContain(CLAUSULA_PADDLE);
    expect(compra).toContain("Paddle.com es el comerciante de registro");
    expect(compra).toMatch(/\(\/devoluciones\)/);
    expect(compra).toMatch(/\(\/en\/devoluciones\)/);
    expect(compra).toContain("Se vende en todo el mundo, en los países donde Paddle puede vender.");
    expect(compra).toContain("We sell worldwide, in every country where Paddle can sell.");
    expect(compra).toContain("vale en todos sus ordenadores, sin límite de equipos");
    expect(compra).toContain("para su uso personal");
    expect(compra).toContain("no la compartas con otras personas");
    expect(compra).toContain("do not share it with other people");
    expect(todo(docs)).not.toMatch(/Unión Europea|European Union|Reino Unido|United Kingdom/);
    expect(seccion(docs, "terminos", "availability")).toBeUndefined();
  });

  it("privacidad nombra a Paddle y la tienda, y no promete «ni datos financieros»", () => {
    const encargados = textoDe(docs, "privacidad", "processors");
    expect(encargados).toMatch(/Paddle \(Paddle\.com\)/);
    expect(encargados).toMatch(/número de tu compra/);
    expect(todo([doc(docs, "privacidad")])).not.toMatch(/ni datos financieros|or financial data/);
  });

  it("devoluciones dice cómo se pide: sin motivo, por el formulario o a Paddle", () => {
    const como = textoDe(docs, "devoluciones", "how");
    expect(como).toContain("No hace falta que expliques el motivo.");
    expect(como).toContain("You do not need to give a reason.");
    expect(como).toMatch(/formulario de contacto[^\n]*\(\/faq\)/);
    expect(como).toMatch(/contact form[^\n]*\(\/en\/faq\)/);
    expect(como).toContain("correo con el que pagaste");
    expect(como).toContain("txn_");
    expect(como).toContain("paddle.net");
    expect(textoDe(docs, "devoluciones", "period")).toContain(`${DIAS_DEVOLUCION} días`);
    expect(textoDe(docs, "devoluciones", "license")).toContain("siguiente versión del programa");
  });

  it(`hoy ${estado === "cerrada" ? "no" : "sí"} se puede comprar, y lo dicen términos y aviso legal`, () => {
    const compra = textoDe(docs, "terminos", "purchase");
    const aviso = todo([doc(docs, "aviso-legal")]);
    if (v) {
      expect(compra).not.toMatch(/todavía no está abierta|not open yet/);
      expect(aviso).not.toContain("Hoy no se realiza ninguna venta");
      expect(todo([doc(docs, "terminos")])).not.toMatch(/se abrirá pronto|will open soon/);
    } else {
      expect(compra).toContain("La venta todavía no está abierta");
      expect(compra).toContain("Sales are not open yet");
      expect(aviso).toContain("Hoy no se realiza ninguna venta a través de ella.");
    }
    expect(aviso).toMatch(/Paddle\.com/);
  });

  it(`cookies ${v ? "declara" : "no declara"} el número de compra`, () => {
    const tabla = seccion(docs, "cookies", "stored")!.bloques.find((b) => b.tipo === "tabla");
    const declara = tabla?.tipo === "tabla" && tabla.filas.some((f) => f.es[0] === "El número de tus compras, no la clave");
    expect(declara).toBe(!!v);
  });
});

describe("los datos del titular", () => {
  it("con ellos, el aviso legal identifica al titular y términos y privacidad lo nombran, en los dos idiomas", () => {
    const docs = documentosLegales(venta, TITULAR_DE_PRUEBA);
    const titular = textoDe(docs, "aviso-legal", "owner");
    for (const frase of [
      "Titular: Titular De Prueba Solo En Tests",
      "NIF: NIF-DE-PRUEBA",
      "Domicilio: Domicilio de prueba, solo en tests",
      "Owner: Titular De Prueba Solo En Tests",
      "Tax ID (NIF): NIF-DE-PRUEBA",
      "Address: Domicilio de prueba, solo en tests",
    ]) expect(titular).toContain(frase);
    const compra = textoDe(docs, "terminos", "purchase");
    expect(compra).toContain("quien concede la licencia es Titular De Prueba Solo En Tests");
    expect(compra).toContain("the licensor is Titular De Prueba Solo En Tests");
    const responsable = textoDe(docs, "privacidad", "responsable");
    expect(responsable).toContain("El responsable del tratamiento es Titular De Prueba Solo En Tests");
    expect(responsable).toContain("The data controller is Titular De Prueba Solo En Tests");
  });

  it("sin ellos no se nombra a nadie ni se inventa nada, con la venta abierta o cerrada", () => {
    const vacio: DatosTitular = { ...TITULAR, nombreFiscal: "", nif: "", domicilio: "" };
    const datos = /\bNIF\b|\bCIF\b|tax id|\bVAT (?:no|number|id)\b|domicilio fiscal|registered (?:office|address)|razón social|S\.L\.|S\.A\.|\b[A-Z]\d{8}\b|\b\d{8}[A-Z]\b/i;
    for (const v of [null, venta]) {
      const texto = todo(documentosLegales(v, vacio));
      expect(texto).not.toMatch(datos);
      expect(texto).not.toMatch(/calle|avenida|street|Titular:|Owner:/i);
      expect(textoDe(documentosLegales(v, vacio), "aviso-legal", "owner")).not.toMatch(/Domicilio|Address/);
    }
  });

  it("los que se publican son los de titular.ts: o completos y sin pinta de ejemplo, o vacíos", () => {
    const docs = documentosLegales(venta);
    const relleno = !faltanDatos(TITULAR);
    expect(textoDe(docs, "aviso-legal", "owner").includes(`NIF: ${TITULAR.nif}`)).toBe(relleno);
    for (const campo of [TITULAR.nombreFiscal, TITULAR.nif, TITULAR.domicilio]) {
      expect(campo).not.toMatch(/ejemplo|example|prueba|test|xxx|lorem|00000000|12345678/i);
    }
    expect(todo(docs)).not.toContain(TITULAR_DE_PRUEBA.nombreFiscal);
  });

  it("la venta real no compila sin ellos; el sandbox y la venta cerrada, sí", () => {
    const vacio: DatosTitular = { ...TITULAR, nombreFiscal: "", nif: " ", domicilio: "" };
    expect(() => exigeTitularParaVender(REAL, vacio)).toThrow(/nombre fiscal, NIF y domicilio/);
    expect(() => exigeTitularParaVender(REAL, { ...TITULAR_DE_PRUEBA, domicilio: "  " })).toThrow();
    expect(() => exigeTitularParaVender(REAL, TITULAR_DE_PRUEBA)).not.toThrow();
    expect(() => exigeTitularParaVender(venta, vacio)).not.toThrow();
    expect(() => exigeTitularParaVender(null, vacio)).not.toThrow();
  });
});

describe("pie, rutas y preguntas frecuentes", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it.each(IDIOMAS)("el pie en %s enseña Devoluciones siempre", (lang) => {
    expect(columnasPie(lang).flatMap((c) => c.links.map((l) => l.href))).toContain("/devoluciones");
  });

  it("sin venta las respuestas dicen que aún no; con venta, la verdad nueva", () => {
    const cerradas = [...faqEs(null), ...faqEn(null), ...IDIOMAS.flatMap((l) => pricingFaq(l, null))].map((q) => q.a).join("\n");
    expect(cerradas).toMatch(/Todavía no\./);
    expect(cerradas).not.toMatch(/se publicarán cuando se abra|will be published when sales open|will be listed here/);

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

  it("vendemos en todo el mundo y la licencia vale en todos tus ordenadores, en los dos idiomas", () => {
    for (const v of [null, venta]) {
      const es = faqEs(v);
      const en = faqEn(v);
      expect([...es, ...en].map((q) => q.a).join("\n")).not.toMatch(/Unión Europea|European Union|Reino Unido|United Kingdom|se concretará|will be defined/);
      expect(es.find((q) => q.q === "¿Podré usarlo en varios ordenadores?")?.a).toMatch(/^Sí\. .*todos tus ordenadores, sin límite de equipos.*no la compartas/);
      expect(en.find((q) => q.q === "Will I be able to use it on multiple computers?")?.a).toMatch(/^Yes\. .*all your computers, with no limit on devices.*do not share it/);
    }
    expect(faqEs(venta)[0].a).toContain("Vendemos en todo el mundo, en los países donde Paddle puede vender");
    expect(faqEn(venta)[0].a).toContain("We sell worldwide, in every country where Paddle can sell");
  });

  async function conEntorno(abierta: boolean) {
    vi.resetModules();
    for (const [k, v] of Object.entries(VENTA_SANDBOX)) vi.stubEnv(k, abierta ? v : "");
    const { RUTAS_FIJAS_EN } = await import("@/lib/locale");
    const sitemap = (await import("@/app/sitemap")).default;
    return { rutas: RUTAS_FIJAS_EN, urls: sitemap().map((p) => p.url) };
  }

  it("/devoluciones entra siempre en el inglés y en el sitemap; /comprar, solo con venta en el inglés", async () => {
    for (const abierta of [false, true]) {
      const { rutas, urls } = await conEntorno(abierta);
      expect(rutas).toContain("/devoluciones");
      expect(urls.filter((u) => u.includes("/devoluciones")).length).toBe(2);
      expect(rutas.includes("/comprar")).toBe(abierta);
    }
  }, 30_000);
});
