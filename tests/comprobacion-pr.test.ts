import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Cloudflare Pages publica cada commit de `main` sin pasar por ninguna de
 * nuestras comprobaciones: las corre `comprobar.yml`, en cada PR y en cada push
 * a `main`, sobre el sitio compilado igual que lo compila Cloudflare. Si se
 * compila con otra dirección o con prefijo, el verde de aquí no dice nada de lo
 * que se publica.
 */
const RAIZ = join(import.meta.dirname, "..");
const flujo = (nombre: string) => readFileSync(join(RAIZ, ".github/workflows", nombre), "utf8");
const despliegue = flujo("deploy.yml");
const pr = flujo("comprobar.yml");

const comandos = (yml: string) =>
  [...yml.matchAll(/^\s*(?:-\s*)?run:\s*(.+?)\s*$/gm)].map((m) => m[1]);
const valor = (yml: string, clave: string) =>
  yml.match(new RegExp(`^\\s*${clave}:\\s*(.+?)\\s*$`, "m"))?.[1];

describe("comprobar.yml comprueba lo que publica Cloudflare", () => {
  it("corre en cada PR y en cada push a main, sin secretos ni permiso de escritura", () => {
    expect(pr).toMatch(/^on:\s*\n\s+pull_request:/m);
    expect(pr).toMatch(/^\s+push:\s*\n\s+branches:\s*\[main\]/m);
    expect(pr).not.toMatch(/secrets\./);
    expect(pr).not.toMatch(/:\s*write\b/);
  });

  it("compila para la raíz de countpips.com, como Cloudflare", () => {
    expect(valor(pr, "NEXT_PUBLIC_SITE_URL")).toBe("https://countpips.com");
    expect(pr).not.toMatch(/NEXT_PUBLIC_BASE_PATH/);
  });

  it("pasa las cuatro puertas y las auditorías de out/", () => {
    const corre = comandos(pr);
    for (const c of [
      "bun run typecheck",
      "bun run lint",
      "bun run test",
      "bun run build",
      "node scripts/humo.mjs --serve out",
      "node scripts/teclado.mjs --serve out",
      "node scripts/cabeceras.mjs --serve out",
    ]) expect(corre).toContain(c);
    expect(corre.some((c) => c.includes("node scripts/metadatos.mjs out"))).toBe(true);
  });

  // El paso «Pruebas» va antes de compilar y salta las pruebas que leen `out/`:
  // solo cuentan las que un paso posterior corre con `COMPROBAR_OUT=1`.
  it("corre con COMPROBAR_OUT=1 cada prueba que lee out/", () => {
    const leenOut = readdirSync(join(RAIZ, "tests"), { recursive: true, encoding: "utf8" })
      .map((f) => f.replace(/\\/g, "/"))
      .filter((f) => f.endsWith(".test.ts") && f !== "comprobacion-pr.test.ts")
      .filter((f) => readFileSync(join(RAIZ, "tests", f), "utf8").includes("COMPROBAR_OUT"))
      .map((f) => `tests/${f}`);
    const sobreOut = comandos(pr)
      .filter((c) => c.includes("COMPROBAR_OUT=1"))
      .flatMap((c) => c.match(/tests\/\S+\.test\.ts/g) ?? []);
    expect(leenOut).toContain("tests/dominio-propio.test.ts");
    expect(leenOut.filter((t) => !sobreOut.includes(t))).toEqual([]);
  });

  // Con la venta abierta cambian páginas, textos y la política de contenido. Las
  // variables salen del mismo fichero que usan las pruebas, no de una copia, y
  // van a `$GITHUB_ENV`: valen para cada paso posterior, compilar y probar.
  it("después, todo otra vez con la venta de prueba: compila, toda la batería sobre out/ y las auditorías", () => {
    const corre = comandos(pr);
    const abre = corre.indexOf('bun tests/utils/venta-sandbox.ts >> "$GITHUB_ENV"');
    const despues = corre.slice(abre + 1);
    expect(abre).toBeGreaterThan(corre.lastIndexOf("node scripts/humo.mjs --serve out"));
    expect(despues[0]).toBe("bun run build");
    expect(despues).toContain("COMPROBAR_OUT=1 bun run test");
    const todo = despues.join(" && ");
    for (const c of ["metadatos", "enlaces", "cifras", "rotulos", "equipaje"]) expect(todo).toContain(`node scripts/${c}.mjs out`);
    for (const c of ["toque", "teclado", "cabeceras"]) expect(todo).toContain(`node scripts/${c}.mjs --serve out`);
  });
});

/** Bloque de un trabajo de `jobs:` (desde su nombre hasta el siguiente trabajo). */
const trabajo = (yml: string, nombre: string) => {
  const jobs = yml.slice(yml.search(/^jobs:\s*$/m));
  const inicio = jobs.search(new RegExp(`^  ${nombre}:\\s*$`, "m"));
  if (inicio < 0) return "";
  const resto = jobs.slice(inicio + 1);
  const fin = resto.search(/^  [A-Za-z_-]+:\s*$/m);
  return fin < 0 ? jobs.slice(inicio) : jobs.slice(inicio, inicio + 1 + fin);
};
const cabecera = (yml: string) => yml.slice(0, yml.search(/^jobs:\s*$/m));

describe("deploy.yml solo publica la redirección de la copia antigua", () => {
  it("sube la carpeta de la redirección, como portada y como 404, sin compilar ni ejecutar el proyecto", () => {
    const build = trabajo(despliegue, "build");
    expect(build).toMatch(/redireccion-github-pages\/index\.html/);
    expect(build).toMatch(/404\.html/);
    expect(trabajo(despliegue, "deploy")).toMatch(/deploy-pages/);
    expect(despliegue).not.toMatch(/\b(bun|bunx|npm|npx|node)\s/);
  });

  it("publicar en Pages (pages: write, id-token: write) solo lo puede el trabajo «deploy»", () => {
    expect(cabecera(despliegue)).not.toMatch(/pages:\s*write|id-token:\s*write/);
    expect(trabajo(despliegue, "build")).not.toMatch(/pages:\s*write|id-token:\s*write/);
    expect(trabajo(despliegue, "deploy")).toMatch(/pages:\s*write/);
    expect(trabajo(despliegue, "deploy")).toMatch(/id-token:\s*write/);
  });

  it("el checkout no guarda el token", () => {
    expect(trabajo(despliegue, "build")).toMatch(/uses:\s*actions\/checkout@\S+[^\n]*\n\s+with:\s*\n\s+persist-credentials:\s*false/);
  });
});
