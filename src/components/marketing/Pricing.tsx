"use client";

import { useEffect, useState } from "react";
import { Link } from "@/components/tj/LocaleLink";
import { useLang, tx, type Lang } from "@/lib/i18n";
import { Eyebrow } from "@/components/tj/Eyebrow";
import { Reveal } from "@/components/tj/Reveal";
import { MagneticButton } from "@/components/tj/MagneticButton";
import { SelloPrevisto } from "@/components/tj/SelloPrevisto";
import { PRECIO_CORE, PRECIO_PRO, equivalenciaEur } from "@/lib/precios";
import { fmtInt } from "@/lib/trading/format";
import { METRICAS, PROGRAMA } from "@/lib/producto";
import { asset } from "@/lib/asset";
import { VENTA, type Venta } from "@/lib/venta";
import { abreCheckout, abrePagoDelEnlace } from "@/lib/paddle-checkout";

type Plan = {
  id: "core" | "pro";
  name: string;
  price: number;
  popular?: boolean;
  /** Frase de posicionamiento bajo el nombre del plan. */
  tagline: string;
  features: string[];
  cta: string;
};

/**
 * @param standalone En /pricing el `PageHeader` ya titula: se oculta el
 * encabezado interno para no repetirlo.
 */
export function Pricing({ standalone = false }: { standalone?: boolean } = {}) {
  const { t, lang } = useLang();

  useEffect(() => {
    if (VENTA) abrePagoDelEnlace(VENTA, lang).catch(() => {});
  }, [lang]);

  /* Los mismos niveles que `LicenseGate` y `PLAN.md` §10 del programa. */
  const coreFeatures = [
    tx(lang, { es: `Diario, ${METRICAS} métricas y calendario`, en: `Journal, ${METRICAS} metrics and calendar`, pt: `Diário, ${METRICAS} métricas e calendário`, fr: `Journal, ${METRICAS} métriques et calendrier`, de: `Journal, ${METRICAS} Kennzahlen und Kalender`, it: `Diario, ${METRICAS} metriche e calendario` }),
    tx(lang, { es: "Curva de capital y drawdown", en: "Equity curve and drawdown", pt: "Curva de capital e drawdown", fr: "Courbe de capital et drawdown", de: "Equity-Kurve und Drawdown", it: "Curva di capitale e drawdown" }),
    tx(lang, { es: "Gestión de riesgo y freno duro opcional", en: "Risk management and optional hard brake", pt: "Gestão de risco e freio rígido opcional", fr: "Gestion du risque et frein strict optionnel", de: "Risikomanagement und optionale harte Bremse", it: "Gestione del rischio e freno rigido opzionale" }),
    tx(lang, { es: "Psicología y disciplina", en: "Psychology and discipline", pt: "Psicologia e disciplina", fr: "Psychologie et discipline", de: "Psychologie und Disziplin", it: "Psicologia e disciplina" }),
    tx(lang, { es: "Playbook con estadísticas en vivo", en: "Playbook with live statistics", pt: "Playbook com estatísticas ao vivo", fr: "Playbook avec statistiques en direct", de: "Playbook mit Live-Statistiken", it: "Playbook con statistiche in tempo reale" }),
    tx(lang, { es: "Importación CSV y exportación completa", en: "CSV import and full export", pt: "Importação CSV e exportação completa", fr: "Import CSV et export complet", de: "CSV-Import und vollständiger Export", it: "Importazione CSV ed esportazione completa" }),
    tx(lang, { es: "Copias de seguridad automáticas", en: "Automatic backups", pt: "Backups automáticos", fr: "Sauvegardes automatiques", de: "Automatische Backups", it: "Backup automatici" }),
    tx(lang, { es: "Informe mensual en PDF", en: "Monthly PDF report", pt: "Relatório mensal em PDF", fr: "Rapport mensuel en PDF", de: "Monatlicher PDF-Bericht", it: "Report mensile in PDF" }),
    tx(lang, { es: `${PROGRAMA.cuentasCore} cuentas de trading`, en: `${PROGRAMA.cuentasCore} trading accounts`, pt: `${PROGRAMA.cuentasCore} contas de trading`, fr: `${PROGRAMA.cuentasCore} comptes de trading`, de: `${PROGRAMA.cuentasCore} Trading-Konten`, it: `${PROGRAMA.cuentasCore} conti di trading` }),
  ];

  const proFeatures = [
    tx(lang, { es: "Todo lo de Core", en: "Everything in Core", pt: "Tudo do Core", fr: "Tout ce qui est inclus dans Core", de: "Alles aus Core", it: "Tutto ciò che include Core" }),
    tx(lang, { es: "Cuentas ilimitadas", en: "Unlimited accounts", pt: "Contas ilimitadas", fr: "Comptes illimités", de: "Unbegrenzte Konten", it: "Conti illimitati" }),
    tx(lang, { es: "Modo prop firm e informe de evaluación en PDF", en: "Prop firm mode and PDF evaluation report", pt: "Modo prop firm e relatório de avaliação em PDF", fr: "Mode prop firm et rapport d’évaluation en PDF", de: "Prop-Firm-Modus und PDF-Evaluierungsbericht", it: "Modalità prop firm e report di valutazione in PDF" }),
    tx(lang, { es: "Simulador Monte Carlo y riesgo de ruina", en: "Monte Carlo simulator and risk of ruin", pt: "Simulador de Monte Carlo e risco de ruína", fr: "Simulateur Monte Carlo et risque de ruine", de: "Monte-Carlo-Simulator und Ruin-Risiko", it: "Simulatore Monte Carlo e rischio di rovina" }),
    tx(lang, { es: "Experimentos con validación estadística", en: "Experiments with statistical validation", pt: "Experimentos com validação estatística", fr: "Expériences avec validation statistique", de: "Experimente mit statistischer Validierung", it: "Esperimenti con validazione statistica" }),
    tx(lang, { es: "Módulo fiscal (España) y página Negocio", en: "Tax module (Spain) and Business page", pt: "Módulo fiscal (Espanha) e página Negócio", fr: "Module fiscal (Espagne) et page Activité", de: "Steuermodul (Spanien) und Geschäftsübersicht", it: "Modulo fiscale (Spagna) e pagina Attività" }),
    tx(lang, { es: "API local", en: "Local API", pt: "API local", fr: "API locale", de: "Lokale API", it: "API locale" }),
    tx(lang, { es: "Alertas de mercado, curva de tipos y fortaleza de divisas", en: "Market alerts, yield curve and currency strength", pt: "Alertas de mercado, curva de juros e força de moedas", fr: "Alertes de marché, courbe des taux et force relative des devises", de: "Marktalarme, Zinskurve und Währungsstärke", it: "Avvisi di mercato, curva dei tassi e forza delle valute" }),
  ];

  const ctaBeta = tx(lang, { es: "Solicitar acceso anticipado", en: "Request early access", pt: "Solicitar acesso antecipado", fr: "Demander l’accès anticipé", de: "Vorabzugang anfordern", it: "Richiedi l’accesso anticipato" });
  const ctaCompra = (nombre: string) =>
    tx(lang, { es: `Comprar ${nombre}`, en: `Buy ${nombre}`, pt: `Comprar ${nombre}`, fr: `Acheter ${nombre}`, de: `${nombre} kaufen`, it: `Acquista ${nombre}` });

  const plans: Plan[] = [
    {
      id: "core",
      name: t("core"),
      price: PRECIO_CORE,
      tagline: tx(lang, {
        es: "El núcleo del diario para construir una operativa medible.",
        en: "The journal core for building a measurable trading process.",
        pt: "O núcleo do diário para construir uma operação mensurável.",
        fr: "Le socle du journal pour bâtir un processus de trading rigoureux.",
        de: "Der Journal-Kern für einen messbaren Trading-Prozess.",
        it: "Il cuore del diario per costruire un’operatività misurabile.",
      }),
      features: coreFeatures,
      cta: VENTA ? ctaCompra(t("core")) : ctaBeta,
    },
    {
      id: "pro",
      name: t("pro"),
      price: PRECIO_PRO,
      popular: true,
      tagline: tx(lang, {
        es: "Para prop firms, varias cuentas, fiscalidad y análisis avanzado.",
        en: "For prop firms, multiple accounts, tax and advanced analysis.",
        pt: "Para prop firms, várias contas, tributação e análise avançada.",
        fr: "Pour les prop firms, les comptes multiples, la fiscalité et l’analyse avancée.",
        de: "Für Prop-Firms, mehrere Konten, Steuern und erweiterte Analysen.",
        it: "Per prop firm, conti multipli, fiscalità e analisi avanzata.",
      }),
      features: proFeatures,
      cta: VENTA ? ctaCompra(t("pro")) : ctaBeta,
    },
  ];

  return (
    <section
      id="pricing"
      className={`section cv-auto relative overflow-clip scroll-mt-24 ${standalone ? "!pt-[clamp(2.5rem,5vw,4rem)]" : ""}`}
    >

      <div className="relative z-10 tj-container">
        {/* En `standalone` se omiten eyebrow y lead (los aporta el PageHeader) y
            el h2 va `sr-only`: debe existir para el índice y el SEO. */}
        <Reveal className="text-center max-w-3xl mx-auto">
          {!standalone && (
            <Eyebrow className="justify-center">
              {tx(lang, {
                es: "Precios de lanzamiento",
                en: "Launch pricing",
                pt: "Preços de lançamento",
                fr: "Tarifs de lancement",
                de: "Einführungspreise",
                it: "Prezzi di lancio",
              })}
            </Eyebrow>
          )}
          <h2
            className={
              standalone
                ? "sr-only"
                : "t-h2 text-primary mt-5 max-w-[24ch] mx-auto"
            }
          >
            {tx(lang, {
              es: (
                <>
                  Dos niveles. Una decisión{" "}
                  informada.
                </>
              ),
              en: (
                <>
                  Two tiers. One informed{" "}
                  decision.
                </>
              ),
              pt: (
                <>
                  Dois planos. Uma decisão{" "}
                  informada.
                </>
              ),
              fr: (
                <>
                  Deux formules. Un choix{" "}
                  éclairé.
                </>
              ),
              de: (
                <>
                  Zwei Stufen. Eine fundierte{" "}
                  Entscheidung.
                </>
              ),
              it: (
                <>
                  Due livelli. Una decisione{" "}
                  informata.
                </>
              ),
            })}
          </h2>
          {!standalone && (
            <p className="mt-4 t-entradilla text-secondary">
              {tx(lang, {
                es: "Dos niveles claros para dos formas de operar. Prueba la demo, compara el alcance y solicita acceso anticipado si quieres entrar antes de la apertura comercial.",
                en: "Two clear tiers for two ways of trading. Try the demo, compare the scope and request early access if you want in before commercial launch.",
                pt: "Dois planos claros para duas formas de operar. Experimente a demo, compare o escopo e solicite acesso antecipado se quiser entrar antes do lançamento comercial.",
                fr: "Deux offres claires pour deux approches de marché. Testez la démo, comparez le périmètre et demandez votre accès anticipé avant l’ouverture commerciale.",
                de: "Zwei klare Stufen für zwei Trading-Ansätze. Testen Sie die Demo, vergleichen Sie den Umfang und fordern Sie Vorabzugang an, wenn Sie vor dem kommerziellen Start einsteigen möchten.",
                it: "Due livelli chiari per due modi di operare. Prova la demo, confronta le funzionalità e richiedi l’accesso anticipato se vuoi entrare prima del lancio commerciale.",
              })}
            </p>
          )}
        </Reveal>

        <div className={`relative ${standalone ? "" : "mt-10"}`}>
          <div className="relative grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-x-6 md:gap-y-0">
          {plans.map((plan) => (
            <div key={plan.id} className="h-full md:row-span-7 md:grid md:grid-rows-subgrid">
              <PlanCard plan={plan} lang={lang} />
            </div>
          ))}
        </div>
        </div>


        {VENTA ? (
          <Reveal delay={0.2}>
            <p className="mt-10 text-sm leading-[1.6] text-tertiary">
              {tx(lang, {
                es: "Pago seguro con tarjeta o PayPal a través de Paddle, nuestro revendedor. El precio está en dólares: antes de pagar verás el importe final en tu moneda, con los impuestos de tu país. Tienes 14 días para pedir la devolución completa, sin preguntas. ",
                en: "Secure payment by card or PayPal through Paddle, our reseller. Prices are in US dollars: before you pay you will see the final amount in your currency, with your country’s taxes. You have 14 days to ask for a full refund, no questions asked. ",
                pt: "Pagamento seguro com cartão ou PayPal pela Paddle, nossa revendedora. O preço está em dólares: antes de pagar, você verá o valor final na sua moeda, com os impostos do seu país. Você tem 14 dias para pedir o reembolso total, sem perguntas. ",
                fr: "Paiement sécurisé par carte ou PayPal via Paddle, notre revendeur. Le prix est en dollars : avant de payer, vous verrez le montant final dans votre devise, taxes de votre pays comprises. Vous avez 14 jours pour demander un remboursement intégral, sans justification. ",
                de: "Sichere Zahlung per Karte oder PayPal über Paddle, unseren Wiederverkäufer. Der Preis ist in US-Dollar: Vor dem Bezahlen sehen Sie den Endbetrag in Ihrer Währung, mit den Steuern Ihres Landes. Sie haben 14 Tage Zeit, eine volle Erstattung ohne Angabe von Gründen zu verlangen. ",
                it: "Pagamento sicuro con carta o PayPal tramite Paddle, il nostro rivenditore. Il prezzo è in dollari: prima di pagare vedrai l’importo finale nella tua valuta, con le imposte del tuo paese. Hai 14 giorni per chiedere il rimborso completo, senza domande. ",
              })}
              <a
                href={asset(lang === "es" ? "/gracias/" : "/en/gracias/")}
                hrefLang={lang === "es" || lang === "en" ? undefined : "en"}
                className="link-underline-host -my-3 inline-flex py-3 text-secondary transition-colors hover:text-primary"
              >
                <span className="link-underline">
                  {tx(lang, { es: "¿Ya compraste? Vuelve a ver tu clave", en: "Already bought? See your key again", pt: "Já comprou? Veja sua chave de novo", fr: "Déjà acheté ? Revoir votre clé", de: "Schon gekauft? Schlüssel erneut ansehen", it: "Hai già acquistato? Rivedi la tua chiave" })}
                </span>
              </a>
            </p>
          </Reveal>
        ) : (
        <Reveal delay={0.2}>
          <p className="mt-10 text-sm leading-[1.6] text-tertiary">
            {tx(lang, {
              es: "La demo es pública; la compra se abrirá con el lanzamiento. ",
              en: "The demo is public; purchase opens at launch. ",
              pt: "A demo é pública; as compras serão abertas no lançamento. ",
              fr: "La démo est publique\u00a0; l’achat sera ouvert au lancement. ",
              de: "Die Demo ist öffentlich; der Kauf öffnet zum Verkaufsstart. ",
              it: "La demo è pubblica; l’acquisto sarà disponibile al lancio. ",
            })}
            <Link
              href="/beta"
              className="link-underline-host -my-3 inline-flex py-3 text-secondary transition-colors hover:text-primary"
            >
              <span className="link-underline">
                {tx(lang, { es: "Cómo funciona el acceso anticipado", en: "How early access works", pt: "Como funciona o acesso antecipado", fr: "Comment fonctionne l’accès anticipé", de: "So funktioniert der Vorabzugang", it: "Come funziona l’accesso anticipato" })}
              </span>
            </Link>
          </p>
        </Reveal>
        )}
      </div>
    </section>
  );
}

function PlanCard({ plan, lang }: { plan: Plan; lang: Lang }) {
  const isPro = plan.popular;
  const equivalencia = equivalenciaEur(plan.price, lang);
  const dolarDetras = lang === "es" || lang === "fr" || lang === "de" || lang === "it";

  return (
    <div
      data-entra
      className="tj-cristal relative flex h-full flex-col md:row-span-7 md:grid md:grid-rows-subgrid"
    >
      {/* Dos zonas: arriba nivel, precio y acción; debajo, tras un filete, lo
          que incluye. Lado a lado, las dos tarjetas comparten filas (`subgrid`):
          cada fila mide lo que la más alta y los precios caen a la misma altura
          aunque una descripción ocupe más renglones (`scripts/rejillas.mjs`). */}
      <div className="p-7 sm:p-9 md:row-span-6 md:grid md:grid-rows-subgrid">
      <div className="flex items-center justify-between gap-3">
        <h3 className="t-h3 text-primary min-w-0 break-words">
          {plan.name}
        </h3>
      </div>

      <p className="mt-2 text-[15px] text-secondary leading-[1.7]">
        {plan.tagline}
      </p>

      {/* El orden del símbolo lo pone el DOM, no `flex-row-reverse`: el orden
          visual y el leído (y el copiado) tienen que coincidir. */}
      <div className="mt-8 flex items-baseline min-w-0 gap-1">
        {dolarDetras ? (
          <>
            <span data-precio className="text-5xl md:text-6xl font-normal tracking-[-0.035em] text-primary tnum leading-[0.95]">
              {fmtInt(plan.price, lang)}
            </span>
            <span className="text-2xl md:text-3xl font-normal text-tertiary tnum">$</span>
          </>
        ) : (
          <>
            <span className="text-2xl md:text-3xl font-normal text-tertiary tnum">{lang === "pt" ? "US$" : "$"}</span>
            <span data-precio className="text-5xl md:text-6xl font-normal tracking-[-0.035em] text-primary tnum leading-[0.95]">
              {fmtInt(plan.price, lang)}
            </span>
          </>
        )}
      </div>
      {equivalencia && (
        <p className="mt-3 mb-0 text-[14px] leading-[1.6] text-tertiary tnum">{equivalencia}</p>
      )}

      {VENTA ? (
        <p className="mt-4 mb-0 text-[14px] leading-[1.6] text-tertiary">
          {tx(lang, { es: "Pago único", en: "One-time payment", pt: "Pagamento único", fr: "Paiement unique", de: "Einmalzahlung", it: "Pagamento unico" })}
        </p>
      ) : (
      <SelloPrevisto
        className="mt-4 self-start justify-self-start"
        es="Precio previsto"
        en="Planned price"
        pt="Preço previsto"
        fr="Prix prévisionnel"
        de="Geplanter Preis"
        it="Prezzo previsto"
        detalleEs="pago único, se fija con la entrega comercial"
        detalleEn="one-time payment, set at commercial launch"
        detallePt="pagamento único, definido no lançamento comercial"
        detalleFr="paiement unique, défini au lancement commercial"
        detalleDe="Einmalzahlung, beim Verkaufsstart festgelegt"
        detalleIt="pagamento unico, fissato al lancio commerciale"
      />
      )}

      <div
        data-entra
        className="mt-8"
      >
        {VENTA ? (
          <BotonCompra venta={VENTA} plan={plan} lang={lang} />
        ) : (
        <MagneticButton
          href="/beta"
          strength={0.18}
          className={
            isPro
              ? "group flex w-full items-center justify-center gap-2 h-12 px-6 rounded-[4px] text-[15px] font-semibold transition-colors bg-[rgb(var(--accent-base))] text-[rgb(var(--accent-ink))] hover:bg-[rgb(var(--accent-hover))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent-base)/0.6)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
              : "group flex w-full items-center justify-center gap-2 h-12 px-6 rounded-[4px] text-[15px] font-semibold transition-colors bg-transparent text-primary shadow-[inset_0_0_0_1px_var(--line-2)] hover:bg-[color-mix(in_srgb,var(--ink)_5%,transparent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent-base)/0.6)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
          }
        >
          {plan.cta}
        </MagneticButton>
        )}
      </div>

      </div>
      <div className="flex-1 border-t border-[var(--ficha-division)] px-7 pt-6 pb-7 sm:px-9 sm:pb-9">
      <p className="m-0 text-[13px] font-medium text-tertiary">
        {isPro
          ? tx(lang, { es: "Todo lo de Core, y además", en: "Everything in Core, plus", pt: "Tudo do Core, e além disso", fr: "Tout ce qui est inclus dans Core, plus", de: "Alles aus Core, plus", it: "Tutto ciò che include Core, più" })
          : tx(lang, { es: "Incluye", en: "Includes", pt: "Inclui", fr: "Comprend", de: "Enthält", it: "Include" })}
      </p>
      <ul className="mt-4 space-y-3">
        {(isPro ? plan.features.slice(1) : plan.features).map((f) => (
          <li key={f} className="text-[15px] leading-[1.7] text-secondary break-words">
            {f}
          </li>
        ))}
      </ul>
      </div>
    </div>
  );
}


const CLASE_BOTON = {
  pro: "group flex w-full items-center justify-center gap-2 h-12 px-6 rounded-[4px] text-[15px] font-semibold transition-colors bg-[rgb(var(--accent-base))] text-[rgb(var(--accent-ink))] hover:bg-[rgb(var(--accent-hover))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent-base)/0.6)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent disabled:cursor-progress disabled:opacity-80",
  core: "group flex w-full items-center justify-center gap-2 h-12 px-6 rounded-[4px] text-[15px] font-semibold transition-colors bg-transparent text-primary shadow-[inset_0_0_0_1px_var(--line-2)] hover:bg-[color-mix(in_srgb,var(--ink)_5%,transparent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent-base)/0.6)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent disabled:cursor-progress disabled:opacity-80",
};

/* Paddle.js se pide al pulsar. Si no llega (bloqueador, sin red), se dice aquí y se puede reintentar. */
function BotonCompra({ venta, plan, lang }: { venta: Venta; plan: Plan; lang: Lang }) {
  const [estado, setEstado] = useState<"listo" | "abriendo" | "error">("listo");
  const comprar = async () => {
    setEstado("abriendo");
    try {
      await abreCheckout(venta, plan.id, lang);
      setEstado("listo");
    } catch {
      setEstado("error");
    }
  };
  return (
    <>
      <button
        type="button"
        onClick={comprar}
        disabled={estado === "abriendo"}
        aria-busy={estado === "abriendo"}
        className={plan.popular ? CLASE_BOTON.pro : CLASE_BOTON.core}
      >
        {estado === "abriendo"
          ? tx(lang, { es: "Abriendo el pago…", en: "Opening checkout…", pt: "Abrindo o pagamento…", fr: "Ouverture du paiement…", de: "Bezahlung wird geöffnet…", it: "Apertura del pagamento…" })
          : plan.cta}
      </button>
      <p role="status" className="mt-3 mb-0 min-h-0 text-[14px] leading-[1.6] text-secondary empty:hidden">
        {estado === "error"
          ? tx(lang, {
              es: "No se pudo abrir el pago. Revisa la conexión o el bloqueador de anuncios y vuelve a pulsar.",
              en: "Checkout could not open. Check your connection or ad blocker and press again.",
              pt: "Não foi possível abrir o pagamento. Verifique a conexão ou o bloqueador de anúncios e clique de novo.",
              fr: "Le paiement n’a pas pu s’ouvrir. Vérifiez la connexion ou le bloqueur de publicités et cliquez à nouveau.",
              de: "Die Bezahlung konnte nicht geöffnet werden. Prüfen Sie die Verbindung oder den Werbeblocker und klicken Sie erneut.",
              it: "Non è stato possibile aprire il pagamento. Controlla la connessione o il blocco annunci e premi di nuovo.",
            })
          : ""}
      </p>
    </>
  );
}
