import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { PRECIO_DE_PLAN } from "@/lib/compra";
import { TABLA_IDIOMAS, type Lang } from "@/lib/locale";
import { configuracionVenta, datosDeCompra, esTransaccion, urlDeClave } from "@/lib/venta";

/**
 * Lo que la web manda a la tienda frente a lo que la tienda acepta. La tienda vive
 * en el repositorio privado del programa, así que solo corre con `COUNTPIPS_REPO`
 * apuntando a una copia suya (como `programa.test.ts`):
 * `COUNTPIPS_REPO=../countpips bun run test tests/tienda.test.ts`.
 *
 * Arranca el Worker real de la tienda con su Paddle simulado y le pide la misma
 * dirección que abre la web al pagar, con la compra que Paddle guardaría a partir
 * del pedido de la web (`customData`, id de precio, importe en USD). Si un lado
 * cambia el origen, el plan, la ruta, el idioma o el formato de los ids, la
 * tienda no entrega la clave y esto se pone rojo.
 */

const REPO = process.env.COUNTPIPS_REPO;
const TIENDA = REPO ? join(REPO, "03-mvp", "tienda") : "";

/* La tienda es JavaScript sin tipos. */
async function modulo(ruta: string): Promise<any> {
  const fichero = join(TIENDA, ruta);
  if (!existsSync(fichero)) throw new Error(`la tienda ya no tiene ${ruta}`);
  return import(pathToFileURL(fichero).href);
}

const PLANES = ["core", "pro"] as const;
let restaura: (() => void) | null = null;
afterEach(() => {
  restaura?.();
  restaura = null;
});

async function compra(plan: (typeof PLANES)[number], lang: Lang, pedido: object = datosDeCompra(plan)) {
  const { default: worker } = await modulo("src/index.mjs");
  const { BASE, fakeTxnId, makeEnv } = await modulo("pruebas/ayudas.mjs");
  const { installPaddle, transactionFixture } = await modulo("pruebas/paddle-simulado.mjs");

  const { env } = await makeEnv();
  const venta = configuracionVenta({
    NEXT_PUBLIC_PADDLE_ENTORNO: "sandbox",
    NEXT_PUBLIC_PADDLE_TOKEN: `test_${"a1B2c3".repeat(4)}abc`,
    NEXT_PUBLIC_PADDLE_PRECIO_CORE: env.PADDLE_PRICE_CORE,
    NEXT_PUBLIC_PADDLE_PRECIO_PRO: env.PADDLE_PRICE_PRO,
    NEXT_PUBLIC_TIENDA_URL: BASE,
  })!;
  const txn: string = fakeTxnId();
  const tx = transactionFixture({
    id: txn,
    env,
    plan,
    priceId: venta.precios[plan],
    unitPriceAmount: String(PRECIO_DE_PLAN[plan] * 100),
    customData: pedido,
  });
  const paddle = installPaddle({ key: env.PADDLE_API_KEY, transactions: { [txn]: tx } });
  restaura = () => paddle.restore();
  const respuesta: Response = await worker.fetch(new Request(urlDeClave(venta, txn, lang)), env);
  return { txn, respuesta, html: await respuesta.text() };
}

describe.skipIf(!REPO)("lo que la web manda es lo que la tienda acepta", () => {
  it.each(PLANES)("una compra de %s hecha desde la web da su clave", async (plan) => {
    const { txn, respuesta, html } = await compra(plan, "es");
    expect(esTransaccion(txn)).toBe(true);
    expect(respuesta.status, html.slice(0, 400)).toBe(200);
    expect(html).toContain(`CountPips ${plan === "core" ? "Core" : "Pro"}`);
  });

  it.each(TABLA_IDIOMAS.map((i) => i.codigo))("la página de la clave sale en el idioma que pide la web (%s)", async (lang) => {
    const { html } = await compra("core", lang);
    expect(html).toMatch(new RegExp(`<html lang="${lang === "es" ? "es" : "en"}"`));
  });

  it("los precios de la web son los que la tienda cobra", async () => {
    const { PLANS } = await modulo("src/precios.mjs");
    expect(PRECIO_DE_PLAN.core * 100).toBe(PLANS.core.generalCents);
    expect(PRECIO_DE_PLAN.pro * 100).toBe(PLANS.pro.generalCents);
  });

  it("sin el origen de la web, o con el plan cambiado, la tienda no da clave", async () => {
    expect((await compra("core", "es", { plan: "core" })).respuesta.status).toBe(409);
    expect((await compra("core", "es", { origen: "countpips-web", plan: "pro" })).respuesta.status).toBe(409);
  });
});
