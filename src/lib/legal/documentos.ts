import { TITULAR, LEGAL_ACTUALIZADO, faltanDatos, type DatosTitular } from "@/lib/legal/titular";
import { DIAS_DEVOLUCION } from "@/lib/legal/plazos";
import { PRECIO_CORE, PRECIO_PRO } from "@/lib/precios";
import { fmtMoney } from "@/lib/trading/format";
import { VENTA, type Venta } from "@/lib/venta";

/**
 * Texto de las páginas legales, en los dos idiomas. Cada afirmación debe
 * describir algo que el sitio hace de verdad: formularios (`forms.ts`:
 * contacto a Web3Forms), ninguna analítica ni cookie propia, tipografías
 * propias y el almacenamiento local listado en la tabla de cookies.
 *
 * Paddle ya es el vendedor elegido: cómo se compra (términos, privacidad y
 * devoluciones) se publica siempre, porque Paddle revisa la web antes de
 * aprobarla. Lo único que depende de la venta (`venta`) es si hoy se puede
 * comprar y lo que el navegador carga o guarda al hacerlo (cookies). Los datos
 * del titular salen de `titular.ts` en cuanto estén.
 *
 * Es un borrador del autor del sitio, no de un abogado: debe revisarlo un
 * profesional antes de cobrar nada, sobre todo términos de venta y licencia.
 */

/** Subtítulo de /privacidad: resume la entrada de su documento y debe decir lo mismo de lo que se recoge. */
export const SUBTITULO_PRIVACIDAD = {
  es: "Lo que escribes en el formulario de contacto; las comunicaciones, con un consentimiento aparte. Las solicitudes de un formulario de acceso anticipado ya cerrado siguen guardadas, con el idioma y la página o campaña desde la que llegaste. Sin cookies propias ni analítica. Si compras, el pago lo gestiona Paddle. Aquí está qué se recoge y cómo pedir que se borre.",
  en: "What you type into the contact form; communications need separate consent. Applications from an early-access form that is now closed are still stored, with the language and the page or campaign you came from. No first-party cookies or analytics. If you buy, Paddle handles the payment. Here is what is collected and how to have it deleted.",
};

/** Subtítulo de /cookies. Sin venta no se carga nada de Paddle; con ella, su checkout pone las suyas. */
export function subtituloCookies(venta: Venta | null) {
  return venta
    ? {
        es: "Sin cookies propias y sin analítica. Las preferencias técnicas se quedan en tu navegador y nunca se envían; el checkout de Paddle tiene su propia política.",
        en: "No first-party cookies and no analytics. Technical preferences stay in your browser and are never sent; Paddle’s checkout has its own policy.",
      }
    : {
        es: "Sin cookies y sin analítica. Las preferencias técnicas se quedan en tu navegador y nunca se envían.",
        en: "No cookies and no analytics. Technical preferences stay in your browser and are never sent.",
      };
}

export const SUBTITULO_COOKIES = subtituloCookies(VENTA);

/**
 * Quién vende, en una frase, para los términos y la privacidad. Sin los datos
 * del titular no se nombra a nadie: no se inventan.
 */
function vendedor(titular: DatosTitular) {
  if (faltanDatos(titular)) return null;
  return {
    es: `${titular.nombreFiscal} (NIF ${titular.nif}, domicilio en ${titular.domicilio})`,
    en: `${titular.nombreFiscal} (tax ID ${titular.nif}, address ${titular.domicilio})`,
  };
}

export type Bloque =
  | { tipo: "parrafo"; es: string; en: string }
  | { tipo: "lista"; es: string[]; en: string[] }
  | {
      tipo: "tabla";
      cabecerasEs: string[];
      cabecerasEn: string[];
      filas: { es: string[]; en: string[] }[];
    };

export type Seccion = {
  /** Ancla estable de la sección. En inglés a propósito: no cambia al traducir. */
  id: string;
  tituloEs: string;
  tituloEn: string;
  bloques: Bloque[];
};

export type DocumentoLegal = {
  slug: string;
  tituloEs: string;
  tituloEn: string;
  /** Frase de cabecera. Lo que el visitante necesita saber en una línea. */
  entradaEs: string;
  entradaEn: string;
  descripcionEs: string;
  descripcionEn: string;
  secciones: Seccion[];
};

const CONTACTO_ES =
  "Puedes ejercerlos escribiendo desde el formulario de contacto de la página de preguntas frecuentes. Te responderemos en el plazo que marca la ley.";
const CONTACTO_EN =
  "You can exercise them by writing through the contact form on the FAQ page. We will reply within the period the law allows.";

/** Cláusula que Paddle exige a sus vendedores; el original en inglés va tal cual en los dos idiomas. */
const CLAUSULA_PADDLE_EN =
  "Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our orders. Paddle provides all customer service inquiries and handles returns.";
const CLAUSULA_PADDLE_ES =
  "Nuestro proceso de compra lo realiza nuestro revendedor en línea Paddle.com. Paddle.com es el comerciante de registro (Merchant of Record) de todos nuestros pedidos. Paddle atiende todas las consultas de atención al cliente y gestiona las devoluciones.";

export { DIAS_DEVOLUCION };

/* ---- Privacidad ---- */

function responsable(titular: DatosTitular): Bloque {
  const quien = vendedor(titular);
  return quien
    ? {
        tipo: "parrafo",
        es: `El responsable del tratamiento es ${quien.es}, titular de ${titular.nombreComercial}. Sus datos completos están en el aviso legal, y el contacto es el formulario de contacto de la página de preguntas frecuentes.`,
        en: `The data controller is ${quien.en}, owner of ${titular.nombreComercial}. Full details are in the legal notice, and the contact is the contact form on the FAQ page.`,
      }
    : {
        tipo: "parrafo",
        es: `El responsable del tratamiento es el titular de ${titular.nombreComercial}. Los datos identificativos completos se publicarán en el aviso legal antes de abrir la venta; mientras tanto, el contacto es el formulario de contacto de la página de preguntas frecuentes.`,
        en: `The data controller is the owner of ${titular.nombreComercial}. Full identifying details will be published in the legal notice before sales open; until then, the contact is the contact form on the FAQ page.`,
      };
}

const privacidad = (titular: DatosTitular): DocumentoLegal => ({
  slug: "privacidad",
  tituloEs: "Política de privacidad",
  tituloEn: "Privacy policy",
  entradaEs:
    "Esta web recoge lo que envías en el formulario de contacto. El formulario de acceso anticipado ya está cerrado, pero las solicitudes recibidas siguen guardadas: además de lo que escribiste, el idioma, la página o campaña desde la que llegaste y, cuando el endpoint de admisión estaba activo, una huella de tu dirección IP para frenar abusos. No usa cookies propias ni analítica, y no pedimos credenciales, capital ni extractos. Si compras, el pago lo gestiona Paddle, que recoge tus datos de pago en su propio checkout: esta web no los ve.",
  entradaEn:
    "This site collects what you send through the contact form. The early-access form is now closed, but the applications received are still stored: besides what you typed, the language, the page or campaign you came from and, when the admission endpoint was active, a fingerprint of your IP address to curb abuse. It uses no first-party cookies or analytics, and we do not ask for credentials, capital or statements. If you buy, Paddle handles the payment and collects your payment details in its own checkout: this site never sees them.",
  descripcionEs: "Qué datos recoge la web de CountPips, quién los trata y cómo pedir que se borren. Sin cookies propias ni analítica.",
  descripcionEn: "What the CountPips site collects, who processes it and how to have it deleted. No first-party cookies or analytics.",
  secciones: [
    {
      id: "responsable",
      tituloEs: "Quién trata tus datos",
      tituloEn: "Who processes your data",
      bloques: [responsable(titular)],
    },
    {
      id: "what",
      tituloEs: "Qué se recoge",
      tituloEn: "What is collected",
      bloques: [
        {
          tipo: "parrafo",
          es: "El formulario de contacto pide nombre, email y mensaje. La solicitud de acceso anticipado, un formulario ya cerrado, pidió solo el contexto necesario para seleccionar un piloto: email, perfil, experiencia, mercados, cómo llevas hoy tu diario, objetivo y comentario opcional.",
          en: "The contact form asks for name, email and message. The early-access application, a form that is now closed, asked only for the context needed to select a pilot: email, profile, experience, markets, current journaling method, goal and optional note.",
        },
        {
          tipo: "tabla",
          cabecerasEs: ["Formulario", "Qué pide", "A dónde va"],
          cabecerasEn: ["Form", "What it asks", "Where it goes"],
          filas: [
            {
              es: [
                "Solicitud de acceso anticipado (formulario cerrado)",
                "Pidió email, perfil, experiencia, mercados, cómo llevas hoy tu diario, objetivo, comentario opcional, idioma y origen/UTM",
                "Lo recibió el endpoint de admisión, con acceso restringido; si no estaba activo, Web3Forms, que la reenvió al correo del titular",
              ],
              en: [
                "Early-access application (form closed)",
                "It asked for email, profile, experience, markets, journaling method, goal, optional note, language and source/UTM",
                "The admission endpoint received it, with restricted access; when it was not active, Web3Forms, which forwarded it to the owner’s email",
              ],
            },
            {
              es: [
                "Contacto",
                "Tu nombre, tu correo y tu mensaje",
                "Web3Forms, que lo reenvía al correo del titular",
              ],
              en: [
                "Contact",
                "Your name, your email and your message",
                "Web3Forms, which forwards it to the owner’s email",
              ],
            },
            {
              es: [
                "Compra",
                "Tus datos de pago, tu correo y tu país, que escribes en el checkout de Paddle, no en esta web",
                "Paddle, que es responsable de ese tratamiento. La tienda de CountPips recibe de Paddle solo el número de la compra, para mostrarte la clave",
              ],
              en: [
                "Purchase",
                "Your payment details, email and country, which you enter in Paddle’s checkout, not on this site",
                "Paddle, which is responsible for that processing. The CountPips store receives only the purchase number from Paddle, to show you the key",
              ],
            },
          ],
        },
        {
          tipo: "parrafo",
          es: "Cuando estaba activo, al recibir una solicitud el endpoint de admisión guardó una huella de tu dirección IP: un código que se calculó a partir de ella con una clave secreta y del que no se puede recuperar la IP. Sirvió para limitar los envíos repetidos y frenar abusos del formulario. La IP en sí no se guardó.",
          en: "When it was active and received an application, the admission endpoint stored a fingerprint of your IP address: a code computed from it with a secret key, from which the IP cannot be recovered. It was used to limit repeated submissions and curb abuse of the form. The IP itself was not stored.",
        },
        {
          tipo: "parrafo",
          es: "El campo oculto que incluyen los formularios, también el ya cerrado de acceso anticipado, no recoge nada tuyo: está ahí para que los programas automáticos lo rellenen y así poder descartarlos. Una persona nunca lo ve.",
          en: "The hidden field the forms include, the now-closed early-access one too, collects nothing about you: it is there for automated programs to fill in so they can be discarded. A human never sees it.",
        },
      ],
    },
    {
      id: "not-collected",
      tituloEs: "Qué no se recoge",
      tituloEn: "What is not collected",
      bloques: [
        {
          tipo: "parrafo",
          es: "Lo que esta web no hace:",
          en: "What this website does not do:",
        },
        {
          tipo: "lista",
          es: [
            "No hay cookies propias ni analítica: no se mide qué páginas visitas, cuánto tiempo estás ni desde dónde llegas.",
            "Las calculadoras, el test y la demo funcionan en tu navegador; lo que escribes en ellos no sale de tu equipo.",
            "No se elabora ningún perfil tuyo, ni se toman decisiones automatizadas sobre ti.",
            "No se comparte, vende ni cede tu correo a terceros con fines comerciales.",
            "Las tipografías se sirven desde este mismo dominio; no usamos píxeles publicitarios ni vendemos perfiles.",
          ],
          en: [
            "There are no first-party cookies or analytics: nothing measures which pages you visit, how long you stay or where you came from.",
            "The calculators, the test and the demo run in your browser; what you type into them never leaves your device.",
            "No profile of you is built, and no automated decisions are made about you.",
            "Your email is never shared, sold or transferred to third parties for commercial purposes.",
            "Fonts are served from this same domain; we use no advertising pixels and do not sell profiles.",
          ],
        },
      ],
    },
    {
      id: "purpose",
      tituloEs: "Para qué se usan y con qué base legal",
      tituloEn: "What they are used for, and on what legal basis",
      bloques: [
        {
          tipo: "lista",
          es: [
            "Acceso anticipado (formulario ya cerrado): evaluar la solicitud que enviaste, asignar un piloto y contactar contigo si encaja. La base es tu consentimiento al enviarla.",
            "Contacto: responder a tu consulta. La base es tu consentimiento al escribirnos.",
            "Huella de la IP, guardada con las solicitudes de acceso anticipado recibidas: limitó los envíos repetidos y protegió el formulario de abusos. La base es el interés legítimo en mantener el servicio seguro.",
            "Compra: cobrar, emitir el recibo, entregarte la clave de licencia y gestionar devoluciones. La base es la ejecución del contrato de compra.",
          ],
          en: [
            "Early access (form now closed): evaluate the application you submitted, assign a pilot and contact you if it fits. The basis is your consent when you submitted it.",
            "Contact: reply to your query. The basis is your consent when you write to us.",
            "IP fingerprint, stored with the early-access applications received: it limited repeated submissions and protected the form from abuse. The basis is the legitimate interest in keeping the service secure.",
            "Purchase: take payment, issue the receipt, give you your licence key and handle refunds. The basis is performance of the purchase contract.",
          ],
        },
        {
          tipo: "parrafo",
          es: "Las comunicaciones futuras son opcionales y separadas: solo se enviarán si marcas esa casilla. Tu email no se usa para publicidad de terceros.",
          en: "Future communications are optional and separate: they are sent only if you tick that box. Your email is not used for third-party advertising.",
        },
      ],
    },
    {
      id: "processors",
      tituloEs: "Quién más los ve",
      tituloEn: "Who else sees them",
      bloques: [
        {
          tipo: "parrafo",
          es: "Los proveedores que pueden intervenir son Web3Forms para contacto, Paddle para el pago, la tienda de CountPips para entregarte la clave y el alojamiento estático. En el formulario de acceso anticipado, ya cerrado, intervinieron además el endpoint de admisión y Turnstile para el control anti-bot:",
          en: "Providers that may be involved are Web3Forms for contact, Paddle for payment, the CountPips store to deliver your key and static hosting. The now-closed early-access form also involved the admission endpoint and Turnstile for anti-bot protection:",
        },
        {
          tipo: "lista",
          es: [
            "Endpoint de admisión: recibió las solicitudes, descartó las repetidas y las guarda para el equipo de selección.",
            "Cloudflare Turnstile: validó que la solicitud procedía de una persona cuando el control estaba activado; para comprobarlo recibió tu dirección IP.",
            "Web3Forms: recibe el formulario de contacto y lo reenvía al correo del titular; también recibió las solicitudes de acceso anticipado cuando el endpoint no estaba activo.",
            "Paddle (Paddle.com): revendedor y merchant of record de las compras. Recibe tus datos de pago, tu correo y tu país para cobrar, calcular los impuestos, emitir el recibo y gestionar las devoluciones. Es responsable de ese tratamiento y se rige por su propia política de privacidad.",
            "Tienda de CountPips: recibe de Paddle el número de tu compra para mostrarte tu clave de licencia en pantalla. No recibe tus datos de pago.",
          ],
          en: [
            "Admission endpoint — received applications, dropped repeats and stores them for the selection team.",
            "Cloudflare Turnstile — checked that an application came from a person when enabled; to do so it received your IP address.",
            "Web3Forms — receives the contact form and forwards it to the owner’s email; it also received early-access applications when the endpoint was not active.",
            "Paddle (Paddle.com) — reseller and merchant of record for purchases. It receives your payment details, email and country to take payment, calculate taxes, issue the receipt and handle refunds. It is responsible for that processing and is governed by its own privacy policy.",
            "CountPips store — receives your purchase number from Paddle to show your licence key on screen. It does not receive your payment details.",
          ],
        },
        {
          tipo: "parrafo",
          es: "Cualquiera de ellos puede tratar la información en servidores situados fuera del Espacio Económico Europeo, amparándose en los mecanismos de transferencia que prevé la normativa. El sitio se aloja en Cloudflare y en GitHub, que como cualquier alojamiento procesan las peticiones necesarias para servir las páginas.",
          en: "Any of them may process the information on servers located outside the European Economic Area, relying on the transfer mechanisms the regulation provides. The site is hosted on Cloudflare and GitHub which, like any host, process the requests needed to serve the pages.",
        },
      ],
    },
    {
      id: "retention",
      tituloEs: "Cuánto se conservan",
      tituloEn: "How long they are kept",
      bloques: [
        {
          tipo: "lista",
          es: [
            "Solicitud de acceso anticipado (formulario ya cerrado): se conserva durante la selección y el piloto, y después solo el tiempo necesario para atender obligaciones o tu baja.",
            "Contacto: el tiempo necesario para resolver tu consulta y el plazo en que pudieran derivarse responsabilidades.",
            "Compra: los datos de pago, correo y país los conserva Paddle según su política y la ley. En tu navegador solo queda el número de la compra, hasta que lo borres desde «Tus compras» o borres los datos del navegador.",
          ],
          en: [
            "Early-access application (form now closed): kept during selection and the pilot, then only as long as needed for obligations or your deletion request.",
            "Contact: as long as needed to resolve your query, plus any period in which liability could arise.",
            "Purchase: Paddle keeps the payment details, email and country under its policy and the law. Only the purchase number stays in your browser, until you delete it from “Your purchases” or clear your browser data.",
          ],
        },
      ],
    },
    {
      id: "rights",
      tituloEs: "Tus derechos",
      tituloEn: "Your rights",
      bloques: [
        {
          tipo: "parrafo",
          es: "Puedes pedir acceso a tus datos, que se corrijan, que se borren, que se limite su uso, oponerte al tratamiento y llevártelos a otro sitio. También puedes retirar tu consentimiento en cualquier momento, sin que eso afecte a lo hecho antes.",
          en: "You can request access to your data, have it corrected or deleted, restrict its use, object to processing and take it elsewhere. You may also withdraw your consent at any time, without affecting what was done before.",
        },
        { tipo: "parrafo", es: CONTACTO_ES, en: CONTACTO_EN },
        {
          tipo: "parrafo",
          es: "Si crees que no se han atendido bien, puedes reclamar ante la Agencia Española de Protección de Datos.",
          en: "If you believe your request was not handled properly, you can lodge a complaint with the Spanish Data Protection Agency.",
        },
      ],
    },
    {
      id: "minors",
      tituloEs: "Menores",
      tituloEn: "Minors",
      bloques: [
        {
          tipo: "parrafo",
          es: "Ni la web ni el programa están dirigidos a menores de edad, y no se recogen sus datos a sabiendas.",
          en: "Neither the site nor the software is aimed at minors, and their data is not knowingly collected.",
        },
      ],
    },
    {
      id: "app",
      tituloEs: "El programa de escritorio",
      tituloEn: "The desktop software",
      bloques: [
        {
          tipo: "parrafo",
          es: `Todo lo anterior habla de la web. ${TITULAR.nombreComercial}, el programa, funciona en tu ordenador y guarda tus operaciones en un archivo local de tu propio disco. No pide cuenta, no envía telemetría y nosotros no tenemos servidores donde guardar tus datos de trading. Solo sale información del equipo cuando tú activas una función que lo necesita: la copia cifrada en tu propia carpeta de nube, la sincronización de solo lectura con tu bróker, los avisos por webhook a la dirección que elijas o la descarga de datos públicos de mercado. La licencia es una clave que el programa comprueba en tu equipo, sin enviar nada.`,
          en: `Everything above is about the website. ${TITULAR.nombreComercial}, the software, runs on your computer and stores your trades in a local file on your own disk. It asks for no account, sends no telemetry, and we have no servers to store your trading data. Information only leaves your machine when you turn on a feature that needs it: the encrypted copy in your own cloud folder, the read-only sync with your broker, webhook alerts to the address you choose, or downloading public market data. The licence is a key the software checks on your computer, without sending anything.`,
        },
      ],
    },
  ],
});

/* ---- Cookies ---- */

const cookies = (venta: Venta | null): DocumentoLegal => ({
  slug: "cookies",
  tituloEs: "Política de cookies",
  tituloEn: "Cookie policy",
  entradaEs: venta
    ? "Esta web no usa cookies propias ni analítica. El pago se hace en el checkout de Paddle, que tiene su propia política. Abajo está lo poco que se guarda en tu navegador para que funcione, y cómo borrarlo."
    : "Esta web no usa cookies ni analítica. Abajo está lo poco que se guarda en tu navegador para que funcione, y cómo borrarlo.",
  entradaEn: venta
    ? "This site uses no first-party cookies or analytics. Payment takes place in Paddle’s checkout, which has its own policy. Below is the little it stores in your browser so it works, and how to clear it."
    : "This site uses no cookies or analytics. Below is the little it stores in your browser so it works, and how to clear it.",
  descripcionEs: venta
    ? "CountPips no usa cookies propias ni analítica: qué guarda tu navegador para que la web funcione y cómo borrarlo."
    : "CountPips no usa cookies ni analítica: qué guarda tu navegador para que la web funcione y cómo borrarlo.",
  descripcionEn: venta
    ? "CountPips uses no first-party cookies or analytics: what your browser stores so the site works, and how to clear it."
    : "CountPips uses no cookies or analytics: what your browser stores so the site works, and how to clear it.",
  secciones: [
    {
      id: "no-cookies",
      tituloEs: venta ? "Sin cookies propias y sin analítica" : "Sin cookies y sin analítica",
      tituloEn: venta ? "No first-party cookies and no analytics" : "No cookies and no analytics",
      bloques: [
        {
          tipo: "parrafo",
          es: venta
            ? "Esta web no pone cookies y no mide tu visita. Por eso no te pedimos permiso con ningún aviso: no hay nada que aceptar. Al pagar se abre el checkout de Paddle, que es de Paddle: lo que guarde esa ventana lo explica su política."
            : "No hay cookies, ni propias ni de terceros, y no se mide tu visita. Por eso no te pedimos permiso con ningún aviso: no hay nada que aceptar.",
          en: venta
            ? "This site sets no cookies and does not measure your visit. That is why no notice asks for your permission: there is nothing to accept. When you pay, Paddle’s checkout opens; it belongs to Paddle, and what that window stores is explained in its policy."
            : "There are no cookies, first-party or third-party, and your visit is not measured. That is why no notice asks for your permission: there is nothing to accept.",
        },
        {
          tipo: "parrafo",
          es: "Lo que sí se guarda en tu navegador son preferencias y lo que haces en las herramientas, para que no se pierda al recargar. Se queda en tu equipo y nunca se envía. El idioma no se guarda: sale de la dirección de la página (/en para el inglés).",
          en: "What is stored in your browser are preferences and what you do in the tools, so it is not lost on reload. It stays on your device and is never sent. The language is not stored: it comes from the page address (/en for English).",
        },
      ],
    },
    {
      id: "stored",
      tituloEs: "Todo lo que se guarda",
      tituloEn: "Everything that is stored",
      bloques: [
        {
          tipo: "tabla",
          cabecerasEs: ["Qué guarda", "Para qué", "Cuánto dura"],
          cabecerasEn: ["What it stores", "What for", "How long"],
          filas: [
            {
              es: ["Tema claro u oscuro", "Abrir la web como la dejaste", "Hasta que borres los datos del navegador"],
              en: ["Light or dark theme", "To open the site as you left it", "Until you clear your browser data"],
            },
            {
              es: ["Estilo visual", "Lo mismo, para la paleta", "Hasta que borres los datos del navegador"],
              en: ["Visual style", "The same, for the palette", "Until you clear your browser data"],
            },
            {
              es: ["Tus respuestas del test de disciplina", "No perder quince preguntas si recargas", "Hasta que borres los datos del navegador"],
              en: ["Your discipline test answers", "So you do not lose fifteen questions on reload", "Until you clear your browser data"],
            },
            {
              es: ["Las operaciones que crees en la demo", "Que la demo se comporte como un programa de verdad", "Hasta que borres los datos del navegador"],
              en: ["Trades you create in the demo", "So the demo behaves like real software", "Until you clear your browser data"],
            },
            {
              es: ["Los términos que consultas en el glosario", "Ofrecerte los últimos al volver a abrirlo", "Hasta que borres los datos del navegador"],
              en: ["Glossary terms you look up", "To offer you the latest ones when you reopen it", "Until you clear your browser data"],
            },
            {
              es: ["Que apagaste los atajos de una sola tecla", "Que ninguna tecla suelta vuelva a cambiar nada", "Hasta que los enciendas o borres los datos del navegador"],
              en: ["That you turned off single-key shortcuts", "So no single key changes anything again", "Until you turn them back on or clear your browser data"],
            },
            ...(venta
              ? [
                  {
                    es: ["El número de tus compras, no la clave", "Volver a ver tu clave en este navegador", "Hasta que vacíes la lista en «Tus compras» o borres los datos del navegador"],
                    en: ["The number of your purchases, not the key", "To see your key again in this browser", "Until you empty the list in “Your purchases” or clear your browser data"],
                  },
                ]
              : []),
          ],
        },
        {
          tipo: "parrafo",
          es: "Nada de esto sirve para medir audiencias ni para identificarte, y por eso la ley no exige pedir permiso para guardarlo.",
          en: "None of this is used to measure audiences or to identify you, which is why the law does not require asking permission to store it.",
        },
      ],
    },
    {
      id: "delete",
      tituloEs: "Cómo borrarlo",
      tituloEn: "How to delete it",
      bloques: [
        {
          tipo: "parrafo",
          es: "Vacía los datos de este sitio desde los ajustes de tu navegador: la web volverá a abrirse con el tema de tu sistema y las herramientas en blanco. Y si quieres suprimir una solicitud de acceso anticipado ya enviada, escríbenos.",
          en: "Clear this site’s data from your browser settings: the site will open again with your system theme and the tools blank. And to delete an early-access application you already sent, write to us.",
        },
      ],
    },
  ],
});

/* ---- Términos ---- */

/** Compra y licencia: se publica siempre (Paddle la revisa antes de aprobar la venta). */
function compra(venta: Venta | null, titular: DatosTitular): Seccion {
  const quien = vendedor(titular);
  const bloques: Bloque[] = [
    { tipo: "parrafo", es: CLAUSULA_PADDLE_ES, en: CLAUSULA_PADDLE_EN },
    ...(quien
      ? [
          {
            tipo: "parrafo" as const,
            es: `El titular de ${titular.nombreComercial} y quien concede la licencia es ${quien.es}.`,
            en: `The owner of ${titular.nombreComercial} and the licensor is ${quien.en}.`,
          },
        ]
      : []),
    ...(venta
      ? []
      : [
          {
            tipo: "parrafo" as const,
            es: `La venta todavía no está abierta: se abrirá en la página de precios, y hasta entonces no se puede comprar ni se cobra nada. Los precios Core ${fmtMoney(PRECIO_CORE, "es", { decimals: 0 })} y Pro ${fmtMoney(PRECIO_PRO, "es", { decimals: 0 })} pueden cambiar antes de abrirla. Lo que sigue se aplica a las compras que se hagan desde entonces.`,
            en: `Sales are not open yet: they will open on the pricing page, and until then nothing can be bought and nothing is charged. The Core ${fmtMoney(PRECIO_CORE, "en", { decimals: 0 })} and Pro ${fmtMoney(PRECIO_PRO, "en", { decimals: 0 })} prices may change before then. What follows applies to purchases made from that point on.`,
          },
        ]),
    {
      tipo: "parrafo",
      es: `El pago es único, sin suscripción: Core ${fmtMoney(PRECIO_CORE, "es", { decimals: 0 })} y Pro ${fmtMoney(PRECIO_PRO, "es", { decimals: 0 })}. Pagas con tarjeta o PayPal en el checkout de Paddle. El precio base está en dólares: Paddle te lo muestra y te lo cobra en la moneda de tu país, con los impuestos que correspondan allí, antes de que confirmes el pago. Se vende en todo el mundo, en los países donde Paddle puede vender.`,
      en: `Payment is one-off, with no subscription: Core ${fmtMoney(PRECIO_CORE, "en", { decimals: 0 })} and Pro ${fmtMoney(PRECIO_PRO, "en", { decimals: 0 })}. You pay by card or PayPal in Paddle’s checkout. The base price is in US dollars: Paddle shows it and charges it in your country’s currency, with the taxes that apply there, before you confirm the payment. We sell worldwide, in every country where Paddle can sell.`,
    },
    {
      tipo: "parrafo",
      es: "Al terminar el pago, tu clave de licencia aparece en pantalla, en la tienda de CountPips, a partir del número de tu compra. No se manda por correo: guarda ese número. Esta web recuerda en tu navegador solo el número de compra, nunca la clave, para que puedas volver a verla.",
      en: "When the payment finishes, your licence key appears on screen, in the CountPips store, from your purchase number. It is not sent by email: keep that number. This site remembers in your browser only the purchase number, never the key, so you can see it again.",
    },
    {
      tipo: "parrafo",
      es: "La licencia se concede a la persona que hace la compra, para su uso personal, y vale en todos sus ordenadores, sin límite de equipos. La clave es tuya: no la compartas con otras personas.",
      en: "The licence is granted to the person who makes the purchase, for their personal use, and it works on all of their computers, with no limit on devices. The key is yours: do not share it with other people.",
    },
    {
      tipo: "parrafo",
      es: `Puedes devolver la compra en los ${DIAS_DEVOLUCION} días siguientes, con reembolso completo y sin preguntas: cómo pedirlo está en la política de devoluciones (/devoluciones).`,
      en: `You can return the purchase within ${DIAS_DEVOLUCION} days, for a full refund with no questions asked: how to ask for it is in the refund policy (/en/devoluciones).`,
    },
  ];
  return { id: "purchase", tituloEs: "Compra y licencia", tituloEn: "Purchase and licence", bloques };
}

const terminos = (venta: Venta | null, titular: DatosTitular): DocumentoLegal => ({
  slug: "terminos",
  tituloEs: "Términos de uso",
  tituloEn: "Terms of use",
  entradaEs: venta
    ? "Lo que sigue rige esta web y la compra de CountPips."
    : "Lo que sigue rige esta web y la compra de CountPips, que se abrirá pronto en la página de precios.",
  entradaEn: venta
    ? "What follows governs this website and the purchase of CountPips."
    : "What follows governs this website and the purchase of CountPips, which will open soon on the pricing page.",
  descripcionEs:
    "Condiciones de uso de la web de CountPips, sus calculadoras y su demo. Incluye el aviso de que nada de esto es asesoramiento financiero.",
  descripcionEn:
    "Conditions for using the CountPips site, its calculators and its demo. Includes notice that none of it is financial advice.",
  secciones: [
    {
      id: "scope",
      tituloEs: "Qué cubre esto",
      tituloEn: "What this covers",
      bloques: [
        {
          tipo: "parrafo",
          es: "Estas condiciones se aplican a la navegación por esta web y al uso de lo que ofrece: la demostración interactiva, las calculadoras, el test de disciplina y el glosario, y a la compra de una licencia de CountPips. Navegar por ella supone aceptarlas.",
          en: "These conditions apply to browsing this site and using what it offers: the interactive demo, the calculators, the discipline test and the glossary, and to buying a CountPips licence. Browsing it means accepting them.",
        },
      ],
    },
    {
      id: "no-advice",
      tituloEs: "Esto no es asesoramiento financiero",
      tituloEn: "This is not financial advice",
      bloques: [
        {
          tipo: "parrafo",
          es: "Es la cláusula más importante de esta página, así que va sin rodeos: nada de lo que hay en esta web es una recomendación de inversión, ni asesoramiento financiero, ni una invitación a operar.",
          en: "This is the most important clause on this page, so here it is without hedging: nothing on this site is an investment recommendation, financial advice, or an invitation to trade.",
        },
        {
          tipo: "lista",
          es: [
            "Las calculadoras son herramientas de cálculo. Devuelven lo que se deduce de los números que tú introduces, y nada más.",
            "El test de disciplina es una autoevaluación orientativa, no un diagnóstico.",
            "Los datos de operaciones que aparecen en la demostración y en los gráficos son de muestra, generados para ilustrar el programa. No corresponden a ninguna operativa real ni a ningún resultado obtenido por nadie.",
            "Ningún resultado pasado, real o de muestra, anticipa resultados futuros.",
          ],
          en: [
            "The calculators are calculation tools. They return what follows from the numbers you enter, and nothing more.",
            "The discipline test is an indicative self-assessment, not a diagnosis.",
            "The trade data shown in the demo and the charts is sample data, generated to illustrate the software. It does not correspond to any real trading or to any result obtained by anyone.",
            "No past result, real or sampled, anticipates future results.",
          ],
        },
        {
          tipo: "parrafo",
          es: "Operar en los mercados financieros conlleva riesgo de pérdida, que puede llegar a la totalidad del capital invertido. Las decisiones que tomes son tuyas y de tu exclusiva responsabilidad.",
          en: "Trading financial markets carries a risk of loss, which may extend to all the capital invested. The decisions you make are yours and your sole responsibility.",
        },
      ],
    },
    compra(venta, titular),
    {
      id: "acceptable-use",
      tituloEs: "Uso razonable",
      tituloEn: "Reasonable use",
      bloques: [
        {
          tipo: "lista",
          es: [
            "No intentes alterar el funcionamiento de la web ni acceder a partes que no son públicas.",
            "No uses los formularios para enviar contenido ilícito, publicidad no solicitada o datos de terceros sin su permiso.",
            "No reproduzcas el contenido del sitio de forma masiva ni automatizada.",
          ],
          en: [
            "Do not attempt to interfere with how the site works or access parts that are not public.",
            "Do not use the forms to send unlawful content, unsolicited advertising or third-party data without their permission.",
            "Do not reproduce the site’s content in bulk or by automated means.",
          ],
        },
      ],
    },
    {
      id: "ip",
      tituloEs: "Propiedad intelectual",
      tituloEn: "Intellectual property",
      bloques: [
        {
          tipo: "parrafo",
          es: `Los textos, el diseño, los gráficos, el logotipo y el nombre ${TITULAR.nombreComercial} pertenecen a su titular. Puedes citar y enlazar el contenido indicando la procedencia; no puedes reproducirlo íntegramente ni presentarlo como propio.`,
          en: `The texts, design, graphics, logo and the name ${TITULAR.nombreComercial} belong to their owner. You may quote and link to the content citing the source; you may not reproduce it in full or present it as your own.`,
        },
        {
          tipo: "parrafo",
          es: "Las marcas de terceros que aparecen en el sitio pertenecen a sus respectivos dueños y se citan únicamente para identificarlos.",
          en: "Third-party trademarks appearing on the site belong to their respective owners and are cited solely to identify them.",
        },
      ],
    },
    {
      id: "liability",
      tituloEs: "Responsabilidad",
      tituloEn: "Liability",
      bloques: [
        {
          tipo: "parrafo",
          es: "La web se ofrece tal cual. Se pone cuidado en que lo publicado sea correcto y esté al día, pero no se garantiza que esté libre de errores ni que funcione sin interrupciones. No se asume responsabilidad por las decisiones que tomes a partir de lo que leas o calcules aquí.",
          en: "The site is provided as is. Care is taken to keep what is published correct and current, but it is not warranted to be free of errors or to run without interruption. No responsibility is accepted for decisions you make based on what you read or calculate here.",
        },
        {
          tipo: "parrafo",
          es: "Los enlaces a sitios de terceros se ofrecen por comodidad; su contenido no está bajo nuestro control.",
          en: "Links to third-party sites are offered for convenience; their content is not under our control.",
        },
      ],
    },
    {
      id: "law",
      tituloEs: "Ley aplicable",
      tituloEn: "Governing law",
      bloques: [
        {
          tipo: "parrafo",
          es: `Estas condiciones se rigen por la legislación de ${TITULAR.jurisdiccion}. Si eres consumidor, conservas los derechos que te reconozca la normativa de tu lugar de residencia.`,
          en: `These conditions are governed by the laws of ${TITULAR.jurisdiccionEn}. If you are a consumer, you keep the rights granted to you by the rules of your place of residence.`,
        },
      ],
    },
  ],
});

/* ---- Aviso legal ---- */

/** Identificación del prestador (LSSI, art. 10): con los datos del titular, completa; sin ellos, nada inventado. */
function titularDelSitio(titular: DatosTitular): Bloque[] {
  const presenta: Bloque = {
    tipo: "parrafo",
    es: `Este sitio presenta ${titular.nombreComercial}, un programa de escritorio para llevar un diario de operaciones de trading.`,
    en: `This site presents ${titular.nombreComercial}, a desktop application for keeping a trading journal.`,
  };
  if (faltanDatos(titular)) return [presenta];
  return [
    presenta,
    {
      tipo: "lista",
      es: [
        `Titular: ${titular.nombreFiscal}`,
        `NIF: ${titular.nif}`,
        `Domicilio: ${titular.domicilio}`,
        `Nombre comercial: ${titular.nombreComercial}`,
        "Contacto: el formulario de contacto de la página de preguntas frecuentes (/faq)",
      ],
      en: [
        `Owner: ${titular.nombreFiscal}`,
        `Tax ID (NIF): ${titular.nif}`,
        `Address: ${titular.domicilio}`,
        `Trade name: ${titular.nombreComercial}`,
        "Contact: the contact form on the FAQ page (/en/faq)",
      ],
    },
  ];
}

const avisoLegal = (venta: Venta | null, titular: DatosTitular): DocumentoLegal => ({
  slug: "aviso-legal",
  tituloEs: "Aviso legal",
  tituloEn: "Legal notice",
  entradaEs:
    "Cinco apartados breves: titular, objeto, condiciones de acceso, contenido y legislación aplicable.",
  entradaEn: "Five short sections: owner, purpose, terms of access, content and governing law.",
  descripcionEs:
    "Identificación del responsable de la web de CountPips y condiciones generales de acceso.",
  descripcionEn:
    "Identification of the party responsible for the CountPips site and general conditions of access.",
  secciones: [
    {
      id: "owner",
      tituloEs: "Titular del sitio",
      tituloEn: "Site owner",
      bloques: titularDelSitio(titular),
    },
    {
      id: "purpose",
      tituloEs: "Objeto",
      tituloEn: "Purpose",
      bloques: [
        {
          tipo: "parrafo",
          es: venta
            ? "La finalidad de esta web es dar a conocer el producto, permitir probarlo mediante una demostración y vender licencias de CountPips. La venta se hace a través de Paddle.com, que actúa como revendedor y merchant of record de todos los pedidos."
            : "La finalidad de esta web es dar a conocer el producto, permitir probarlo mediante una demostración y, cuando se abra la venta, vender licencias de CountPips a través de Paddle.com, que actuará como revendedor y merchant of record de todos los pedidos. Hoy no se realiza ninguna venta a través de ella.",
          en: venta
            ? "The purpose of this site is to introduce the product, let you try it through a demo and sell CountPips licences. Sales take place through Paddle.com, which acts as reseller and Merchant of Record for all orders."
            : "The purpose of this site is to introduce the product, let you try it through a demo and, once sales open, sell CountPips licences through Paddle.com, which will act as reseller and Merchant of Record for all orders. No sales take place through it today.",
        },
      ],
    },
    {
      id: "access",
      tituloEs: "Condiciones de acceso",
      tituloEn: "Conditions of access",
      bloques: [
        {
          tipo: "parrafo",
          es: "El acceso público a la web y a la demo es libre y gratuito. El formulario de contacto requiere datos, y en ese caso se aplica la política de privacidad.",
          en: "Public access to the site and demo is free and open. The contact form requires data, in which case the privacy policy applies.",
        },
      ],
    },
    {
      id: "content",
      tituloEs: "Sobre el contenido",
      tituloEn: "About the content",
      bloques: [
        {
          tipo: "parrafo",
          es: "El contenido tiene carácter informativo y divulgativo. No constituye asesoramiento financiero ni recomendación de inversión; los términos de uso lo desarrollan.",
          en: "The content is informational and educational. It is not financial advice or an investment recommendation; the terms of use expand on this.",
        },
      ],
    },
    {
      id: "jurisdiction",
      tituloEs: "Legislación y jurisdicción",
      tituloEn: "Legislation and jurisdiction",
      bloques: [
        {
          tipo: "parrafo",
          es: `Se aplica la legislación de ${TITULAR.jurisdiccion}. Para cualquier controversia serán competentes los juzgados que correspondan conforme a la normativa vigente, respetando el fuero que la ley reconozca a los consumidores.`,
          en: `The laws of ${TITULAR.jurisdiccionEn} apply. Any dispute will be heard by the courts designated under the applicable rules, respecting the venue the law grants to consumers.`,
        },
      ],
    },
  ],
});

/* ---- Devoluciones ---- */

/** El documento de devoluciones: se publica siempre, con la venta abierta o cerrada. */
export function documentoDevoluciones(): DocumentoLegal {
  return {
    slug: "devoluciones",
    tituloEs: "Política de devoluciones",
    tituloEn: "Refund policy",
    entradaEs: `Tienes ${DIAS_DEVOLUCION} días desde la compra para pedir la devolución: reembolso completo y sin preguntas.`,
    entradaEn: `You have ${DIAS_DEVOLUCION} days from purchase to ask for a refund: a full refund, no questions asked.`,
    descripcionEs: `Política de devoluciones de CountPips: ${DIAS_DEVOLUCION} días, reembolso completo y sin preguntas, gestionado por Paddle.`,
    descripcionEn: `CountPips refund policy: ${DIAS_DEVOLUCION} days, a full refund with no questions asked, handled by Paddle.`,
    secciones: [
      {
        id: "period",
        tituloEs: "Plazo y importe",
        tituloEn: "Period and amount",
        bloques: [
          {
            tipo: "parrafo",
            es: `Puedes pedir la devolución durante los ${DIAS_DEVOLUCION} días siguientes a la fecha de la compra. Te devolvemos el importe completo, sin preguntas ni explicaciones.`,
            en: `You can ask for a refund during the ${DIAS_DEVOLUCION} days after the purchase date. You get the full amount back, with no questions or explanations asked.`,
          },
          { tipo: "parrafo", es: CLAUSULA_PADDLE_ES, en: CLAUSULA_PADDLE_EN },
        ],
      },
      {
        id: "how",
        tituloEs: "Cómo pedirla",
        tituloEn: "How to ask for it",
        bloques: [
          {
            tipo: "parrafo",
            es: `Pídela dentro de los ${DIAS_DEVOLUCION} días, por cualquiera de estas dos vías. No hace falta que expliques el motivo.`,
            en: `Ask for it within the ${DIAS_DEVOLUCION} days, in either of these two ways. You do not need to give a reason.`,
          },
          {
            tipo: "lista",
            es: [
              "Escríbenos desde el formulario de contacto de la página de preguntas frecuentes (/faq) con el correo con el que pagaste y, si lo tienes, el número de compra (empieza por txn_ y lo ves en «Tus compras» de esta web). Hacemos la devolución completa desde Paddle.",
              "O pídesela directamente a Paddle, que gestiona las devoluciones: desde el recibo de Paddle de tu compra o en paddle.net.",
            ],
            en: [
              "Write to us through the contact form on the FAQ page (/en/faq) with the email you paid with and, if you have it, the purchase number (it starts with txn_ and you can see it in “Your purchases” on this site). We issue the full refund through Paddle.",
              "Or ask Paddle directly, which handles refunds: from the Paddle receipt for your purchase or at paddle.net.",
            ],
          },
          {
            tipo: "parrafo",
            es: "El dinero vuelve al mismo medio con el que pagaste, por el importe completo que se te cobró, impuestos incluidos.",
            en: "The money goes back to the same payment method you used, for the full amount you were charged, taxes included.",
          },
        ],
      },
      {
        id: "license",
        tituloEs: "Qué pasa con la licencia",
        tituloEn: "What happens to the licence",
        bloques: [
          {
            tipo: "parrafo",
            es: "Una compra reembolsada, o con contracargo, deja la licencia sin efecto. El programa no consulta ningún servidor para comprobarlo, así que la anulación llega con la siguiente versión del programa. Sin una clave válida el programa pasa a solo lectura: tus datos siguen siendo tuyos.",
            en: "A refunded purchase, or one with a chargeback, leaves the licence void. The software does not check any server for this, so the cancellation arrives with the next version of the software. Without a valid key the software switches to read-only: your data stays yours.",
          },
        ],
      },
      {
        id: "rights",
        tituloEs: "Tus derechos de consumidor",
        tituloEn: "Your consumer rights",
        bloques: [
          {
            tipo: "parrafo",
            es: "Esta política no limita los derechos que la ley te reconozca como consumidor en tu país de residencia.",
            en: "This policy does not limit the rights the law grants you as a consumer in your country of residence.",
          },
        ],
      },
    ],
  };
}

export function documentosLegales(venta: Venta | null, titular: DatosTitular = TITULAR): DocumentoLegal[] {
  return [privacidad(titular), cookies(venta), terminos(venta, titular), avisoLegal(venta, titular), documentoDevoluciones()];
}

export const DOCUMENTOS_LEGALES: DocumentoLegal[] = documentosLegales(VENTA);

export function documentoPorSlug(slug: string): DocumentoLegal | undefined {
  return DOCUMENTOS_LEGALES.find((d) => d.slug === slug);
}

export { LEGAL_ACTUALIZADO };
