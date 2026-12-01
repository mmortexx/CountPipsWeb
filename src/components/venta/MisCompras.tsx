"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useLang, tx } from "@/lib/i18n";
import { Link } from "@/components/tj/LocaleLink";
import { VENTA, CLAVE_COMPRAS, esTransaccion, leeCompras, urlDeClave } from "@/lib/venta";
import { guardaCompra } from "@/lib/paddle-checkout";

/**
 * Las compras hechas en este navegador. Solo se guarda el número de compra;
 * la clave la enseña la tienda cada vez que se abre su enlace, así que cerrar
 * o recargar no la pierde.
 */
function suscribe(aviso: () => void) {
  window.addEventListener("storage", aviso);
  window.addEventListener("hashchange", aviso);
  return () => {
    window.removeEventListener("storage", aviso);
    window.removeEventListener("hashchange", aviso);
  };
}

function instantanea(): string {
  let guardadas: string | null = null;
  try {
    guardadas = localStorage.getItem(CLAVE_COMPRAS);
  } catch {
    /* Sin almacenamiento: solo la del enlace. */
  }
  return JSON.stringify([window.location.hash.slice(1), guardadas]);
}

function comprasDe(texto: string): string[] {
  const [hash, guardadas] = JSON.parse(texto) as [string, string | null];
  const delEnlace = decodeURIComponent(hash);
  const lista = leeCompras(guardadas);
  return esTransaccion(delEnlace) && !lista.includes(delEnlace) ? [delEnlace, ...lista] : lista;
}

export function MisCompras() {
  const { lang } = useLang();
  const texto = useSyncExternalStore(suscribe, instantanea, () => null);

  useEffect(() => {
    const delEnlace = decodeURIComponent(window.location.hash.slice(1));
    if (esTransaccion(delEnlace)) guardaCompra(delEnlace);
  }, []);

  if (!VENTA || texto === null) return null;
  const compras = comprasDe(texto);
  const venta = VENTA;

  return (
    <section className="section !pt-0">
      <div className="tj-container max-w-3xl">
        {compras.length === 0 ? (
          <p className="text-[15px] leading-[1.7] text-secondary">
            {tx(lang, {
              es: "Este navegador no tiene ninguna compra guardada. Si pagaste desde otro navegador o borraste sus datos, ábrelo desde allí o escríbenos con el correo con el que pagaste y te la recuperamos.",
              en: "This browser has no saved purchases. If you paid from another browser or cleared its data, open it there, or write to us with the email you paid with and we will recover it.",
            })}
          </p>
        ) : (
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
