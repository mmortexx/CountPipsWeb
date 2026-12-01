/** Cabeceras del bloque `/*` de `_headers`, como las lee `scripts/cabeceras.mjs`. */
export function generales(texto: string): Record<string, string> {
  const r: Record<string, string> = {};
  let enBloque = false;
  for (const linea of texto.split("\n")) {
    if (/^\S/.test(linea) && !linea.startsWith("#")) {
      enBloque = linea.trim() === "/*";
      continue;
    }
    const m = enBloque && linea.match(/^\s+([A-Za-z-]+):\s*(.+?)\s*$/);
    if (m) r[m[1]] = m[2];
  }
  return r;
}

export const directiva = (csp: string, nombre: string) =>
  csp.split(";").map((d) => d.trim().split(/\s+/)).find((d) => d[0] === nombre)?.slice(1) ?? null;
