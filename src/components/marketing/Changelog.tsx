"use client";

import { useLang } from "@/lib/i18n";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { SelloPrevisto } from "@/components/tj/SelloPrevisto";
import { PROGRAMA, enumerar } from "@/lib/producto";
import { VENTA } from "@/lib/venta";

/**
 * Estado del producto: lista de hitos entregados y previstos.
 * Lo previsto no lleva fecha (no se inventan): solo el sello «Previsto».
 */

type Entry = {
  version: string;
  title: string;
  description: string;
  date?: string;
  stage: "delivered" | "future";
};

export function Changelog() {
  const { lang } = useLang();
  const es = lang === "es";

  const entries: Entry[] = es
    ? [
        {
          version: "01",
          title: "Demo pública",
          description:
            "Recorrido interactivo con datos deterministas para entender el producto sin registro ni instalación.",
          date: "Entregado",
          stage: "delivered",
        },
        {
          version: "02",
          title: "Programa de escritorio",
          description: `Terminado el producto mínimo: diario, métricas, riesgo, psicología, modo prop firm, módulo fiscal y terminal de Mercados. ${
            VENTA
              ? "Ya está a la venta en la página de precios."
              : "Antes de abrir la venta faltan la tienda, la firma del instalador, el alojamiento de las actualizaciones y la licencia de uso."
          }`,
          date: "Construido",
          stage: "delivered",
        },
        {
          version: "03",
          title: "Importación ampliada",
          description: "Importadores de TradeZella, Tradervue y Edgewonk, y más formatos de bróker.",
          stage: "future",
        },
        {
          version: "04",
          title: "Más prop firms",
          description:
            `Más plantillas además de las de hoy (${enumerar(PROGRAMA.plantillasProp, "es")}), cada una con su fecha de revisión.`,
          stage: "future",
        },
      ]
    : [
        {
          version: "01",
          title: "Public demo",
          description:
            "An interactive, deterministic walkthrough to understand the product with no sign-up or install.",
          date: "Delivered",
          stage: "delivered",
        },
        {
          version: "02",
          title: "Desktop app",
          description: `The minimum product is finished: journal, metrics, risk, psychology, prop firm mode, tax module and Markets terminal. ${
            VENTA
              ? "It is now on sale on the pricing page."
              : "Before sales open it still needs the store, installer signing, update hosting and the end-user licence."
          }`,
          date: "Built",
          stage: "delivered",
        },
        {
          version: "03",
          title: "Expanded imports",
          description: "TradeZella, Tradervue and Edgewonk importers, and more broker formats.",
          stage: "future",
        },
        {
          version: "04",
          title: "More prop firms",
          description:
            `More templates beyond today’s (${enumerar(PROGRAMA.plantillasProp, "en")}), each with its review date.`,
          stage: "future",
        },
      ];

  return (
    <section id="changelog" className="section cv-auto relative overflow-clip scroll-mt-24">

      <div className="relative z-10 tj-container">
        <SectionHeader
          composicion="partida"
          titulo={es ? (
            <>Qué está listo y qué sigue.</>
          ) : (
            <>What’s ready and what comes next.</>
          )}
          entradilla={es
            ? "Cada fila dice en qué punto está. Sin testimonios ni fechas inventadas: actualizamos esta página cuando haya evidencia."
            : "Each row says where it stands. No invented testimonials or dates: we update this page when there is evidence."}
        />

        {/* `clip` y no `hidden` (como en `DemoCapabilities`): `hidden` abre un
            contenedor de desplazamiento y los hitos de dentro pierden la entrada. */}
        <ol className="relative mt-14 m-0 border-t border-[var(--line)] p-0">
          {entries.map((entry) => {
            const isPast = entry.stage === "delivered";
            return (
              <li
                key={entry.version}
                data-entra
                className="grid gap-2 border-b border-[var(--line)] py-5 sm:grid-cols-[3.5rem_minmax(0,1.1fr)_minmax(0,1.6fr)_7.5rem] sm:items-baseline sm:gap-5"
              >
                <span
                  className="tnum text-[13px] font-semibold"
                  style={{ color: "rgb(var(--accent-base))" }}
                >
                  {entry.version}
                </span>
                <h3 className="m-0 t-h5 text-primary">
                  {entry.title}
                </h3>
                <p
                  className={`medida m-0 text-[14px] leading-[1.6] ${
                    isPast ? "text-secondary" : "text-tertiary"
                  }`}
                >
                  {entry.description}
                </p>
                {/* El estado va en la misma columna en todas las filas. */}
                <span className="sm:justify-self-end">
                  {!isPast ? (
                    <SelloPrevisto es="Previsto" en="Planned" />
                  ) : (
                    <span className="rotulo-estado">{entry.date}</span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>

      </div>
    </section>
  );
}
