"use client";

import { Link } from "@/components/tj/LocaleLink";
import { useLang } from "@/lib/i18n";
import { Reveal } from "@/components/tj/Reveal";
import { SECCIONES_GUIA, type BloqueGuia, type Trozo } from "@/lib/guia";

/**
 * Cuerpo de la guía: secciones numeradas con su ancla y el índice en un raíl
 * lateral desde `lg`, con la misma maqueta que los textos legales
 * (`LegalDoc`), y enlaces dentro del texto hacia el glosario y las calculadoras.
 */
export function GuiaDoc() {
  const { lang } = useLang();
  const es = lang === "es";

  return (
    <section className="section-tight">
      <div className="tj-container">
        <div className="lg:grid lg:grid-cols-[minmax(0,44rem)_minmax(0,15rem)] lg:items-start lg:justify-between lg:gap-x-14">
          <Reveal className="lg:sticky lg:top-28 lg:col-start-2 lg:row-start-1">
            <nav aria-label={es ? "Índice de la guía" : "Guide contents"}>
              <p className="eyebrow m-0">{es ? "Contenido" : "Contents"}</p>
              <ol className="mt-1 m-0 flex list-none flex-col p-0">
                {SECCIONES_GUIA.map((s, i) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className="link-underline-host flex min-h-[44px] items-baseline gap-2.5 py-2 text-[14px] text-secondary transition-colors hover:text-primary"
                    >
                      <span className="tnum shrink-0 text-[13px] font-semibold" style={{ color: "rgb(var(--accent-base))" }}>
                        {String(i + 1).padStart(2, "0")}
                      </span>{" "}
                      <span className="link-underline link-underline--al-pasar">{es ? s.tituloEs : s.tituloEn}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </Reveal>

          <div className="mt-12 flex w-full max-w-[44rem] flex-col gap-11 lg:col-start-1 lg:row-start-1 lg:mt-0">
            {SECCIONES_GUIA.map((s, i) => (
              <section key={s.id} id={s.id} className="scroll-mt-28">
                <h2 className="m-0 flex items-baseline gap-3 t-h3 text-primary">
                  <span className="tnum font-sans text-[13px] font-semibold" style={{ color: "rgb(var(--accent-base))" }}>
                    {String(i + 1).padStart(2, "0")}
                  </span>{" "}
                  {es ? s.tituloEs : s.tituloEn}
                </h2>
                <div className="mt-4 flex flex-col gap-4">
                  {s.bloques.map((b, j) => (
                    <Bloque key={j} bloque={b} es={es} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Texto({ trozos }: { trozos: Trozo[] }) {
  return (
    <>
      {trozos.map((t, i) =>
        typeof t === "string" ? (
          t
        ) : (
          // Subrayado de texto y no `.link-underline`: su filete absoluto no sigue al enlace que parte línea.
          <Link
            key={i}
            href={t.href}
            className="text-primary underline underline-offset-2 decoration-[color-mix(in_srgb,currentColor_40%,transparent)] transition-[text-decoration-color] hover:decoration-current"
          >
            {t.texto}
          </Link>
        ),
      )}
    </>
  );
}

function Bloque({ bloque, es }: { bloque: BloqueGuia; es: boolean }) {
  if (bloque.tipo === "parrafo") {
    return (
      <p className="medida m-0 text-[15px] leading-[1.7] text-secondary">
        <Texto trozos={es ? bloque.es : bloque.en} />
      </p>
    );
  }
  return (
    <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
      {(es ? bloque.es : bloque.en).map((item, i) => (
        <li key={i} className="medida flex gap-3 text-[15px] leading-[1.7] text-secondary">
          <span aria-hidden className="mt-[0.62em] h-1 w-1 shrink-0 rounded-[1px]" style={{ background: "rgb(var(--accent-base))" }} />
          <span>
            <Texto trozos={item} />
          </span>
        </li>
      ))}
    </ul>
  );
}
