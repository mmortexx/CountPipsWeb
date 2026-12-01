/**
 * Paddle.js se carga en la página de compra (o con un enlace de pago de
 * Paddle), no antes: la web no habla con nadie hasta que alguien quiere pagar.
 * Al completar el pago se guarda el número de compra en este navegador y se va
 * a la tienda, que enseña la clave.
 */
import type { PlanCompra } from "./compra";
import type { Lang } from "./locale";
import { CLAVE_COMPRAS, IDIOMA_CHECKOUT, anadeCompra, datosDeCompra, urlDeClave, type Venta } from "./venta";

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
let alCompletar: ((txn: string) => void) | null = null;
let oyente: ((e: EventoPaddle) => void) | null = null;

function cargaPaddle(venta: Venta): Promise<PaddleJs> {
  carga ??= new Promise<PaddleJs>((ok, mal) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => {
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
          const txn = e.data?.transaction_id;
          if (e.name === "checkout.completed" && txn) alCompletar?.(txn);
        },
      });
      ok(paddle);
    };
    s.onerror = () => {
      carga = null;
      s.remove();
      mal(new Error("No se pudo cargar Paddle.js"));
    };
    document.head.appendChild(s);
  });
  return carga;
}

export function guardaCompra(txn: string) {
  try {
    localStorage.setItem(CLAVE_COMPRAS, anadeCompra(localStorage.getItem(CLAVE_COMPRAS), txn));
  } catch {
    /* Navegador sin almacenamiento: la tienda enseña la clave igual. */
  }
}

function entregaAlCompletar(venta: Venta, lang: Lang, paddle: PaddleJs) {
  alCompletar = (txn) => {
    guardaCompra(txn);
    paddle.Checkout.close();
    window.location.assign(urlDeClave(venta, txn, lang));
  };
}

/**
 * Los enlaces de pago que manda Paddle (`?_ptxn=txn_…`, su «default payment
 * link» apunta a la página de precios) solo se abren si Paddle.js está en la
 * página: al iniciarse, abre él mismo ese checkout.
 */
export async function abrePagoDelEnlace(venta: Venta, lang: Lang): Promise<void> {
  if (!new URLSearchParams(window.location.search).has("_ptxn")) return;
  const paddle = await cargaPaddle(venta);
  entregaAlCompletar(venta, lang, paddle);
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
 * reintentar. `sigue` dice, ya cargado, si la página sigue ahí para abrirlo.
 */
export async function abreCheckoutEnPagina(venta: Venta, plan: PlanCompra, lang: Lang, sigue: () => boolean = () => true): Promise<void> {
  const paddle = await cargaPaddle(venta);
  if (!sigue()) return;
  entregaAlCompletar(venta, lang, paddle);
  paddle.Checkout.open({
    ...pedido(venta, plan),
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
