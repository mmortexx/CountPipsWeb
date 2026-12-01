import { PaginaCompra } from "@/components/venta/PaginaCompra";
import { metadataCompra } from "@/lib/compra";

export const metadata = metadataCompra("it");

export default function CompraItPage() {
  return <PaginaCompra />;
}
