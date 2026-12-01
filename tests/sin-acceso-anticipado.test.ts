import { beforeAll, describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

// El acceso anticipado se cerró al abrir la venta: ninguna página lo ofrece ni
// enlaza a /beta, y quien llegue por un enlace viejo acaba en precios.
const SALIDA = join(process.cwd(), "out");
const ACCESO = /acceso anticipado|early[\s-]access|acesso antecipado|accès anticipé|vorabzugang|accesso anticipato/i;
const A_BETA = /\shref="[^"]*\/beta\/?(?:[?#][^"]*)?"/i;
// Las solicitudes ya recibidas siguen guardadas: la privacidad y las cookies las cubren, en pasado.
const LEGALES = new Set(["privacidad/index.html", "en/privacidad/index.html", "cookies/index.html", "en/cookies/index.html"]);

function paginas(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = join(dir, e.name);
    if (e.isDirectory()) return paginas(ruta);
    return e.name.endsWith(".html") ? [ruta] : [];
  });
}

const hay = existsSync(SALIDA);
let html: [string, string][] = [];
let redirecciones = "";

beforeAll(() => {
  if (!hay) return;
  html = paginas(SALIDA).map((f) => [relative(SALIDA, f).replace(/\\/g, "/"), readFileSync(f, "utf8")]);
  const r = join(SALIDA, "_redirects");
  redirecciones = existsSync(r) ? readFileSync(r, "utf8") : "";
});

describe.skipIf(!hay && process.env.COMPROBAR_OUT !== "1")("sin acceso anticipado en out/", () => {
  it("se ha compilado", () => {
    expect(hay, "falta compilar: `bun run build`").toBe(true);
    expect(html.length).toBeGreaterThan(100);
  });

  it("ninguna página lo nombra en ninguno de los seis idiomas", () => {
    const fallos = html.flatMap(([f, t]) => {
      const m = LEGALES.has(f) ? null : t.match(ACCESO);
      return m ? [`${f}: «${m[0]}»`] : [];
    });
    expect(fallos).toEqual([]);
  });

  it("la privacidad sigue cubriendo las solicitudes recibidas, como formulario cerrado", () => {
    const paginas = new Map(html);
    expect(paginas.get("privacidad/index.html")).toMatch(/acceso anticipado \(formulario cerrado\)/i);
    expect(paginas.get("en/privacidad/index.html")).toMatch(/early-access application \(form closed\)/i);
  });

  it("ninguna página enlaza a /beta", () => {
    const fallos = html.flatMap(([f, t]) => {
      const m = t.match(A_BETA);
      return m ? [`${f}:${m[0]}`] : [];
    });
    expect(fallos).toEqual([]);
    expect(existsSync(join(SALIDA, "beta"))).toBe(false);
    expect(existsSync(join(SALIDA, "en", "beta"))).toBe(false);
    expect(readFileSync(join(SALIDA, "sitemap.xml"), "utf8")).not.toMatch(/\/beta\//);
  });

  it("/beta y /en/beta redirigen con 301 a los precios de su idioma", () => {
    const reglas = redirecciones
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("#"))
      .map((l) => l.split(/\s+/));
    for (const [origen, destino] of [
      ["/beta", "/pricing/"],
      ["/beta/", "/pricing/"],
      ["/en/beta", "/en/pricing/"],
      ["/en/beta/", "/en/pricing/"],
    ]) {
      expect(reglas.find((r) => r[0] === origen), origen).toEqual([origen, destino, "301"]);
      expect(existsSync(join(SALIDA, destino, "index.html")), destino).toBe(true);
    }
  });
});
