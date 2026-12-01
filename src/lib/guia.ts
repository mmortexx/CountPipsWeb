import { PROGRAMA, enumerar } from "@/lib/producto";

/**
 * La guía «Cómo llevar un diario de trading» (/guia y /en/guia), en una sola
 * fuente: la página, el índice y `tests/guia.test.ts` la leen de aquí. Responde
 * a lo que se busca antes de elegir un diario («qué es», «qué debe tener»,
 * «Excel o app», «cómo revisarlo»); la portada se queda la búsqueda del producto.
 */

/** Texto corrido, o un enlace interno dentro de él (ruta española: `Link` añade `/en`). */
export type Trozo = string | { href: string; texto: string };

export type BloqueGuia =
  | { tipo: "parrafo"; es: Trozo[]; en: Trozo[] }
  | { tipo: "lista"; es: Trozo[][]; en: Trozo[][] };

export type SeccionGuia = { id: string; tituloEs: string; tituloEn: string; bloques: BloqueGuia[] };

const enlace = (href: string, texto: string): Trozo => ({ href, texto });

export const GUIA = {
  claveEs: "Cómo llevar un diario de trading",
  claveEn: "How to keep a trading journal",
  lemaEs: "Qué anotar y cómo revisarlo.",
  lemaEn: "What to log and how to review it.",
  entradillaEs:
    "Qué anotar en cada operación, cómo revisarlo cada semana y qué cifras dicen si tu forma de operar tiene ventaja o solo una buena racha.",
  entradillaEn:
    "What to log on every trade, how to review it each week and which numbers tell a real edge from a good run.",
  descripcionEs:
    "Qué es un diario de trading, qué anotar en cada operación, Excel o app, y cómo revisarlo con esperanza matemática, profit factor y drawdown.",
  descripcionEn:
    "What a trading journal is, what to log on every trade, spreadsheet or app, and how to review it with expectancy, profit factor and drawdown.",
  migaEs: "Guía",
  migaEn: "Guide",
} as const;

export const SECCIONES_GUIA: SeccionGuia[] = [
  {
    id: "que-es",
    tituloEs: "Qué es un diario de trading",
    tituloEn: "What a trading journal is",
    bloques: [
      {
        tipo: "parrafo",
        es: [
          "Un diario de trading (o bitácora de trading, como se dice en buena parte de Latinoamérica) es el registro de cada operación con lo que el extracto del bróker no guarda: por qué entraste, qué plan tenías y si lo cumpliste. El extracto dice qué pasó; el diario explica por qué, y eso es lo único que puedes corregir.",
        ],
        en: [
          "A trading journal (or trading log) records every trade along with what your broker statement leaves out: why you entered, what your plan was and whether you followed it. The statement says what happened; the journal explains why, and that is the only part you can fix.",
        ],
      },
      {
        tipo: "parrafo",
        es: [
          "Sirve para dos cosas: saber con datos si tu forma de operar tiene ventaja, y encontrar los errores que se repiten antes de que te cuesten la cuenta.",
        ],
        en: [
          "It does two jobs: it tells you, with data, whether the way you trade has an edge, and it finds the mistakes you repeat before they cost you the account.",
        ],
      },
    ],
  },
  {
    id: "que-anotar",
    tituloEs: "Qué debe tener un diario de trading",
    tituloEn: "What a trading journal should include",
    bloques: [
      { tipo: "parrafo", es: ["Lo mínimo, en cada operación:"], en: ["The minimum, on every trade:"] },
      {
        tipo: "lista",
        es: [
          ["Fecha, hora y ", enlace("/herramientas/reloj-de-sesiones", "sesión de mercado"), ": hay ventajas que solo existen en un horario."],
          ["Instrumento, dirección y tamaño de la posición."],
          ["Entrada, ", enlace("/glosario/stop-loss", "stop"), " y objetivo decididos antes de entrar: de ahí sale tu riesgo, la unidad ", enlace("/glosario/r-multiple", "R"), "."],
          ["Salida real y resultado, en dinero y en R, con comisiones y ", enlace("/glosario/slippage", "deslizamiento"), "."],
          ["El ", enlace("/glosario/setup", "setup"), ": la jugada de tu playbook que justificó la entrada."],
          ["Si estaba en plan o no, y una nota breve: qué viste, qué sentiste y qué harías distinto."],
          ["Una captura del gráfico al entrar y al salir."],
        ],
        en: [
          ["Date, time and ", enlace("/herramientas/reloj-de-sesiones", "market session"), ": some edges only exist at certain hours."],
          ["Instrument, direction and position size."],
          ["Entry, ", enlace("/glosario/stop-loss", "stop"), " and target set before you enter: they define your risk, the ", enlace("/glosario/r-multiple", "R"), " unit."],
          ["Actual exit and result, in money and in R, with commission and ", enlace("/glosario/slippage", "slippage"), "."],
          ["The ", enlace("/glosario/setup", "setup"), ": the play from your playbook that justified the entry."],
          ["Whether the trade followed your plan, and a short note: what you saw, what you felt and what you would do differently."],
          ["A chart screenshot at entry and at exit."],
        ],
      },
      {
        tipo: "parrafo",
        es: ["Escribe el plan antes de entrar, no después: escrito a posteriori, el plan siempre acaba encajando con el resultado."],
        en: ["Write the plan before you enter, not afterwards: written after the fact, the plan always ends up matching the result."],
      },
    ],
  },
  {
    id: "excel-o-app",
    tituloEs: "Diario de trading en Excel o en una app",
    tituloEn: "Trading journal in a spreadsheet or an app",
    bloques: [
      {
        tipo: "parrafo",
        es: [
          "Una hoja de cálculo es gratis y la adaptas a tu gusto, pero todo es manual: copiar cada operación, mantener las fórmulas y calcular tú las métricas. Funciona mientras seas constante; si apuntar se vuelve un trabajo, el diario se abandona justo en las malas rachas, que es cuando más enseña.",
        ],
        en: [
          "A spreadsheet is free and you can shape it as you like, but it is all manual: copying every trade, maintaining the formulas and working out the metrics yourself. It works as long as you are consistent; if logging becomes a chore, the journal gets dropped during the bad runs, which is exactly when it teaches most.",
        ],
      },
      {
        tipo: "parrafo",
        es: [
          "Una app importa las operaciones y calcula las métricas sola, así que el tiempo se va en revisar y no en copiar. Al elegirla, mira tres cosas: que importe lo que exporta tu plataforma, que te deje sacar tus datos y dónde los guarda.",
        ],
        en: [
          "An app imports your trades and works out the metrics for you, so your time goes into reviewing rather than copying. When choosing one, check three things: that it imports what your platform exports, that it lets you take your data out, and where it stores it.",
        ],
      },
      {
        tipo: "parrafo",
        es: [
          `CountPips es una app de escritorio para Windows: importa el CSV de ${enumerar(PROGRAMA.plantillasCsv, "es")}, y exporta tus posiciones a CSV para Excel o Google Sheets, así que no tienes que renunciar a tu hoja de cálculo. `,
          enlace("/features/seguridad", "Tus operaciones se quedan en tu equipo"),
          ".",
        ],
        en: [
          `CountPips is a Windows desktop app: it imports CSV files from ${enumerar(PROGRAMA.plantillasCsv, "en")}, and exports your positions to CSV for Excel or Google Sheets, so you do not have to give up your spreadsheet. `,
          enlace("/features/seguridad", "Your trades stay on your machine"),
          ".",
        ],
      },
    ],
  },
  {
    id: "como-revisarlo",
    tituloEs: "Cómo revisar tu diario de trading",
    tituloEn: "How to review your trading journal",
    bloques: [
      {
        tipo: "parrafo",
        es: ["Un diario que no se revisa es un archivo. Basta una revisión semanal corta: primero las cifras, después las operaciones que las mueven."],
        en: ["A journal nobody reviews is just an archive. A short weekly review is enough: the numbers first, then the trades that move them."],
      },
      {
        tipo: "lista",
        es: [
          [enlace("/glosario/expectancy", "Esperanza matemática"), " (expectancy) en R: lo que ganas o pierdes de media por operación. Es la cifra que dice si hay ventaja."],
          [enlace("/glosario/profit-factor", "Profit factor"), ": beneficio bruto entre pérdida bruta. Por debajo de 1, la estrategia pierde dinero."],
          [enlace("/glosario/max-drawdown", "Drawdown máximo"), ": la peor caída desde un máximo. Dice cuánto aguantan tu cuenta y tu cabeza."],
          [enlace("/glosario/win-rate", "Tasa de acierto"), ", siempre junto al ", enlace("/glosario/payoff", "payoff"), ": acertar el 70 % no sirve si cada pérdida triplica a cada ganancia."],
          ["Las mismas cifras por setup, sesión y día de la semana: ahí aparece qué parte de tu operativa sostiene el resultado y cuál lo hunde."],
        ],
        en: [
          [enlace("/glosario/expectancy", "Expectancy"), " in R: what you make or lose per trade on average. It is the number that says whether there is an edge."],
          [enlace("/glosario/profit-factor", "Profit factor"), ": gross profit divided by gross loss. Below 1, the strategy loses money."],
          [enlace("/glosario/max-drawdown", "Max drawdown"), ": the worst fall from a peak. It tells you how much your account, and your nerve, can take."],
          [enlace("/glosario/win-rate", "Win rate"), ", always alongside ", enlace("/glosario/payoff", "payoff"), ": winning 70% of trades is no use if each loss is three times each win."],
          ["The same numbers by setup, session and weekday: that is where you see which part of your trading carries the result and which part sinks it."],
        ],
      },
      {
        tipo: "parrafo",
        es: [
          "Antes de cambiar de estrategia, mira el tamaño de la muestra: con veinte operaciones, una buena racha y una ventaja real se parecen mucho. La ",
          enlace("/herramientas/significancia-estadistica", "calculadora de significancia estadística"),
          " te dice si tus resultados ya distinguen una cosa de la otra.",
        ],
        en: [
          "Before you change strategy, look at the sample size: with only twenty trades, a good run and a real edge are hard to tell apart. The ",
          enlace("/herramientas/significancia-estadistica", "edge significance calculator"),
          " tells you whether your results can already tell them apart.",
        ],
      },
    ],
  },
  {
    id: "errores",
    tituloEs: "Errores habituales al llevar un diario",
    tituloEn: "Common journaling mistakes",
    bloques: [
      {
        tipo: "lista",
        es: [
          ["Apuntar solo las ganadoras, o dejar de apuntar en una mala racha."],
          ["Medir solo en dinero: con tamaños distintos, lo que se compara es el resultado en R."],
          ["Escribir el plan después de cerrar la operación."],
          ["Olvidar las comisiones: si operas a menudo, pueden ", enlace("/herramientas/impacto-de-comisiones", "comerse la ventaja entera"), "."],
          ["Revisar en caliente, justo después de perder: es la puerta del ", enlace("/glosario/revenge-trading", "revenge trading"), "."],
        ],
        en: [
          ["Logging only the winners, or stopping during a bad run."],
          ["Measuring only in money: with different position sizes, only the result in R is comparable."],
          ["Writing the plan after the trade is closed."],
          ["Leaving out commission: if you trade often, it can ", enlace("/herramientas/impacto-de-comisiones", "eat the whole edge"), "."],
          ["Reviewing in the heat of the moment, right after a loss: that is how ", enlace("/glosario/revenge-trading", "revenge trading"), " starts."],
        ],
      },
    ],
  },
  {
    id: "prop-firms",
    tituloEs: "Diario de trading para prop firms",
    tituloEn: "Trading journal for prop firms",
    bloques: [
      {
        tipo: "parrafo",
        es: [
          "En una prueba de fondeo, la regla que más cuenta es la que te saca: la pérdida diaria y el drawdown máximo de la firma. Anota en cada operación cuánto margen te queda hasta esos límites, no solo el resultado. El ",
          enlace("/herramientas/prueba-de-fondeo", "simulador de prueba de fondeo"),
          " estima con qué frecuencia la pasarías con tu acierto y tu riesgo, y la página de ",
          enlace("/traders/prop-firms", "prop firms"),
          " enseña cómo lo lleva CountPips.",
        ],
        en: [
          "In a prop firm challenge, the rule that matters most is the one that knocks you out: the firm’s daily loss limit and maximum drawdown. On every trade, log how much room you have left to those limits, not just the result. The ",
          enlace("/herramientas/prueba-de-fondeo", "prop firm challenge simulator"),
          " estimates how often you would pass with your win rate and risk, and the ",
          enlace("/traders/prop-firms", "prop firms"),
          " page shows how CountPips handles it.",
        ],
      },
    ],
  },
];

/** Texto plano de un bloque, sin enlaces: para contar palabras y para las pruebas. */
export function textoDe(trozos: Trozo[]): string {
  return trozos.map((t) => (typeof t === "string" ? t : t.texto)).join("");
}
