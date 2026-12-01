import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

/**
 * La copia antigua de GitHub Pages ya no publica el sitio: cada dirección vieja
 * (`mmortexx.github.io/CountPipsWeb/...`) lleva a la misma página del dominio,
 * y el buscador la deja de mostrar. `deploy.yml` publica esta página como
 * `index.html` y como `404.html`, que GitHub Pages sirve para cualquier ruta.
 */
const RAIZ = join(import.meta.dirname, "..");
const html = readFileSync(join(RAIZ, "redireccion-github-pages", "index.html"), "utf8");
const comprobar = readFileSync(join(RAIZ, ".github", "workflows", "comprobar.yml"), "utf8");
const DOMINIO = comprobar.match(/^\s*NEXT_PUBLIC_SITE_URL:\s*(\S+)\s*$/m)?.[1];

const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1] ?? "";

function destino(pathname: string, search = "", hash = "") {
  let llevado = "";
  const location = { pathname, search, hash, replace: (url: string) => (llevado = url) };
  runInNewContext(script, { location });
  return llevado;
}

describe("la copia de GitHub Pages redirige al dominio", () => {
  it("lleva al mismo dominio que publica Cloudflare", () => {
    expect(DOMINIO).toBe("https://countpips.com");
    expect(destino("/CountPipsWeb/")).toBe(`${DOMINIO}/`);
  });

  it.each([
    ["/CountPipsWeb", "", "", "/"],
    ["/CountPipsWeb/demo/", "", "", "/demo/"],
    ["/CountPipsWeb/en/pricing/", "?utm_source=x", "#planes", "/en/pricing/?utm_source=x#planes"],
    ["/CountPipsWeb/glosario/drawdown/", "", "", "/glosario/drawdown/"],
    ["/CountPipsWebFoo/demo/", "", "", "/CountPipsWebFoo/demo/"],
  ])("%s%s%s → la misma ruta en el dominio", (ruta, search, hash, esperado) => {
    expect(destino(ruta, search, hash)).toBe(`${DOMINIO}${esperado}`);
  });

  it("sin JavaScript también lleva al dominio, y el buscador no la indexa", () => {
    expect(html).toMatch(new RegExp(`<noscript><meta http-equiv="refresh" content="0; url=${DOMINIO}/"></noscript>`));
    expect(html).toContain(`<link rel="canonical" href="${DOMINIO}/">`);
    expect(html).toContain('<meta name="robots" content="noindex">');
  });
});
