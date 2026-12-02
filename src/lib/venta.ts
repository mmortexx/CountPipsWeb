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
};

export const VARIABLES_VENTA = [
  "NEXT_PUBLIC_PADDLE_ENTORNO",
  "NEXT_PUBLIC_PADDLE_TOKEN",
  "NEXT_PUBLIC_PADDLE_PRECIO_CORE",
  "NEXT_PUBLIC_PADDLE_PRECIO_PRO",
  "NEXT_PUBLIC_TIENDA_URL",
] as const;
/* Ya no existe: la tienda rechaza todo descuento salvo su cupón de prueba, así
   que se cobraría sin dar clave. Un precio de fundador serían otros `pri_…`. */
const VARIABLE_RETIRADA = "NEXT_PUBLIC_PADDLE_DESCUENTO_FUNDADOR";

const TOKEN = /^(test|live)_[a-zA-Z0-9]{27}$/;
const PRECIO = /^pri_[a-z\d]{26}$/;
const TRANSACCION = /^txn_[a-z\d]{26}$/;
const LOCAL = new Set(["localhost", "127.0.0.1", "[::1]"]);

type Env = Readonly<Record<string, string | undefined>>;

function falla(mensaje: string): never {
  throw new Error(`[venta] ${mensaje}`);
}

export function configuracionVenta(env: Env): Venta | null {
  const v = (n: (typeof VARIABLES_VENTA)[number]) => (env[n] ?? "").trim();
  if ((env[VARIABLE_RETIRADA] ?? "").trim()) {
    falla(`${VARIABLE_RETIRADA} ya no existe: la tienda no acepta descuentos (un precio de fundador serían otros pri_…)`);
  }
  if (VARIABLES_VENTA.every((n) => !v(n))) return null;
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
  };
}

/* Acceso literal a cada `process.env.X`: Next solo lo sustituye así en el cliente. */
export const VENTA = configuracionVenta({
  NEXT_PUBLIC_PADDLE_ENTORNO: process.env.NEXT_PUBLIC_PADDLE_ENTORNO,
  NEXT_PUBLIC_PADDLE_TOKEN: process.env.NEXT_PUBLIC_PADDLE_TOKEN,
  NEXT_PUBLIC_PADDLE_PRECIO_CORE: process.env.NEXT_PUBLIC_PADDLE_PRECIO_CORE,
  NEXT_PUBLIC_PADDLE_PRECIO_PRO: process.env.NEXT_PUBLIC_PADDLE_PRECIO_PRO,
  NEXT_PUBLIC_TIENDA_URL: process.env.NEXT_PUBLIC_TIENDA_URL,
});

export const esTransaccion = (txn: string) => TRANSACCION.test(txn);

/**
 * El número de compra del ancla de «Tus compras» (`#txn_…`), o `null`. Un ancla
 * mal codificada (`#%`) no lanza: `decodeURIComponent` daría `URIError` y
 * tumbaría la página.
 */
export function compraDelEnlace(hash: string): string | null {
  let texto: string;
  try {
    texto = decodeURIComponent(hash.replace(/^#/, ""));
  } catch {
    return null;
  }
  return esTransaccion(texto) ? texto : null;
}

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

/**
 * Lo que la tienda lee de la compra (`custom_data`): el origen y el plan. El
 * precio no va aquí: lo dice el id del artículo. Contrato en `tests/tienda.test.ts`.
 */
export function datosDeCompra(plan: "core" | "pro") {
  return { origen: "countpips-web", plan } as const;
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
