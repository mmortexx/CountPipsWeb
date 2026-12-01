/**
 * Las páginas que solo tienen sentido con la venta abierta. Next las compila
 * siempre; sin venta se borran de `out/` para que el sitio quede como sin
 * ellas. Si alguna falta, la compilación falla: una ruta renombrada no debe
 * dejar una página de venta publicada ni una venta sin su página.
 */
import { rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { TABLA_IDIOMAS } from "../src/lib/locale.ts";

export const PAGINAS_DE_VENTA = [
  "gracias",
  "en/gracias",
  "devoluciones",
  "en/devoluciones",
  // La compra existe en todos los idiomas: `/comprar`, `en/comprar`…
  ...TABLA_IDIOMAS.map((i) => `${i.prefijo ? `${i.prefijo.slice(1)}/` : ""}comprar`),
];

export async function ajustaPaginasDeVenta(out, venta) {
  const faltan = [];
  for (const ruta of PAGINAS_DE_VENTA) {
    try {
      await stat(join(out, ruta, "index.html"));
    } catch {
      faltan.push(ruta);
    }
  }
  if (faltan.length) throw new Error(`[postbuild] faltan páginas de venta en ${out}: ${faltan.join(", ")}`);
  if (venta) return [];
  for (const ruta of PAGINAS_DE_VENTA) await rm(join(out, ruta), { recursive: true });
  return PAGINAS_DE_VENTA;
}
