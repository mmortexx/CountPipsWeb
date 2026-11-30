import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { IDIOMAS_NUEVOS, RUTAS_NUEVOS_IDIOMAS, TABLA_IDIOMAS } from "@/lib/locale";

// En pt, fr, de e it casi todo enlaza a la versión inglesa (regla 7). Cada
// enlace que cae en otro idioma lo declara con `hreflang`, para que el
// navegador, los lectores de pantalla y los buscadores sepan adónde lleva.
const SALIDA = join(process.cwd(), "out");
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function idiomaDeRuta(ruta: string): string {
  const sinBase = BASE && ruta.startsWith(BASE) ? ruta.slice(BASE.length) || "/" : ruta;
  const i = TABLA_IDIOMAS.find((x) => x.prefijo && (sinBase === x.prefijo || sinBase.startsWith(`${x.prefijo}/`)));
  return (i ?? TABLA_IDIOMAS[0]).htmlLang;
}

describe("los enlaces que cambian de idioma lo declaran", () => {
  it("en las páginas de pt, fr, de e it sobre out/", (ctx) => {
    if (!existsSync(SALIDA)) {
      expect(process.env.COMPROBAR_OUT, "falta compilar: `bun run build`").not.toBe("1");
      ctx.skip();
      return;
    }
    const fallos: string[] = [];
    let cruzados = 0;
    for (const codigo of IDIOMAS_NUEVOS) {
      const propio = TABLA_IDIOMAS.find((i) => i.codigo === codigo)!.htmlLang;
      for (const ruta of RUTAS_NUEVOS_IDIOMAS) {
        const fichero = join(SALIDA, codigo, ruta === "/" ? "" : ruta, "index.html");
        const html = readFileSync(fichero, "utf8");
        for (const [etiqueta] of html.matchAll(/<a\b[^>]*>/g)) {
          const href = etiqueta.match(/\shref="(\/[^"#?]*)/)?.[1];
          if (!href || href.startsWith("//")) continue;
          const destino = idiomaDeRuta(href);
          if (destino === propio) continue;
          cruzados++;
          const declarado = etiqueta.match(/\shreflang="([^"]*)"/i)?.[1];
          if (declarado !== destino) fallos.push(`/${codigo}${ruta} → ${href}: hreflang=${declarado ?? "(ninguno)"}`);
        }
      }
    }
    expect(cruzados).toBeGreaterThan(20);
    expect([...new Set(fallos)]).toEqual([]);
  });
});
