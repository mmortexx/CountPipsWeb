/**
 * Las herramientas del sitio, cada una con su dirección propia y reutilizando
 * los componentes que ya aparecen en otras páginas. Van de más buscada a menos.
 */

export type Herramienta = {
  slug: string;
  /** Componente que la dibuja. Se resuelve en la página con `dynamic`. */
  componente:
    | "RiskCalculator"
    | "RMultipleSimulator"
    | "EdgeSignificanceChecker"
    | "EquityProjector"
    | "SavingsCalculator"
    | "SessionClock"
    | "DisciplineCost"
    | "CommissionDragCalculator"
    | "DrawdownRecovery"
    | "PropChallengeSimulator";
  tituloEs: string;
  tituloEn: string;
  /** Titular de la cabecera. Corto: se anima carácter a carácter. */
  h1Es: string;
  h1En: string;
  /** Parte del titular que va resaltada. */
  subtituloEs: string;
  subtituloEn: string;
  /** Para el índice y para la ficha del buscador. */
  resumenEs: string;
  resumenEn: string;
  /** Lo que devuelve, en la columna «Resultado» del índice. */
  entregaEs: string;
  entregaEn: string;
  descripcionEs: string;
  descripcionEn: string;
};

/** Caminos del simulador de Monte Carlo; su titular lo dice en letra y `tests/contratos.test.ts` lo exige. */
export const CAMINOS_MONTE_CARLO = 300;

/** Intentos que juega el simulador de prueba de fondeo. */
export const CAMINOS_FONDEO = 2000;

/** Los textos de la calculadora de ahorro: «precios previstos» con la venta cerrada, pago único con ella abierta. */
export function textosAhorro(venta: Venta | null) {
  const core = (lang: "es" | "en") => fmtMoney(PRECIO_CORE, lang, { decimals: 0 });
  const pro = (lang: "es" | "en") => fmtMoney(PRECIO_PRO, lang, { decimals: 0 });
  if (venta) {
    return {
      h1Es: "Compáralo con una suscripción.",
      h1En: "Compare it with a subscription.",
      subtituloEs: `Core ${core("es")} y Pro ${pro("es")} son un pago único, en dólares. Introduce una alternativa mensual para comparar el coste a lo largo de los años.`,
      subtituloEn: `Core ${core("en")} and Pro ${pro("en")} are one-time payments, in US dollars. Enter a monthly alternative to compare the cost over the years.`,
      resumenEs: "Cómo se compara un coste mensual con el pago único de CountPips.",
      resumenEn: "How a monthly cost compares with the one-time payment for CountPips.",
      descripcionEs: "Compara un coste mensual con el pago único de CountPips, Core o Pro, a lo largo de los años.",
      descripcionEn: "Compare a monthly cost with the one-time payment for CountPips, Core or Pro, over the years.",
    };
  }
  return {
    h1Es: "Una referencia, no una oferta.",
    h1En: "A reference, not an offer.",
    subtituloEs: `Core ${core("es")} y Pro ${pro("es")} son precios previstos de lanzamiento. Introduce una alternativa mensual para comparar escenarios, sin que el resultado sea una oferta de compra.`,
    subtituloEn: `Core ${core("en")} and Pro ${pro("en")} are planned launch prices. Enter a monthly alternative to compare scenarios; the result is not a purchase offer.`,
    resumenEs: "Cómo se compara un coste mensual con los precios previstos de lanzamiento.",
    resumenEn: "How a monthly cost compares with the planned launch prices.",
    descripcionEs: "Compara un coste mensual con los precios previstos de lanzamiento de CountPips, sin convertir el resultado en una oferta de compra.",
    descripcionEn: "Compare a monthly cost with the planned CountPips launch prices; the result is not a purchase offer.",
  };
}

export const HERRAMIENTAS: Herramienta[] = [
  {
    slug: "calculadora-de-riesgo",
    componente: "RiskCalculator",
    tituloEs: "Calculadora de lotaje y tamaño de posición",
    tituloEn: "Position size and lot size calculator",
    h1Es: "Cuánto puedes arriesgar.",
    h1En: "How much you can risk.",
    subtituloEs:
      "Con tu balance, el porcentaje que arriesgas y la distancia a tu stop sale el tamaño exacto de la posición. Sin registro y sin que nada de lo que escribas salga de tu navegador.",
    subtituloEn:
      "Enter your account balance, the percentage you risk and the distance to your stop to get the exact position size. No sign-up, and nothing you type leaves your browser.",
    resumenEs: "El tamaño exacto de la posición a partir de tu riesgo y tu stop.",
    resumenEn: "The exact position size from your risk and your stop.",
    entregaEs: "Lotes y contratos",
    entregaEn: "Lots and contracts",
    descripcionEs:
      "Calcula el lotaje o el tamaño de posición en forex, futuros, acciones y cripto con tu balance, tu riesgo por operación y el stop. Gratis y sin registro.",
    descripcionEn:
      "Work out lot size or position size for forex, futures, stocks and crypto from your balance, your risk per trade and your stop. Free, no sign-up.",
  },
  {
    slug: "significancia-estadistica",
    componente: "EdgeSignificanceChecker",
    tituloEs: "Calculadora de significancia estadística",
    tituloEn: "Trading edge significance calculator",
    h1Es: "¿Ventaja real o buena racha?",
    h1En: "Real edge, or a good run?",
    subtituloEs:
      "Con veinte operaciones detrás, un buen resultado no significa nada: cabe de sobra dentro de lo que produce el azar. Mete tus números y mira si tu muestra ya dice algo o todavía no.",
    subtituloEn:
      "With twenty trades behind it, a good result means nothing: it fits comfortably inside what chance alone produces. Enter your numbers and see whether your sample says anything yet.",
    resumenEs: "Si tu muestra ya distingue una ventaja del azar, o aún no.",
    resumenEn: "Whether your sample can tell an edge from chance yet.",
    entregaEs: "Ventaja o azar",
    entregaEn: "Edge vs chance",
    descripcionEs:
      "Comprueba si tus resultados de trading distinguen una ventaja real del azar, a partir del número de operaciones, el porcentaje de aciertos y el payoff.",
    descripcionEn:
      "Check whether your trading results tell a real edge from chance, using number of trades, win rate and payoff.",
  },
  {
    slug: "monte-carlo",
    componente: "RMultipleSimulator",
    tituloEs: "Simulador de Monte Carlo y riesgo de ruina",
    tituloEn: "Monte Carlo and risk of ruin simulator",
    h1Es: "Tu ventaja, trescientas veces.",
    h1En: "Your edge, three hundred times.",
    subtituloEs:
      "La misma ventaja da resultados muy distintos según el orden en que lleguen las ganancias y las pérdidas. Esto juega trescientas veces tus próximas operaciones, con tu acierto y tu payoff, para enseñarte el abanico completo: no lo que saldrá, sino lo que puede salir.",
    subtituloEn:
      "The same edge produces very different outcomes depending on the order in which wins and losses arrive. This plays out your next trades three hundred times, with your win rate and payoff, to show you the whole fan: not what will happen, but what can.",
    resumenEs: "El abanico de caminos posibles con tu ventaja, y el peor de ellos.",
    resumenEn: "The fan of possible paths for your edge — and the worst of them.",
    entregaEs: "Abanico de curvas",
    entregaEn: "Curve fan",
    descripcionEs:
      "Trescientas secuencias de tus próximas operaciones: el abanico de curvas posibles, la peor racha y el riesgo de arruinar la cuenta.",
    descripcionEn:
      "Three hundred sequences of your next trades: the fan of possible curves, the worst run and the risk of ruining the account.",
  },
  {
    slug: "recuperacion-de-drawdown",
    componente: "DrawdownRecovery",
    tituloEs: "Calculadora de recuperación de drawdown",
    tituloEn: "Drawdown recovery calculator",
    h1Es: "Cuesta más subir que caer.",
    h1En: "The climb back is steeper.",
    subtituloEs:
      "Una caída del 50\u00a0% no se recupera ganando un 50\u00a0%: hace falta un 100\u00a0%. Mete tu caída, tu riesgo por operación, tu acierto y tu payoff, y mira cuánto tienes que ganar y cuántas operaciones tarda en volver el camino típico.",
    subtituloEn:
      "A 50% drawdown is not undone by a 50% gain: it takes 100%. Enter your drawdown, your risk per trade, your win rate and your payoff, and see how much you need to make and how many trades the typical path takes to get back.",
    resumenEs: "Lo que hay que ganar para volver al máximo, y cuántas operaciones tarda.",
    resumenEn: "What you need to gain to get back to the peak, and how many trades that takes.",
    entregaEs: "Ganancia y operaciones",
    entregaEn: "Gain and trades",
    descripcionEs:
      "Calcula la ganancia necesaria para recuperar un drawdown y cuántas operaciones tarda, con tu acierto, tu payoff y tu riesgo por operación.",
    descripcionEn:
      "Work out the gain needed to recover a drawdown and how many trades it takes, from your win rate, payoff and risk per trade.",
  },
  {
    slug: "prueba-de-fondeo",
    componente: "PropChallengeSimulator",
    tituloEs: "Simulador de prueba de fondeo",
    tituloEn: "Prop firm challenge simulator",
    h1Es: "Cuántas veces la pasarías.",
    h1En: "How often you would pass.",
    subtituloEs:
      `Una prueba de fondeo se aprueba o se suspende según lo que llegue antes: el objetivo o el drawdown. Pon sus reglas y tu forma de operar, y mira qué parte de ${fmtInt(CAMINOS_FONDEO, "es")} intentos la supera.`,
    subtituloEn:
      `A prop firm challenge is passed or failed by whichever comes first: the target or the drawdown. Set its rules and how you trade, and see what share of ${fmtInt(CAMINOS_FONDEO, "en")} attempts gets through.`,
    resumenEs: `Qué parte de ${fmtInt(CAMINOS_FONDEO, "es")} intentos llega antes al objetivo que al drawdown.`,
    resumenEn: `What share of ${fmtInt(CAMINOS_FONDEO, "en")} attempts hits the target before the drawdown.`,
    entregaEs: "Aprueba o suspende",
    entregaEn: "Pass or fail",
    descripcionEs:
      "Simula una prueba de fondeo con drawdown estático o dinámico: probabilidad de aprobar según tu objetivo, tu riesgo por operación, tu acierto y tu payoff.",
    descripcionEn:
      "Simulate a prop firm challenge with a static or trailing drawdown: your odds of passing from the target, risk per trade, win rate and payoff.",
  },
  {
    slug: "proyector-de-capital",
    componente: "EquityProjector",
    tituloEs: "Calculadora de interés compuesto para trading",
    tituloEn: "Compounding calculator for trading",
    h1Es: "A dónde lleva tu ventaja.",
    h1En: "Where your edge leads.",
    subtituloEs:
      "Si mantienes tu expectancy y tu ritmo de operaciones, esta es la curva que sale a varios años. Es aritmética, no una promesa: sirve para ver el efecto del interés compuesto, no para contar con él.",
    subtituloEn:
      "If you hold your expectancy and your trade frequency, this is the curve over several years. It is arithmetic, not a promise: it shows what compounding does, it does not guarantee it.",
    resumenEs: "La curva a varios años si mantienes tu expectancy y tu ritmo.",
    resumenEn: "The multi-year curve if you hold your expectancy and pace.",
    entregaEs: "Curva a N años",
    entregaEn: "N-year curve",
    descripcionEs:
      "Calcula el interés compuesto de tu operativa: tu curva de capital a varios años según tu expectancy por operación y cuántas operaciones haces al año.",
    descripcionEn:
      "See how compounding grows your account: your equity curve over several years from your expectancy per trade and how many trades you take a year.",
  },
  {
    slug: "coste-de-indisciplina",
    componente: "DisciplineCost",
    tituloEs: "Calculadora de coste de indisciplina",
    tituloEn: "Cost of indiscipline calculator",
    h1Es: "La factura de tus errores.",
    h1En: "The invoice for your mistakes.",
    subtituloEs:
      "¿Cuánto dinero dejas en la mesa cuando rompes tus reglas? Estima la brecha entre tu operativa en plan y fuera de plan, y descubre tu fuga de capital anual.",
    subtituloEn:
      "How much money do you leave on the table when breaking your rules? Estimate the gap between your in-plan and off-plan trades, and discover your annual capital leak.",
    resumenEs: "La brecha real de dinero entre operar según tu plan y romper tus reglas.",
    resumenEn: "The real cash gap between trading your plan and breaking your rules.",
    entregaEs: "Fuga anual",
    entregaEn: "Annual leak",
    descripcionEs:
      "Estima lo que te cuestan tus errores operativos y la diferencia de expectancy entre tus operaciones disciplinadas y fuera de plan.",
    descripcionEn:
      "Estimate what your operational mistakes cost you and the expectancy gap between disciplined and off-plan trades.",
  },
  {
    slug: "reloj-de-sesiones",
    componente: "SessionClock",
    tituloEs: "Horario de sesiones de trading en tu hora",
    tituloEn: "Trading sessions clock in your local time",
    h1Es: "Qué mercado está abierto.",
    h1En: "Which market is open.",
    subtituloEs:
      "Asia, Londres y Nueva York en una misma banda de veinticuatro horas, en hora real. Lo que importa no es cuándo abre cada plaza, sino dónde se solapan: ahí hay dos mercados despiertos a la vez.",
    subtituloEn:
      "Asia, London and New York on a single twenty-four-hour band, in real time. What matters is not when each opens, but where they overlap: that is when two markets are awake at once.",
    resumenEs: "Qué plaza está abierta ahora, en tu hora, y cuándo coinciden dos.",
    resumenEn: "Which market is open now, in your time, and when two overlap.",
    entregaEs: "Sesiones y solapes",
    entregaEn: "Sessions and overlaps",
    descripcionEs:
      "Qué sesión de mercado está abierta ahora mismo y dónde se solapan Asia, Londres y Nueva York, que es cuando suele haber más movimiento.",
    descripcionEn:
      "Which market session is open right now and where Asia, London and New York overlap, which is usually when there is most movement.",
  },
  {
    slug: "ahorro-vs-suscripcion",
    componente: "SavingsCalculator",
    tituloEs: "Pago único o suscripción: escenario de coste",
    tituloEn: "One-time payment vs subscription: cost scenario",
    ...textosAhorro(VENTA),
    entregaEs: "Escenario de coste",
    entregaEn: "Cost scenario",
  },
  {
    slug: "impacto-de-comisiones",
    componente: "CommissionDragCalculator",
    tituloEs: "Calculadora de comisiones y deslizamiento",
    tituloEn: "Commission and slippage calculator",
    h1Es: "La factura oculta de tu bróker.",
    h1En: "The hidden bill from your broker.",
    subtituloEs:
      "En futuros CME y Forex, comisiones y deslizamiento se comen una parte de cada operación. Introduce tus contratos y mira cuánto necesitas ganar solo para cubrirlos.",
    subtituloEn:
      "In CME futures and Forex, fees and slippage eat into every trade. Enter your contracts and see how much you need to make just to cover them.",
    resumenEs: "El impacto real de las tarifas CME, spread y deslizamiento en tu cuenta.",
    resumenEn: "The real bottom-line impact of CME fees, spread and slippage on your trading.",
    entregaEs: "Break-even real",
    entregaEn: "True break-even",
    descripcionEs:
      "Calcula lo que te cuestan comisiones y deslizamiento, y cuántos ticks necesitas por operación para cubrirlos, en futuros (NQ, ES, MES, MNQ) y Forex.",
    descripcionEn:
      "Calculate commission drag, slippage friction and the exact break-even threshold per trade in futures (NQ, ES, MES, MNQ) and Forex.",
  },
];

const EN_LETRA: Record<"es" | "en", string[]> = {
  es: ["cero", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce"],
  en: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"],
};

import type { Lang } from "@/lib/locale";
import { PRECIO_CORE, PRECIO_PRO } from "@/lib/precios";
import { fmtInt, fmtMoney } from "@/lib/trading/format";
import { VENTA, type Venta } from "@/lib/venta";

/** Un número pequeño en letra (en femenino en español); a partir de trece, en cifra. */
export function enLetra(n: number, lang: Lang): string {
  const lista = (EN_LETRA as Record<string, string[]>)[lang] ?? EN_LETRA.en;
  return lista[n] ?? String(n);
}

/** Cuántas herramientas hay, en letra y con mayúscula inicial; los textos que lo dicen salen de aquí. */
export function herramientasEnLetra(lang: Lang): string {
  const p = enLetra(HERRAMIENTAS.length, lang);
  return p.charAt(0).toUpperCase() + p.slice(1);
}

export function herramientaPorSlug(slug: string): Herramienta | undefined {
  return HERRAMIENTAS.find((h) => h.slug === slug);
}
