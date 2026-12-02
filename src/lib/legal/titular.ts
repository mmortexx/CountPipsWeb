import type { Venta } from "@/lib/venta";

/**
 * Datos del responsable del sitio, en un solo lugar: las páginas legales los
 * leen de aquí para no contradecirse.
 *
 * `nombreFiscal`, `nif` y `domicilio` están vacíos a propósito: un dato fiscal
 * falso es peor que su ausencia. Vacíos, las páginas legales avisan de que
 * faltan; rellenos, el aviso legal publica la identificación completa y los
 * términos y la privacidad nombran al titular (`documentos.ts`). Rellenarlos
 * es requisito de la ley de servicios de la sociedad de la información para
 * vender: sin ellos, una compilación con la venta real falla.
 */

export type DatosTitular = {
  /** Nombre o razón social de quien presta el servicio. */
  nombreFiscal: string;
  /** NIF / CIF. */
  nif: string;
  /** Domicilio a efectos de notificaciones. */
  domicilio: string;
  /** Nombre comercial del producto. */
  nombreComercial: string;
  /** Jurisdicción cuyos tribunales conocen de los conflictos. */
  jurisdiccion: string;
  /** La misma jurisdicción, nombrada en inglés. */
  jurisdiccionEn: string;
};

export const TITULAR: DatosTitular = {
  nombreFiscal: "",
  nif: "",
  domicilio: "",
  nombreComercial: "CountPips",
  jurisdiccion: "España",
  jurisdiccionEn: "Spain",
};

/** ¿Faltan los datos que la ley exige para vender? */
export const faltanDatos = (t: DatosTitular) => !t.nombreFiscal.trim() || !t.nif.trim() || !t.domicilio.trim();

/** `true` cuando faltan datos obligatorios para poder vender. */
export const titularIncompleto = faltanDatos(TITULAR);

/**
 * Lo llama `next.config.ts`: con la venta real y sin los datos del titular,
 * la compilación falla. El sandbox no cobra a nadie y puede ir sin ellos.
 */
export function exigeTitularParaVender(venta: Venta | null, titular: DatosTitular = TITULAR): void {
  if (venta?.entorno === "live" && faltanDatos(titular)) {
    throw new Error("[venta] la venta real exige nombre fiscal, NIF y domicilio del titular en src/lib/legal/titular.ts");
  }
}

/** Fecha de la última revisión de los textos legales; va a mano y se actualiza al revisarlos. */
export const LEGAL_ACTUALIZADO = "2026-12-02";
