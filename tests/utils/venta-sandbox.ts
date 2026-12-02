/** Una venta de sandbox con valores ficticios del formato de Paddle: no abren ningún checkout real. */
export const VENTA_SANDBOX = {
  NEXT_PUBLIC_PADDLE_ENTORNO: "sandbox",
  NEXT_PUBLIC_PADDLE_TOKEN: `test_${"a1B2c3".repeat(4)}abc`,
  NEXT_PUBLIC_PADDLE_PRECIO_CORE: `pri_${"0".repeat(25)}1`,
  NEXT_PUBLIC_PADDLE_PRECIO_PRO: `pri_${"0".repeat(25)}2`,
  NEXT_PUBLIC_TIENDA_URL: "https://countpips-tienda-prueba.ejemplo.workers.dev/",
};

/* `bun tests/utils/venta-sandbox.ts >> "$GITHUB_ENV"`: así abre `comprobar.yml` esta misma venta. */
if (import.meta.main) {
  for (const [nombre, valor] of Object.entries(VENTA_SANDBOX)) console.log(`${nombre}=${valor}`);
}
