import { tarjetaSocial } from "@/lib/tarjeta-social";
import { PRECIO_CORE, PRECIO_PRO } from "@/lib/precios";
import { fmtMoney } from "@/lib/trading/format";
import { VENTA } from "@/lib/venta";
import { preciosConVenta } from "@/lib/rutas-internacionales";

// Literales en cada fichero: Next las lee del texto y no sigue reexportaciones.
export const runtime = "nodejs";
export const dynamic = "force-static";
export const alt = "Precios — CountPips";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return tarjetaSocial({
    antetitulo: "Precios",
    titulo: "Dos planes: Core y Pro.",
    subtitulo: VENTA ? preciosConVenta("es").tarjeta : `Precios de lanzamiento previstos: Core ${fmtMoney(PRECIO_CORE, "es", { decimals: 0 })} · Pro ${fmtMoney(PRECIO_PRO, "es", { decimals: 0 })}.`,
  });
}
