/**
 * Las preguntas frecuentes, en una sola fuente: el acordeón y el `FAQPage`
 * de datos estructurados salen de aquí (`jsonLdFaq()`) para que el buscador
 * no publique respuestas que la página no da. Una prueba falla si alguien
 * escribe un `acceptedAnswer` a mano bajo `src/app/`.
 */

import { LO_QUE_VA_SOLO } from "./conexiones";
import { PROGRAMA, enumerar } from "./producto";
import type { Lang } from "./locale";
import { PRECIO_CORE, PRECIO_PRO } from "./precios";
import { fmtMoney } from "./trading/format";
import { VENTA, type Venta } from "./venta";
import { DIAS_DEVOLUCION } from "./legal/documentos";

/** Core y Pro con su símbolo, en el idioma del texto que los cita. */
const core = (lang: Lang) => fmtMoney(PRECIO_CORE, lang, { decimals: 0 });
const pro = (lang: Lang) => fmtMoney(PRECIO_PRO, lang, { decimals: 0 });

export type QA = { q: string; a: string };
export type CategoriaFaq = "security" | "access" | "product";
/** `enlace`: el paso siguiente que la respuesta nombra, debajo de ella (no entra en los datos estructurados). */
export type QAFaq = QA & { categoria: CategoriaFaq; enlace?: { href: string; texto: string } };

export const faqEs = (venta: Venta | null = VENTA): QAFaq[] => [
  {
    q: "¿Ya se puede comprar?",
    categoria: "access",
    ...(venta
      ? {
          a: `Sí. Es un pago único, sin suscripción: Core ${core("es")} y Pro ${pro("es")}. Pagas con tarjeta o PayPal en el checkout de Paddle, que te muestra el importe final en tu moneda, con los impuestos de tu país, antes de que confirmes. Al terminar, tu clave aparece en pantalla. Vendemos en todo el mundo, en los países donde Paddle puede vender, y tienes ${DIAS_DEVOLUCION} días para pedir la devolución completa, sin preguntas.`,
          enlace: { href: "/devoluciones", texto: "Política de devoluciones" },
        }
      : {
          a: `Todavía no. La compra se abrirá pronto en la página de precios; hasta entonces, la demo es pública y no pide registro ni tarjeta. Core ${core("es")} y Pro ${pro("es")} son los precios de lanzamiento previstos.`,
        }),
  },
  {
    q: "¿Mis datos están seguros?",
    categoria: "security",
    a: `Tus operaciones viven en una base de datos SQLite dentro de tu equipo. No hay cuenta ni telemetría, y CountPips no tiene servidores donde guardarlas. Puedes activar el cifrado EFS de Windows sobre la carpeta de datos, salvo en Windows Home. Solo salen del equipo si activas una función que lo necesita, como la copia cifrada en una carpeta que ya sincroniza tu nube. ${LO_QUE_VA_SOLO.es}. La lista completa está en la página de seguridad.`,
  },
  {
    q: "¿Puedo exportar mis datos?",
    categoria: "security",
    a: "Sí. Puedes exportar tus posiciones a CSV (para Excel o Google Sheets), la cuenta completa a JSON e informes a PDF. Leer y exportar tus datos nunca depende de la licencia: sin una clave válida, la app pasa a solo lectura y todo sigue siendo tuyo.",
  },
  {
    q: "¿Funciona en Mac o Linux?",
    categoria: "product",
    a: "No. CountPips es una app nativa de Windows (WinUI 3) para Windows 10 y 11 de 64 bits. Una versión para macOS está planificada como app hermana solo después de validar las ventas en Windows; Linux no está en el plan.",
  },
  {
    q: "¿Puedo importar de otro diario?",
    categoria: "product",
    a: `Sí, si exporta a CSV: el asistente de importación mapea las columnas y guarda la receta para la próxima vez. Trae plantillas para ${enumerar(PROGRAMA.plantillasCsv, "es")}, y Binance puede sincronizarse en solo lectura. Los importadores dedicados de TradeZella, Tradervue y Edgewonk todavía no existen.`,
  },
  {
    q: "¿Qué está listo y qué se está validando?",
    categoria: "access",
    a: "La demo, el diario, las métricas y los recorridos de riesgo están listos para explorar; en Acerca de, «Qué está listo, qué validamos y qué sigue» detalla lo que todavía no prometemos.",
  },
  {
    q: "¿Qué métodos de pago se aceptan?",
    categoria: "access",
    a: venta
      ? "Los métodos de pago son tarjeta o PayPal, en el checkout de Paddle, que cobra la compra como revendedor y merchant of record. Verás el importe final en tu moneda, con los impuestos de tu país, antes de confirmar. Esta web no recibe tus datos de pago."
      : "Todavía ninguno: la compra no está abierta y nada en esta web cobra. Se abrirá pronto en la página de precios, y entonces los métodos de pago serán tarjeta o PayPal, en el checkout de Paddle, nuestro revendedor.",
  },
  {
    q: "¿Se puede probar antes de pagar?",
    categoria: "access",
    a: venta
      ? `Sí. La demo de esta web no pide registro y el programa funciona ${PROGRAMA.pruebaDias} días con todo sin clave; después, sin una clave válida, pasa a solo lectura y tus datos siguen siendo tuyos. Y si compras, tienes ${DIAS_DEVOLUCION} días para pedir la devolución completa, sin preguntas.`
      : `Sí. La demo de esta web no pide registro y, cuando se abra la venta, el programa funcionará ${PROGRAMA.pruebaDias} días con todo sin clave; después, sin una clave válida, pasa a solo lectura y tus datos siguen siendo tuyos. Las condiciones de compra, licencia y devolución ya están en los términos y en la política de devoluciones.`,
  },
  {
    q: "¿Cuál es la diferencia entre Core y Pro?",
    categoria: "product",
    a: `Core incluye el diario, las métricas, el calendario y la curva de capital, la gestión de riesgo, psicología y disciplina, el playbook, la importación CSV, las copias de seguridad, el informe mensual en PDF y ${PROGRAMA.cuentasCore} cuentas de trading. Pro añade cuentas ilimitadas, el modo prop firm con su informe de evaluación en PDF, el módulo fiscal para España, la página Negocio, los experimentos, el simulador Monte Carlo, el riesgo de ruina, la API local y, en Mercados, las alertas, la curva de tipos y la fortaleza de divisas.`,
  },
  {
    q: "¿Qué datos pide esta web?",
    categoria: "security",
    a: `${venta ? "Ninguno de tu operativa: ni credenciales, ni capital, ni extractos. Los datos de pago no pasan por esta web: los recoge Paddle en su checkout." : "Ninguno financiero: ni credenciales, ni capital, ni extractos."} Las calculadoras hacen sus cuentas en tu navegador. El formulario de contacto pide nombre, email y mensaje. La web no usa cookies${venta ? " propias" : ""} ni analítica de visitas.`,
  },
  {
    q: "¿Podré usarlo en varios ordenadores?",
    categoria: "product",
    a: "Sí. La licencia es para tu uso personal y vale en todos tus ordenadores, sin límite de equipos: pegas la misma clave en cada uno. La clave es tuya: no la compartas con otras personas.",
  },
  {
    q: "¿Qué ocurre si cambio de ordenador?",
    categoria: "security",
    a: "Crea una copia de seguridad desde el programa —\u2060un solo archivo con tus operaciones y tus capturas\u2060— y restáurala en el ordenador nuevo. No pediremos credenciales ni datos financieros para hacerlo.",
  },
];

export const FAQ_ES: QAFaq[] = faqEs();

export const faqEn = (venta: Venta | null = VENTA): QAFaq[] => [
  {
    q: "Can I buy it yet?",
    categoria: "access",
    ...(venta
      ? {
          a: `Yes. It is a one-off payment with no subscription: Core ${core("en")} and Pro ${pro("en")}. You pay by card or PayPal in Paddle’s checkout, which shows you the final amount in your currency, with your country’s taxes, before you confirm. When it finishes, your key appears on screen. We sell worldwide, in every country where Paddle can sell, and you have ${DIAS_DEVOLUCION} days to ask for a full refund, no questions asked.`,
          enlace: { href: "/devoluciones", texto: "Refund policy" },
        }
      : {
          a: `Not yet. Purchases will open soon on the pricing page; until then, the demo is public and requires no sign-up or card. Core is planned at ${core("en")} and Pro at ${pro("en")} as launch prices.`,
        }),
  },
  {
    q: "Is my data safe?",
    categoria: "security",
    a: `Your trades live in a SQLite database on your machine. There is no account and no telemetry, and CountPips has no servers to store them. You can turn on Windows EFS encryption for the data folder, except on Windows Home. They only leave your machine if you turn on a feature that needs them, such as the encrypted copy in a folder your cloud already syncs. ${LO_QUE_VA_SOLO.en}. The full list is on the security page.`,
  },
  {
    q: "Can I export my data?",
    categoria: "security",
    a: "Yes. You can export your positions to CSV (for Excel or Google Sheets), the full account to JSON and reports to PDF. Reading and exporting your data never depends on the licence: without a valid key, the app switches to read-only and everything stays yours.",
  },
  {
    q: "Does it work on Mac or Linux?",
    categoria: "product",
    a: "No. CountPips is a native Windows app (WinUI 3) for 64-bit Windows 10 and 11. A macOS version is planned as a sister app only after sales are validated on Windows; Linux is not on the plan.",
  },
  {
    q: "Can I import from another journal?",
    categoria: "product",
    a: `Yes, if it exports to CSV: the import wizard maps the columns and saves the recipe for next time. It ships templates for ${enumerar(PROGRAMA.plantillasCsv, "en")}, and Binance can sync in read-only mode. Dedicated importers for TradeZella, Tradervue and Edgewonk do not exist yet.`,
  },
  {
    q: "What is ready and what is being validated?",
    categoria: "access",
    a: "The demo, journal, metrics and risk journeys are ready to explore; on the About page, “What’s ready, what we’re testing and what comes next” sets out what is not promised yet.",
  },
  {
    q: "What payment methods do you accept?",
    categoria: "access",
    a: venta
      ? "Payment methods are card or PayPal, in Paddle’s checkout; Paddle takes the payment as reseller and merchant of record. You will see the final amount in your currency, with your country’s taxes, before you confirm. This site does not receive your payment details."
      : "None yet: purchases are not open and nothing on this site takes payment. They will open soon on the pricing page; the payment methods will then be card or PayPal, in the checkout of Paddle, our reseller.",
  },
  {
    q: "Can I try it before paying?",
    categoria: "access",
    a: venta
      ? `Yes. The demo on this site needs no sign-up and the app runs for ${PROGRAMA.pruebaDias} days with everything and no key; after that, without a valid key, it switches to read-only and your data stays yours. And if you buy, you have ${DIAS_DEVOLUCION} days to ask for a full refund, no questions asked.`
      : `Yes. The demo on this site needs no sign-up and, once sales open, the app will run for ${PROGRAMA.pruebaDias} days with everything and no key; after that, without a valid key, it switches to read-only and your data stays yours. The purchase, licence and refund conditions are already in the terms and the refund policy.`,
  },
  {
    q: "What’s the difference between Core and Pro?",
    categoria: "product",
    a: `Core includes the journal, the metrics, the calendar and equity curve, risk management, psychology and discipline, the playbook, CSV import, backups, the monthly PDF report and ${PROGRAMA.cuentasCore} trading accounts. Pro adds unlimited accounts, prop firm mode with its PDF evaluation report, the Spanish tax module, the Business page, experiments, the Monte Carlo simulator, risk of ruin, the local API and, in Markets, alerts, the yield curve and currency strength.`,
  },
  {
    q: "What data does this website ask for?",
    categoria: "security",
    a: `${venta ? "Nothing about your trading: no credentials, no capital, no statements. Payment details do not go through this site: Paddle collects them in its checkout." : "Nothing financial: no credentials, no capital, no statements."} The calculators do their maths in your browser. The contact form asks for name, email and message. The site uses no ${venta ? "first-party " : ""}cookies or visit analytics.`,
  },
  {
    q: "Will I be able to use it on multiple computers?",
    categoria: "product",
    a: "Yes. The licence is for your personal use and works on all your computers, with no limit on devices: you paste the same key on each one. The key is yours: do not share it with other people.",
  },
  {
    q: "What if I change computers?",
    categoria: "security",
    a: "Create a backup from the app —\u2060a single file with your trades and your screenshots\u2060— and restore it on the new computer. We will not ask for credentials or financial data to do it.",
  },
];

export const FAQ_EN: QAFaq[] = faqEn();

/** Las preguntas de la página de precios, con la misma fuente única que las de arriba. */
const pricingEs = (venta: Venta | null): QA[] => [
  {
    q: "¿La demo tiene algún coste?",
    a: "No. La demo es pública, funciona con datos de muestra y no pide tarjeta, registro ni instalación.",
  },
  venta
    ? {
        q: "¿Cuánto cuesta y qué incluye el pago?",
        a: `Core ${core("es")} y Pro ${pro("es")}, en un pago único y sin suscripción. El precio base está en dólares: Paddle te muestra el importe final en tu moneda, con los impuestos de tu país, antes de que pagues. Tienes ${DIAS_DEVOLUCION} días para pedir la devolución completa, sin preguntas.`,
      }
    : {
        q: "¿Qué incluyen los precios de lanzamiento?",
        a: `Core está previsto en ${core("es")} y Pro en ${pro("es")}. Son referencias de lanzamiento hasta que la entrega comercial, la licencia y el soporte estén abiertos.`,
      },
  {
    q: "¿Qué datos no se solicitan?",
    a: "Nunca pedimos credenciales, capital ni extractos. Si compras, los datos de pago los recoge Paddle en su checkout, no esta web.",
  },
];

export const PRICING_FAQ_ES: QA[] = pricingEs(VENTA);

const pricingEn = (venta: Venta | null): QA[] => [
  {
    q: "Does the demo cost anything?",
    a: "No. The demo is public, uses sample data, and requires no card, sign-up or installation.",
  },
  venta
    ? {
        q: "How much does it cost and what does the payment include?",
        a: `Core ${core("en")} and Pro ${pro("en")}, as a one-off payment with no subscription. The base price is in US dollars: Paddle shows you the final amount in your currency, with your country’s taxes, before you pay. You have ${DIAS_DEVOLUCION} days to ask for a full refund, no questions asked.`,
      }
    : {
        q: "What do the launch prices include?",
        a: `Core is planned at ${core("en")} and Pro at ${pro("en")}. Both are indicative launch prices until commercial delivery, licensing and support go live.`,
      },
  {
    q: "What data will you never ask me for?",
    a: "We never ask for credentials, capital or statements. If you buy, Paddle collects your payment details in its checkout, not this site.",
  },
];

export const PRICING_FAQ_EN: QA[] = pricingEn(VENTA);

/* Portada y precios también se publican en portugués, francés, alemán e
   italiano: sus tres dudas, en el mismo orden que las de arriba. */
const pricingPt = (venta: Venta | null): QA[] => [
  {
    q: "A demo tem algum custo?",
    a: "Não. A demo é pública, funciona com dados de exemplo e não pede cartão, cadastro nem instalação.",
  },
  venta
    ? {
        q: "Quanto custa e o que inclui o pagamento?",
        a: `O Core custa ${core("pt")} e o Pro ${pro("pt")}, em pagamento único e sem assinatura. O preço base é em dólares: a Paddle mostra o valor final na moeda do seu país, com os impostos de lá, antes de você pagar. Você tem ${DIAS_DEVOLUCION} dias para pedir o reembolso integral, sem perguntas.`,
      }
    : {
        q: "O que incluem os preços de lançamento?",
        a: `O Core está previsto em ${core("pt")} e o Pro em ${pro("pt")}. São referências de lançamento até que a entrega comercial, a licença e o suporte estejam disponíveis.`,
      },
  {
    q: "Quais dados não são solicitados?",
    a: "Nunca pedimos credenciais, capital nem extratos. Se você comprar, os dados de pagamento são coletados pela Paddle no checkout dela, não por este site.",
  },
];

const pricingFr = (venta: Venta | null): QA[] => [
  {
    q: "La démo est-elle payante ?",
    a: "Non. La démo est publique, fonctionne avec des données d’exemple et ne demande ni carte, ni inscription, ni installation.",
  },
  venta
    ? {
        q: "Combien ça coûte et que comprend le paiement ?",
        a: `Core coûte ${core("fr")} et Pro ${pro("fr")}, en paiement unique et sans abonnement. Le prix de base est en dollars\u00a0: Paddle affiche le montant final dans la devise de votre pays, avec les taxes qui s’y appliquent, avant que vous ne payiez. Vous avez ${DIAS_DEVOLUCION} jours pour demander un remboursement intégral, sans question.`,
      }
    : {
        q: "Que comprennent les tarifs de lancement ?",
        a: `Core est prévu à ${core("fr")} et Pro à ${pro("fr")}. Ce sont des tarifs de lancement indicatifs jusqu’à l’ouverture de la livraison commerciale, de la licence et du support.`,
      },
  {
    q: "Quelles données ne sont pas demandées ?",
    a: "Nous ne demandons jamais d’identifiants, de capital ni de relevés. Si vous achetez, vos données de paiement sont recueillies par Paddle sur sa page de paiement, pas par ce site.",
  },
];

const pricingDe = (venta: Venta | null): QA[] => [
  {
    q: "Kostet die Demo etwas?",
    a: "Nein. Die Demo ist öffentlich, arbeitet mit Beispieldaten und verlangt weder Karte noch Registrierung noch Installation.",
  },
  venta
    ? {
        q: "Was kostet es und was beinhaltet die Zahlung?",
        a: `Core kostet ${core("de")} und Pro ${pro("de")}, als Einmalzahlung ohne Abonnement. Der Basispreis ist in US-Dollar: Paddle zeigt Ihnen vor der Zahlung den Endbetrag in der Währung Ihres Landes, inklusive der dort geltenden Steuern. Sie haben ${DIAS_DEVOLUCION} Tage, um eine volle Rückerstattung ohne Nachfragen zu verlangen.`,
      }
    : {
        q: "Was beinhalten die Einführungspreise?",
        a: `Core ist mit ${core("de")} und Pro mit ${pro("de")} geplant. Beides sind Richtwerte zum Start, bis Auslieferung, Lizenzierung und Support offiziell beginnen.`,
      },
  {
    q: "Welche Daten werden nicht abgefragt?",
    a: "Wir fragen nie nach Zugangsdaten, Kapital oder Kontoauszügen. Wenn Sie kaufen, erfasst Paddle Ihre Zahlungsdaten in seinem Checkout, nicht diese Website.",
  },
];

const pricingIt = (venta: Venta | null): QA[] => [
  {
    q: "La demo ha un costo?",
    a: "No. La demo è pubblica, funziona con dati di esempio e non richiede carta, registrazione né installazione.",
  },
  venta
    ? {
        q: "Quanto costa e cosa include il pagamento?",
        a: `Core costa ${core("it")} e Pro ${pro("it")}, con pagamento unico e senza abbonamento. Il prezzo base è in dollari: Paddle mostra l’importo finale nella valuta del tuo paese, con le imposte che vi si applicano, prima del pagamento. Hai ${DIAS_DEVOLUCION} giorni per chiedere il rimborso completo, senza domande.`,
      }
    : {
        q: "Cosa includono i prezzi di lancio?",
        a: `Core è previsto a ${core("it")} e Pro a ${pro("it")}. Sono prezzi di lancio indicativi finché la distribuzione commerciale, la licenza e il supporto non saranno attivi.`,
      },
  {
    q: "Quali dati non vengono richiesti?",
    a: "Non chiediamo mai credenziali, capitale né estratti conto. Se acquisti, i dati di pagamento li raccoglie Paddle nel suo checkout, non questo sito.",
  },
];

/** Las tres dudas de precios en el idioma de la página: el acordeón y su `FAQPage` salen de aquí. */
export function pricingFaq(lang: Lang, venta: Venta | null = VENTA): QA[] {
  const porIdioma: Record<Lang, (venta: Venta | null) => QA[]> = {
    es: pricingEs,
    en: pricingEn,
    pt: pricingPt,
    fr: pricingFr,
    de: pricingDe,
    it: pricingIt,
  };
  return porIdioma[lang](venta);
}

/** `FAQPage` de schema.org a partir de las mismas preguntas que se pintan, ya elegidas por idioma. */
export function jsonLdFaq(items: QA[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((it) => ({
      "@type": "Question",
      name: it.q,
      acceptedAnswer: { "@type": "Answer", text: it.a },
    })),
  };
}
