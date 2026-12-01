/**
 * Paddle.js se carga al pulsar «Comprar», no antes: la web no habla con nadie
 * hasta que alguien quiere pagar. Al completar el pago se guarda el número de
 * compra en este navegador y se va a la tienda, que enseña la clave.
 */
import type { Lang } from "./locale";
import { CLAVE_COMPRAS, IDIOMA_CHECKOUT, anadeCompra, datosDeCompra, urlDeClave, type Venta } from "./venta";

const SCRIPT = "https://cdn.paddle.com/paddle/v2/paddle.js";

type EventoPaddle = { name?: string; data?: { transaction_id?: string } };
type PaddleJs = {
  Environment: { set(entorno: "sandbox"): void };
  Initialize(opciones: { token: string; eventCallback?: (e: EventoPaddle) => void }): void;
  Checkout: { open(opciones: unknown): void; close(): void };
};

declare global {
  interface Window {
    Paddle?: PaddleJs;
  }
}

let carga: Promise<PaddleJs> | null = null;
let alCompletar: ((txn: string) => void) | null = null;

function cargaPaddle(venta: Venta): Promise<PaddleJs> {
  carga ??= new Promise<PaddleJs>((ok, mal) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => {
      const paddle = window.Paddle;
      if (!paddle) return mal(new Error("Paddle.js no se cargó"));
      if (venta.entorno === "sandbox") paddle.Environment.set("sandbox");
      paddle.Initialize({
        token: venta.token,
        eventCallback: (e) => {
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

/** Lanza si Paddle.js no carga (bloqueador, sin red): el botón lo dice. */
export async function abreCheckout(venta: Venta, plan: "core" | "pro", lang: Lang): Promise<void> {
  const paddle = await cargaPaddle(venta);
  entregaAlCompletar(venta, lang, paddle);
  paddle.Checkout.open({
    items: [{ priceId: venta.precios[plan], quantity: 1 }],
    customData: datosDeCompra(venta, plan),
    ...(venta.descuentoFundador ? { discountId: venta.descuentoFundador } : {}),
    settings: {
      displayMode: "overlay",
      locale: IDIOMA_CHECKOUT[lang],
      theme: document.documentElement.dataset.theme === "light" ? "light" : "dark",
      allowLogout: false,
    },
  });
}
