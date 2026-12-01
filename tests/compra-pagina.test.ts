// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";
import { configuracionVenta, type Venta } from "@/lib/venta";
import { VENTA_SANDBOX } from "./utils/venta-sandbox";

let ruta = "/comprar/";
vi.mock("next/navigation", () => ({
  usePathname: () => ruta,
  useRouter: () => ({ push() {}, replace() {}, prefetch() {} }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const VENTA = configuracionVenta(VENTA_SANDBOX) as Venta;
const CON_DESCUENTO = configuracionVenta({ ...VENTA_SANDBOX, NEXT_PUBLIC_PADDLE_DESCUENTO_FUNDADOR: `dsc_${"0".repeat(25)}7` }) as Venta;
const TXN = `txn_${"0".repeat(25)}9`;

type Abierto = { items: { priceId: string; quantity: number }[]; customData: { plan: string }; discountId?: string; settings?: Record<string, unknown> };

/* Un Paddle.js de mentira: el script no sale a la red; carga bien o falla según `modo`. */
let modo: "ok" | "falla" = "ok";
let scripts = 0;
let emite: (e: { name: string; data?: unknown }) => void = () => {};
const llamadas = { open: [] as Abierto[], update: [] as Abierto[], close: 0, init: 0, marcoAlAbrir: [] as boolean[] };
let asignada: string | null = null;

function paddleFalso() {
  return {
    Environment: { set() {} },
    Initialize(o: { eventCallback: (e: { name: string; data?: unknown }) => void }) {
      llamadas.init++;
      emite = (e) => act(() => o.eventCallback(e));
    },
    Checkout: {
      open(o: Abierto) {
        llamadas.open.push(o);
        llamadas.marcoAlAbrir.push(!!document.querySelector(`.${String(o.settings?.frameTarget)}`));
      },
      updateCheckout: (o: Abierto) => llamadas.update.push(o),
      close: () => llamadas.close++,
    },
  };
}

const espera = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 0)); });

let cont: HTMLElement;
let raiz: Root;

async function monta(search: string, { venta = VENTA, pathname = "/comprar/", relojFalso = false } = {}) {
  vi.resetModules();
  vi.doMock("@/lib/venta", async (original) => ({ ...(await original<typeof import("@/lib/venta")>()), VENTA: venta }));
  ruta = pathname;
  window.history.replaceState(null, "", `${pathname}${search}`);
  const { LanguageProvider } = await import("@/lib/i18n");
  const { PaginaCompra } = (await import("@/components/venta/PaginaCompra")) as { PaginaCompra: ComponentType };
  await act(async () => raiz.render(createElement(LanguageProvider, null, createElement(PaginaCompra))));
  if (!relojFalso) await espera();
}

const texto = () => cont.textContent!.replace(/\s/g, " ");
const radio = (plan: string) => cont.querySelector<HTMLInputElement>(`input[type=radio][value=${plan}]`)!;
const cargado = (priceId: string, totals: Record<string, number>, name = "checkout.loaded") =>
  emite({ name, data: { currency_code: "USD", items: [{ price_id: priceId, quantity: 1 }], totals } });

beforeEach(() => {
  modo = "ok";
  scripts = 0;
  asignada = null;
  Object.assign(llamadas, { open: [], update: [], close: 0, init: 0, marcoAlAbrir: [] });
  delete (window as { Paddle?: unknown }).Paddle;
  localStorage.clear();
  vi.spyOn(document.head, "appendChild").mockImplementation(<T extends Node>(n: T) => {
    const s = n as unknown as HTMLScriptElement;
    if (s.tagName === "SCRIPT" && s.src.includes("paddle.js")) {
      scripts++;
      setTimeout(() => {
        if (modo === "ok") {
          (window as { Paddle?: unknown }).Paddle = paddleFalso();
          s.onload?.(new Event("load"));
        } else s.onerror?.(new Event("error"));
      }, 0);
    }
    return n;
  });
  vi.spyOn(window.location, "assign").mockImplementation((u: string | URL) => {
    asignada = String(u);
  });
  cont = document.createElement("div");
  document.body.appendChild(cont);
  raiz = createRoot(cont);
});

afterEach(() => {
  act(() => raiz.unmount());
  cont.remove();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("la página de compra abre el checkout inline de Paddle", () => {
  it("con el plan de la dirección, en su marco y con el plan también en lo que lee la tienda", async () => {
    await monta("?plan=pro");
    expect(llamadas.open).toHaveLength(1);
    const o = llamadas.open[0];
    expect(o.items).toEqual([{ priceId: VENTA.precios.pro, quantity: 1 }]);
    expect(o.customData.plan).toBe("pro");
    expect(o.discountId).toBeUndefined();
    expect(o.settings).toMatchObject({ displayMode: "inline", frameTarget: "marco-pago-paddle", locale: "es", allowLogout: false });
    expect(llamadas.marcoAlAbrir).toEqual([true]);
    expect(texto()).toContain("CountPips Pro");
    expect(texto()).toContain("Cargando el pago seguro de Paddle");
    expect(radio("pro").checked).toBe(true);
  });

  it("un plan que no existe es Core, y el descuento de fundador va en el pedido", async () => {
    await monta("?plan=enterprise", { venta: CON_DESCUENTO });
    expect(llamadas.open[0].items[0].priceId).toBe(CON_DESCUENTO.precios.core);
    expect(llamadas.open[0].customData.plan).toBe("core");
    expect(llamadas.open[0].discountId).toBe(CON_DESCUENTO.descuentoFundador);
    expect(texto()).toContain("CountPips Core");
  });

  it("en inglés, el checkout de Paddle en inglés y la página en inglés", async () => {
    await monta("?plan=core", { pathname: "/en/comprar/" });
    expect(llamadas.open[0].settings?.locale).toBe("en");
    expect(texto()).toContain("Loading Paddle’s secure checkout");
  });
});

describe("el resumen del pedido", () => {
  it("sin respuesta de Paddle, el precio de la web sin inventar impuestos; con ella, los totales de Paddle", async () => {
    await monta("?plan=pro");
    expect(texto()).toContain("179 $");
    expect(texto()).toContain("Se calculan en el pago");
    cargado(VENTA.precios.pro, { subtotal: 179, discount: 17.9, tax: 33.83, total: 194.93 });
    expect(texto()).toContain("33,83 $");
    expect(texto()).toContain("194,93 $");
    expect(texto()).toContain("Descuento");
    expect(texto()).not.toContain("Se calculan en el pago");
    expect(texto()).not.toContain("Cargando el pago seguro");
  });

  it("unos totales de otro plan no se pintan", async () => {
    await monta("?plan=pro");
    cargado(VENTA.precios.core, { subtotal: 99, discount: 0, tax: 20.79, total: 119.79 });
    expect(texto()).not.toContain("119,79");
    expect(texto()).toContain("Se calculan en el pago");
  });

  it("cambiar de plan con el checkout abierto cambia artículo, datos de la tienda y dirección a la vez", async () => {
    await monta("?plan=pro");
    cargado(VENTA.precios.pro, { subtotal: 179, discount: 0, tax: 37.59, total: 216.59 });
    act(() => radio("core").click());
    expect(llamadas.update).toHaveLength(1);
    expect(llamadas.update[0].items).toEqual([{ priceId: VENTA.precios.core, quantity: 1 }]);
    expect(llamadas.update[0].customData.plan).toBe("core");
    expect(new URLSearchParams(window.location.search).get("plan")).toBe("core");
    expect(texto()).toContain("CountPips Core");
    expect(texto()).not.toContain("216,59");
    cargado(VENTA.precios.core, { subtotal: 99, discount: 0, tax: 20.79, total: 119.79 }, "checkout.items.updated");
    expect(texto()).toContain("119,79 $");
  });

  it("cambiar de plan mientras Paddle carga se aplica en cuanto llega", async () => {
    await monta("?plan=pro");
    act(() => radio("core").click());
    expect(llamadas.update).toHaveLength(0);
    cargado(VENTA.precios.pro, { subtotal: 179, discount: 0, tax: 0, total: 179 });
    expect(llamadas.update.map((u) => [u.items[0].priceId, u.customData.plan])).toEqual([[VENTA.precios.core, "core"]]);
  });
});

describe("cuando Paddle no llega", () => {
  it("si Paddle.js no carga (bloqueador, sin red), lo dice y reintentar lo vuelve a pedir", async () => {
    modo = "falla";
    await monta("?plan=core");
    expect(texto()).toContain("No se pudo cargar el pago");
    const boton = [...cont.querySelectorAll("button")].find((b) => b.textContent === "Reintentar")!;
    expect(boton).toBeTruthy();
    modo = "ok";
    act(() => boton.click());
    await espera();
    expect(scripts).toBe(2);
    expect(llamadas.open).toHaveLength(1);
    expect(texto()).not.toContain("No se pudo cargar el pago");
  });

  it("si Paddle avisa de un error antes de pintar el marco, también, sin dejar el marco vacío", async () => {
    await monta("?plan=core");
    emite({ name: "checkout.error", data: { type: "api_error", code: "validation" } });
    expect(texto()).toContain("No se pudo cargar el pago");
    expect(llamadas.close).toBe(1);
    act(() => [...cont.querySelectorAll("button")].find((b) => b.textContent === "Reintentar")!.click());
    await espera();
    expect(llamadas.open).toHaveLength(2);
    expect(scripts).toBe(1);
  });

  it("si el marco no llega en 20 s, lo dice; si llega después, se pone al día", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    await monta("?plan=core", { relojFalso: true });
    await act(async () => { await vi.advanceTimersByTimeAsync(5); });
    expect(llamadas.open).toHaveLength(1);
    await act(async () => { await vi.advanceTimersByTimeAsync(19_000); });
    expect(texto()).not.toContain("No se pudo cargar el pago");
    await act(async () => { await vi.advanceTimersByTimeAsync(1_100); });
    expect(texto()).toContain("No se pudo cargar el pago");
    cargado(VENTA.precios.core, { subtotal: 99, discount: 0, tax: 0, total: 99 });
    expect(texto()).not.toContain("No se pudo cargar el pago");
  });
});

describe("al completar el pago", () => {
  it("guarda el número de compra, lleva a la clave en la tienda y deja el enlace por si no salta", async () => {
    await monta("?plan=pro");
    cargado(VENTA.precios.pro, { subtotal: 179, discount: 0, tax: 0, total: 179 });
    emite({ name: "checkout.completed", data: { transaction_id: TXN } });
    const clave = `${VENTA.tienda}/exito?txn=${TXN}&lang=es`;
    expect(JSON.parse(localStorage.getItem("countpips-compras")!)).toEqual([TXN]);
    expect(asignada).toBe(clave);
    expect(texto()).toContain("Pago completado");
    expect(cont.querySelector<HTMLAnchorElement>(`a[href="${clave}"]`)?.textContent).toBe("Ver mi clave");
    expect(radio("core").disabled).toBe(true);
  });

  it("al salir de la página se cierra el checkout y deja de oír a Paddle", async () => {
    await monta("?plan=core");
    act(() => raiz.unmount());
    raiz = createRoot(cont);
    expect(llamadas.close).toBeGreaterThan(0);
    expect(() => cargado(VENTA.precios.core, { subtotal: 99, discount: 0, tax: 0, total: 99 })).not.toThrow();
  });
});

describe("la cabecera y el pie de la página de compra", () => {
  async function cromo(pathname: string) {
    vi.resetModules();
    vi.doMock("@/lib/venta", async (original) => ({ ...(await original<typeof import("@/lib/venta")>()), VENTA }));
    ruta = pathname;
    const { LanguageProvider } = await import("@/lib/i18n");
    const { ThemeProvider } = await import("@/lib/theme");
    const { Navbar } = await import("@/components/marketing/Navbar");
    const { Footer } = await import("@/components/marketing/Footer");
    await act(async () =>
      raiz.render(createElement(ThemeProvider, null, createElement(LanguageProvider, null, createElement(Navbar), createElement(Footer)))),
    );
  }
  const enlaces = () => [...cont.querySelectorAll("a")].map((a) => a.getAttribute("href"));

  it("sin el menú del sitio: la marca, volver a precios y lo legal", async () => {
    await cromo("/comprar/");
    expect(cont.querySelector('nav[aria-label="Principal"]')).toBeNull();
    expect(cont.querySelector("[data-menu-movil]")).toBeNull();
    expect(enlaces()).toEqual(["/", "/pricing", "/privacidad", "/terminos", "/devoluciones", "/cookies", "/aviso-legal"]);
    expect(texto()).toContain("Volver a precios");
  });

  it("en otro idioma, cada enlace a su versión (o a la inglesa, que lo declara)", async () => {
    await cromo("/de/comprar/");
    expect(enlaces().slice(0, 4)).toEqual(["/de", "/de/pricing", "/en/privacidad", "/en/terminos"]);
    expect(cont.querySelector('a[href="/en/terminos"]')?.getAttribute("hreflang")).toBe("en");
    expect(texto()).toContain("Zurück zu den Preisen");
  });

  it("en el resto del sitio, la barra y el pie de siempre", async () => {
    await cromo("/pricing/");
    expect(cont.querySelector('nav[aria-label="Principal"]')).not.toBeNull();
    expect(texto()).not.toContain("Volver a precios");
  });
});
