import { describe, expect, it } from "vitest";
import { faqEn, faqEs, pricingFaq } from "@/lib/faq";
import { SUBTITULO_PRIVACIDAD, documentoPorSlug } from "@/lib/legal/documentos";
import type { Lang } from "@/lib/locale";
import { configuracionVenta } from "@/lib/venta";
import { VENTA_SANDBOX } from "./utils/venta-sandbox";

// El formulario de acceso anticipado se cerró, pero sus solicitudes siguen
// guardadas: la política de privacidad las cubre en pasado y la FAQ ya no
// habla de él.

describe("la privacidad sigue cubriendo las solicitudes ya recibidas", () => {
  const privacidad = documentoPorSlug("privacidad")!;
  const filas = privacidad.secciones
    .flatMap((s) => s.bloques)
    .flatMap((b) => (b.tipo === "tabla" ? b.filas : []));
  const fila = filas.find((f) => /^Solicitud de acceso anticipado/.test(f.es[0]))!;

  it("la tabla de formularios conserva la fila, marcada como cerrada, y nombra los dos destinos", () => {
    expect(fila).toBeDefined();
    expect(fila.es[0]).toMatch(/cerrado/);
    expect(fila.en[0]).toMatch(/closed/);
    for (const destino of [fila.es[2], fila.en[2]]) {
      expect(destino).toMatch(/endpoint/);
      expect(destino).toMatch(/Web3Forms/);
    }
  });

  it("dice cuánto se conservan y cómo borrarlas", () => {
    const texto = JSON.stringify(privacidad);
    expect(texto).toMatch(/Solicitud de acceso anticipado \(formulario ya cerrado\): se conserva/);
    expect(texto).toMatch(/Early-access application \(form now closed\): kept/);
    const cookies = JSON.stringify(documentoPorSlug("cookies"));
    expect(cookies).toMatch(/suprimir una solicitud de acceso anticipado ya enviada/);
  });

  it.each([
    ["es", SUBTITULO_PRIVACIDAD.es, privacidad.entradaEs, /idioma/, /p[aá]gina o campa[ñn]a/, /ya (est[aá] )?cerrado/],
    ["en", SUBTITULO_PRIVACIDAD.en, privacidad.entradaEn, /language/, /page or campaign/, /(now )?closed/],
  ])("%s: el subtítulo y la entrada dicen lo mismo de lo guardado", (_, subtitulo, entrada, idioma, origen, cerrado) => {
    for (const texto of [subtitulo, entrada]) {
      expect(texto, texto).toMatch(idioma);
      expect(texto, texto).toMatch(origen);
      expect(texto, texto).toMatch(cerrado);
    }
  });
});

describe("la FAQ ya no habla del formulario de acceso anticipado", () => {
  const LANGS: Lang[] = ["es", "en", "pt", "fr", "de", "it"];
  const ACCESO = /acceso anticipado|early[- ]access|acesso antecipado|accès anticipé|Vorabzugang|accesso anticipato|\/beta/i;

  const venta = configuracionVenta(VENTA_SANDBOX);

  it.each([
    ["sin venta", null],
    ["con venta", venta],
  ])("%s: ni las preguntas ni sus enlaces ni sus respuestas lo nombran", (_, v) => {
    for (const q of [...faqEs(v), ...faqEn(v)]) {
      expect(JSON.stringify(q), q.q).not.toMatch(ACCESO);
    }
    for (const lang of LANGS) {
      for (const q of pricingFaq(lang, v)) expect(JSON.stringify(q), `${lang}: ${q.q}`).not.toMatch(ACCESO);
    }
  });

  it("sin venta, la FAQ dice con sobriedad que la compra se abrirá en la página de precios", () => {
    expect(faqEs(null).find((q) => q.q === "¿Ya se puede comprar?")!.a).toMatch(/página de precios/);
    expect(faqEn(null).find((q) => q.q === "Can I buy it yet?")!.a).toMatch(/pricing page/);
  });

  it("el formulario de contacto es el único que se describe", () => {
    const es = faqEs(null).find((q) => q.q === "¿Qué datos pide esta web?")!.a;
    const en = faqEn(null).find((q) => q.q === "What data does this website ask for?")!.a;
    expect(es).toMatch(/formulario de contacto pide nombre, email y mensaje/);
    expect(en).toMatch(/contact form asks for name, email and message/);
  });
});
