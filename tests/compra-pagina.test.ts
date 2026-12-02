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
const TXN = `txn_${"0".repeat(25)}9`;

type Abierto = { items: { priceId: string; quantity: number }[]; customData: { plan: string }; discountId?: string; settings?: Record<string, unknown> };

/* Un Paddle.js de mentira: el script no sale a la red; carga bien, falla o, en
   «lento», espera a `llegaScript(i)` (un script colgado no llama a nada). */
let modo: "ok" | "falla" | "lento" = "ok";
let scripts = 0;
let pendientes: HTMLScriptElement[] = [];
let cierreLanza = false;
const llegaScript = (i: number) =>
  act(async () => {
    (window as { Paddle?: unknown }).Paddle = paddleFalso();
    pendientes[i].onload?.(new Event("load"));
    /* Solo microtareas: vale con el reloj falso puesto o sin él. */
    for (let n = 0; n < 5; n++) await Promise.resolve();
  });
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
      close: () => {
        llamadas.close++;
        if (cierreLanza) throw new Error("Paddle: nada que cerrar");
      },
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
/** Solo el resumen del pedido (la lista de planes enseña siempre el precio de la web en dólares). */
const resumen = () => {
  const dl = cont.querySelectorAll("dl");
  expect(dl).toHaveLength(1);
  return dl[0].textContent!.replace(/\s/g, " ");
};
const radio = (plan: string) => cont.querySelector<HTMLInputElement>(`input[type=radio][value=${plan}]`)!;
const boton = (nombre: string) => [...cont.querySelectorAll("button")].find((b) => b.textContent === nombre)!;
const cargadoEn = (moneda: string, priceId: string, totals: Record<string, number>, name = "checkout.loaded") =>
  emite({ name, data: { currency_code: moneda, items: [{ price_id: priceId, quantity: 1 }], totals } });
const cargado = (priceId: string, totals: Record<string, number>, name = "checkout.loaded") => cargadoEn("USD", priceId, totals, name);

beforeEach(() => {
  modo = "ok";
  scripts = 0;
  pendientes = [];
  cierreLanza = false;
  asignada = null;
  Object.assign(llamadas, { open: [], update: [], close: 0, init: 0, marcoAlAbrir: [] });
  delete (window as { Paddle?: unknown }).Paddle;
  localStorage.clear();
  vi.spyOn(document.head, "appendChild").mockImplementation(<T extends Node>(n: T) => {
    const s = n as unknown as HTMLScriptElement;
    if (s.tagName === "SCRIPT" && s.src.includes("paddle.js")) {
      scripts++;
      if (modo === "lento") {
        pendientes.push(s);
        return n;
      }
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

  it("un plan que no existe es Core, y el pedido no lleva descuento (la tienda no daría la clave)", async () => {
    await monta("?plan=enterprise");
    expect(llamadas.open[0].items[0].priceId).toBe(VENTA.precios.core);
    expect(llamadas.open[0].customData).toEqual({ origen: "countpips-web", plan: "core" });
    expect(llamadas.open[0]).not.toHaveProperty("discountId");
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

  it("en el HTML estático, lo que depende del plan se marca para ocultarlo solo con JavaScript", async () => {
    vi.resetModules();
    vi.doMock("@/lib/venta", async (original) => ({ ...(await original<typeof import("@/lib/venta")>()), VENTA }));
    const { renderToString } = await import("react-dom/server");
    const { LanguageProvider } = await import("@/lib/i18n");
    const { PaginaCompra } = (await import("@/components/venta/PaginaCompra")) as { PaginaCompra: ComponentType };
    const html = renderToString(createElement(LanguageProvider, null, createElement(PaginaCompra)));
    expect(html.match(/data-plan-pendiente/g)?.length).toBe(3);
    expect(html).not.toMatch(/class="[^"]*\binvisible\b/);
  });

  it("en euros: los importes de Paddle con la convención del idioma y su código, sin dólares", async () => {
    await monta("?plan=pro");
    cargadoEn("EUR", VENTA.precios.pro, { subtotal: 165.2, discount: 0, tax: 34.69, total: 199.89 });
    expect(texto()).toContain("165,20 €");
    expect(texto()).toContain("34,69 €");
    expect(texto()).toContain("199,89 €");
    expect(resumen()).toContain("EUR");
    expect(resumen()).not.toMatch(/\$|USD/);
    act(() => raiz.unmount());
    raiz = createRoot(cont);
    await monta("?plan=pro", { pathname: "/en/comprar/" });
    cargadoEn("EUR", VENTA.precios.pro, { subtotal: 165.2, discount: 0, tax: 34.69, total: 199.89 });
    expect(texto()).toContain("€199.89");
  });

  it("en yenes, sin decimales porque Paddle no los manda, y con separador de miles", async () => {
    await monta("?plan=core");
    cargadoEn("JPY", VENTA.precios.core, { subtotal: 15000, discount: 0, tax: 1500, total: 16500 });
    expect(texto()).toContain("16.500 JPY");
    expect(texto()).toContain("1.500 JPY");
    expect(resumen()).not.toMatch(/,00|\$/);
    act(() => raiz.unmount());
    raiz = createRoot(cont);
    await monta("?plan=core", { pathname: "/en/comprar/" });
    cargadoEn("JPY", VENTA.precios.core, { subtotal: 15000, discount: 0, tax: 1500, total: 16500 });
    expect(texto()).toContain("¥16,500");
    expect(texto()).not.toContain("¥16,500.00");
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

  it("si paddle.js se cuelga, reintentar lo pide de nuevo y, llegue el que llegue, abre una sola vez", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    modo = "lento";
    await monta("?plan=core", { relojFalso: true });
    await act(async () => { await vi.advanceTimersByTimeAsync(20_100); });
    expect(texto()).toContain("No se pudo cargar el pago");
    act(() => boton("Reintentar").click());
    expect(scripts).toBe(2);
    await llegaScript(0);
    await llegaScript(1);
    expect(llamadas.init).toBe(1);
    expect(llamadas.open).toHaveLength(1);
  });

  it("si se reintenta con paddle.js ya ejecutado pero sin avisar, los dos intentos esperan la misma carga y solo abre el último", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    modo = "lento";
    await monta("?plan=core", { relojFalso: true });
    await act(async () => { await vi.advanceTimersByTimeAsync(20_100); });
    (window as { Paddle?: unknown }).Paddle = paddleFalso();
    act(() => boton("Reintentar").click());
    expect(scripts).toBe(1);
    await llegaScript(0);
    expect(llamadas.open).toHaveLength(1);
  });

  it("el plan elegido mientras paddle.js carga es el que se abre", async () => {
    modo = "lento";
    await monta("?plan=pro");
    act(() => radio("core").click());
    await llegaScript(0);
    expect(llamadas.open.map((o) => o.customData.plan)).toEqual(["core"]);
    cargado(VENTA.precios.core, { subtotal: 99, discount: 0, tax: 0, total: 99 });
    expect(llamadas.update).toHaveLength(0);
  });

  it("el aviso de error se anuncia aparte y reintentar no deja el foco en el aire", async () => {
    modo = "falla";
    await monta("?plan=core");
    expect(cont.querySelector('[role="alert"]')?.textContent).toContain("No se pudo cargar el pago");
    expect(cont.querySelector('[role="status"]')?.textContent).not.toContain("No se pudo cargar el pago");
    const reintentar = boton("Reintentar");
    reintentar.focus();
    modo = "ok";
    act(() => reintentar.click());
    expect(document.activeElement).not.toBe(document.body);
    expect(cont.querySelector("section")!.contains(document.activeElement)).toBe(true);
  });

  it("la zona de pago se marca ocupada mientras Paddle carga", async () => {
    await monta("?plan=core");
    const pago = cont.querySelector("section")!;
    expect(pago.getAttribute("aria-busy")).toBe("true");
    cargado(VENTA.precios.core, { subtotal: 99, discount: 0, tax: 0, total: 99 });
    expect(pago.getAttribute("aria-busy")).not.toBe("true");
  });
});

describe("con un pago en curso", () => {
  it("el plan no se puede cambiar entre que empieza el cobro y que falla", async () => {
    await monta("?plan=pro");
    cargado(VENTA.precios.pro, { subtotal: 179, discount: 0, tax: 0, total: 179 });
    emite({ name: "checkout.payment.initiated", data: {} });
    expect(radio("core").disabled).toBe(true);
    act(() => radio("core").click());
    expect(llamadas.update).toHaveLength(0);
    emite({ name: "checkout.payment.failed", data: {} });
    expect(radio("core").disabled).toBe(false);
  });

  it("si Paddle rechaza el cambio de plan, el resumen vuelve al plan que tiene Paddle", async () => {
    await monta("?plan=pro");
    cargado(VENTA.precios.pro, { subtotal: 179, discount: 0, tax: 0, total: 179 });
    act(() => radio("core").click());
    emite({ name: "checkout.error", data: { type: "api_error" } });
    expect(radio("pro").checked).toBe(true);
    expect(texto()).toContain("CountPips Pro");
    expect(new URLSearchParams(window.location.search).get("plan")).toBe("pro");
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

  it("si cerrar el marco falla al completar, lleva igual a la clave", async () => {
    await monta("?plan=pro");
    cargado(VENTA.precios.pro, { subtotal: 179, discount: 0, tax: 0, total: 179 });
    cierreLanza = true;
    emite({ name: "checkout.completed", data: { transaction_id: TXN } });
    expect(asignada).toBe(`${VENTA.tienda}/exito?txn=${TXN}&lang=es`);
  });

  it("sin un número de compra válido no rompe la página: lleva a tus compras", async () => {
    await monta("?plan=pro");
    cargado(VENTA.precios.pro, { subtotal: 179, discount: 0, tax: 0, total: 179 });
    emite({ name: "checkout.completed", data: { transaction_id: "no-vale" } });
    expect(texto()).toContain("Pago completado");
    expect(asignada).toBe("/gracias/");
    expect(cont.querySelector('a[href="/gracias/"]')).not.toBeNull();
    expect(localStorage.getItem("countpips-compras")).toBeNull();
  });

  it("al salir de la página se cierra el checkout y deja de oír a Paddle", async () => {
    await monta("?plan=core");
    act(() => raiz.unmount());
    raiz = createRoot(cont);
    expect(llamadas.close).toBeGreaterThan(0);
    cargado(VENTA.precios.core, { subtotal: 99, discount: 0, tax: 0, total: 99 });
    expect(llamadas.update).toHaveLength(0);
  });
});

describe("el botón Comprar de la página de precios", () => {
  /* La política de contenido viaja en la <meta> de cada página y solo la de compra
     y precios admite Paddle: a /comprar se entra cargando el documento entero. */
  async function precios(pathname: string) {
    vi.resetModules();
    vi.doMock("@/lib/venta", async (original) => ({ ...(await original<typeof import("@/lib/venta")>()), VENTA }));
    ruta = pathname;
    const { LanguageProvider } = await import("@/lib/i18n");
    const { Pricing } = (await import("@/components/marketing/Pricing")) as { Pricing: ComponentType };
    await act(async () => raiz.render(createElement(LanguageProvider, null, createElement(Pricing))));
    return [...cont.querySelectorAll<HTMLAnchorElement>("a")].filter((a) => /comprar/.test(a.getAttribute("href") ?? ""));
  }

  it("carga la página de compra entera, sin navegación de cliente ni transición", async () => {
    const enlaces = await precios("/pricing/");
    expect(enlaces.map((a) => a.getAttribute("href"))).toEqual(["/comprar/?plan=core", "/comprar/?plan=pro"]);
    for (const a of enlaces) {
      expect(a.hasAttribute("data-sin-transicion")).toBe(true);
      let prevenido: boolean | null = null;
      const mira = (e: Event) => {
        prevenido = e.defaultPrevented;
        e.preventDefault();
      };
      window.addEventListener("click", mira);
      act(() => a.click());
      window.removeEventListener("click", mira);
      expect(prevenido).toBe(false);
    }
  });

  it("en otro idioma, a su página de compra", async () => {
    const enlaces = await precios("/fr/pricing/");
    expect(enlaces.map((a) => a.getAttribute("href"))).toEqual(["/fr/comprar/?plan=core", "/fr/comprar/?plan=pro"]);
  });
});

/* Paddle manda enlaces de pago (`?_ptxn=txn_…`) a su «default payment link», la
   página de precios: solo se abren si Paddle.js está en ella. */
describe("los enlaces de pago de Paddle en la página de precios", () => {
  async function abre(direccion: string, lang: "es" | "en" = "es") {
    vi.resetModules();
    window.history.replaceState(null, "", direccion);
    const { abrePagoDelEnlace } = await import("@/lib/paddle-checkout");
    await act(async () => {
      await abrePagoDelEnlace(VENTA, lang);
    });
  }

  it("sin ?_ptxn= no carga Paddle.js", async () => {
    await abre("/pricing/");
    expect(scripts).toBe(0);
    expect(llamadas.init).toBe(0);
  });

  it("con ?_ptxn= carga Paddle.js una vez y, al pagar, guarda la compra y va a la clave", async () => {
    await abre(`/pricing/?_ptxn=${TXN}`);
    expect(scripts).toBe(1);
    expect(llamadas.init).toBe(1);
    expect(asignada).toBeNull();
    emite({ name: "checkout.completed", data: { transaction_id: TXN } });
    expect(JSON.parse(localStorage.getItem("countpips-compras") ?? "[]")).toEqual([TXN]);
    expect(llamadas.close).toBe(1);
    expect(asignada).toBe(`${VENTA.tienda}/exito?txn=${TXN}&lang=es`);
  });

  it("en inglés va a la clave en inglés; sin número válido, a «Your purchases»", async () => {
    await abre(`/en/pricing/?_ptxn=${TXN}`, "en");
    emite({ name: "checkout.completed", data: { transaction_id: TXN } });
    expect(asignada).toBe(`${VENTA.tienda}/exito?txn=${TXN}&lang=en`);
    asignada = null;
    emite({ name: "checkout.completed", data: { transaction_id: "txn_roto" } });
    expect(asignada).toBe("/en/gracias/");
  });

  it("si Paddle.js no carga, lo dice al que llama y no redirige", async () => {
    modo = "falla";
    vi.resetModules();
    window.history.replaceState(null, "", `/pricing/?_ptxn=${TXN}`);
    const { abrePagoDelEnlace } = await import("@/lib/paddle-checkout");
    await expect(abrePagoDelEnlace(VENTA, "es")).rejects.toThrow(/Paddle/);
    expect(asignada).toBeNull();
  });
});

describe("los atajos de teclado del sitio", () => {
  async function conAtajos(pathname: string) {
    vi.resetModules();
    vi.doMock("@/lib/venta", async (original) => ({ ...(await original<typeof import("@/lib/venta")>()), VENTA }));
    ruta = pathname;
    document.documentElement.dataset.theme = "light";
    const { LanguageProvider } = await import("@/lib/i18n");
    const { ThemeProvider } = await import("@/lib/theme");
    const { GlobalShortcuts } = await import("@/components/tj/GlobalShortcuts");
    await act(async () => raiz.render(createElement(ThemeProvider, null, createElement(LanguageProvider, null, createElement(GlobalShortcuts)))));
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "t", bubbles: true }));
    });
    return document.documentElement.dataset.theme;
  }

  it("en la compra no cambian el tema con el marco de pago abierto", async () => {
    expect(await conAtajos("/comprar/")).toBe("light");
  });

  it("en el resto del sitio, sí (la prueba de arriba mira algo que funciona)", async () => {
    expect(await conAtajos("/pricing/")).toBe("dark");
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
    /* Lo legal se abre aparte: no saca al comprador de un pago a medias. Volver a precios, sí. */
    const pie = [...cont.querySelectorAll("footer a")];
    expect(pie).toHaveLength(5);
    for (const a of pie) {
      expect(a.getAttribute("target"), a.getAttribute("href")!).toBe("_blank");
      expect(a.getAttribute("rel"), a.getAttribute("href")!).toBe("noopener noreferrer");
      expect(a.textContent, a.getAttribute("href")!).toMatch(/\(se abre en otra pestaña\)$/);
    }
    for (const a of cont.querySelectorAll("header a")) expect(a.hasAttribute("target")).toBe(false);
  });

  it("en otro idioma, cada enlace a su versión (o a la inglesa, que lo declara)", async () => {
    await cromo("/de/comprar/");
    expect(enlaces().slice(0, 4)).toEqual(["/de", "/de/pricing", "/en/privacidad", "/en/terminos"]);
    expect(cont.querySelector('a[href="/en/terminos"]')?.getAttribute("hreflang")).toBe("en");
    expect(texto()).toContain("Zurück zu den Preisen");
    expect(cont.querySelector('footer a[href="/en/terminos"]')?.textContent).toMatch(/\(öffnet in einem neuen Tab\)$/);
  });

  it("en el resto del sitio, la barra y el pie de siempre", async () => {
    await cromo("/pricing/");
    expect(cont.querySelector('nav[aria-label="Principal"]')).not.toBeNull();
    expect(texto()).not.toContain("Volver a precios");
  });
});
