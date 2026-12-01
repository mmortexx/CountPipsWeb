/**
 * Envío de formularios desde un sitio estático (`output: "export"`, sin
 * servidor propio): van a Web3Forms, que los reenvía al buzón de la access key.
 * La key es pública por diseño (identifica el buzón, no autoriza a leer) y se
 * lee de `NEXT_PUBLIC_WEB3FORMS_KEY` para poder rotarla sin tocar componentes.
 *
 * Nunca se devuelve `ok: true` si el mensaje no salió de verdad: sin key, con
 * la red caída o con un rechazo, el llamante recibe el fallo y debe decirlo.
 */

const ENDPOINT = "https://api.web3forms.com/submit";

/** Cortamos a los 15 s: más allá, el usuario ya ha asumido que no va. */
const TIMEOUT_MS = 15_000;

// Acceso literal a `process.env.X`: Next solo lo sustituye en build así; destructurarlo rompe el inlining.
const ACCESS_KEY = (process.env.NEXT_PUBLIC_WEB3FORMS_KEY ?? "").trim();

/** `false` sin key (p. ej. en local sin `.env.local`): los formularios avisan en vez de fingir un envío. */
export const formsConfigured = ACCESS_KEY.length > 0;

/**
 * Buzón de soporte: único sitio donde se escribe (contacto, FAQ y formularios
 * lo importan). Mientras sea `null` no hay buzón: el único canal es el
 * formulario y ninguna pantalla muestra una dirección.
 */
export const SUPPORT_EMAIL: string | null = null;

export type SubmitFailure =
  /** No hay access key en el build: es un fallo de configuración, no del usuario. */
  | "unconfigured"
  /** Sin conexión, DNS caído, CORS, bloqueador de anuncios, timeout… */
  | "network"
  /** Web3Forms respondió, pero rechazó el envío (key inválida, cuota, spam). */
  | "rejected";

export type SubmitResult = { ok: true } | { ok: false; reason: SubmitFailure };

export type FormFields = {
  /** Asunto del email que llega al buzón. */
  subject: string;
  /** Email de quien escribe; Web3Forms lo pone como reply-to. */
  email: string;
  /** Nombre de quien escribe, si el formulario lo pide. */
  name?: string;
  /** Cuerpo del mensaje, si el formulario lo pide. */
  message?: string;
  /**
   * Honeypot. Web3Forms descarta el envío si llega con contenido; los
   * humanos no lo ven, los bots lo rellenan.
   */
  botcheck?: string;
};

/**
 * POST de JSON con timeout. Devuelve `null` si la petición no llegó a
 * completarse (red, CORS, timeout); si hubo respuesta, status y cuerpo
 * parseado para que quien llama aplique su criterio de éxito.
 */
async function postJson(
  url: string,
  payload: unknown
): Promise<{ status: number; ok: boolean; data: unknown } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => null);
    return { status: res.status, ok: res.ok, data };
  } catch {
    // AbortError, TypeError de red, CORS bloqueado por una extensión…
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Forma de correo que acepta el formulario, hasta 254
 * caracteres. Uno más largo no se recorta: recortado podría seguir pareciendo
 * válido y la respuesta iría a otra dirección.
 */
export function emailValido(valor: string): boolean {
  const email = valor.trim();
  return email.length <= 254 && EMAIL_RE.test(email);
}

/** Caracteres que admite el mensaje de contacto; el campo no deja escribir más. */
export const LIMITE_MENSAJE = 3000;

/**
 * Envía un formulario y responde si salió o no.
 *
 * No lanza excepciones: cualquier fallo vuelve como `{ ok: false, reason }`
 * para que el componente decida qué copy enseñar en cada idioma.
 */
export async function submitForm(fields: FormFields): Promise<SubmitResult> {
  if (!formsConfigured) {
    return { ok: false, reason: "unconfigured" };
  }

  // Límites de longitud y saneamiento previo
  const email = (fields.email ?? "").trim();
  const subject = (fields.subject ?? "").trim().slice(0, 160);
  const name = fields.name ? fields.name.trim().slice(0, 100) : undefined;
  const message = fields.message ? fields.message.trim().slice(0, LIMITE_MENSAJE) : undefined;
  const botcheck = (fields.botcheck ?? "").slice(0, 100);

  if (!emailValido(email)) {
    return { ok: false, reason: "rejected" };
  }

  const res = await postJson(ENDPOINT, {
    access_key: ACCESS_KEY,
    botcheck,
    subject,
    email,
    name,
    message,
    from_name: name || "CountPips Web",
  });

  if (!res) return { ok: false, reason: "network" };

  // Web3Forms devuelve 200 con `success: false` en algunos rechazos.
  const data = res.data as { success?: boolean } | null;
  if (!res.ok || !data?.success) return { ok: false, reason: "rejected" };

  return { ok: true };
}
