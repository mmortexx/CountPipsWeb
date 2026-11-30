import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { diaDelCommit } from "./dia-del-commit";
import { TABLA_IDIOMAS } from "./locale";

/**
 * Fecha de la última actualización del sitio, para el sitemap y los datos
 * estructurados: la del último commit. No vale `new Date()` (cada compilación
 * daría un mapa distinto sin cambios) ni una fecha escrita a mano (se congela
 * y miente). Sin git se usa el respaldo: compilar no puede fallar por fechar.
 */

/** Último recurso: solo se usa si `git` no responde. */
const RESPALDO = "2026-08-01T00:00:00.000Z";

function leerFechaDeGit(): Date | null {
  try {
    // `execFileSync` y no `execSync`: sin intérprete de comandos, y arranca antes.
    const iso = execFileSync("git", ["log", "-1", "--format=%cI"], {
      encoding: "utf8",
      // Fuera de un repositorio git escribe en stderr; no es un problema aquí.
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 5_000,
    }).trim();
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
}

/** Se calcula una vez al cargar el módulo: el sitemap la pide para cada dirección. */
export const ULTIMA_ACTUALIZACION: Date = leerFechaDeGit() ?? new Date(RESPALDO);

/** La misma fecha en `AAAA-MM-DD`, que es lo que piden los datos estructurados. */
export const ULTIMA_ACTUALIZACION_ISO: string = ULTIMA_ACTUALIZACION.toISOString().slice(0, 10);

/**
 * Fecha de primera publicación (`datePublished`): la del primer commit. Es
 * constante porque el primer commit no cambia; si se reescribe la historia,
 * hay que actualizarla a mano.
 */
export const PUBLICACION_ISO = "2026-07-20";

function git(args: string[]): string {
  return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 5_000 }).trim();
}

let superficial: boolean | undefined;
/** En un clon superficial cada fichero parece tocado en el único commit que hay. */
function esSuperficial(): boolean {
  if (superficial === undefined) {
    try {
      superficial = git(["rev-parse", "--is-shallow-repository"]) !== "false";
    } catch {
      superficial = true;
    }
  }
  return superficial;
}

const memo = new Map<string, string | null>();

/**
 * Día (`AAAA-MM-DD`) del último commit que tocó alguna de estas rutas del
 * repositorio. `null` sin git o en un clon superficial: ahí no hay fecha real
 * que dar, y una inventada es peor que ninguna.
 */
export function fechaDeFuentes(fuentes: readonly string[]): string | null {
  const clave = fuentes.join("|");
  if (memo.has(clave)) return memo.get(clave) ?? null;
  let dia: string | null = null;
  if (!esSuperficial()) {
    try {
      // `--literal-pathspecs`: `[termino]` es una carpeta, no un patrón.
      dia = diaDelCommit(git(["--literal-pathspecs", "log", "-1", "--format=%cI", "--", ...fuentes])) || null;
    } catch {
      dia = null;
    }
  }
  memo.set(clave, dia);
  return dia;
}

/** Lo que la página no importa directamente pero dibuja. */
const FUENTES_EXTRA: Record<string, readonly string[]> = {
  "/demo": ["src/components/demo"],
  "/glosario": ["src/lib/glosario-ampliado.ts"],
};

/**
 * Fontanería y marco que importa casi todo: no cambian lo que dice una página,
 * y si contaran, retocar su maqueta fecharía de nuevo todo el sitio. La prueba
 * `sitemap-fuentes` avisa si aparece otro.
 */
const FONTANERIA =
  /^@\/(?:lib\/(?:i18n|locale|site|fechas|utils|tarjeta-social)|components\/(?:layout\/PageHeader|marketing\/FinalCTANew))$/;

/**
 * Los `@/components/…` y `@/lib/…` que importan los ficheros de estas carpetas
 * (o el propio fichero), resueltos a su fichero. Un solo nivel: lo que la
 * página dibuja por sí misma, no lo que arrastra cada pieza.
 */
function importados(rutas: readonly string[]): string[] {
  const ficheros = rutas.flatMap((r) => {
    if (!existsSync(r)) return [];
    if (!statSync(r).isDirectory()) return [r];
    return readdirSync(r)
      .filter((f) => /\.tsx?$/.test(f))
      .map((f) => `${r}/${f}`);
  });
  const fuera = new Set<string>();
  for (const f of ficheros) {
    for (const m of readFileSync(f, "utf8").matchAll(/(?:from |import\()"(@\/(?:components|lib)\/[^"]+)"/g)) {
      if (FONTANERIA.test(m[1])) continue;
      const base = `src/${m[1].slice(2)}`;
      const hallado = [`${base}.tsx`, `${base}.ts`, `${base}/index.ts`, base].find((c) => existsSync(c));
      if (hallado) fuera.add(hallado);
    }
  }
  return [...fuera];
}

/**
 * Ficheros de los que sale el contenido de una ruta sin idioma
 * (`/glosario/drawdown`): su carpeta en cada idioma y lo que importa.
 */
export function fuentesDeRuta(ruta: string, extra: readonly string[] = []): string[] {
  const plantilla = ruta
    .replace(/^\/glosario\/[^/]+$/, "/glosario/[termino]")
    .replace(/^\/herramientas\/[^/]+$/, "/herramientas/[herramienta]");
  const propias = TABLA_IDIOMAS.map((i) => (ruta === "/" ? `src/app${i.prefijo}/page.tsx` : `src/app${i.prefijo}${plantilla}`));
  const familia = `/${ruta.split("/")[1] ?? ""}`;
  return [
    ...new Set([
      ...propias,
      ...importados(propias),
      ...(FUENTES_EXTRA[ruta] ?? []),
      ...(ruta === familia ? [] : (FUENTES_EXTRA[familia] ?? [])),
      ...extra,
    ]),
  ];
}

/** Día del último cambio en el contenido de una ruta, o `null` si no se sabe. */
export const fechaDeRuta = (ruta: string, extra: readonly string[] = []): string | null =>
  fechaDeFuentes(fuentesDeRuta(ruta, extra));
