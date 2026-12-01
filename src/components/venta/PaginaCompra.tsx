"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import type { Lang } from "@/lib/locale";
import { VENTA, esTransaccion, urlDeClave, type Venta } from "@/lib/venta";
import {
  LEMA_DE_PLAN,
  PAGO_SEGURO,
  PAGO_UNICO,
  PLANES,
  PRECIO_DE_PLAN,
  TITULO_COMPRA,
  decimalesDe,
  importe,
  planDeConsulta,
  rutaDeGracias,
  totalesDeEvento,
  type PlanCompra,
  type Totales,
} from "@/lib/compra";
import {
  MARCO_PAGO,
  abreCheckoutEnPagina,
  cambiaPlanDelCheckout,
  cierraCheckout,
  escuchaCheckout,
  olvidaCargaPendiente,
  type EventoPaddle,
} from "@/lib/paddle-checkout";
import { fmtMoney } from "@/lib/trading/format";
import { CLASE_BOTON } from "./clases";

/* Si Paddle no ha pintado su marco en este tiempo, se dice y se deja reintentar
   (el marco sigue: si llega tarde, la página se pone al día sola). */
const ESPERA_PADDLE_MS = 20_000;

type Estado = "cargando" | "listo" | "error" | "completado";

/* Entre que empieza el cobro y que falla o se descarta, el plan no se cambia. */
const EMPIEZA_COBRO = "checkout.payment.initiated";
const ACABA_COBRO = new Set(["checkout.payment.failed", "checkout.payment.error", "checkout.payment.dismissed", "checkout.error"]);

const NOMBRE: Record<PlanCompra, string> = { core: "CountPips Core", pro: "CountPips Pro" };

const T = {
  pedido: { es: "Tu pedido", en: "Your order", pt: "Seu pedido", fr: "Votre commande", de: "Ihre Bestellung", it: "Il tuo ordine" },
  verResumen: { es: "Ver resumen del pedido", en: "Show order summary", pt: "Ver resumo do pedido", fr: "Voir le récapitulatif", de: "Bestellübersicht anzeigen", it: "Mostra riepilogo ordine" },
  ocultarResumen: { es: "Ocultar resumen del pedido", en: "Hide order summary", pt: "Ocultar resumo do pedido", fr: "Masquer le récapitulatif", de: "Bestellübersicht ausblenden", it: "Nascondi riepilogo ordine" },
  nivel: { es: "Nivel", en: "Tier", pt: "Plano", fr: "Formule", de: "Stufe", it: "Livello" },
  subtotal: { es: "Subtotal", en: "Subtotal", pt: "Subtotal", fr: "Sous-total", de: "Zwischensumme", it: "Subtotale" },
  descuento: { es: "Descuento", en: "Discount", pt: "Desconto", fr: "Remise", de: "Rabatt", it: "Sconto" },
  impuestos: { es: "Impuestos", en: "Taxes", pt: "Impostos", fr: "Taxes", de: "Steuern", it: "Imposte" },
  impuestosPendientes: { es: "Se calculan en el pago", en: "Calculated at checkout", pt: "Calculados no pagamento", fr: "Calculées au paiement", de: "Werden beim Bezahlen berechnet", it: "Calcolate al pagamento" },
  total: { es: "Total", en: "Total", pt: "Total", fr: "Total", de: "Gesamt", it: "Totale" },
  totalProvisional: {
    es: "Paddle calcula el importe final con los impuestos de tu país.",
    en: "Paddle works out the final amount with your country’s taxes.",
    pt: "A Paddle calcula o valor final com os impostos do seu país.",
    fr: "Paddle calcule le montant final avec les taxes de votre pays.",
    de: "Paddle berechnet den Endbetrag mit den Steuern Ihres Landes.",
    it: "Paddle calcola l’importo finale con le imposte del tuo paese.",
  },
  pago: { es: "Pago", en: "Payment", pt: "Pagamento", fr: "Paiement", de: "Zahlung", it: "Pagamento" },
  cargando: {
    es: "Cargando el pago seguro de Paddle…",
    en: "Loading Paddle’s secure checkout…",
    pt: "Carregando o pagamento seguro da Paddle…",
    fr: "Chargement du paiement sécurisé de Paddle…",
    de: "Sichere Bezahlung von Paddle wird geladen…",
    it: "Caricamento del pagamento sicuro di Paddle…",
  },
  error: {
    es: "No se pudo cargar el pago. Puede que un bloqueador de anuncios o la conexión impidan cargar Paddle, nuestro revendedor. Revísalo y vuelve a intentarlo.",
    en: "Checkout could not load. An ad blocker or your connection may be stopping Paddle, our reseller, from loading. Check them and try again.",
    pt: "Não foi possível carregar o pagamento. Um bloqueador de anúncios ou a conexão podem estar impedindo a Paddle, nossa revendedora, de carregar. Verifique e tente de novo.",
    fr: "Le paiement n’a pas pu se charger. Un bloqueur de publicités ou la connexion empêche peut-être Paddle, notre revendeur, de se charger. Vérifiez et réessayez.",
    de: "Die Bezahlung konnte nicht geladen werden. Ein Werbeblocker oder die Verbindung verhindert womöglich, dass Paddle, unser Wiederverkäufer, lädt. Prüfen Sie beides und versuchen Sie es erneut.",
    it: "Non è stato possibile caricare il pagamento. Un blocco annunci o la connessione potrebbero impedire il caricamento di Paddle, il nostro rivenditore. Controlla e riprova.",
  },
  reintentar: { es: "Reintentar", en: "Try again", pt: "Tentar de novo", fr: "Réessayer", de: "Erneut versuchen", it: "Riprova" },
  completado: {
    es: "Pago completado. Te llevamos a tu clave de licencia…",
    en: "Payment complete. Taking you to your licence key…",
    pt: "Pagamento concluído. Levando você à sua chave de licença…",
    fr: "Paiement effectué. Redirection vers votre clé de licence…",
    de: "Zahlung abgeschlossen. Sie werden zu Ihrem Lizenzschlüssel weitergeleitet…",
    it: "Pagamento completato. Ti portiamo alla tua chiave di licenza…",
  },
  verClave: { es: "Ver mi clave", en: "See my key", pt: "Ver minha chave", fr: "Voir ma clé", de: "Meinen Schlüssel ansehen", it: "Vedi la mia chiave" },
  verCompras: { es: "Ver tus compras", en: "See your purchases", pt: "Ver suas compras", fr: "Voir vos achats", de: "Ihre Käufe ansehen", it: "Vedi i tuoi acquisti" },
  sinJs: {
    es: "El pago necesita JavaScript. Actívalo en el navegador y recarga la página.",
    en: "Checkout needs JavaScript. Turn it on in your browser and reload the page.",
    pt: "O pagamento precisa de JavaScript. Ative-o no navegador e recarregue a página.",
    fr: "Le paiement nécessite JavaScript. Activez-le dans le navigateur et rechargez la page.",
    de: "Die Bezahlung braucht JavaScript. Aktivieren Sie es im Browser und laden Sie die Seite neu.",
    it: "Il pagamento richiede JavaScript. Attivalo nel browser e ricarica la pagina.",
  },
} satisfies Record<string, Record<Lang, string>>;

/**
 * La página de compra, al estilo de un checkout de tienda: a un lado el marco
 * de pago de Paddle (inline), al otro el resumen del pedido, que en móvil se
 * pliega arriba. Paddle sigue siendo el vendedor; su pie (vendedor, términos,
 * privacidad) va dentro del marco y no se toca.
 */
export function PaginaCompra() {
  if (!VENTA) return null;
  return <Compra venta={VENTA} />;
}

function Compra({ venta }: { venta: Venta }) {
  const { lang } = useLang();
  const [plan, setPlan] = useState<PlanCompra>("core");
  /* El plan sale de la dirección, que el HTML estático no conoce: hasta leerla,
     lo que depende del plan no se ve (sin saltar de Core a Pro al cargar). */
  const [planLeido, setPlanLeido] = useState(false);
  const [estado, setEstado] = useState<Estado>("cargando");
  const [totales, setTotales] = useState<Totales | null>(null);
  const [txn, setTxn] = useState<string | null>(null);
  const [pagando, setPagando] = useState(false);
  const [resumenAbierto, setResumenAbierto] = useState(false);
  const idResumen = useId();

  const planRef = useRef<PlanCompra>("core");
  /** Plan con el que está abierto el checkout de Paddle, o null si no lo está. */
  const abiertoRef = useRef<PlanCompra | null>(null);
  const estadoRef = useRef<Estado>("cargando");
  /** Los últimos totales de Paddle: su plan es el que Paddle tiene de verdad. */
  const totalesRef = useRef<Totales | null>(null);
  const pagandoRef = useRef(false);
  const espera = useRef<number | undefined>(undefined);
  const vivo = useRef(true);
  /** Cada apertura es un intento; uno viejo que llega tarde no abre nada. */
  const intento = useRef(0);
  const zonaEstado = useRef<HTMLDivElement>(null);

  const ponEstado = (e: Estado) => {
    estadoRef.current = e;
    setEstado(e);
  };
  const ponPagando = (p: boolean) => {
    pagandoRef.current = p;
    setPagando(p);
  };
  const ponPlan = (p: PlanCompra) => {
    planRef.current = p;
    setPlan(p);
    const url = new URL(window.location.href);
    url.searchParams.set("plan", p);
    window.history.replaceState(window.history.state, "", url);
  };

  const alEvento = useCallback(
    (e: EventoPaddle) => {
      const t = totalesDeEvento(venta, e.data);
      if (t) {
        totalesRef.current = t;
        setTotales(t);
      }
      if (e.name === EMPIEZA_COBRO) ponPagando(true);
      else if (e.name && ACABA_COBRO.has(e.name)) ponPagando(false);
      switch (e.name) {
        case "checkout.loaded":
          window.clearTimeout(espera.current);
          ponEstado("listo");
          /* Si se cambió de plan mientras Paddle cargaba, se pone al día. */
          if (abiertoRef.current !== planRef.current) {
            cambiaPlanDelCheckout(venta, planRef.current);
            abiertoRef.current = planRef.current;
          }
          break;
        case "checkout.error":
          /* Antes de pintar el marco, el error es nuestro y el marco, vacío, se
             quita (reintentar lo abre de nuevo); después lo enseña Paddle en él. */
          if (estadoRef.current === "cargando") {
            window.clearTimeout(espera.current);
            abiertoRef.current = null;
            cierraCheckout();
            ponEstado("error");
          } else if (estadoRef.current === "listo") {
            /* Un cambio de plan que Paddle rechaza deja su pedido como estaba:
               el resumen vuelve a lo que Paddle cobraría. */
            const conocido = totalesRef.current?.plan;
            if (conocido && conocido !== planRef.current) {
              ponPlan(conocido);
              abiertoRef.current = conocido;
            }
          }
          break;
        case "checkout.completed": {
          window.clearTimeout(espera.current);
          const id = e.data?.transaction_id;
          setTxn(typeof id === "string" && esTransaccion(id) ? id : null);
          ponEstado("completado");
          break;
        }
      }
    },
    [venta],
  );

  const abre = useCallback(() => {
    const mio = ++intento.current;
    const vigente = () => vivo.current && intento.current === mio;
    ponEstado("cargando");
    window.clearTimeout(espera.current);
    espera.current = window.setTimeout(() => {
      if (vigente() && estadoRef.current === "cargando") ponEstado("error");
    }, ESPERA_PADDLE_MS);
    abreCheckoutEnPagina(venta, () => planRef.current, lang, vigente)
      .then((abierto) => {
        if (abierto && vigente()) abiertoRef.current = abierto;
      })
      .catch(() => {
        if (!vigente()) return;
        window.clearTimeout(espera.current);
        ponEstado("error");
      });
  }, [venta, lang]);

  useEffect(() => {
    vivo.current = true;
    const leido = planDeConsulta(window.location.search);
    planRef.current = leido;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- el plan está en la dirección, que solo existe en el navegador.
    setPlan(leido);
    setPlanLeido(true);
    const deja = escuchaCheckout(alEvento);
    abre();
    return () => {
      vivo.current = false;
      deja();
      window.clearTimeout(espera.current);
      abiertoRef.current = null;
      cierraCheckout();
    };
  }, [abre, alEvento]);

  const eligePlan = (nuevo: PlanCompra) => {
    if (nuevo === planRef.current || pagandoRef.current) return;
    ponPlan(nuevo);
    if (estadoRef.current === "listo") {
      cambiaPlanDelCheckout(venta, nuevo);
      abiertoRef.current = nuevo;
    }
  };

  const reintenta = () => {
    abiertoRef.current = null;
    cierraCheckout();
    olvidaCargaPendiente();
    /* El botón desaparece al reintentar: el foco pasa al aviso, que dice que carga. */
    zonaEstado.current?.focus();
    abre();
  };

  /* Los totales de Paddle solo mandan si son del plan elegido. */
  const t = totales?.plan === plan ? totales : null;
  const dec = t ? decimalesDe(t) : 0;
  const cifra = (n: number) => (t ? importe(n, t.moneda, lang, dec) : fmtMoney(n, lang, { decimals: 0 }));
  const totalVisible = cifra(t ? t.total : PRECIO_DE_PLAN[plan]);
  /* Hasta leer el plan de la dirección, lo que depende de él no se ve (solo con JavaScript: globals.css). */
  const pendiente = planLeido ? undefined : "";

  return (
    <div className="tj-container pb-16 pt-8 md:pt-12">
      <div className="grid grid-cols-1 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] lg:grid-rows-[auto_auto_1fr] lg:gap-x-16">
        <h1 className="t-h2 m-0 text-primary lg:col-start-1 lg:row-start-1">{TITULO_COMPRA[lang]}</h1>

        <aside aria-labelledby={`${idResumen}-titulo`} className="lg:col-start-2 lg:row-span-3 lg:row-start-1">
          <div className="tj-cristal lg:sticky lg:top-8">
            {/* En móvil el resumen se pliega bajo una barra con el total, como en una tienda. */}
            <button
              type="button"
              aria-expanded={resumenAbierto}
              aria-controls={idResumen}
              onClick={() => setResumenAbierto((a) => !a)}
              className="toque-comodo flex min-h-[52px] w-full items-center justify-between gap-4 rounded-[var(--radio-panel)] px-5 text-left text-[15px] text-primary transition-colors hover:bg-[color-mix(in_srgb,var(--ink)_4%,transparent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent-base)/0.6)] lg:hidden"
            >
              <span className="flex items-center gap-2">
                <Flecha abierta={resumenAbierto} />
                {resumenAbierto ? T.ocultarResumen[lang] : T.verResumen[lang]}
              </span>
              <span data-plan-pendiente={pendiente} className="tnum font-semibold">
                {totalVisible}
              </span>
            </button>

            <div id={idResumen} className={`${resumenAbierto ? "" : "hidden"} border-t border-[var(--ficha-division)] p-5 sm:p-6 lg:block lg:border-t-0`}>
              <h2 id={`${idResumen}-titulo`} className="m-0 text-[13px] font-medium text-tertiary">
                {T.pedido[lang]}
              </h2>

              <div data-plan-pendiente={pendiente} className="mt-3">
                <p className="t-h4 m-0 text-primary">{NOMBRE[plan]}</p>
                <p className="m-0 mt-1 text-[14px] leading-[1.6] text-secondary">{LEMA_DE_PLAN[plan][lang]}</p>
                <p className="m-0 mt-1 text-[13px] text-tertiary">{PAGO_UNICO[lang]}</p>
              </div>

              <fieldset className="mt-5 min-w-0 border-0 p-0">
                <legend className="mb-2 p-0 text-[13px] font-medium text-tertiary">{T.nivel[lang]}</legend>
                <div className="grid grid-cols-2 gap-2">
                  {PLANES.map((p) => (
                    <label
                      key={p}
                      className="toque-comodo flex min-h-[44px] cursor-pointer items-center has-[:disabled]:cursor-default gap-2.5 rounded-[4px] px-3 py-2 text-[15px] text-primary shadow-[inset_0_0_0_1px_var(--line-2)] transition-colors hover:bg-[color-mix(in_srgb,var(--ink)_4%,transparent)] has-[:checked]:shadow-[inset_0_0_0_1.5px_var(--ink)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[rgb(var(--accent-base)/0.6)]"
                    >
                      <input
                        type="radio"
                        name="plan"
                        value={p}
                        checked={plan === p}
                        onChange={() => eligePlan(p)}
                        disabled={estado === "completado" || pagando}
                        className="size-4 shrink-0 accent-[var(--ink)] focus-visible:outline-none"
                      />
                      <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-2">
                        <span className="font-medium">{p === "core" ? "Core" : "Pro"}</span>
                        <span className="tnum text-secondary">{fmtMoney(PRECIO_DE_PLAN[p], lang, { decimals: 0 })}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <dl data-plan-pendiente={pendiente} className="mt-6 space-y-2 border-t border-[var(--ficha-division)] pt-5 text-[15px]">
                <Fila nombre={T.subtotal[lang]} valor={cifra(t ? t.subtotal : PRECIO_DE_PLAN[plan])} />
                {t && t.descuento > 0 && <Fila nombre={T.descuento[lang]} valor={`−${cifra(t.descuento)}`} />}
                <Fila nombre={T.impuestos[lang]} valor={t ? cifra(t.impuestos) : T.impuestosPendientes[lang]} suave={!t} />
                <div className="flex items-baseline justify-between gap-4 border-t border-[var(--ficha-division)] pt-3">
                  <dt className="text-[15px] font-semibold text-primary">{T.total[lang]}</dt>
                  <dd className="m-0 text-right">
                    {t && <span className="mr-2 text-[12px] font-medium text-tertiary">{t.moneda}</span>}
                    <span className="t-h4 tnum text-primary">{totalVisible}</span>
                  </dd>
                </div>
              </dl>
              {!t && <p className="m-0 mt-3 text-[13px] leading-[1.6] text-tertiary">{T.totalProvisional[lang]}</p>}
            </div>
          </div>
        </aside>

        <section aria-labelledby={`${idResumen}-pago`} aria-busy={estado === "cargando" || undefined} className="min-w-0 lg:col-start-1 lg:row-start-2">
          <h2 id={`${idResumen}-pago`} className="sr-only">
            {T.pago[lang]}
          </h2>
          <noscript>
            <p data-sin-js className="m-0 text-[15px] leading-[1.6] text-secondary">
              {T.sinJs[lang]}
            </p>
          </noscript>
          <div ref={zonaEstado} tabIndex={-1} className="text-[15px] leading-[1.6] text-secondary focus:outline-none">
            <div role="status">
              {estado === "cargando" && planLeido ? T.cargando[lang] : null}
              {estado === "completado" ? T.completado[lang] : null}
            </div>
            <div role="alert">{estado === "error" ? T.error[lang] : null}</div>
          </div>
          {estado === "error" && (
            <button type="button" onClick={reintenta} className={`${CLASE_BOTON.core} mt-4 sm:w-auto`}>
              {T.reintentar[lang]}
            </button>
          )}
          {estado === "completado" && (
            <a href={txn ? urlDeClave(venta, txn, lang) : rutaDeGracias(lang)} className={`${CLASE_BOTON.pro} mt-4 sm:w-auto`}>
              {txn ? T.verClave[lang] : T.verCompras[lang]}
            </a>
          )}
          {/* Aquí pinta Paddle su marco. Vacío hasta entonces; el alto inicial
              evita que la página salte cuando llega. */}
          <div className={`${MARCO_PAGO} ${estado === "cargando" || estado === "listo" ? "min-h-[450px]" : ""} ${estado === "listo" ? "" : "mt-4"}`} />
        </section>

        <p className="m-0 max-w-[68ch] text-[13px] leading-[1.6] text-tertiary lg:col-start-1 lg:row-start-3">
          {PAGO_SEGURO[lang]}
        </p>
      </div>
    </div>
  );
}

function Fila({ nombre, valor, suave = false }: { nombre: string; valor: string; suave?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-secondary">{nombre}</dt>
      <dd className={`m-0 text-right ${suave ? "text-[14px] text-tertiary" : "tnum text-primary"}`}>{valor}</dd>
    </div>
  );
}

function Flecha({ abierta }: { abierta: boolean }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 text-tertiary transition-transform duration-(--dur-abre) ${abierta ? "rotate-180" : ""}`}
    >
      <path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
