import { describe, expect, it } from "vitest";
import { esRutaDeCompra, hrefCompra, importe, planDeConsulta, totalesDeEvento } from "@/lib/compra";
import { conPoliticaEnMeta, usaPaddle } from "@/lib/csp";
import { configuracionVenta, type Venta } from "@/lib/venta";
import { PAGINAS_DE_VENTA } from "../scripts/paginas-de-venta.mjs";
import { VENTA_SANDBOX } from "./utils/venta-sandbox";

const VENTA = configuracionVenta(VENTA_SANDBOX) as Venta;
const PRO = VENTA.precios.pro;
const CORE = VENTA.precios.core;

const evento = (priceId: string, totals: Record<string, unknown>, extra: Record<string, unknown> = {}) => ({
  currency_code: "USD",
  items: [{ price_id: priceId, quantity: 1 }],
  totals,
  ...extra,
});

describe("el plan de la página de compra", () => {
  it("sale de ?plan=, y lo que no es Pro es Core", () => {
    expect(planDeConsulta("?plan=pro")).toBe("pro");
    expect(planDeConsulta("?plan=PRO%20")).toBe("pro");
    expect(planDeConsulta("?utm=x&plan=pro")).toBe("pro");
    expect(planDeConsulta("?plan=core")).toBe("core");
    for (const raro of ["", "?", "?plan=", "?plan=enterprise", "?plan=pro2", "?plan[]=pro"]) expect(planDeConsulta(raro), raro).toBe("core");
    // Con la barra antes de `?` (trailingSlash) y el idioma: es un <a> corriente, sin LocaleLink.
    expect(hrefCompra("pro", "es")).toBe("/comprar/?plan=pro");
    expect(hrefCompra("core", "en")).toBe("/en/comprar/?plan=core");
    expect(hrefCompra("pro", "it")).toBe("/it/comprar/?plan=pro");
  });

  it("la ruta se reconoce en los seis idiomas, con o sin barra, y nada más", () => {
    for (const r of ["/comprar", "/comprar/", "/en/comprar/", "/pt/comprar", "/fr/comprar/", "/de/comprar", "/it/comprar/"]) expect(esRutaDeCompra(r), r).toBe(true);
    for (const r of ["/", "/pricing/", "/en/pricing", "/comprar/otra", "/encomprar", "/comprarlo"]) expect(esRutaDeCompra(r), r).toBe(false);
  });
});

describe("los totales que avisa Paddle", () => {
  it("se leen solo si son de un plan de esta venta y vienen enteros", () => {
    const t = totalesDeEvento(VENTA, evento(PRO, { subtotal: 179, discount: 0, tax: 37.59, total: 216.59 }));
    expect(t).toEqual({ plan: "pro", moneda: "USD", subtotal: 179, descuento: 0, impuestos: 37.59, total: 216.59 });
    expect(totalesDeEvento(VENTA, evento(CORE, { subtotal: 99, discount: 10, tax: 0, total: 89 }))?.plan).toBe("core");
  });

  it("un pedido roto no pinta un total roto", () => {
    const bien = { subtotal: 179, discount: 0, tax: 37.59, total: 216.59 };
    const rotos: unknown[] = [
      null,
      "texto",
      {},
      evento(`pri_${"9".repeat(26)}`, bien),
      evento(PRO, { ...bien, tax: Number.NaN }),
      evento(PRO, { ...bien, total: -1 }),
      evento(PRO, { ...bien, total: "216.59" }),
      evento(PRO, { ...bien, discount: undefined }),
      evento(PRO, bien, { currency_code: "usd" }),
      evento(PRO, bien, { currency_code: undefined }),
      evento(PRO, bien, { items: [] }),
      evento(PRO, bien, { items: [{ price_id: PRO }, { price_id: CORE }] }),
      evento(PRO, bien, { items: [{ price_id: PRO, quantity: 2 }] }),
      evento(PRO, bien, { items: [{ price_id: PRO }] }),
      evento(PRO, bien, { totals: null }),
    ];
    for (const [i, d] of rotos.entries()) expect(totalesDeEvento(VENTA, d), `caso ${i}`).toBeNull();
  });

  it("los importes, con la convención de la web en dólares y la de Intl en otra moneda", () => {
    /* Intl separa con espacio duro; se compara con espacio normal. */
    const a = (...args: Parameters<typeof importe>) => importe(...args).replace(/\s/g, " ");
    expect(a(99, "USD", "es", 0)).toBe("99 $");
    expect(a(216.59, "USD", "es", 2)).toBe("216,59 $");
    expect(a(216.59, "USD", "en", 2)).toBe("$216.59");
    expect(a(99, "USD", "pt", 0)).toBe("US$ 99");
    expect(a(91, "EUR", "de", 2)).toBe("91,00 €");
    // Con separador de miles también en cuatro cifras, como fmtMoney (Intl en español no lo pone).
    expect(a(1234.5, "EUR", "es", 2)).toBe("1.234,50 €");
  });
});

describe("la página de compra en el sitio compilado", () => {
  it("es página de venta en los seis idiomas: sin venta, postbuild la quita", () => {
    for (const p of ["comprar", "en/comprar", "pt/comprar", "fr/comprar", "de/comprar", "it/comprar"]) expect(PAGINAS_DE_VENTA, p).toContain(p);
  });

  it("Paddle solo entra en la política de las páginas que lo cargan", () => {
    const e = { venta: VENTA };
    const pagina = '<html><head><meta charSet="utf-8"/></head><body></body></html>';
    const csp = (ruta: string) => conPoliticaEnMeta(pagina, e, ruta).match(/content="([^"]*)"/)![1];
    for (const ruta of ["comprar/index.html", "pt/comprar/index.html", "en\\comprar\\index.html", "pricing/index.html", "it/pricing/index.html"]) {
      expect(usaPaddle(ruta), ruta).toBe(true);
      expect(csp(ruta), ruta).toContain("frame-src https://sandbox-buy.paddle.com");
      expect(csp(ruta), ruta).toContain("https://cdn.paddle.com");
    }
    for (const ruta of ["index.html", "faq/index.html", "gracias/index.html", "en/demo/index.html", "comprar/otra/index.html", "xcomprar/index.html"]) {
      expect(usaPaddle(ruta), ruta).toBe(false);
      expect(csp(ruta), ruta).not.toMatch(/paddle/);
      expect(csp(ruta), ruta).toContain("frame-src 'none'");
    }
  });
});
