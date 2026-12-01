import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { STR } from "@/lib/i18n";
import { FAQ_ES, FAQ_EN } from "@/lib/faq";
import { HERRAMIENTAS } from "@/lib/herramientas";
import { DOCUMENTOS_LEGALES } from "@/lib/legal/documentos";
import { TABLA_IDIOMAS } from "@/lib/locale";
import { leeCifra } from "@/lib/trading/format";

/**
 * Dimensiones D9 y D10: seguridad, privacidad y tono editorial. Tier 1:
 * calculadoras sin red, ni analítica ni cookies (la privacidad lo promete),
 * `dangerouslySetInnerHTML` solo para JSON-LD y scripts estáticos, sin
 * promesas de rentabilidad ni pasarelas de pago inexistentes. Tier 2:
 * entradas maliciosas en `leeCifra` (lo que leen los campos), descargo financiero, sin secretos en el código y campo
 * trampa `botcheck` igual en cliente y Worker.
 */

/** Huellas de analítica, píxeles y cookies escritas a mano, en código sin comentarios. */
const RASTREADORES = [
  /posthog/i,
  /googletagmanager\.com|google-analytics\.com|\bgtag\s*\(/i,
  /connect\.facebook\.net|\bfbq\s*\(/i,
  /hotjar|clarity\.ms|plausible\.io|umami|cdn\.segment\.com|mixpanel/i,
  /document\.cookie\s*=/,
];

function rastreadoresEn(codigo: string): string[] {
  const limpio = sinComentarios(codigo);
  return RASTREADORES.filter((r) => r.test(limpio)).map((r) => r.source);
}

const RAIZ = join(import.meta.dirname, "..", "..");
const leer = (rel: string) => readFileSync(join(RAIZ, rel), "utf8");

function sinComentarios(fuente: string): string {
  return fuente
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

function todasLasFuentes(dir: string, acc: string[] = []): string[] {
  for (const entrada of readdirSync(join(RAIZ, dir))) {
    const rel = `${dir}/${entrada}`;
    const abs = join(RAIZ, rel);
    if (statSync(abs).isDirectory()) {
      if (entrada !== "node_modules" && entrada !== ".next" && entrada !== "out") {
        todasLasFuentes(rel, acc);
      }
    } else if (/\.(ts|tsx|js|mjs)$/.test(entrada)) {
      acc.push(rel);
    }
  }
  return acc;
}

describe("Dimension D9 & D10: Security, Privacy & Editorial Tone", () => {
  describe("Tier 1: Feature Coverage", () => {
    it("D9-T1-1: Zero external network requests from calculators (100% client-side computation)", () => {
      // Las que carga de verdad la página de cada herramienta, una por herramienta.
      const vista = leer("src/components/herramientas/HerramientaVista.tsx");
      const calculatorFiles = [...vista.matchAll(/import\("@\/components\/(marketing\/\w+)"\)/g)].map(
        (m) => `src/components/${m[1]}.tsx`,
      );
      expect(calculatorFiles).toHaveLength(HERRAMIENTAS.length);

      const forbiddenNetworkPatterns = [
        /\bfetch\s*\(/,
        /\bXMLHttpRequest\b/,
        /\baxios\b/,
        /\bnavigator\.sendBeacon\b/,
        /\bWebSocket\b/,
        /\bEventSource\b/,
      ];

      for (const rel of calculatorFiles) {
        const code = sinComentarios(leer(rel));
        for (const pattern of forbiddenNetworkPatterns) {
          expect(
            code,
            `Calculator ${rel} must not initiate network requests (${pattern.source})`,
          ).not.toMatch(pattern);
        }
      }
    });

    it("D9-T1-2: no analytics, tracking pixels or cookies anywhere in the site code", () => {
      // El detector caza lo que había antes; si deja de cazarlo, la búsqueda de abajo no prueba nada.
      expect(rastreadoresEn('script.src = "https://eu-assets.i.posthog.com/static/array.js";')).not.toEqual([]);
      expect(rastreadoresEn("gtag('config', 'G-XXXX');")).not.toEqual([]);
      expect(rastreadoresEn('document.cookie = "a=1";')).not.toEqual([]);
      expect(rastreadoresEn("// posthog\nconst a = 1;")).toEqual([]);

      const hallados = todasLasFuentes("src").flatMap((rel) =>
        rastreadoresEn(leer(rel)).map((patron) => `${rel}: ${patron}`),
      );
      expect(hallados, "La privacidad y la política de cookies prometen que no hay analítica ni cookies").toEqual([]);
    });

    it("D9-T1-3: dangerouslySetInnerHTML is strictly restricted to sanitized JSON-LD & static scripts", () => {
      const files = todasLasFuentes("src");
      const unvettedUsages: string[] = [];

      for (const rel of files) {
        const code = leer(rel);
        if (!code.includes("dangerouslySetInnerHTML")) continue;

        // Se admite en el layout (scripts estáticos) o con JSON.stringify (esquemas).
        const lines = code.split("\n");
        lines.forEach((line, i) => {
          if (line.includes("dangerouslySetInnerHTML")) {
            const windowSnippet = lines.slice(Math.max(0, i - 2), Math.min(lines.length, i + 8)).join("\n");

            const isJsonLd =
              windowSnippet.includes("JSON.stringify(") ||
              windowSnippet.includes("type=\"application/ld+json\"");
            const isLayoutStaticScript =
              rel.endsWith("layout.tsx") &&
              (windowSnippet.includes("localStorage") ||
                windowSnippet.includes("tj-preload") ||
                windowSnippet.includes("<noscript") ||
                windowSnippet.includes("document.documentElement.lang"));

            if (!isJsonLd && !isLayoutStaticScript) {
              unvettedUsages.push(`${rel}:${i + 1} -> ${line.trim()}`);
            }
          }
        });
      }

      expect(unvettedUsages, "Discovered unauthorized dynamic HTML injection").toEqual([]);
    });

    it("D9-T1-4: Institutional editorial tone & non-promise compliance (zero get-rich or guaranteed return claims)", () => {
      const forbiddenClaims = [
        { pattern: /\b(100% win|100 % win|win rate 100%)\b/i, desc: "unrealistic win rate" },
        { pattern: /\b(garantizado|garantizada|guaranteed returns|guaranteed profit)\b/i, desc: "guaranteed returns" },
        { pattern: /\b(ganancias aseguradas|ganancias seguras|risk[- ]free profit)\b/i, desc: "risk-free profit" },
        { pattern: /\b(get rich|hacerte rico|hágase rico|become a millionaire)\b/i, desc: "get-rich-quick claim" },
        { pattern: /\b(sin riesgo|zero risk|no risk)\b/i, desc: "zero-risk trading claim" },
      ];

      const violations: string[] = [];

      for (const [key, val] of Object.entries(STR)) {
        const item = val as Record<string, unknown>;
        const text = `${item.es ?? ""} ${item.en ?? ""}`;
        for (const { pattern, desc } of forbiddenClaims) {
          if (pattern.test(text)) {
            violations.push(`STR.${key} contains ${desc}: "${text}"`);
          }
        }
      }

      for (let i = 0; i < FAQ_ES.length; i++) {
        const text = `${FAQ_ES[i].q} ${FAQ_ES[i].a} ${FAQ_EN[i].q} ${FAQ_EN[i].a}`;
        for (const { pattern, desc } of forbiddenClaims) {
          if (pattern.test(text)) {
            violations.push(`FAQ[${i}] contains ${desc}: "${text}"`);
          }
        }
      }

      for (const h of HERRAMIENTAS) {
        const text = `${h.tituloEs} ${h.descripcionEs} ${h.subtituloEs} ${h.tituloEn} ${h.descripcionEn} ${h.subtituloEn}`;
        for (const { pattern, desc } of forbiddenClaims) {
          if (pattern.test(text)) {
            violations.push(`HERRAMIENTAS.${h.slug} contains ${desc}: "${text}"`);
          }
        }
      }

      expect(violations).toEqual([]);
    });

    it("D9-T1-5: Pricing honesty & zero phantom payment processor claims", () => {
      // PayPal sí: con la venta abierta es un método del checkout de Paddle.
      const phantomPaymentGateways = /\b(stripe|braintree|checkout\.com)\b/i;
      const files = todasLasFuentes("src");
      const foundGateways: string[] = [];

      for (const rel of files) {
        const cleanCode = sinComentarios(leer(rel));
        const lines = cleanCode.split("\n");
        lines.forEach((line, idx) => {
          const match = line.match(phantomPaymentGateways);
          if (match) {
            foundGateways.push(`${rel}:${idx + 1} -> ${match[0]}`);
          }
        });
      }

      expect(
        foundGateways,
        "Source code must not advertise unintegrated payment gateways while in private pilot",
      ).toEqual([]);
    });
  });

  describe("Tier 2: Boundary & Corner Cases", () => {
    it("D9-T2-1: Malicious injection payloads in tool input fields are handled without crashes", () => {
      const maliciousInputs = [
        '<script>alert("xss")</script>',
        '"><img src=x onerror=alert(1)>',
        "' OR '1'='1",
        "javascript:void(0)",
        "{{constructor.constructor('alert(1)')()}}",
        "\x00\x08\x0B\x0C\x0E\x1F",
        "NaN",
        "Infinity",
        "-Infinity",
        "1e400",
        "0x1F",
        "12<b>3</b>",
      ];

      // Lo que se escribe en los campos de las herramientas pasa por `leeCifra`:
      // nada de esto es una cifra en ningún idioma ni campo, y no lanza.
      for (const { codigo } of TABLA_IDIOMAS) {
        for (const decimales of [0, 2, 6]) {
          for (const payload of maliciousInputs) {
            expect(leeCifra(payload, codigo, decimales), `${codigo}/${decimales}: ${JSON.stringify(payload)}`).toBeNull();
          }
          // Una cifra absurda pero bien escrita se lee como número finito, no como Infinity.
          const enorme = leeCifra("-999999999999999999999999999999999", codigo, decimales);
          expect(Number.isFinite(enorme), codigo).toBe(true);
          expect(enorme!).toBeLessThan(0);
          // Con más de 308 cifras ya no es finita: se rechaza en vez de dar Infinity.
          expect(leeCifra("9".repeat(400), codigo, decimales), codigo).toBeNull();
        }
      }
    });

    it("D9-T2-3: Mandatory financial compliance disclaimer on all quantitative calculator views", () => {
      const vistaCode = leer("src/components/herramientas/HerramientaVista.tsx");

      // Se comprueba la parte que exige la ley, no la redacción entera: la
      // prueba solo debe caer si desaparece el descargo.
      expect(vistaCode).toContain("No es asesoramiento financiero");
      expect(vistaCode).toContain("It is not financial advice");
      expect(vistaCode).toContain("/terminos#no-advice");
    });

    it("D9-T2-4: Zero hardcoded secrets, private keys, or sensitive credentials in source code", () => {
      const secretPatterns = [
        /-----BEGIN (RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/,
        /AKIA[0-9A-Z]{16}/, // clave de acceso de AWS
        /ghp_[0-9a-zA-Z]{36}/, // token personal de GitHub
        /sk_live_[0-9a-zA-Z]{24}/, // clave en producción de Stripe
      ];

      const files = todasLasFuentes("src");
      const leaks: string[] = [];

      for (const rel of files) {
        const code = sinComentarios(leer(rel));
        for (const pattern of secretPatterns) {
          if (pattern.test(code)) {
            leaks.push(`Potential secret leak in ${rel} matching ${pattern.source}`);
          }
        }
      }

      expect(leaks, "Found potential hardcoded secret keys").toEqual([]);
    });

    it("D9-T2-5: Anti-bot honeypot contract integrity (botcheck matching client and worker)", () => {
      const formsCode = sinComentarios(leer("src/lib/forms.ts"));
      const betaFormCode = sinComentarios(leer("src/components/beta/BetaApplication.tsx"));
      const workerCode = sinComentarios(leer("services/beta-api/src/worker.js"));

      expect(formsCode).toContain("botcheck");
      expect(betaFormCode).toContain("botcheck");

      // El Worker lee `payload.botcheck` y no `payload.honeypot`.
      expect(workerCode).toContain("payload.botcheck");
      expect(workerCode).not.toContain("payload.honeypot");
    });
  });
});
