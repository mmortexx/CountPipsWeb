import { describe, expect, it } from "vitest";
import { equivalenciaEur, PRECIO_CORE, PRECIO_PRO } from "@/lib/precios";

/**
 * La equivalencia en euros de la tarjeta de precios: en los idiomas de la zona
 * euro, con su propia frase y su mes; en inglés y portugués (Brasil), no.
 */
describe("equivalencia en euros", () => {
  const casos = [
    ["es", "al cambio de noviembre de 2026"],
    ["fr", "au taux de change de novembre 2026"],
    ["de", "zum Wechselkurs vom November 2026"],
    ["it", "al cambio di novembre 2026"],
  ] as const;

  it.each(casos)("%s la enseña con su frase", (lang, frase) => {
    for (const precio of [PRECIO_CORE, PRECIO_PRO]) {
      const texto = equivalenciaEur(precio, lang);
      expect(texto, lang).toMatch(/^≈\u00a0\d+\u00a0€ /);
      expect(texto, lang).toContain(frase);
    }
  });

  /* 99 / 1,0894 = 90,87 y 179 / 1,0894 = 164,31, a mano y no con la fórmula del código. */
  it("redondea al euro entero del tipo del 30 de noviembre de 2026", () => {
    expect(equivalenciaEur(PRECIO_CORE, "es")).toMatch(/^≈\u00a091\u00a0€ /);
    expect(equivalenciaEur(PRECIO_PRO, "es")).toMatch(/^≈\u00a0164\u00a0€ /);
  });

  it("inglés y portugués no la enseñan", () => {
    expect(equivalenciaEur(PRECIO_CORE, "en")).toBeNull();
    expect(equivalenciaEur(PRECIO_CORE, "pt")).toBeNull();
  });
});
