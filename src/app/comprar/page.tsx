import { PaginaCompra } from "@/components/venta/PaginaCompra";
import { metadataCompra } from "@/lib/compra";

/* Solo existe con la venta abierta: `scripts/postbuild.mjs` la borra si no. */
export const metadata = metadataCompra("es");

export default function CompraPage() {
  return <PaginaCompra />;
}
