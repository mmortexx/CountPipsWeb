import { describe, expect, it } from "vitest";
import { directiva, generales } from "./utils/cabeceras";
import { VENTA_SANDBOX } from "./utils/venta-sandbox";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cabecerasConPolitica, entornoDeCompilacion, politica } from "@/lib/csp";
import {
  VARIABLES_VENTA,
  anadeCompra,
  configuracionVenta,
  datosDeCompra,
  leeCompras,
  urlDeClave,
} from "@/lib/venta";

const TXN = `txn_${"01jab2cdefghjkmnpqrstvwxyz".slice(0, 26)}`;
const HEADERS = readFileSync(join(import.meta.dirname, "..", "public", "_headers"), "utf8");

describe("configuración de la venta", () => {
  it("sin ninguna variable no hay venta", () => {
    expect(configuracionVenta({})).toBeNull();
    expect(configuracionVenta(Object.fromEntries(VARIABLES_VENTA.map((n) => [n, "  "])))).toBeNull();
  });

  it("con todas, la lee y normaliza la tienda sin barra final", () => {
    expect(configuracionVenta(VENTA_SANDBOX)).toEqual({
      entorno: "sandbox",
      token: VENTA_SANDBOX.NEXT_PUBLIC_PADDLE_TOKEN,
      precios: { core: VENTA_SANDBOX.NEXT_PUBLIC_PADDLE_PRECIO_CORE, pro: VENTA_SANDBOX.NEXT_PUBLIC_PADDLE_PRECIO_PRO },
      tienda: "https://countpips-tienda-prueba.ejemplo.workers.dev",
      descuentoFundador: null,
    });
  });

  it.each(VARIABLES_VENTA)("sin %s la compilación falla: o todas o ninguna", (n) => {
    expect(() => configuracionVenta({ ...VENTA_SANDBOX, [n]: "" })).toThrow(new RegExp(`faltan ${n}`));
  });

  it.each([
    ["token de otro entorno", { NEXT_PUBLIC_PADDLE_TOKEN: `live_${"a1B2c3".repeat(4)}abc` }, /no es del entorno sandbox/],
    ["token mal formado", { NEXT_PUBLIC_PADDLE_TOKEN: "test_corto" }, /token de cliente/],
    ["entorno desconocido", { NEXT_PUBLIC_PADDLE_ENTORNO: "production" }, /sandbox o live/],
    ["precio mal formado", { NEXT_PUBLIC_PADDLE_PRECIO_PRO: "pri_X" }, /PRECIO_PRO/],
    ["el mismo precio en los dos", { NEXT_PUBLIC_PADDLE_PRECIO_PRO: VENTA_SANDBOX.NEXT_PUBLIC_PADDLE_PRECIO_CORE }, /mismo id/],
    ["tienda en http", { NEXT_PUBLIC_TIENDA_URL: "http://tienda.ejemplo.com" }, /https/],
    ["tienda con consulta", { NEXT_PUBLIC_TIENDA_URL: "https://tienda.ejemplo.com/?a=1" }, /sin consulta/],
    ["tienda que no es dirección", { NEXT_PUBLIC_TIENDA_URL: "tienda" }, /no es una dirección/],
    ["descuento mal formado", { NEXT_PUBLIC_PADDLE_DESCUENTO_FUNDADOR: "FUNDADOR" }, /dsc_/],
  ])("rechaza %s", (_, cambio, error) => {
    expect(() => configuracionVenta({ ...VENTA_SANDBOX, ...cambio })).toThrow(error);
  });

  it("http solo en localhost y con sandbox", () => {
    expect(configuracionVenta({ ...VENTA_SANDBOX, NEXT_PUBLIC_TIENDA_URL: "http://localhost:8787" })?.tienda).toBe("http://localhost:8787");
    expect(() =>
      configuracionVenta({
        ...VENTA_SANDBOX,
        NEXT_PUBLIC_PADDLE_ENTORNO: "live",
        NEXT_PUBLIC_PADDLE_TOKEN: `live_${"a1B2c3".repeat(4)}abc`,
        NEXT_PUBLIC_TIENDA_URL: "http://localhost:8787",
      }),
    ).toThrow(/https/);
  });

  it("el descuento de fundador solo existe con la venta, y marca la compra", () => {
    const dsc = `dsc_${"0".repeat(25)}9`;
    expect(() => configuracionVenta({ NEXT_PUBLIC_PADDLE_DESCUENTO_FUNDADOR: dsc })).toThrow(/sin el resto/);
    const venta = configuracionVenta({ ...VENTA_SANDBOX, NEXT_PUBLIC_PADDLE_DESCUENTO_FUNDADOR: dsc })!;
    expect(venta.descuentoFundador).toBe(dsc);
    expect(datosDeCompra(venta, "pro")).toEqual({ origen: "countpips-web", plan: "pro", precio: "fundador" });
    expect(datosDeCompra(configuracionVenta(VENTA_SANDBOX)!, "core")).toEqual({ origen: "countpips-web", plan: "core", precio: "general" });
  });
});

describe("la clave se ve en la tienda, por el número de compra", () => {
  const venta = configuracionVenta(VENTA_SANDBOX)!;
  it("en español o, en cualquier otro idioma, en inglés", () => {
    expect(urlDeClave(venta, TXN, "es")).toBe(`https://countpips-tienda-prueba.ejemplo.workers.dev/exito?txn=${TXN}&lang=es`);
    for (const l of ["en", "pt", "fr", "de", "it"] as const) expect(urlDeClave(venta, TXN, l)).toMatch(/&lang=en$/);
  });

  it("no compone una dirección con un número de compra ajeno", () => {
    for (const malo of ["txn_x", `${TXN}&lang=es`, `adj_${TXN.slice(4)}`, `${TXN}#`]) {
      expect(() => urlDeClave(venta, malo, "es")).toThrow(RangeError);
    }
  });
});

describe("las compras que recuerda el navegador", () => {
  it("guarda solo números de compra válidos, el último primero y sin repetir", () => {
    const otra = `txn_${"b".repeat(26)}`;
    let guardado = anadeCompra(null, TXN);
    guardado = anadeCompra(guardado, otra);
    guardado = anadeCompra(guardado, TXN);
    expect(leeCompras(guardado)).toEqual([TXN, otra]);
    expect(leeCompras(anadeCompra(guardado, "CP1-ABCDE"))).toEqual([TXN, otra]);
  });

  it("un valor estropeado se lee como vacío y no rompe la página", () => {
    for (const malo of ["{", "null", '{"a":1}', '["CP1-X", 3]']) expect(leeCompras(malo)).toEqual([]);
  });

  it("no crece sin fin", () => {
    let g: string | null = null;
    for (let i = 0; i < 50; i++) g = anadeCompra(g, `txn_${String(i).padStart(26, "0")}`);
    expect(leeCompras(g)).toHaveLength(20);
  });
});

describe("política de contenido y cabeceras con venta", () => {
  it("sin venta, ni rastro de Paddle y las cabeceras de siempre", () => {
    const e = entornoDeCompilacion({});
    expect(e.venta).toBeNull();
    const h = generales(cabecerasConPolitica(HEADERS, e));
    expect(h["Content-Security-Policy"]).not.toMatch(/paddle/);
    expect(h["Cross-Origin-Opener-Policy"]).toBe("same-origin");
    expect(h["Permissions-Policy"]).toContain("payment=()");
  });

  it("con sandbox abre el script, la hoja y el marco del checkout de prueba, y nada de telemetría", () => {
    const h = generales(cabecerasConPolitica(HEADERS, entornoDeCompilacion(VENTA_SANDBOX)));
    const csp = h["Content-Security-Policy"];
    expect(directiva(csp, "script-src")).toContain("https://cdn.paddle.com");
    expect(directiva(csp, "style-src")).toContain("https://sandbox-cdn.paddle.com");
    expect(directiva(csp, "frame-src")).toEqual(["https://sandbox-buy.paddle.com"]);
    expect(directiva(csp, "connect-src")).toEqual(["'self'", "https://api.web3forms.com"]);
    expect(csp).not.toMatch(/sentry|'none' https/);
    expect(h["Cross-Origin-Opener-Policy"]).toBe("same-origin-allow-popups");
    expect(h["Permissions-Policy"]).toContain('payment=(self "https://sandbox-buy.paddle.com")');
    expect(h["Permissions-Policy"]).not.toContain("payment=()");
  });

  it("en real, los dominios de Paddle sin sandbox; con Turnstile, los dos marcos", () => {
    const real = {
      ...VENTA_SANDBOX,
      NEXT_PUBLIC_PADDLE_ENTORNO: "live",
      NEXT_PUBLIC_PADDLE_TOKEN: `live_${"a1B2c3".repeat(4)}abc`,
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
    };
    const csp = politica(entornoDeCompilacion(real), []);
    expect(directiva(csp, "style-src")).toContain("https://cdn.paddle.com");
    expect(directiva(csp, "frame-src")).toEqual(["https://challenges.cloudflare.com", "https://buy.paddle.com"]);
    expect(csp).not.toMatch(/sandbox/);
  });

  it("si _headers cambia y ya no hay qué sustituir, la compilación falla en vez de publicar sin permisos", () => {
    const e = entornoDeCompilacion(VENTA_SANDBOX);
    expect(() => cabecerasConPolitica(HEADERS.replace("payment=(), ", ""), e)).toThrow(/payment/);
    expect(() => cabecerasConPolitica(HEADERS.replace("Cross-Origin-Opener-Policy: same-origin", "Cross-Origin-Opener-Policy: unsafe-none"), e)).toThrow(/Opener/);
  });
});
