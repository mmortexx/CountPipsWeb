import { describe, expect, it } from "vitest";
import { fuentesDeRuta } from "@/lib/fechas";
import { LOCALIZED_PATHS } from "@/lib/rutas-en";

// La fecha del sitemap es la del último cambio en lo que la página dice. Un
// componente que dibujan casi todas (la cabecera, la llamada final) es marco:
// si contara, retocar su maqueta fecharía de nuevo todo el sitio el mismo día
// y los buscadores dejarían de creerse las fechas.
describe("las fuentes que fechan cada página del sitemap", () => {
  const paginas = LOCALIZED_PATHS.filter((r) => !/^\/(glosario|herramientas)\/./.test(r));

  it("hay páginas que medir", () => {
    expect(paginas.length).toBeGreaterThan(15);
  });

  it("ningún componente ni módulo compartido por más de la mitad cuenta como fuente", () => {
    const cuenta = new Map<string, number>();
    for (const r of paginas) {
      for (const f of fuentesDeRuta(r)) if (!f.startsWith("src/app")) cuenta.set(f, (cuenta.get(f) ?? 0) + 1);
    }
    const marco = [...cuenta].filter(([, n]) => n > paginas.length / 2).map(([f, n]) => `${f}: ${n}/${paginas.length}`);
    expect(marco).toEqual([]);
  });

  it("lo que solo dibuja una familia sigue contando", () => {
    expect(fuentesDeRuta("/privacidad")).toContain("src/lib/legal/documentos.ts");
    expect(fuentesDeRuta("/glosario/drawdown")).toContain("src/lib/glosario.ts");
  });
});
