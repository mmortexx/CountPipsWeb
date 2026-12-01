"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { FinalCTANew } from "@/components/marketing/FinalCTANew";
import { useLang } from "@/lib/i18n";
import { fmtMoney, fmtPct } from "@/lib/trading/format";
import { Link } from "@/components/tj/LocaleLink";
import { EnElGlosario } from "@/components/glosario/EnElGlosario";
import type { EnlaceTermino } from "@/lib/glosario";
import { PROGRAMA, enumerar } from "@/lib/producto";
import { enLetra } from "@/lib/herramientas";

export type TraderProfile = "manual" | "prop";

const DATA = {
  manual: {
    claveEs: "Diario de trading para operativa manual",
    claveEn: "Trading journal for manual traders",
    titleEs: "Tu criterio merece una pista de datos.",
    titleEn: "Your judgement deserves a data trail.",
    subtitleEs: "Registra la operación, revisa la ejecución y descubre qué setups, horarios y decisiones sostienen de verdad tu ventaja.",
    subtitleEn: "Log the trade, review the execution and discover which setups, sessions and decisions actually support your edge.",
    preguntaEs: "La pregunta no es cuánto ganaste.",
    preguntaEn: "The question is not how much you made.",
    respuestaEs: "Es qué parte de tu proceso merece repetirse, y qué parte necesita una regla antes de volver al mercado.",
    respuestaEn: "It’s which part of your process is worth repeating, and which part needs a rule before you go back to the market.",
    cards: [
      { titleEs: "Métricas que explican", titleEn: "Metrics that explain", textEs: "Expectancy, profit factor, drawdown y distribución de R en el mismo lugar que tus operaciones.", textEn: "Expectancy, profit factor, drawdown and R distribution next to the trades that produced them." },
      { titleEs: "Playbooks vivos", titleEn: "Living playbooks", textEs: "Compara setups con una muestra real y deja de confundir una buena racha con una ventaja.", textEn: "Compare setups against a real sample and stop confusing a good run with an edge." },
      { titleEs: "Revisión sin excusas", titleEn: "No-excuse review", textEs: "Anota el plan, la gestión y el cierre para ver dónde se rompe tu proceso.", textEn: "Capture plan, management and exit so you can see where your process breaks." },
    ],
  },
  prop: {
    claveEs: "Diario de trading para prop firms y fondeo",
    claveEn: "Prop firm trading journal for funded accounts",
    titleEs: "Opera con tus reglas delante.",
    titleEn: "Trade with your rules in view.",
    subtitleEs: "La demo enseña un flujo para traders que operan con límites de pérdida, evaluaciones y una disciplina que no admite improvisación.",
    subtitleEn: "The demo shows a workflow for traders working with loss limits, evaluations and discipline that leaves no room for improvisation.",
    preguntaEs: "La pregunta no es si pasas hoy.",
    preguntaEn: "The question is not whether you pass today.",
    respuestaEs: "Es si tu forma de operar llega al objetivo sin que una sola operación te saque de la evaluación, y qué regla te falta para que no ocurra.",
    respuestaEn: "It’s whether the way you trade reaches the target without one trade knocking you out of the evaluation, and which rule you still need so it doesn’t.",
    cards: [
      { titleEs: "Riesgo que se ve", titleEn: "Visible risk", textEs: "Revisa drawdown, rachas y exposición antes de que una operación te saque del plan.", textEn: "Review drawdown, streaks and exposure before one trade takes you outside the plan." },
      { titleEs: "Informe de evaluación", titleEn: "Evaluation report", textEs: "Un PDF con el progreso al objetivo, el riesgo disponible hoy y el colchón hasta el límite de pérdida.", textEn: "A PDF with progress to target, risk available today and the buffer to the loss limit." },
      { titleEs: "Reglas verificables", titleEn: "Verifiable rules", textEs: "Usa el diario para detectar incumplimientos recurrentes y preparar la siguiente evaluación.", textEn: "Use the journal to spot recurring breaches and prepare for the next evaluation." },
    ],
  },
} as const;

/** Riesgo por operación del ejemplo, en %: la ficha, su colchón y el enlace al simulador. */
const RIESGO_PCT = 0.75;

// Los mismos valores que las plantillas del programa (`PropFirmTemplates.cs`):
// la variante más común de cada firma.
const PROP_FIRMS = [
  { id: "ftmo" as const, name: "FTMO", typeEs: "Drawdown estático", typeEn: "Static drawdown", dailyPct: 5, maxDDPct: 10, phase1Pct: 10, phase2Pct: 0, trailingType: "static" },
  { id: "topstep" as const, name: "Topstep", typeEs: "Drawdown dinámico", typeEn: "Trailing drawdown", dailyPct: 2, maxDDPct: 4, phase1Pct: 6, phase2Pct: 0, trailingType: "trailing" },
  { id: "the5ers" as const, name: "The5ers", typeEs: "Drawdown estático", typeEn: "Static drawdown", dailyPct: 5, maxDDPct: 5, phase1Pct: 8, phase2Pct: 0, trailingType: "static" },
];

const PROP_BALANCES = [25000, 50000, 100000, 200000];

export function TraderProfileBody({ profile, terminos }: { profile: TraderProfile; terminos: EnlaceTermino[] }) {
  const { lang } = useLang();
  const es = lang === "es";
  const data = DATA[profile];

  const [selectedFirm, setSelectedFirm] = useState<"ftmo" | "topstep" | "the5ers">("ftmo");
  const [propBalance, setPropBalance] = useState(100000);
  const [currentEquity, setCurrentEquity] = useState(103500); // beneficio acumulado simulado
  const [manualSetup, setManualSetup] = useState<"breakout" | "sweep" | "reversion">("breakout");

  const firm = PROP_FIRMS.find((f) => f.id === selectedFirm) || PROP_FIRMS[0];

  const dailyLossLimit = propBalance * (firm.dailyPct / 100);
  const maxTrailingLoss = propBalance * (firm.maxDDPct / 100);
  const phase1Target = propBalance * (firm.phase1Pct / 100);
  const phase2Target = firm.phase2Pct > 0 ? propBalance * (firm.phase2Pct / 100) : 0;
  const maxSafeRiskPerTrade = propBalance * (RIESGO_PCT / 100);

  // Límite de pérdida total: fijo sobre el balance inicial o trailing sobre el pico
  const peakEquity = Math.max(propBalance, currentEquity);
  const liquidationThreshold = firm.trailingType === "static"
    ? propBalance - maxTrailingLoss
    : peakEquity - maxTrailingLoss;
  const distanceToLiquidation = Math.max(0, currentEquity - liquidationThreshold);
  const distancePct = (distanceToLiquidation / maxTrailingLoss) * 100;

  return (
    <>
      <PageHeader
        claveEs={data.claveEs}
        claveEn={data.claveEn}
        titleEs={data.titleEs}
        titleEn={data.titleEn}
        subtitleEs={data.subtitleEs}
        subtitleEn={data.subtitleEn}
        breadcrumbEs={profile === "manual" ? "Operativa manual" : "Prop firms"}
        breadcrumbEn={profile === "manual" ? "Manual trading" : "Prop firms"}
      />

      <section className="section">
        <div className="tj-container">
          <SectionHeader
            composicion="partida"
            titulo={es ? data.preguntaEs : data.preguntaEn}
            entradilla={es ? data.respuestaEs : data.respuestaEn}
          />
          <ul className="mt-12 m-0 list-none border-t border-[var(--line)] p-0">
            {data.cards.map(({ titleEs, titleEn, textEs, textEn }) => (
              <li
                key={titleEs}
                className="tj-split grid gap-y-1 border-b border-[var(--line)] py-5 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] md:items-baseline md:gap-x-6"
              >
                <h3 className="m-0 t-h3 text-primary">
                  {es ? titleEs : titleEn}
                </h3>
                <p className="medida m-0 text-[15px] leading-[1.7] text-secondary">
                  {es ? textEs : textEn}
                </p>
              </li>
            ))}
          </ul>
          <EnElGlosario terminos={terminos} className="mt-8" />
        </div>
      </section>

      {profile === "prop" ? (
        <section className="section">
          <div className="tj-container">
            <SectionHeader
              etiqueta={es ? "Reglas de evaluación y fondeo" : "Evaluation & funding rules"}
              titulo={es ? "Las reglas de tu firma, con cada operación." : "Your firm’s rules, with every trade."}
              entradilla={es ? `Elige firma y tamaño de cuenta: aquí, ${enLetra(PROP_FIRMS.length, "es")} de las plantillas del programa, que trae ${enumerar(PROGRAMA.plantillasProp, "es")}. El modo prop firm, incluido en Pro, aplica la plantilla de la firma y sigue la pérdida diaria, el drawdown y el objetivo con cada operación que registras. Ejemplo con valores de muestra.` : `Pick a firm and account size: here, ${enLetra(PROP_FIRMS.length, "en")} of the program’s templates, which cover ${enumerar(PROGRAMA.plantillasProp, "en")}. Prop firm mode applies the firm template and tracks daily loss, drawdown and the target with every trade you log. Example with sample values.`}
              className="mb-10"
            />

            <div className="flex flex-col gap-3 mb-6 sm:flex-row sm:flex-wrap sm:items-stretch sm:gap-4">
              <div className="tj-segmentado tj-segmentado-apila sm:max-w-2xl sm:flex-1" role="group" aria-label={es ? "Firma de fondeo" : "Prop firm"}>
                {PROP_FIRMS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={selectedFirm === f.id}
                    onClick={() => setSelectedFirm(f.id)}
                    className="toque-comodo"
                  >
                    <span className="flex flex-col items-center py-1 leading-tight">
                      <span>{f.name}</span>
                      <span className="text-[12px] font-normal text-tertiary">{es ? f.typeEs : f.typeEn}</span>
                    </span>
                  </button>
                ))}
              </div>

              <div className="tj-segmentado" role="group" aria-label={es ? "Tamaño de la cuenta" : "Account size"}>
                {PROP_BALANCES.map((bal) => (
                  <button
                    key={bal}
                    type="button"
                    aria-pressed={propBalance === bal}
                    onClick={() => {
                      setPropBalance(bal);
                      setCurrentEquity(bal * 1.035);
                    }}
                    className="toque-comodo"
                  >
                    {es ? `${bal / 1000}\u00a0k $` : `$${bal / 1000}k`}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-[var(--ficha-division)] py-4">
              {/* Apilado por debajo de `sm`: en una fila, rótulo y cifra se solapan en móvil. */}
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between text-xs mb-2">
                <span className="font-semibold text-primary">
                  {es ? "Colchón hasta el límite de pérdida total" : "Buffer to the overall loss limit"}
                </span>
                <span className="font-semibold text-primary tnum">
                  {fmtMoney(distanceToLiquidation, lang)}
                </span>
              </div>
              <div className="relative h-[3px] rounded-[1px] overflow-hidden bg-[var(--ficha-division)]">
                <div
                  className="h-full transition-[width] duration-(--dur-abre)"
                  style={{
                    width: `${Math.min(100, Math.max(0, distancePct))}%`,
                    background: distancePct > 50
                      ? "rgb(var(--pnl-pos))"
                      : distancePct > 25
                      ? "rgb(var(--sig-amber))"
                      : "rgb(var(--pnl-neg))",
                  }}
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[12px] tnum text-tertiary">
                <span>{es ? "Límite:" : "Limit:"} {fmtMoney(liquidationThreshold, lang)}</span>
                <span>{es ? "Equity actual:" : "Current equity:"} {fmtMoney(currentEquity, lang)}</span>
                <span>{es ? "Pico máximo:" : "High-water mark:"} {fmtMoney(peakEquity, lang)}</span>
              </div>
            </div>

            {/* Sin ficha alrededor: la primera celda de cada fila va al filo de la
                columna, como la barra del colchón de encima. */}
            <div className="tj-matriz grid-cols-1 border-b border-[var(--ficha-division)] sm:grid-cols-2 lg:grid-cols-4 [&>*]:pl-0 sm:[&>*:nth-child(even)]:pl-5 lg:[&>*]:pl-5 lg:[&>*:nth-child(4n+1)]:pl-0">
              <div className="caja-cifra py-5 pr-5">
                <div className="mb-2 flex items-start justify-between gap-2 text-xs text-tertiary [&>span]:min-w-0">
                  <span>{es ? `Límite diario (${firm.dailyPct}\u00a0%)` : `Daily limit (${firm.dailyPct}%)`}</span>
                </div>
                <div className="cifra-xl font-semibold text-[rgb(var(--pnl-neg))] tnum">
                  −{fmtMoney(dailyLossLimit, lang)}
                </div>
                <p className="text-xs text-tertiary mt-2 leading-relaxed">
                  {es ? "Aviso cuando te acercas. El freno duro va con tus propias reglas de riesgo: pon tu pérdida diaria dentro de este límite y dejarás de registrar operaciones nuevas antes de tocarlo." : "An alert as you get close. The hard brake runs on your own risk rules: set your daily loss inside this limit and new trades stop being logged before you reach it."}
                </p>
              </div>

              <div className="caja-cifra py-5 pr-5">
                <div className="mb-2 flex items-start justify-between gap-2 text-xs text-tertiary [&>span]:min-w-0">
                  <span>{es ? `Drawdown máximo (${firm.maxDDPct}\u00a0%)` : `Max drawdown (${firm.maxDDPct}%)`}</span>
                </div>
                <div className="cifra-xl font-semibold text-[rgb(var(--pnl-neg))] tnum">
                  −{fmtMoney(maxTrailingLoss, lang)}
                </div>
                <p className="text-xs text-tertiary mt-2 leading-relaxed">
                  {firm.trailingType === "static"
                    ? (es ? "Drawdown estático respecto al balance de inicio." : "Static drawdown anchored to initial balance.")
                    : (es ? "Drawdown dinámico: sigue al pico del balance." : "Trailing drawdown: follows the balance peak.")}
                </p>
              </div>

              <div className="caja-cifra py-5 pr-5">
                <div className="mb-2 flex items-start justify-between gap-2 text-xs text-tertiary [&>span]:min-w-0">
                  <span>{es ? `Fase 1 (+${firm.phase1Pct}\u00a0%) ${firm.phase2Pct > 0 ? `/ F2 (+${firm.phase2Pct}\u00a0%)` : ""}` : `Phase 1 (+${firm.phase1Pct}%) ${firm.phase2Pct > 0 ? `/ P2 (+${firm.phase2Pct}%)` : ""}`}</span>
                </div>
                <div className="cifra-xl font-semibold text-[rgb(var(--pnl-pos))] tnum">
                  +{fmtMoney(phase1Target, lang)}{" "}
                  {firm.phase2Pct > 0 && (
                    <span className="block text-sm font-normal text-secondary">
                      / +{fmtMoney(phase2Target, lang)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-tertiary mt-2 leading-relaxed">
                  {es ? "Objetivo de la plantilla; ajústalo a tu desafío concreto." : "The template target; adjust it to your specific challenge."}
                </p>
              </div>

              <div className="caja-cifra py-5 pr-5">
                <div className="mb-2 flex items-start justify-between gap-2 text-xs text-tertiary [&>span]:min-w-0">
                  <span>{es ? "Riesgo por operación" : "Risk per trade"} ({fmtPct(RIESGO_PCT / 100, lang, 2)})</span>
                </div>
                <div className="cifra-xl font-semibold text-primary tnum">
                  {fmtMoney(maxSafeRiskPerTrade, lang)}
                </div>
                <p className="text-xs text-tertiary mt-2 leading-relaxed">
                  {es ? `Deja ${Math.floor(firm.dailyPct / RIESGO_PCT)} pérdidas seguidas de colchón antes del límite diario.` : `Leaves a buffer of ${Math.floor(firm.dailyPct / RIESGO_PCT)} straight losses before the daily limit.`}
                </p>
              </div>
            </div>

            {/* Las reglas de la firma viajan en la dirección: el simulador abre con ellas. */}
            <p className="mt-6 text-[14px]">
              <Link
                href={`/herramientas/prueba-de-fondeo?objetivo=${firm.phase1Pct}&dd=${firm.maxDDPct}&tipo=${firm.trailingType === "static" ? "estatico" : "dinamico"}&riesgo=${RIESGO_PCT}`}
                className="link-underline-host group -my-3 inline-flex items-center gap-1.5 py-3 text-secondary transition-colors hover:text-primary"
              >
                <span className="link-underline">
                  {es
                    ? `Cuántas veces aprobarías la prueba de ${firm.name}, con tu acierto y tu payoff`
                    : `How often you would pass the ${firm.name} challenge, with your win rate and payoff`}
                </span>
              </Link>
            </p>
          </div>
        </section>
      ) : (
        <section className="section">
          <div className="tj-container">
            <SectionHeader
              etiqueta={es ? "Playbooks en vivo" : "Live playbooks"}
              titulo={es ? "Separa tus patrones ganadores de tus impulsos." : "Separate your winning patterns from your impulses."}
              entradilla={es ? "Un trader manual rara vez falla por el análisis: falla porque no ejecuta siempre igual. El playbook compara los resultados de cada setup; aquí, con datos de muestra." : "A manual trader does not fail because of technical analysis: they fail because execution is not consistent. The playbook compares the results of each setup; here, with sample data."}
              className="mb-10"
            />

            <div className="tj-segmentado tj-segmentado-apila mb-6 sm:max-w-xl" role="group" aria-label={es ? "Setup del playbook" : "Playbook setup"}>
              {[
                { id: "breakout" as const, labelEs: "Ruptura de rango", labelEn: "Range Breakout" },
                { id: "sweep" as const, labelEs: "Barrido de liquidez", labelEn: "Liquidity Sweep" },
                { id: "reversion" as const, labelEs: "Reversión a la media", labelEn: "Mean Reversion" },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={manualSetup === s.id}
                  onClick={() => setManualSetup(s.id)}
                  className="toque-comodo"
                >
                  {es ? s.labelEs : s.labelEn}
                </button>
              ))}
            </div>

            <div className="tj-matriz grid-cols-1 border-b border-[var(--ficha-division)] md:grid-cols-3 [&>*]:pl-0 md:[&>*]:pl-5 md:[&>*:nth-child(3n+1)]:pl-0">
              <div className="caja-cifra py-5 pr-5">
                <span className="text-xs text-tertiary block mb-2">{es ? "Expectancy en R" : "Expectancy in R"}</span>
                <span className="cifra-xl whitespace-nowrap font-semibold text-[rgb(var(--pnl-pos))] tnum">
                  {es
                    ? (manualSetup === "breakout" ? "+0,84 R" : manualSetup === "sweep" ? "+0,97 R" : "+0,40 R")
                    : (manualSetup === "breakout" ? "+0.84 R" : manualSetup === "sweep" ? "+0.97 R" : "+0.40 R")}
                </span>
                <span className="text-xs text-secondary block mt-2">
                  {manualSetup === "breakout"
                    ? (es ? "42 operaciones registradas" : "42 recorded trades")
                    : manualSetup === "sweep"
                    ? (es ? "31 operaciones registradas" : "31 recorded trades")
                    : (es ? "19 operaciones registradas" : "19 recorded trades")}
                </span>
              </div>

              <div className="caja-cifra py-5 pr-5">
                <span className="text-xs text-tertiary block mb-2">{es ? "Acierto y payoff" : "Win rate & payoff"}</span>
                <span className="cifra-xl whitespace-nowrap font-semibold text-primary tnum">
                  {es
                    ? (manualSetup === "breakout" ? "54\u00a0% · 1:2,4 R:R" : manualSetup === "sweep" ? "48\u00a0% · 1:3,1 R:R" : "61\u00a0% · 1:1,3 R:R")
                    : (manualSetup === "breakout" ? "54% · 1:2.4 R:R" : manualSetup === "sweep" ? "48% · 1:3.1 R:R" : "61% · 1:1.3 R:R")}
                </span>
                <span className="text-xs text-secondary block mt-2">
                  {manualSetup === "reversion"
                    ? (es ? "Muestra aún corta para confirmar la ventaja" : "Sample still too short to confirm the edge")
                    : (es ? "Ventaja confirmada con esta muestra" : "Edge confirmed with this sample")}
                </span>
              </div>

              <div className="caja-cifra py-5 pr-5">
                <span className="text-xs text-tertiary block mb-2">{es ? "Cumplimiento de plan" : "Plan compliance"}</span>
                <span className="cifra-xl whitespace-nowrap font-semibold text-primary tnum">
                  {(manualSetup === "breakout" ? "92" : manualSetup === "sweep" ? "86" : "74") + (es ? "\u00a0%" : "%")}
                </span>
                {/* El color sigue al mensaje y va en la familia del semáforo, no
                    en la del P&L: es un veredicto sobre el proceso, no dinero. */}
                <span className={`text-xs block mt-2 ${
                  manualSetup === "reversion"
                    ? "text-[rgb(var(--sig-red))]"
                    : "text-[rgb(var(--sig-green))]"
                }`}>
                  {manualSetup === "reversion"
                    ? (es ? "Fuga de capital detectada en salidas prematuras" : "Capital leak detected on early exits")
                    : (es ? "Proceso estable y repetible" : "Consistent, repeatable process")}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      <FinalCTANew variante="empresa" sinFilete={profile === "manual"} />
    </>
  );
}
