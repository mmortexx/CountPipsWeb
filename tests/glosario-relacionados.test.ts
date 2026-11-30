import { describe, expect, it } from "vitest";
import { TERMINOS, relacionados, terminosPorCategoria } from "@/lib/glosario";

// «De la misma familia» es el único enlace de cuerpo que reciben muchas fichas.
// Si el giro no reparte, unas fichas acaparan los enlaces y otras no reciben
// ninguno: con la lista sin ordenar, 19 de 57 se quedaban en cero.
describe("los términos relacionados del glosario", () => {
  it("cada ficha aparece en tantas listas como vecinos enseña cada una", () => {
    const entrantes = new Map(TERMINOS.map((t) => [t.slug, 0]));
    for (const t of TERMINOS) for (const r of relacionados(t.slug)) entrantes.set(r.slug, entrantes.get(r.slug)! + 1);
    const fallos = TERMINOS.filter((t) => {
      const esperado = Math.min(4, terminosPorCategoria(t.category).length - 1);
      return entrantes.get(t.slug) !== esperado;
    }).map((t) => `${t.slug}: ${entrantes.get(t.slug)}`);
    expect(fallos).toEqual([]);
  });

  it("ninguna lista se repite ni se enlaza a sí misma", () => {
    for (const t of TERMINOS) {
      const slugs = relacionados(t.slug).map((r) => r.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
      expect(slugs).not.toContain(t.slug);
    }
  });
});
