import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { MisCompras } from "@/components/venta/MisCompras";

/* Solo existe con la venta abierta: `scripts/postbuild.mjs` la borra si no. Fuera del buscador. */
export const metadata: Metadata = {
  title: "Tus compras",
  description: "Vuelve a ver la clave de licencia de las compras de CountPips hechas en este navegador.",
  robots: { index: false, follow: false },
};

export function GraciasBody() {
  return (
    <>
      <PageHeader
        tono="documento"
        titleEs="Tus compras."
        titleEn="Your purchases."
        subtitleEs="Gracias por comprar CountPips. Desde aquí vuelves a ver la clave de licencia de cada compra hecha en este navegador; se activa en el programa, en Ajustes → Licencia y actualizaciones."
        subtitleEn="Thank you for buying CountPips. From here you can see the licence key of every purchase made in this browser again; activate it in the app, under Settings → Licence and updates."
        breadcrumbEs="Tus compras"
        breadcrumbEn="Your purchases"
      />
      <MisCompras />
    </>
  );
}

export default function GraciasPage() {
  return <GraciasBody />;
}
