"use client";

import { useState, useMemo } from "react";
import { useLang } from "@/lib/i18n";
import { fmtMoney, fmtNum as fmtNumBase, fmtPct, pctSep } from "@/lib/trading/format";
import { amortizacion, PRECIO_CORE, PRECIO_PRO } from "@/lib/precios";
import { TASA_REINVERSION_ANUAL } from "@/lib/supuestos";
import { VENTA } from "@/lib/venta";
import { ResultadoAnunciado } from "@/components/tj/ResultadoAnunciado";
import { useEnHerramienta } from "@/components/herramientas/EnHerramienta";

/**
 * Escenario de coste ilustrativo posterior a la beta: compara los precios de
 * referencia previstos de Core y Pro con una alternativa por suscripción a lo
 * largo de N años. No representa una oferta ni un flujo de compra.
 */
/* Los planes viven fuera del componente: sus nombres son de marca (iguales en
   los dos idiomas) y, declarados dentro, la lista se recrearía en cada render
   y el `useMemo` de abajo no memorizaría nada. `id` va tipado (`PlanId`) para
   encajar con el estado. */
type PlanId = "core" | "pro";

const COUNTPIPS_PLANS: { id: PlanId; label: string; price: number }[] = [
  { id: "core", label: "CountPips Core", price: PRECIO_CORE },
  { id: "pro", label: "CountPips Pro", price: PRECIO_PRO },
];

export function SavingsCalculator() {
  const { lang } = useLang();
  const enHerramienta = useEnHerramienta();
  const es = lang === "es";
  const etiquetaPlan = VENTA ? "Plan" : es ? "Referencia prevista" : "Planned reference";

  // Alternativas por suscripción típicas (15-30 $/mes).
  const altPresets = [
    { label: es ? "Básico" : "Basic", v: 15 },
    { label: es ? "Estándar" : "Standard", v: 25 },
    { label: es ? "Premium" : "Premium", v: 30 },
  ];

  const [plan, setPlan] = useState<PlanId>("pro");
  const [altMonthly, setAltMonthly] = useState(25);
  const [years, setYears] = useState(3);

  const c = useMemo(() => {
    const cpPrice = COUNTPIPS_PLANS.find((p) => p.id === plan)!.price;
    const altTotal = altMonthly * 12 * years;
    const savings = altTotal - cpPrice;
    const savingsPct = altTotal > 0 ? (savings / altTotal) * 100 : 0;
    const { meses: breakEvenMonths, dentro: seAmortizaDentro } = amortizacion(cpPrice, altMonthly, years);

    // Aporte mensual de `altMonthly` reinvertido a TASA_REINVERSION_ANUAL, con
    // interés compuesto mensual.
    const monthlyRate = TASA_REINVERSION_ANUAL / 12;
    const totalMonths = years * 12;
    let compoundInvested = 0;
    for (let m = 1; m <= totalMonths; m++) {
      compoundInvested = (compoundInvested + altMonthly) * (1 + monthlyRate);
    }
    // Con signo: solo se cita cuando la suscripción ya superó al pago único (seAmortizaDentro), donde no es negativa.
    const compoundAdvantage = compoundInvested - cpPrice;

    // Curva año a año: suscripción acumulada frente a la línea plana de CountPips.
    const curve: { year: number; sub: number; cp: number }[] = [];
    for (let y = 0; y <= years; y++) {
      curve.push({ year: y, sub: altMonthly * 12 * y, cp: cpPrice });
    }
    return { cpPrice, altTotal, savings, savingsPct, breakEvenMonths, seAmortizaDentro, compoundInvested, compoundAdvantage, curve };
  }, [plan, altMonthly, years]);

  // En el extremo (1 año, 5 $/mes) la diferencia puede ser negativa de verdad:
  // el color sigue el signo, no es fijo.
  const savingsColor = c.savings >= 0 ? "rgb(var(--pnl-pos))" : "rgb(var(--pnl-neg))";

  const fmtUsd = (n: number) => fmtMoney(n, lang, { decimals: 0 });

  const fmtNum = (n: number, dec = 0) => fmtNumBase(n, lang, dec);

  const svgW = 520;
  const svgH = 130;
  const padX = 8;
  const padY = 12;
  const maxV = Math.max(c.altTotal, c.cpPrice, 1);
  const subPts = c.curve.map((p, i) => {
    const x = padX + (i / (c.curve.length - 1)) * (svgW - padX * 2);
    const y = svgH - padY - (p.sub / maxV) * (svgH - padY * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const subPath = "M " + subPts.join(" L ");
  const subAreaPath = `M ${padX},${svgH - padY} L ` + subPts.join(" L ") + ` L ${(svgW - padX).toFixed(1)},${svgH - padY} Z`;
  const cpY = svgH - padY - (c.cpPrice / maxV) * (svgH - padY * 2);
  const cpLineY = Math.max(padY, Math.min(svgH - padY, cpY));

  return (
    <section className="section-tight">
      <div className="tj-container grid grid-cols-1 lg:grid-cols-2 gap-10 lg:items-start">
        <div>
          <div className="inline-flex items-center gap-3 mb-5">
            <span className="eyebrow" data-titular-herramienta>
              {es ? "Escenario" : "Scenario"}
            </span>
          </div>
          <h2 data-titular-herramienta aria-hidden={enHerramienta || undefined} className="t-h2 m-0 text-primary max-w-[24ch]">
            {es ? (
              <>
                {VENTA ? "Un escenario de coste." : "Un escenario de coste. No es una oferta."}
              </>
            ) : (
              <>
                {VENTA ? "A cost scenario." : "A cost scenario. Not an offer."}
              </>
            )}
          </h2>
          <p className="t-entradilla mt-5 mb-7 text-secondary max-w-[34em]">
            {VENTA ? (
              es ? (
                <>Core {fmtUsd(COUNTPIPS_PLANS[0].price)} y Pro {fmtUsd(COUNTPIPS_PLANS[1].price)} son un pago único, en dólares. Compáralo con el coste mensual de una suscripción.</>
              ) : (
                <>Core at {fmtUsd(COUNTPIPS_PLANS[0].price)} and Pro at {fmtUsd(COUNTPIPS_PLANS[1].price)} are one-time payments, in US dollars. Compare them with the monthly cost of a subscription.</>
              )
            ) : es ? (
              <>Core {fmtUsd(COUNTPIPS_PLANS[0].price)} y Pro {fmtUsd(COUNTPIPS_PLANS[1].price)} son referencias previstas de lanzamiento. Compara un escenario de coste mensual sin interpretar el resultado como una promesa comercial.</>
            ) : (
              <>Core at {fmtUsd(COUNTPIPS_PLANS[0].price)} and Pro at {fmtUsd(COUNTPIPS_PLANS[1].price)} are indicative launch prices. Compare a monthly cost scenario without treating the result as a commercial promise.</>
            )}
          </p>

          <div className="mb-5">
            <div className="tj-deslizador-etiqueta mb-2">
              {etiquetaPlan}
            </div>
            <div className="tj-segmentado" role="group" aria-label={etiquetaPlan}>
              {COUNTPIPS_PLANS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlan(p.id)}
                  aria-pressed={plan === p.id}
                  aria-label={`${p.label} ${fmtUsd(p.price)}`}
                >
                  {p.label} · {fmtUsd(p.price)}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-5">
            <div className="tj-deslizador-etiqueta mb-2">
              {es ? "Alternativa por suscripción" : "Subscription alternative"}
            </div>
            <div className="tj-segmentado tj-segmentado-apila mb-3" role="group" aria-label={es ? "Alternativa por suscripción" : "Subscription alternative"}>
              {altPresets.map((a) => (
                <button
                  key={a.label}
                  type="button"
                  onClick={() => setAltMonthly(a.v)}
                  aria-pressed={altMonthly === a.v}
                  aria-label={`${a.label} ${fmtUsd(a.v)} ${es ? "al mes" : "per month"}`}
                >
                  {a.label} · {fmtUsd(a.v)}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between mb-2">
              <span className="tj-deslizador-etiqueta">{es ? "Precio mensual" : "Monthly price"}</span>
              <span className="tj-deslizador-valor">
                {fmtUsd(altMonthly)}{es ? "/mes" : "/mo"}
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={50}
              step={1}
              value={altMonthly}
              onChange={(e) => setAltMonthly(parseInt(e.target.value))}
              className="tj-range w-full"
              /* `--f` pinta el tramo recorrido dentro de la pista. */
              style={
                {
                  accentColor: "rgb(var(--accent-base))",
                  height: 44,
                  "--f": ((altMonthly - 5) / (50 - 5)),
                } as React.CSSProperties
              }
              aria-label={es ? "Precio mensual de la alternativa por suscripción" : "Monthly price of subscription alternative"}
              aria-valuetext={`${fmtUsd(altMonthly)} ${es ? "al mes" : "per month"}`}
            />
            <div className="flex items-center justify-between mt-1">
              <span className="tnum" style={{ fontSize: 12, color: "var(--ink-3)" }}>{es ? "5\u00a0$" : "$5"}</span>
              <span className="tnum" style={{ fontSize: 12, color: "var(--ink-3)" }}>{es ? "50\u00a0$" : "$50"}</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="tj-deslizador-etiqueta">{es ? "Años de uso" : "Years of use"}</span>
              <span className="tj-deslizador-valor">
                {years} {es ? (years === 1 ? "año" : "años") : years === 1 ? "yr" : "yrs"}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={years}
              onChange={(e) => setYears(parseInt(e.target.value))}
              className="tj-range w-full"
              /* `--f` pinta el tramo recorrido dentro de la pista. */
              style={
                {
                  accentColor: "rgb(var(--accent-base))",
                  height: 44,
                  "--f": ((years - 1) / (10 - 1)),
                } as React.CSSProperties
              }
              aria-label={es ? "Años de uso" : "Years of use"}
              aria-valuetext={`${years} ${es ? (years === 1 ? "año" : "años") : years === 1 ? "year" : "years"}`}
            />
          </div>
        </div>

        <div className="tj-ficha relative">
          <p className="tj-ficha-barra">
            <span>{es ? "Frente a una suscripción" : "Against a subscription"}</span>
            <span>
              {years} {years === 1 ? (es ? "año" : "year") : (es ? "años" : "years")}
            </span>
          </p>
          <div className="tj-ficha-cuerpo">
          <ResultadoAnunciado
            texto={
              es
                ? `Diferencia ilustrativa: ${fmtUsd(c.savings)}, un ${fmtNum(Math.abs(c.savingsPct), 0)}${pctSep(lang)} ${c.savings >= 0 ? "menos" : "más"}.`
                : `Illustrative difference: ${fmtUsd(c.savings)}, ${fmtNum(Math.abs(c.savingsPct), 0)}${pctSep(lang)} ${c.savings >= 0 ? "less" : "more"}.`
            }
          />

          <div className="mb-5">
            <div className="tnum" style={{ fontSize: 12, color: "var(--ink-3)" }}>
              {es ? "Diferencia ilustrativa" : "Illustrative difference"}
            </div>
            <div className="flex items-baseline gap-3 mt-1">
              <span className="tj-cifra" style={{ color: savingsColor }}>
                {fmtUsd(c.savings)}
              </span>
              <span className="tnum" style={{ fontSize: 16, fontWeight: 600, color: savingsColor }}>
                {fmtNum(Math.abs(c.savingsPct), 0)}
                {pctSep(lang)}{" "}
                {c.savings >= 0 ? (es ? "menos" : "less") : (es ? "más" : "more")}
              </span>
            </div>
          </div>

          <div className="mb-5">
            <div className="flex items-center justify-between mb-2">
              <span className="tnum" style={{ fontSize: 12, color: "var(--ink-3)" }}>
                {es ? "Coste acumulado" : "Cumulative cost"}
              </span>
            </div>
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ height: "auto", display: "block" }} aria-label={es ? "Comparación de pago acumulado" : "Cumulative cost comparison"} role="img">
              <path d={subAreaPath} fill="rgb(var(--pnl-neg) / 0.1)" />
              <path d={subPath} fill="none" stroke="rgb(var(--pnl-neg))" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              <line
                x1={padX}
                y1={cpLineY}
                x2={svgW - padX}
                y2={cpLineY}
                stroke="rgb(var(--accent-base))"
                strokeWidth="2"
                strokeDasharray="5 3"
              />
              <line x1={padX} y1={svgH - padY} x2={svgW - padX} y2={svgH - padY} stroke="rgb(var(--divider) / 0.16)" strokeWidth="1" />
            </svg>
            <div className="flex items-center gap-4 mt-2 tnum" style={{ fontSize: 12, color: "var(--ink-3)" }}>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="inline-block w-2.5 h-[2px]" style={{ background: "rgb(var(--pnl-neg))" }} />
                {es ? "Alternativa mensual" : "Monthly alternative"}: {fmtUsd(c.altTotal)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="inline-block w-2.5 border-t-2 border-dashed" style={{ borderColor: "rgb(var(--accent-base))" }} />
                {es ? "Referencia CountPips" : "CountPips reference"}: {fmtUsd(c.cpPrice)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5 mb-4">
            <Result label={es ? "Referencia CountPips" : "CountPips reference"} value={fmtUsd(c.cpPrice)} color="rgb(var(--accent-base))" />
            <Result label={es ? "Alternativa acumulada" : "Cumulative alternative"} value={fmtUsd(c.altTotal)} color="rgb(var(--pnl-neg))" />
            <Result label={es ? "Ahorro directo" : "Direct savings"} value={fmtUsd(c.savings)} color={savingsColor} />
            <Result label={es ? `Reinvertido al ${fmtPct(TASA_REINVERSION_ANUAL, lang, 0)} anual` : `Compounded at ${fmtPct(TASA_REINVERSION_ANUAL, lang, 0)} p.a.`} value={fmtUsd(c.compoundInvested)} color="rgb(var(--pnl-pos))" />
          </div>

          <div
            className="border-t border-[var(--line)] pt-4"
          >
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-semibold text-primary">
                {es ? "Se amortiza en" : "Pays for itself in"}
              </span>
              <span className="tnum font-semibold text-primary">
                {c.breakEvenMonths} {c.breakEvenMonths === 1 ? (es ? "mes" : "month") : (es ? "meses" : "months")}
              </span>
            </div>
            <p className="tnum m-0 text-[13px] leading-[1.6]" style={{ color: "var(--ink-2)" }}>
              {!c.seAmortizaDentro
                ? es
                  ? `Con ${fmtUsd(altMonthly)} al mes, en ${years} ${years === 1 ? "año" : "años"} la suscripción no llega a costar el pago único: lo alcanzaría en el mes ${c.breakEvenMonths ?? "—"}.`
                  : `At ${fmtUsd(altMonthly)} a month, over ${years} ${years === 1 ? "year" : "years"} the subscription doesn’t reach the one-time payment: it would in month ${c.breakEvenMonths ?? "—"}.`
                : es
                ? `A partir del mes ${c.breakEvenMonths}, la suscripción ya ha costado más que el pago único. Si cada cuota mensual se reinvirtiera al ${fmtPct(TASA_REINVERSION_ANUAL, lang, 0)} anual, a ${years} ${years === 1 ? "año" : "años"} serían ${fmtUsd(c.compoundInvested)}, ${fmtUsd(c.compoundAdvantage)} más que el pago único; es un supuesto, no una rentabilidad.`
                : `From month ${c.breakEvenMonths}, the subscription has cost more than the one-time payment. If each monthly fee were reinvested at ${fmtPct(TASA_REINVERSION_ANUAL, lang, 0)} a year, over ${years} ${years === 1 ? "year" : "years"} it would be ${fmtUsd(c.compoundInvested)}, ${fmtUsd(c.compoundAdvantage)} more than the one-time payment; an assumption, not a return.`}
            </p>
          </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Result({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div
      className="relative flex min-w-0 flex-col border-t border-[var(--line)] py-3.5"
    >
      <div className="tnum relative" style={{ fontSize: 12, color: "var(--ink-3)" }}>
        {label}
      </div>
      <div
        className="tnum mt-auto min-w-0 break-words relative pt-1"
        style={{ fontSize: 18, fontWeight: 600, color, transition: "color var(--dur-estado) var(--ease-suave)" }}
      >
        {value}
      </div>
    </div>
  );
}
