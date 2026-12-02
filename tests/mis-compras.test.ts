// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";
import { CLAVE_COMPRAS, compraDelEnlace, configuracionVenta, type Venta } from "@/lib/venta";
import { VENTA_SANDBOX } from "./utils/venta-sandbox";

let ruta = "/gracias/";
vi.mock("next/navigation", () => ({
  usePathname: () => ruta,
  useRouter: () => ({ push() {}, replace() {}, prefetch() {} }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const VENTA = configuracionVenta(VENTA_SANDBOX) as Venta;
const TXN = `txn_${"0".repeat(25)}1`;
const OTRA = `txn_${"0".repeat(25)}2`;

let cont: HTMLElement;
let raiz: Root;

/** «Tus compras» con la venta abierta, en la dirección dada (con su ancla). */
async function monta(direccion: string) {
  vi.resetModules();
  vi.doMock("@/lib/venta", async (original) => ({ ...(await original<typeof import("@/lib/venta")>()), VENTA }));
  ruta = direccion.replace(/#.*/, "");
  window.history.replaceState(null, "", direccion);
  const { LanguageProvider } = await import("@/lib/i18n");
  const { MisCompras } = (await import("@/components/venta/MisCompras")) as { MisCompras: ComponentType };
  await act(async () => raiz.render(createElement(LanguageProvider, null, createElement(MisCompras))));
}

const texto = () => cont.textContent!.replace(/\s+/g, " ");
const boton = (nombre: string) => [...cont.querySelectorAll("button")].find((b) => b.textContent === nombre);
const pulsa = (nombre: string) => act(() => boton(nombre)!.click());
const guardadas = () => JSON.parse(localStorage.getItem(CLAVE_COMPRAS) ?? "[]") as string[];

beforeEach(() => {
  localStorage.clear();
  cont = document.createElement("div");
  document.body.appendChild(cont);
  raiz = createRoot(cont);
});

afterEach(() => {
  act(() => raiz.unmount());
  cont.remove();
  vi.restoreAllMocks();
});

describe("el número de compra del ancla", () => {
  it("un ancla mal codificada no lanza: no es una compra", () => {
    expect(() => decodeURIComponent("%")).toThrow(URIError);
    for (const hash of ["#%", "#%E0%A4%A", "#txn_%", "%", ""]) expect(compraDelEnlace(hash), hash).toBeNull();
  });

  it("solo un número de compra válido, con o sin «#» y codificado o no", () => {
    expect(compraDelEnlace(`#${TXN}`)).toBe(TXN);
    expect(compraDelEnlace(TXN)).toBe(TXN);
    expect(compraDelEnlace(`#${TXN.replace("_", "%5F")}`)).toBe(TXN);
    expect(compraDelEnlace("#txn_corto")).toBeNull();
    expect(compraDelEnlace(`#${TXN}<script>`)).toBeNull();
  });
});

describe("«Tus compras» en /gracias", () => {
  it("con /gracias/#% se pinta la página sin compras, sin romperse", async () => {
    const errores = vi.spyOn(console, "error").mockImplementation(() => {});
    await monta("/gracias/#%");
    expect(texto()).toContain("Este navegador no tiene ninguna compra guardada.");
    expect(guardadas()).toEqual([]);
    expect(errores).not.toHaveBeenCalled();
  });

  it("la compra del enlace se enseña primero, se guarda y no se repite", async () => {
    localStorage.setItem(CLAVE_COMPRAS, JSON.stringify([OTRA, TXN]));
    await monta(`/gracias/#${TXN}`);
    const numeros = [...cont.querySelectorAll("li .font-mono")].map((p) => p.textContent);
    expect(numeros).toEqual([TXN, OTRA]);
    expect(guardadas()[0]).toBe(TXN);
    const enlaces = [...cont.querySelectorAll("a")].filter((a) => a.textContent === "Ver mi clave").map((a) => a.getAttribute("href"));
    expect(enlaces).toEqual([`${VENTA.tienda}/exito?txn=${TXN}&lang=es`, `${VENTA.tienda}/exito?txn=${OTRA}&lang=es`]);
  });

  it("avisa del equipo compartido y vacía la lista solo tras confirmarlo, con el foco donde toca", async () => {
    localStorage.setItem(CLAVE_COMPRAS, JSON.stringify([OTRA]));
    await monta(`/gracias/#${TXN}`);
    expect(texto()).toContain("Si este ordenador es compartido, vacía la lista al terminar");

    await pulsa("Vaciar la lista");
    expect(texto()).toContain("¿Vaciar la lista?");
    expect(document.activeElement?.textContent).toContain("¿Vaciar la lista?");
    expect(guardadas()).toEqual([TXN, OTRA]);

    await pulsa("Cancelar");
    expect(guardadas()).toEqual([TXN, OTRA]);
    expect(document.activeElement).toBe(boton("Vaciar la lista"));

    await pulsa("Vaciar la lista");
    await pulsa("Sí, vaciar");
    expect(localStorage.getItem(CLAVE_COMPRAS)).toBeNull();
    expect(window.location.hash).toBe("");
    expect(cont.querySelectorAll("li")).toHaveLength(0);
    expect(texto()).toContain("Lista vaciada: este navegador ya no guarda ninguna compra.");
    expect(cont.querySelector('[role="status"]')?.contains(document.activeElement)).toBe(true);
    expect(boton("Vaciar la lista")).toBeUndefined();
  });

  it("en inglés, el aviso y los botones en inglés", async () => {
    localStorage.setItem(CLAVE_COMPRAS, JSON.stringify([TXN]));
    await monta("/en/gracias/");
    expect(texto()).toContain("If this computer is shared, empty the list when you are done");
    await pulsa("Empty the list");
    expect(boton("Yes, empty it")).toBeDefined();
    expect(boton("Cancel")).toBeDefined();
  });

  it("sin almacenamiento (SecurityError) enseña la del enlace y vaciar no lanza", async () => {
    const falla = () => {
      throw new DOMException("bloqueado", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(falla);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(falla);
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(falla);
    await monta(`/gracias/#${TXN}`);
    expect(texto()).toContain(TXN);
    await pulsa("Vaciar la lista");
    await pulsa("Sí, vaciar");
    expect(cont.querySelectorAll("li")).toHaveLength(0);
  });
});
