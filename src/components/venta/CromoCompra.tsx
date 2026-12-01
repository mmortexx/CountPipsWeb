"use client";

import { Link } from "@/components/tj/LocaleLink";
import { BrandGlyph } from "@/components/tj/BrandGlyph";
import { useLang, tx } from "@/lib/i18n";
import { openShortcutsHelp } from "@/lib/overlays";
import { columnasPie } from "@/lib/pie";
import { ANIO_PUBLICACION } from "@/lib/publicacion";

/**
 * Cabecera y pie de la página de compra: como en el checkout de una tienda,
 * sin el menú del sitio, para que nada saque al comprador del pago salvo
 * volver a los precios.
 */
export function CabeceraCompra() {
  const { t, lang } = useLang();
  return (
    <header className="border-b border-[var(--line)]">
      <div className="tj-container flex h-[68px] items-center justify-between gap-4">
        <Link
          href="/"
          aria-label={t("appName")}
          className="flex min-h-[44px] min-w-0 items-center gap-2.5 rounded-[4px] text-primary outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent-base)/0.55)]"
        >
          <BrandGlyph size={26} className="shrink-0" />
          <span className="truncate text-[17px] font-[650] tracking-[-0.02em]">{t("appName")}</span>
        </Link>
        <Link
          href="/pricing"
          className="link-underline-host inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[4px] text-sm text-secondary transition-colors hover:text-primary focus-visible:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent-base)/0.55)]"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M7.5 2.5 4 6l3.5 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="link-underline link-underline--al-pasar">
            {tx(lang, { es: "Volver a precios", en: "Back to pricing", pt: "Voltar aos preços", fr: "Retour aux tarifs", de: "Zurück zu den Preisen", it: "Torna ai prezzi" })}
          </span>
        </Link>
      </div>
    </header>
  );
}

/** Solo lo legal (devoluciones, términos, privacidad…), de la misma lista que el pie del sitio. */
export function PieCompra() {
  const { t, lang } = useLang();
  const legal = columnasPie(lang).find((c) => c.links.some((l) => l.href === "/terminos"))!;
  return (
    <footer className="tj-pie mt-auto safe-bottom">
      <div className="tj-container py-8">
        <nav aria-label={legal.title}>
          <ul className="m-0 flex list-none flex-wrap gap-x-6 p-0">
            {legal.links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="link-underline-host inline-flex min-h-[44px] items-center text-sm text-secondary transition-colors hover:text-primary [@media(pointer:fine)]:min-h-[34px]"
                >
                  <span className="link-underline link-underline--al-pasar">{l.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div data-pie-final className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-secondary">
          <p className="m-0">
            © <span className="tnum">{ANIO_PUBLICACION}</span> {t("appName")}. {t("rights")}
          </p>
          <button
            type="button"
            onClick={openShortcutsHelp}
            className="link-underline-host hidden min-h-[44px] items-center text-xs text-secondary transition-colors hover:text-primary focus-visible:text-primary [@media(pointer:fine)]:inline-flex"
          >
            <span className="link-underline link-underline--al-pasar">
              {tx(lang, { es: "Atajos de teclado", en: "Keyboard shortcuts", pt: "Atalhos de teclado", fr: "Raccourcis clavier", de: "Tastenkürzel", it: "Scorciatoie da tastiera" })}
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
}
