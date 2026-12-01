import { PaginaCompra } from "@/components/venta/PaginaCompra";
import { metadataCompra } from "@/lib/compra";

export const metadata = metadataCompra("pt");

export default function CompraPtPage() {
  return <PaginaCompra />;
}
