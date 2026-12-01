import { PaginaCompra } from "@/components/venta/PaginaCompra";
import { metadataCompra } from "@/lib/compra";

export const metadata = metadataCompra("de");

export default function CompraDePage() {
  return <PaginaCompra />;
}
