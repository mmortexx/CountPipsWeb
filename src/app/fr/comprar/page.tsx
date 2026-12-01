import { PaginaCompra } from "@/components/venta/PaginaCompra";
import { metadataCompra } from "@/lib/compra";

export const metadata = metadataCompra("fr");

export default function CompraFrPage() {
  return <PaginaCompra />;
}
