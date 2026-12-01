/**
 * La venta con Paddle (revendedor y merchant of record). Sin ninguna de las
 * variables, la web no vende y queda como siempre. Con unas sí y otras no, la
 * compilación falla: una venta a medias cobraría sin poder entregar la clave.
 *
 * La clave de licencia no pasa por esta web: la firma y la enseña la tienda de
 * la app (`NEXT_PUBLIC_TIENDA_URL`), en `/exito?txn=…`, a partir del número de
 * la compra. Aquí solo se guarda ese número.
 */
import type { Lang } from "./locale.ts";

export type Venta = {
  entorno: "sandbox" | "live";
  token: string;
  precios: { core: string; pro: string };
  /** Sin barra final. */
  tienda: string;
  /** Descuento de Paddle de los precios de fundador; `null` = apagado. */
  descuentoFundador: string | null;
};

export const VARIABLES_VENTA = [
  "NEXT_PUBLIC_PADDLE_ENTORNO",
  "NEXT_PUBLIC_PADDLE_TOKEN",
  "NEXT_PUBLIC_PADDLE_PRECIO_CORE",
  "NEXT_PUBLIC_PADDLE_PRECIO_PRO",
  "NEXT_PUBLIC_TIENDA_URL",
] as const;
export const VARIABLE_DESCUENTO = "NEXT_PUBLIC_PADDLE_DESCUENTO_FUNDADOR";

const TOKEN = /^(test|live)_[a-zA-Z0-9]{27}$/;
const PRECIO = /^pri_[a-z\d]{26}$/;
const DESCUENTO = /^dsc_[a-z\d]{26}$/;
const TRANSACCION = /^txn_[a-z\d]{26}$/;
const LOCAL = new Set(["localhost", "127.0.0.1", "[::1]"]);

type Env = Readonly<Record<string, string | undefined>>;

function falla(mensaje: string): never {
  throw new Error(`[venta] ${mensaje}`);
}

export function configuracionVenta(env: Env): Venta | null {
  const v = (n: (typeof VARIABLES_VENTA)[number] | typeof VARIABLE_DESCUENTO) => (env[n] ?? "").trim();
  const definidas = VARIABLES_VENTA.filter((n) => v(n));
  const descuento = v(VARIABLE_DESCUENTO);
  if (definidas.length === 0) {
    if (descuento) falla(`${VARIABLE_DESCUENTO} sin el resto de la venta`);
    return null;
  }
  const faltan = VARIABLES_VENTA.filter((n) => !v(n));
  if (faltan.length) falla(`faltan ${faltan.join(", ")}: o todas o ninguna`);

  const entorno = v("NEXT_PUBLIC_PADDLE_ENTORNO");
  if (entorno !== "sandbox" && entorno !== "live") falla("NEXT_PUBLIC_PADDLE_ENTORNO debe ser sandbox o live");
  const token = v("NEXT_PUBLIC_PADDLE_TOKEN");
  const prefijo = token.match(TOKEN)?.[1];
  if (!prefijo) falla("NEXT_PUBLIC_PADDLE_TOKEN no es un token de cliente de Paddle (test_… o live_…)");
  if ((prefijo === "test") !== (entorno === "sandbox")) falla(`el token ${prefijo}_… no es del entorno ${entorno}`);

  const core = v("NEXT_PUBLIC_PADDLE_PRECIO_CORE");
  const pro = v("NEXT_PUBLIC_PADDLE_PRECIO_PRO");
  for (const [n, id] of [["CORE", core], ["PRO", pro]]) {
    if (!PRECIO.test(id)) falla(`NEXT_PUBLIC_PADDLE_PRECIO_${n} no es un id de precio (pri_…)`);
  }
  if (core === pro) falla("Core y Pro tienen el mismo id de precio");
  if (descuento && !DESCUENTO.test(descuento)) falla(`${VARIABLE_DESCUENTO} no es un id de descuento (dsc_…)`);

  let url: URL;
  try {
    url = new URL(v("NEXT_PUBLIC_TIENDA_URL"));
  } catch {
    falla("NEXT_PUBLIC_TIENDA_URL no es una dirección");
  }
  const local = url.protocol === "http:" && LOCAL.has(url.hostname);
  if (url.protocol !== "https:" && !(local && entorno === "sandbox")) {
    falla("NEXT_PUBLIC_TIENDA_URL debe ser https (http solo en localhost y con sandbox)");
  }
  if (url.search || url.hash || url.username || url.password) falla("NEXT_PUBLIC_TIENDA_URL sin consulta, ancla ni usuario");

  return {
    entorno,
    token,
    precios: { core, pro },
    tienda: `${url.origin}${url.pathname.replace(/\/+$/, "")}`,
    descuentoFundador: descuento || null,
  };
}

/* Acceso literal a cada `process.env.X`: Next solo lo sustituye así en el cliente. */
export const VENTA = configuracionVenta({
  NEXT_PUBLIC_PADDLE_ENTORNO: process.env.NEXT_PUBLIC_PADDLE_ENTORNO,
  NEXT_PUBLIC_PADDLE_TOKEN: process.env.NEXT_PUBLIC_PADDLE_TOKEN,
  NEXT_PUBLIC_PADDLE_PRECIO_CORE: process.env.NEXT_PUBLIC_PADDLE_PRECIO_CORE,
  NEXT_PUBLIC_PADDLE_PRECIO_PRO: process.env.NEXT_PUBLIC_PADDLE_PRECIO_PRO,
  NEXT_PUBLIC_TIENDA_URL: process.env.NEXT_PUBLIC_TIENDA_URL,
  NEXT_PUBLIC_PADDLE_DESCUENTO_FUNDADOR: process.env.NEXT_PUBLIC_PADDLE_DESCUENTO_FUNDADOR,
});

export const esTransaccion = (txn: string) => TRANSACCION.test(txn);

/** La página de la tienda que enseña la clave. La tienda solo habla español e inglés. */
export function urlDeClave(venta: Venta, txn: string, lang: Lang): string {
  if (!esTransaccion(txn)) throw new RangeError(`[venta] número de compra no válido: ${txn}`);
  return `${venta.tienda}/exito?txn=${txn}&lang=${lang === "es" ? "es" : "en"}`;
}

/** Orígenes de Paddle.js que la política de contenido tiene que abrir. */
export function origenesPaddle(venta: Venta) {
  const sandbox = venta.entorno === "sandbox";
  return {
    script: "https://cdn.paddle.com",
    estilo: sandbox ? "https://sandbox-cdn.paddle.com" : "https://cdn.paddle.com",
    marco: sandbox ? "https://sandbox-buy.paddle.com" : "https://buy.paddle.com",
  };
}

/* Idiomas del checkout de Paddle; el portugués de la web es el de Brasil. */
export const IDIOMA_CHECKOUT: Record<Lang, string> = { es: "es", en: "en", pt: "pt-BR", fr: "fr", de: "de", it: "it" };

/** Lo que la tienda lee de la compra (contrato con la tienda de la app). */
export function datosDeCompra(venta: Venta, plan: "core" | "pro") {
  return { origen: "countpips-web", plan, precio: venta.descuentoFundador ? "fundador" : "general" } as const;
}

/* Las compras hechas en este navegador: solo el número, nunca la clave. */
export const CLAVE_COMPRAS = "countpips-compras";
const MAX_COMPRAS = 20;

export function leeCompras(texto: string | null): string[] {
  try {
    const lista: unknown = JSON.parse(texto ?? "[]");
    return Array.isArray(lista) ? lista.filter((t): t is string => typeof t === "string" && esTransaccion(t)).slice(0, MAX_COMPRAS) : [];
  } catch {
    return [];
  }
}

export function anadeCompra(texto: string | null, txn: string): string {
  if (!esTransaccion(txn)) return JSON.stringify(leeCompras(texto));
  return JSON.stringify([txn, ...leeCompras(texto).filter((t) => t !== txn)].slice(0, MAX_COMPRAS));
}
