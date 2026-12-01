import { describe, expect, it } from "vitest";
import { SECCIONES_GUIA, textoDe, type Trozo } from "@/lib/guia";
import { TERMINOS } from "@/lib/glosario";
import { HERRAMIENTAS } from "@/lib/herramientas";
import { RUTAS_FIJAS_EN } from "@/lib/locale";

const enlaces = (trozos: Trozo[]) => trozos.filter((t) => typeof t !== "string").map((t) => (t as { href: string }).href);

const RUTAS = new Set([
  ...RUTAS_FIJAS_EN,
  ...TERMINOS.map((t) => `/glosario/${t.slug}`),
  ...HERRAMIENTAS.map((h) => `/herramientas/${h.slug}`),
]);

describe("guía del diario de trading", () => {
  it("cada sección tiene ancla propia y título en los dos idiomas", () => {
    const ids = SECCIONES_GUIA.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SECCIONES_GUIA) {
      expect(s.tituloEs.trim(), s.id).not.toBe("");
      expect(s.tituloEn.trim(), s.id).not.toBe("");
    }
  });

  it("español e inglés dicen lo mismo: mismos bloques, mismos puntos y los mismos enlaces en el mismo orden", () => {
    for (const s of SECCIONES_GUIA) {
      for (const [j, b] of s.bloques.entries()) {
        const donde = `${s.id} bloque ${j}`;
        if (b.tipo === "parrafo") {
          expect(textoDe(b.es).trim(), donde).not.toBe("");
          expect(textoDe(b.en).trim(), donde).not.toBe("");
          expect(enlaces(b.en), donde).toEqual(enlaces(b.es));
        } else {
          expect(b.en.length, donde).toBe(b.es.length);
          b.es.forEach((punto, k) => expect(enlaces(b.en[k]), `${donde} punto ${k}`).toEqual(enlaces(punto)));
        }
      }
    }
  });

  it("cada enlace lleva a una página que existe en los dos idiomas", () => {
    const todos = SECCIONES_GUIA.flatMap((s) => s.bloques).flatMap((b) =>
      b.tipo === "parrafo" ? enlaces(b.es) : b.es.flatMap(enlaces),
    );
    expect(todos.length).toBeGreaterThan(0);
    for (const href of todos) expect(RUTAS.has(href), href).toBe(true);
  });
});
