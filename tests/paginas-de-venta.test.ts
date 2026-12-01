import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { PAGINAS_DE_VENTA, ajustaPaginasDeVenta } from "../scripts/paginas-de-venta.mjs";
import { configuracionVenta } from "@/lib/venta";
import { VENTA_SANDBOX } from "./utils/venta-sandbox";

const carpetas: string[] = [];
afterEach(() => {
  for (const c of carpetas.splice(0)) rmSync(c, { recursive: true, force: true });
});

function sitio(paginas: string[]) {
  const out = mkdtempSync(join(tmpdir(), "out-"));
  carpetas.push(out);
  for (const p of [...paginas, "pricing", "en/pricing"]) {
    mkdirSync(join(out, p), { recursive: true });
    writeFileSync(join(out, p, "index.html"), "<html></html>");
  }
  return out;
}

describe("las páginas de venta en el sitio compilado", () => {
  it("sin venta se borran y el resto queda", async () => {
    const out = sitio(PAGINAS_DE_VENTA);
    expect(await ajustaPaginasDeVenta(out, null)).toEqual(PAGINAS_DE_VENTA);
    for (const p of PAGINAS_DE_VENTA) expect(existsSync(join(out, p)), p).toBe(false);
    expect(existsSync(join(out, "pricing", "index.html"))).toBe(true);
    expect(existsSync(join(out, "en", "pricing", "index.html"))).toBe(true);
  });

  it("con venta se quedan", async () => {
    const out = sitio(PAGINAS_DE_VENTA);
    expect(await ajustaPaginasDeVenta(out, configuracionVenta(VENTA_SANDBOX))).toEqual([]);
    for (const p of PAGINAS_DE_VENTA) expect(existsSync(join(out, p, "index.html")), p).toBe(true);
  });

  it("si una falta (ruta renombrada), falla en los dos casos", async () => {
    for (const venta of [null, configuracionVenta(VENTA_SANDBOX)]) {
      const out = sitio(PAGINAS_DE_VENTA.filter((p) => p !== "en/devoluciones"));
      await expect(ajustaPaginasDeVenta(out, venta)).rejects.toThrow(/en\/devoluciones/);
    }
  });

  it("las cuatro existen en el código de la web", () => {
    for (const p of PAGINAS_DE_VENTA) expect(existsSync(join(process.cwd(), "src", "app", p, "page.tsx")), p).toBe(true);
  });
});
