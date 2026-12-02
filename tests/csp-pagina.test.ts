import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { configuracionVenta } from "@/lib/venta";

/**
 * GitHub Pages no deja poner cabeceras: la política de contenido de cada página
 * viaja en una `<meta http-equiv>` que escribe `postbuild.mjs`, con la huella
 * (sha256) de cada script en línea de ESA página y sin `'unsafe-inline'`. En el
 * dominio propio se suma a la de `_headers` y manda la más estricta. Se calcula
 * aquí la huella por separado para no fiarse del mismo código que la escribe.
 */
const OUT = join(process.cwd(), "out");
/** Sin variables de venta, postbuild borra la compra: su presencia dice qué compilación es. */
const CON_VENTA = existsSync(join(OUT, "comprar", "index.html"));
const PAGINAS_CON_PADDLE = /^(?:(?:en|pt|fr|de|it)\/)?(?:pricing|comprar)\/index\.html$/;

const paginas = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === "_next" ? [] : paginas(join(dir, e.name))) : e.name.endsWith(".html") ? [join(dir, e.name)] : [],
  );

const metaCsp = (html: string) =>
  [...html.matchAll(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]*)"\s*\/?>/gi)].map((m) => m[1]);
const directiva = (csp: string, nombre: string) =>
  csp.split(";").map((d) => d.trim().split(/\s+/)).find((d) => d[0] === nombre)?.slice(1) ?? null;
/** Todo script sin `src` que no sea JSON-LD cuenta como ejecutable: más estricto que
 *  `csp.ts` a propósito, para no repetir su criterio (un bloque de datos nuevo pediría huella). */
const enLinea = (html: string) =>
  [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)]
    .filter(([, attrs]) => !/(^|\s)src\s*=/i.test(attrs))
    .filter(([, attrs]) => !/(^|\s)type\s*=\s*["']?\s*application\/ld\+json/i.test(attrs))
    .map(([, , cuerpo]) => cuerpo);
const huella = (s: string) => `'sha256-${createHash("sha256").update(s, "utf8").digest("base64")}'`;

// Sin `out/` se salta, salvo con `COMPROBAR_OUT=1` (los flujos de GitHub, tras compilar).
describe.skipIf(!existsSync(OUT) && process.env.COMPROBAR_OUT !== "1")("política de contenido en cada página", () => {
  let html: [string, string][] = [];
  beforeAll(() => {
    html = paginas(OUT).map((f) => [f.slice(OUT.length + 1).replace(/\\/g, "/"), readFileSync(f, "utf8")]);
  });

  it("hay páginas que mirar", () => {
    expect(html.length).toBeGreaterThan(50);
  });

  // En los flujos, las mismas variables compilan y prueban: si la venta de prueba
  // no llegara a la compilación, todo lo de abajo pasaría por la rama sin venta.
  it.runIf(process.env.COMPROBAR_OUT === "1")("la compilación es la que dicen las variables de venta", () => {
    expect(CON_VENTA).toBe(configuracionVenta(process.env) !== null);
  });

  // Si `postbuild` no la escribe, queda el marcador de `public/_headers`: el navegador
  // ignora la política inválida, la de cada página sigue y nadie lo ve, pero en el
  // dominio propio se pierde `frame-ancestors`.
  it("out/_headers lleva la política de verdad, con frame-ancestors", () => {
    const lineas = readFileSync(join(OUT, "_headers"), "utf8").match(/^[ \t]+Content-Security-Policy:[^\r\n]*/gm) ?? [];
    expect(lineas).toHaveLength(1);
    const csp = (lineas[0] ?? "").replace(/^\s+Content-Security-Policy:\s*/, "");
    expect(directiva(csp, "default-src")).toEqual(["'self'"]);
    expect(directiva(csp, "frame-ancestors")).toEqual(["'none'"]);
    expect(directiva(csp, "object-src")).toEqual(["'none'"]);
  });

  it("cada página lleva una sola, antes de cualquier script, hoja o estilo", () => {
    const mal = html.flatMap(([ruta, h]) => {
      const n = metaCsp(h).length;
      if (n !== 1) return [`${ruta}: ${n} metas de CSP`];
      const meta = h.search(/<meta\s+http-equiv="Content-Security-Policy"/i);
      const primero = h.search(/<(script|link|style)\b/i);
      return primero >= 0 && primero < meta ? [`${ruta}: la CSP llega tarde`] : [];
    });
    expect(mal).toEqual([]);
  });

  it("los scripts solo corren con su huella: sin 'unsafe-inline' ni 'unsafe-eval'", () => {
    const mal = html.flatMap(([ruta, h]) => {
      const csp = metaCsp(h)[0] ?? "";
      const scripts = directiva(csp, "script-src") ?? [];
      const problemas: string[] = [];
      for (const prohibido of ["'unsafe-inline'", "'unsafe-eval'", "'unsafe-hashes'", "*", "data:", "blob:", "http:", "https:"]) {
        if (scripts.includes(prohibido)) problemas.push(`script-src admite ${prohibido}`);
      }
      const sinHuella = enLinea(h).filter((s) => !scripts.includes(huella(s)));
      if (sinHuella.length) problemas.push(`${sinHuella.length} script(s) en línea sin su huella`);
      const sobran = scripts.filter((s) => s.startsWith("'sha256-")).length - new Set(enLinea(h).map(huella)).size;
      if (sobran > 0) problemas.push(`${sobran} huella(s) de scripts que la página no tiene`);
      return problemas.map((p) => `${ruta}: ${p}`);
    });
    expect(mal).toEqual([]);
  });

  it("cierra lo que no se usa: plugins, <base>, formularios ajenos y todo lo no declarado", () => {
    const mal = html.flatMap(([ruta, h]) => {
      const csp = metaCsp(h)[0] ?? "";
      const esperado: [string, string[]][] = [
        ["default-src", ["'self'"]],
        ["object-src", ["'none'"]],
        ["base-uri", ["'none'"]],
        ["form-action", ["'self'"]],
      ];
      return esperado
        .filter(([d, v]) => JSON.stringify(directiva(csp, d)) !== JSON.stringify(v))
        .map(([d, v]) => `${ruta}: ${d} debería ser ${v.join(" ")} y es ${directiva(csp, d)?.join(" ") ?? "(falta)"}`);
    });
    expect(mal).toEqual([]);
  });

  it("no lleva lo que una meta no puede aplicar (el navegador lo ignora y avisa en consola)", () => {
    const mal = html.filter(([, h]) => /(^|;)\s*(frame-ancestors|report-uri|sandbox)(\s|;|$)/.test(metaCsp(h)[0] ?? "")).map(([r]) => r);
    expect(mal).toEqual([]);
  });

  it("ningún manejador en atributo (onclick=…): la política lo bloquearía", () => {
    const mal = html.filter(([, h]) => /<[a-z][^>]*\son[a-z]+\s*=/i.test(h.replace(/<script\b[\s\S]*?<\/script>/gi, ""))).map(([r]) => r);
    expect(mal).toEqual([]);
  });

  // Los datos estructurados van con `JSON.stringify` dentro de un <script>, que no
  // escapa `<`: un texto con `</script>` cerraría el bloque y lo que siguiera sería HTML.
  it("los datos estructurados son JSON válido y no pueden cerrar su <script>", () => {
    const mal = html.flatMap(([ruta, h]) =>
      [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)].flatMap(([, json]) => {
        if (/</.test(json)) return [`${ruta}: lleva «<»`];
        try {
          JSON.parse(json);
          return [];
        } catch {
          return [`${ruta}: no es JSON`];
        }
      }),
    );
    expect(mal).toEqual([]);
  });

  // Con la venta abierta, Paddle (script, hoja y marco) solo se admite donde se
  // carga: la página de compra y la de precios de cada idioma. Sin venta, en ninguna.
  const conPaddle = () => html.filter(([, h]) => /paddle\.com/.test(metaCsp(h)[0] ?? "")).map(([r]) => r);

  it("Paddle no entra en la política de ninguna otra página", () => {
    expect(conPaddle().filter((r) => !PAGINAS_CON_PADDLE.test(r))).toEqual([]);
  });

  it.skipIf(CON_VENTA)("sin venta, Paddle no entra en ninguna política", () => {
    expect(conPaddle()).toEqual([]);
  });

  it.skipIf(!CON_VENTA)("con venta, compra y precios llevan el script, la hoja y el marco de Paddle en cada idioma", () => {
    const paginas = html.filter(([r]) => PAGINAS_CON_PADDLE.test(r));
    expect(paginas).toHaveLength(12);
    const faltan = paginas.flatMap(([r, h]) =>
      ["script-src", "style-src", "frame-src"]
        .filter((d) => !(directiva(metaCsp(h)[0] ?? "", d) ?? []).some((v) => /^https:\/\/[a-z-]+\.paddle\.com$/.test(v)))
        .map((d) => `${r} ${d}`),
    );
    expect(faltan).toEqual([]);
  });

  // Fuera de la compra y de precios la <meta> no admite Paddle, y una navegación
  // de cliente conserva la <meta> de la página de la que se sale.
  it.skipIf(!CON_VENTA)("a la compra se entra cargando el documento: todo enlace a /comprar va sin transición", () => {
    const enlaces = html.flatMap(([r, h]) =>
      [...h.matchAll(/<a\b[^>]*>/gi)].map((m) => [r, m[0]] as const).filter(([, a]) => /\shref="[^"]*\/comprar\/?[?#"]/.test(a)),
    );
    expect(enlaces.length).toBeGreaterThan(0);
    expect(enlaces.filter(([, a]) => !/\sdata-sin-transicion[\s=>]/.test(a)).map(([r, a]) => `${r}: ${a}`)).toEqual([]);
  });

  it("al salir hacia otro sitio solo viaja el origen, nunca la ruta", () => {
    const mal = html
      .filter(([, h]) => !/<meta\s+name="referrer"\s+content="strict-origin-when-cross-origin"\s*\/?>/i.test(h))
      .map(([r]) => r);
    expect(mal).toEqual([]);
  });
});
