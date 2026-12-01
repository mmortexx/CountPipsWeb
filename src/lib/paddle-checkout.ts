/**
 * Paddle.js se carga en la página de compra (o con un enlace de pago de
 * Paddle), no antes: la web no habla con nadie hasta que alguien quiere pagar.
 * Al completar el pago se guarda el número de compra en este navegador y se va
 * a la tienda, que enseña la clave.
 */
import type { PlanCompra } from "./compra";
import { rutaDeGracias } from "./ruta-compra";
import type { Lang } from "./locale";
import { CLAVE_COMPRAS, IDIOMA_CHECKOUT, anadeCompra, datosDeCompra, esTransaccion, urlDeClave, type Venta } from "./venta";

const SCRIPT = "https://cdn.paddle.com/paddle/v2/paddle.js";

export type EventoPaddle = { name?: string; data?: { transaction_id?: string } & Record<string, unknown> };
type PaddleJs = {
  Environment: { set(entorno: "sandbox"): void };
  /* Paddle solo admite una llamada por página. */
  Initialize(opciones: { token: string; eventCallback?: (e: EventoPaddle) => void }): void;
  Checkout: { open(opciones: unknown): void; updateCheckout(opciones: unknown): void; close(): void };
};

declare global {
  interface Window {
    Paddle?: PaddleJs;
  }
}

let carga: Promise<PaddleJs> | null = null;
/** El script que aún no ha avisado de nada; si se olvida, sus avisos tardíos no cuentan. */
let scriptPendiente: HTMLScriptElement | null = null;
let alCompletar: ((txn: unknown) => void) | null = null;
let oyente: ((e: EventoPaddle) => void) | null = null;

function cargaPaddle(venta: Venta): Promise<PaddleJs> {
  carga ??= new Promise<PaddleJs>((ok, mal) => {
    const s = document.createElement("script");
    scriptPendiente = s;
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => {
      if (scriptPendiente !== s) return;
      scriptPendiente = null;
      const paddle = window.Paddle;
      if (!paddle) {
        carga = null;
        s.remove();
        return mal(new Error("Paddle.js no se cargó"));
      }
      if (venta.entorno === "sandbox") paddle.Environment.set("sandbox");
      paddle.Initialize({
        token: venta.token,
        eventCallback: (e) => {
          oyente?.(e);
          if (e.name === "checkout.completed") alCompletar?.(e.data?.transaction_id);
        },
      });
      ok(paddle);
    };
    s.onerror = () => {
      if (scriptPendiente !== s) return;
      scriptPendiente = null;
      carga = null;
      s.remove();
      mal(new Error("No se pudo cargar Paddle.js"));
    };
    document.head.appendChild(s);
  });
  return carga;
}

/**
 * Un paddle.js que no ha dicho nada (ni cargado ni fallado) se da por perdido:
 * reintentar lo pide de nuevo en vez de esperar para siempre al mismo.
 */
export function olvidaCargaPendiente() {
  if (window.Paddle || !scriptPendiente) return;
  scriptPendiente.remove();
  scriptPendiente = null;
  carga = null;
}

export function guardaCompra(txn: string) {
  try {
    localStorage.setItem(CLAVE_COMPRAS, anadeCompra(localStorage.getItem(CLAVE_COMPRAS), txn));
  } catch {
    /* Navegador sin almacenamiento: la tienda enseña la clave igual. */
  }
}

/* Ya cobrado, la redirección no puede depender de nada que lance: sin un
   número de compra válido se va a «Tus compras», que da cómo escribirnos. */
function entregaAlCompletar(venta: Venta, lang: Lang) {
  alCompletar = (txn) => {
    const valido = typeof txn === "string" && esTransaccion(txn);
    if (valido) guardaCompra(txn);
    cierraCheckout();
    window.location.assign(valido ? urlDeClave(venta, txn, lang) : rutaDeGracias(lang));
  };
}

/**
 * Los enlaces de pago que manda Paddle (`?_ptxn=txn_…`, su «default payment
 * link» apunta a la página de precios) solo se abren si Paddle.js está en la
 * página: al iniciarse, abre él mismo ese checkout.
 */
export async function abrePagoDelEnlace(venta: Venta, lang: Lang): Promise<void> {
  if (!new URLSearchParams(window.location.search).has("_ptxn")) return;
  await cargaPaddle(venta);
  entregaAlCompletar(venta, lang);
}

/** Los eventos de Paddle para quien pinta el pedido; devuelve cómo dejar de oírlos. */
export function escuchaCheckout(fn: (e: EventoPaddle) => void): () => void {
  oyente = fn;
  return () => {
    if (oyente === fn) oyente = null;
  };
}

/* El plan va en el artículo y en `customData`, que es lo que lee la tienda:
   los dos cambian juntos o la clave saldría de otro plan. */
function pedido(venta: Venta, plan: PlanCompra) {
  return {
    items: [{ priceId: venta.precios[plan], quantity: 1 }],
    customData: datosDeCompra(venta, plan),
    ...(venta.descuentoFundador ? { discountId: venta.descuentoFundador } : {}),
  };
}

/** Clase del `<div>` vacío donde Paddle pinta el marco de pago. */
export const MARCO_PAGO = "marco-pago-paddle";

/* 286 px es el mínimo de Paddle sin el relleno del checkout, que se apaga en
   su panel (DESPLIEGUE.md): así cabe en un móvil de 320 px. */
const ESTILO_MARCO = "width: 100%; min-width: 286px; background-color: transparent; border: none;";

/**
 * Lanza si Paddle.js no carga (bloqueador, sin red): la página lo dice y deja
 * reintentar. Ya cargado, `sigue` dice si este intento sigue en pie (la página
 * no se fue ni se reintentó) y `plan` se lee entonces, no al pedirlo: es el
 * elegido mientras cargaba. Devuelve el plan abierto, o null si no se abrió.
 */
export async function abreCheckoutEnPagina(
  venta: Venta,
  plan: () => PlanCompra,
  lang: Lang,
  sigue: () => boolean = () => true,
): Promise<PlanCompra | null> {
  const paddle = await cargaPaddle(venta);
  if (!sigue()) return null;
  entregaAlCompletar(venta, lang);
  const elegido = plan();
  paddle.Checkout.open({
    ...pedido(venta, elegido),
    settings: {
      displayMode: "inline",
      frameTarget: MARCO_PAGO,
      frameInitialHeight: "450",
      frameStyle: ESTILO_MARCO,
      variant: "one-page",
      locale: IDIOMA_CHECKOUT[lang],
      theme: document.documentElement.dataset.theme === "light" ? "light" : "dark",
      allowLogout: false,
    },
  });
  return elegido;
}

/** Cambia de plan el checkout ya abierto, sin perder lo que el comprador ha escrito. */
export function cambiaPlanDelCheckout(venta: Venta, plan: PlanCompra) {
  window.Paddle?.Checkout.updateCheckout(pedido(venta, plan));
}

export function cierraCheckout() {
  try {
    window.Paddle?.Checkout.close();
  } catch {
    /* Sin checkout abierto no hay nada que cerrar. */
  }
}
