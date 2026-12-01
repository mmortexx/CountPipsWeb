import { createHash } from "node:crypto";
import { TABLA_IDIOMAS } from "./locale.ts";
import { configuracionVenta, origenesPaddle, type Venta } from "./venta.ts";

/**
 * La política de contenido (CSP) del sitio, escrita en un solo sitio para los
 * dos destinos:
 *
 *  · GitHub Pages no deja poner cabeceras: cada página lleva la suya en una
 *    `<meta http-equiv>` con la huella sha256 de cada script en línea de ESA
 *    página, sin `'unsafe-inline'` (`conPoliticaEnMeta`).
 *  · El dominio propio (Cloudflare) la recibe además como cabecera desde
 *    `_headers` (`cabecerasConPolitica`). Una cabecera no puede llevar las
 *    huellas de cada página (Cloudflare corta los valores a 2 000 caracteres),
 *    así que ahí los scripts van con `'unsafe-inline'`; el navegador aplica las
 *    dos políticas a la vez y manda la más estricta, la de la meta. La cabecera
 *    aporta lo que una meta no puede: `frame-ancestors`.
 *
 * Solo se abre a un tercero si la compilación lo usa: Paddle.js (script, hoja
 * y marco del checkout) si hay venta. Web3Forms siempre, que es el formulario
 * de contacto.
 */
export type Entorno = {
  venta?: Venta | null;
};

const WEB3FORMS = "https://api.web3forms.com";

export function entornoDeCompilacion(env: Record<string, string | undefined>): Entorno {
  return {
    venta: configuracionVenta(env),
  };
}

/**
 * La política. `scripts` son las huellas de la página (meta) o `"en-linea"`
 * (cabecera). Los estilos llevan `'unsafe-inline'`: React pinta atributos
 * `style` en el HTML y Radix inserta `<style>` con medidas calculadas al abrir
 * un diálogo; un estilo no ejecuta nada.
 */
export function politica(e: Entorno, scripts: readonly string[] | "en-linea"): string {
  const paddle = e.venta ? origenesPaddle(e.venta) : null;
  const marcos = paddle ? [paddle.marco] : [];
  const directivas: [string, ...string[]][] = [
    ["default-src", "'self'"],
    ["script-src", "'self'", ...(scripts === "en-linea" ? ["'unsafe-inline'"] : scripts), ...(paddle ? [paddle.script] : [])],
    ["style-src", "'self'", "'unsafe-inline'", ...(paddle ? [paddle.estilo] : [])],
    ["img-src", "'self'", "data:"],
    ["font-src", "'self'"],
    ["connect-src", "'self'", WEB3FORMS],
    ["frame-src", ...(marcos.length ? marcos : ["'none'"])],
    ["worker-src", "'none'"],
    ["object-src", "'none'"],
    ["base-uri", "'none'"],
    ["form-action", "'self'"],
  ];
  if (scripts === "en-linea") directivas.push(["frame-ancestors", "'none'"]);
  return directivas.map((d) => d.join(" ")).join("; ");
}

const huella = (s: string) => `'sha256-${createHash("sha256").update(s, "utf8").digest("base64")}'`;

/* Los `type` con los que el navegador ejecuta un script (HTML, «JavaScript MIME type»). */
const TIPOS_JS =
  /^(module|(application|text)\/(x-)?(java|ecma)script|text\/javascript1\.[0-5]|text\/(jscript|livescript))$/;

/** Huellas de los scripts en línea que el navegador ejecuta (los `ld+json` son datos). */
export function huellasDeScripts(html: string): string[] {
  const huellas: string[] = [];
  for (const [, attrs, cuerpo] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    if (/(^|\s)src\s*=/i.test(attrs)) continue;
    const tipo = attrs.match(/(?:^|\s)type\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const valor = (tipo?.[1] ?? tipo?.[2] ?? tipo?.[3] ?? "").trim().toLowerCase();
    if (valor && !TIPOS_JS.test(valor)) continue;
    huellas.push(huella(cuerpo));
  }
  return [...new Set(huellas)];
}

/* Las páginas que cargan Paddle.js: la de compra y la de precios, que abre los
   enlaces de pago de Paddle (`?_ptxn=`), en cada idioma. */
const PAGINAS_CON_PADDLE = new Set(
  TABLA_IDIOMAS.flatMap((i) => ["pricing", "comprar"].map((r) => `${i.prefijo.slice(1)}${i.prefijo ? "/" : ""}${r}/index.html`)),
);

/** ¿Carga Paddle esta página de `out/` (ruta relativa, con barras normales)? */
export const usaPaddle = (pagina: string) => PAGINAS_CON_PADDLE.has(pagina.replace(/\\/g, "/"));

/**
 * Mete la política y la de referencia justo tras `<meta charset>`, antes de
 * cualquier script: una meta solo protege lo que viene detrás. Lanza si la
 * página no tiene `<meta charset>` o ya lleva política. Paddle solo se abre en
 * las páginas que lo cargan (`pagina` es su ruta relativa en `out/`): en las
 * demás, la meta lo bloquea aunque la cabecera, común a todo el sitio, lo admita.
 */
export function conPoliticaEnMeta(html: string, e: Entorno, pagina: string): string {
  if (/http-equiv="Content-Security-Policy"/i.test(html)) throw new Error("[csp] la página ya lleva política");
  let cambios = 0;
  const csp = politica(usaPaddle(pagina) ? e : { ...e, venta: null }, huellasDeScripts(html));
  const resultado = html.replace(/<meta charSet="utf-8"\/>/i, (m) => {
    cambios++;
    return `${m}<meta http-equiv="Content-Security-Policy" content="${csp}"/><meta name="referrer" content="strict-origin-when-cross-origin"/>`;
  });
  if (cambios !== 1) throw new Error("[csp] la página no tiene <meta charSet>");
  return resultado;
}

/**
 * `_headers` con la política de cabecera en la línea que la espera. Lanza si no la encuentra.
 * Con venta, además, el checkout de Paddle puede abrir la ventana de PayPal
 * (COOP `same-origin-allow-popups`) y pedir el permiso de pago en su marco.
 */
export function cabecerasConPolitica(texto: string, e: Entorno): string {
  let cambios = 0;
  if (e.venta) texto = conVenta(texto, origenesPaddle(e.venta).marco);
  const resultado = texto.replace(/^([ \t]+Content-Security-Policy:)[^\r\n]*/gm, (_, nombre: string) => {
    cambios++;
    return `${nombre} ${politica(e, "en-linea")}`;
  });
  if (cambios !== 1) throw new Error("[csp] _headers no tiene una línea Content-Security-Policy");
  return resultado;
}

function sustituyeUnaVez(texto: string, patron: RegExp, nuevo: string, que: string): string {
  let n = 0;
  const r = texto.replace(patron, () => (n++, nuevo));
  if (n !== 1) throw new Error(`[csp] _headers: ${que} aparece ${n} veces, se esperaba 1`);
  return r;
}

function conVenta(texto: string, marco: string): string {
  const coop = sustituyeUnaVez(texto, /(?<=^[ \t]+Cross-Origin-Opener-Policy: )same-origin(?=\r?$)/m, "same-origin-allow-popups", "Cross-Origin-Opener-Policy: same-origin");
  return sustituyeUnaVez(coop, /(?<=^[ \t]+Permissions-Policy: .*)\bpayment=\(\)/m, `payment=(self "${marco}")`, "payment=()");
}
