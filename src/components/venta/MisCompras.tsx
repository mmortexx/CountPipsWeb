"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { useLang, tx } from "@/lib/i18n";
import { Link } from "@/components/tj/LocaleLink";
import { CLASE_BOTON } from "@/components/venta/clases";
import { VENTA, CLAVE_COMPRAS, compraDelEnlace, leeCompras, urlDeClave } from "@/lib/venta";
import { guardaCompra } from "@/lib/paddle-checkout";

/**
 * Las compras hechas en este navegador. Solo se guarda el número de compra;
 * la clave la enseña la tienda cada vez que se abre su enlace, así que cerrar
 * o recargar no la pierde. En un equipo compartido, la lista se puede vaciar.
 */
const CAMBIO = "countpips-compras-cambian";

function suscribe(aviso: () => void) {
  window.addEventListener("storage", aviso);
  window.addEventListener("hashchange", aviso);
  window.addEventListener(CAMBIO, aviso);
  return () => {
    window.removeEventListener("storage", aviso);
    window.removeEventListener("hashchange", aviso);
    window.removeEventListener(CAMBIO, aviso);
  };
}

function instantanea(): string {
  let guardadas: string | null = null;
  try {
    guardadas = localStorage.getItem(CLAVE_COMPRAS);
  } catch {
    /* Sin almacenamiento: solo la del enlace. */
  }
  return JSON.stringify([window.location.hash, guardadas]);
}

function comprasDe(texto: string): string[] {
  const [hash, guardadas] = JSON.parse(texto) as [string, string | null];
  const delEnlace = compraDelEnlace(hash);
  const lista = leeCompras(guardadas);
  return delEnlace ? [delEnlace, ...lista.filter((t) => t !== delEnlace)] : lista;
}

/* Borra la lista y el número del ancla, que la volvería a mostrar. */
function vaciaCompras() {
  try {
    localStorage.removeItem(CLAVE_COMPRAS);
  } catch {
    /* Sin almacenamiento no había nada guardado. */
  }
  if (window.location.hash) history.replaceState(history.state, "", window.location.pathname + window.location.search);
  window.dispatchEvent(new Event(CAMBIO));
}

export function MisCompras() {
  const { lang } = useLang();
  const texto = useSyncExternalStore(suscribe, instantanea, () => null);
  const [confirmando, setConfirmando] = useState(false);
  const [vaciada, setVaciada] = useState(false);
  const pregunta = useRef<HTMLParagraphElement>(null);
  const estado = useRef<HTMLDivElement>(null);
  const botonVaciar = useRef<HTMLButtonElement>(null);
  const alCancelar = useRef(false);
  const idPregunta = useId();

  useEffect(() => {
    const delEnlace = compraDelEnlace(window.location.hash);
    if (delEnlace) guardaCompra(delEnlace);
  }, []);

  useEffect(() => {
    if (confirmando) pregunta.current?.focus();
    else if (alCancelar.current) botonVaciar.current?.focus();
    alCancelar.current = false;
  }, [confirmando]);

  useEffect(() => {
    if (vaciada) estado.current?.focus();
  }, [vaciada]);

  if (!VENTA || texto === null) return null;
  const compras = comprasDe(texto);
  const venta = VENTA;

  const vacia = () => {
    vaciaCompras();
    setConfirmando(false);
    setVaciada(true);
  };

  return (
    <section className="section !pt-0">
      <div className="tj-container max-w-3xl">
        <div ref={estado} tabIndex={-1} role="status" className="focus:outline-none">
          {vaciada && compras.length === 0 ? (
            <p className="m-0 mb-4 text-[15px] leading-[1.7] text-primary">
              {tx(lang, {
                es: "Lista vaciada: este navegador ya no guarda ninguna compra.",
                en: "List emptied: this browser no longer keeps any purchase.",
              })}
            </p>
          ) : null}
        </div>
        {compras.length === 0 ? (
          <p className="text-[15px] leading-[1.7] text-secondary">
            {tx(lang, {
              es: "Este navegador no tiene ninguna compra guardada. Si pagaste desde otro navegador o borraste sus datos, ábrelo desde allí o escríbenos con el correo con el que pagaste y te la recuperamos.",
              en: "This browser has no saved purchases. If you paid from another browser or cleared its data, open it there, or write to us with the email you paid with and we will recover it.",
            })}
          </p>
        ) : (
          <>
            <ul className="space-y-4">
              {compras.map((txn, i) => (
                <li key={txn} className="tj-cristal flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="m-0 text-[13px] font-medium text-tertiary">
                      {i === 0
                        ? tx(lang, { es: "Tu última compra", en: "Your latest purchase" })
                        : tx(lang, { es: "Compra anterior", en: "Earlier purchase" })}
                    </p>
                    <p className="m-0 mt-1 break-all font-mono text-[14px] text-secondary">{txn}</p>
                  </div>
                  <a
                    href={urlDeClave(venta, txn, lang)}
                    className="inline-flex h-12 shrink-0 items-center justify-center rounded-[4px] bg-[rgb(var(--accent-base))] px-6 text-[15px] font-semibold text-[rgb(var(--accent-ink))] transition-colors hover:bg-[rgb(var(--accent-hover))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent-base)/0.6)] focus-visible:ring-offset-2"
                  >
                    {tx(lang, { es: "Ver mi clave", en: "See my key" })}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-8 border-y border-[var(--line-2)] py-5">
              {confirmando ? (
                <>
                  <p ref={pregunta} id={idPregunta} tabIndex={-1} className="medida m-0 text-[15px] leading-[1.7] text-primary focus:outline-none">
                    {tx(lang, {
                      es: "Se borrarán de este navegador los números de compra. Tus claves siguen valiendo, pero para volver a verlas necesitarás el número de compra o escribirnos. ¿Vaciar la lista?",
                      en: "The purchase numbers will be removed from this browser. Your keys stay valid, but to see them again you will need the purchase number or to write to us. Empty the list?",
                    })}
                  </p>
                  <div role="group" aria-labelledby={idPregunta} className="mt-4 flex flex-col gap-3 sm:flex-row">
                    <button type="button" onClick={vacia} className={`${CLASE_BOTON.pro} sm:w-auto`}>
                      {tx(lang, { es: "Sí, vaciar", en: "Yes, empty it" })}
                    </button>
                    <button type="button" onClick={() => {
                        alCancelar.current = true;
                        setConfirmando(false);
                      }} className={`${CLASE_BOTON.core} sm:w-auto`}>
                      {tx(lang, { es: "Cancelar", en: "Cancel" })}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="medida m-0 text-[15px] leading-[1.7] text-secondary">
                    {tx(lang, {
                      es: "Si este ordenador es compartido, vacía la lista al terminar: cualquiera que abra esta página en este navegador podría ver tus claves.",
                      en: "If this computer is shared, empty the list when you are done: anyone who opens this page in this browser could see your keys.",
                    })}
                  </p>
                  <button ref={botonVaciar} type="button" onClick={() => setConfirmando(true)} className={`${CLASE_BOTON.core} mt-4 sm:w-auto`}>
                    {tx(lang, { es: "Vaciar la lista", en: "Empty the list" })}
                  </button>
                </>
              )}
            </div>
          </>
        )}
        <p className="mt-8 text-sm leading-[1.6] text-tertiary">
          {tx(lang, {
            es: "Guardamos en este navegador solo el número de compra, nunca la clave. La clave no se pierde aunque cierres o recargues: vuelve a esta página cuando quieras. ",
            en: "This browser keeps only the purchase number, never the key. Closing or reloading does not lose the key: come back to this page whenever you like. ",
          })}
          <Link href="/faq" className="link-underline-host -my-3 inline-flex py-3 text-secondary transition-colors hover:text-primary">
            <span className="link-underline">{tx(lang, { es: "¿Algún problema? Escríbenos", en: "Any problem? Write to us" })}</span>
          </Link>
        </p>
      </div>
    </section>
  );
}
