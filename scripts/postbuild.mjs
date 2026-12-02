/**
 * Retoques sobre el sitio ya exportado (`out/`), ejecutados desde el script
 * `build`: el `lang` de las páginas inglesas, los ficheros de precarga con el
 * nombre que pide el navegador, las tarjetas sociales y la política de
 * contenido de cada página y de `_headers`. Si algo no sale bien
 * rompe la compilación en vez de publicar el fallo.
 */
import { readdir, readFile, writeFile, copyFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { TABLA_IDIOMAS } from "../src/lib/locale.ts";
import nextEnv from "@next/env";
import { cabecerasConPolitica, conPoliticaEnMeta, entornoDeCompilacion, politica } from "../src/lib/csp.ts";
import { ajustaPaginasDeVenta } from "./paginas-de-venta.mjs";

const OUT = "out";

/* 0 · Las páginas de venta (compra y gracias) solo quedan con la venta
   abierta; devoluciones se publica siempre. Con los mismos `.env*` que leyó `next build` (ver el paso 4). */
nextEnv.loadEnvConfig(process.cwd());
const entorno = entornoDeCompilacion(process.env);
const quitadas = await ajustaPaginasDeVenta(OUT, entorno.venta);
console.log(`[postbuild] venta ${entorno.venta ? "abierta: páginas de venta publicadas" : `cerrada: quitadas ${quitadas.join(", ")}`}.`);

/* 1 · El idioma de las páginas en otros idiomas.
   El layout raíz es el único que renderiza `<html>` y no sabe qué ruta sirve
   (con `output: "export"` tampoco hay cabeceras), así que el HTML saldría con
   `lang="es"` en las páginas traducidas aunque un script del navegador lo
   corrija luego. Importa a rastreadores sin JavaScript, previsualizaciones,
   traductores y lectores de pantalla. */
async function ficheros(dir, filtro) {
  let entradas;
  try {
    entradas = await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const out = [];
  for (const e of entradas) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await ficheros(p, filtro)));
    else if (filtro(e.name)) out.push(p);
  }
  return out;
}

for (const idioma of TABLA_IDIOMAS) {
  if (idioma.codigo === "es") continue;
  const dirIdioma = join(OUT, idioma.codigo);
  const paginas = await ficheros(dirIdioma, (n) => n.endsWith(".html"));
  if (paginas.length === 0) continue;

  let idiomaCorregido = 0;
  const idiomaSinTocar = [];
  const reLang = new RegExp(`<html\\b[^>]*?\\blang="${idioma.htmlLang}"`, "i");

  for (const f of paginas) {
    const html = await readFile(f, "utf8");
    const nuevo = html.replace(/(<html\b[^>]*?)\blang="es"/i, `$1lang="${idioma.htmlLang}"`);
    if (nuevo !== html) {
      await writeFile(f, nuevo, "utf8");
      idiomaCorregido += 1;
    } else if (!reLang.test(html)) {
      idiomaSinTocar.push(f);
    }
  }

  if (idiomaSinTocar.length > 0) {
    console.error(
      `[postbuild] ${idiomaSinTocar.length} página(s) en ${idioma.codigo} sin un lang reconocible:\n  ` +
        idiomaSinTocar.join("\n  ")
    );
    process.exit(1);
  }
  console.log(
    `[postbuild] lang="${idioma.htmlLang}" aplicado a ${idiomaCorregido} de ${paginas.length} páginas en ${idioma.codigo}.`
  );
}

/* 2 · Ficheros de precarga.
   Next precarga la carga útil de cada enlace sobrevolado como un `.txt` y el
   export la deja en carpetas anidadas (`out/pricing/__next.pricing/__PAGE__.txt`),
   pero el navegador la pide con el nombre aplanado
   (`/pricing/__next.pricing.__PAGE__.txt`), que en un alojamiento estático da
   404. Se escribe junto a cada carpeta `__next.*` una copia con el nombre
   aplanado. Es aditiva: si Next cambia de convención, solo sobran ficheros pequeños. */
async function aplanarPrecargas(dir) {
  let entradas;
  try {
    entradas = await readdir(dir, { withFileTypes: true });
  } catch {
    return 0;
  }
  let copias = 0;
  for (const e of entradas) {
    const p = join(dir, e.name);
    if (!e.isDirectory()) continue;
    if (e.name.startsWith("__next.")) {
      // Lo que cuelga de la carpeta se copia un nivel arriba, con puntos en vez de barras.
      const dentro = await ficheros(p, () => true);
      for (const f of dentro) {
        const relativo = f.slice(p.length + 1).split(/[\\/]/).join(".");
        const destino = join(dir, `${e.name}.${relativo}`);
        try {
          await stat(destino);
        } catch {
          await copyFile(f, destino);
          copias += 1;
        }
      }
    }
    copias += await aplanarPrecargas(p);
  }
  return copias;
}

const copias = await aplanarPrecargas(OUT);
console.log(`[postbuild] ${copias} fichero(s) de precarga copiados con el nombre que pide el navegador.`);

/* 3 · Tarjetas para compartir: que existan y se sirvan como PNG.
   - Tipo de contenido: Next genera `opengraph-image` sin extensión y un
     alojamiento estático lo serviría como `application/octet-stream`, que
     las redes descartan. GitHub Pages ignora `public/_headers`, así que la
     única defensa es el nombre: se copia cada imagen a `<nombre>.png` y se
     reescriben las referencias del HTML y de los datos estructurados.
   - Imagen ausente: `opengraph-image.tsx` solo existe en algunos segmentos
     españoles y una página con su propio `openGraph` sin `images` no hereda
     nada. Se barren todas las páginas construidas y la que no lleve imagen
     recibe la de su sección más cercana (`glosario/`, `en/herramientas/`…) o,
     si no hay, la del sitio en su idioma. */

/* La raíz sale del canonical de la propia página: Open Graph exige URL
   absoluta y el canonical ya lo es. Es el canonical menos la ruta de la
   página, no solo el dominio, para no perder el prefijo del entorno. */
const raizDe = (html, relativa) => {
  const canonico = html.match(/<link rel="canonical" href="(https?:\/\/[^"]+)"/)?.[1];
  if (!canonico || !relativa.endsWith("index.html")) return null;
  const rutaPagina = `/${relativa.slice(0, -"index.html".length)}`;
  return canonico.endsWith(rutaPagina) ? canonico.slice(0, canonico.length - rutaPagina.length) : null;
};

async function renombrarTarjetas(dir) {
  let renombradas = 0;
  const entradas = await readdir(dir, { withFileTypes: true });
  for (const e of entradas) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      renombradas += await renombrarTarjetas(p);
      continue;
    }
    if (e.name === "opengraph-image" || e.name === "twitter-image") {
      await copyFile(p, `${p}.png`);
      renombradas += 1;
    }
  }
  return renombradas;
}

const tarjetas = await renombrarTarjetas(OUT);

// La imagen que hereda quien no tiene la suya, una por idioma.
const IMAGEN_POR_IDIOMA = {
  es: "/opengraph-image.png",
  en: "/en/opengraph-image.png",
};

/** La tarjeta de la carpeta más cercana que tenga una, subiendo desde la página. */
async function tarjetaDeSeccion(relativa) {
  const carpetas = relativa.split("/").slice(0, -1);
  for (let n = carpetas.length; n >= 1; n--) {
    const camino = `${carpetas.slice(0, n).join("/")}/opengraph-image.png`;
    try {
      await stat(join(OUT, camino));
      return `/${camino}`;
    } catch {
      /* sin tarjeta en esta carpeta: se sube una */
    }
  }
  return null;
}

/* El texto alternativo de una tarjeta es el que Next puso en la página que la
   genera (`glosario/opengraph-image.png` → `glosario/index.html`); ya viene escapado. */
const altes = new Map();
async function altDeTarjeta(tarjeta) {
  if (!altes.has(tarjeta)) {
    const duena = join(OUT, tarjeta.replace(/^\//, "").replace(/opengraph-image\.png$/, "index.html"));
    const alt = (await readFile(duena, "utf8")).match(/<meta property="og:image:alt" content="([^"]*)"/)?.[1];
    if (!alt) {
      console.error(`[postbuild] ${duena} genera la tarjeta ${tarjeta} sin texto alternativo que heredar`);
      process.exit(1);
    }
    altes.set(tarjeta, alt);
  }
  return altes.get(tarjeta);
}

// Si falta una de las dos, el reparto de abajo daría un 404 a decenas de páginas.
for (const [idioma, rutaImagen] of Object.entries(IMAGEN_POR_IDIOMA)) {
  const enDisco = join(OUT, rutaImagen.replace(/^\//, ""));
  try {
    await stat(enDisco);
  } catch {
    console.error(`[postbuild] falta la tarjeta social de «${idioma}»: ${enDisco}`);
    console.error("[postbuild] sin ella, las páginas de ese idioma heredarían un enlace roto");
    process.exit(1);
  }
}

const htmls = await ficheros(OUT, (n) => n.endsWith(".html"));
let conExtension = 0;
let conImagenAnadida = 0;

for (const ruta of htmls) {
  let html = await readFile(ruta, "utf8");
  const antes = html;

  // 1. Referencias existentes a `.png`; `(?!\.png)` evita duplicar la extensión si se ejecuta dos veces.
  html = html.replace(/(opengraph-image|twitter-image)(?!\.png)/g, "$1.png");

  // 2. La página sin imagen recibe la de su sección, o la del sitio, justo antes de `</head>`.
  const faltaOg = !/property="og:image"/.test(html);
  const faltaTw = !/name="twitter:image"/.test(html);
  if (faltaOg || faltaTw) {
    // El idioma sale de la ruta del fichero, no del `<html lang>`, para no atar los dos pasos.
    const relativa = ruta.replace(/\\/g, "/").replace(new RegExp(`^${OUT}/`), "");
    const esInternacional = TABLA_IDIOMAS.some(
      (i) => i.codigo !== "es" && (relativa === `${i.codigo}/index.html` || relativa.startsWith(`${i.codigo}/`)),
    );
    const raiz = raizDe(html, relativa);
    if (!raiz) {
      console.error(`[postbuild] ${relativa} no trae imagen social ni un canonical del que sacar la raíz del sitio`);
      process.exit(1);
    }
    const tarjeta = (await tarjetaDeSeccion(relativa)) ?? IMAGEN_POR_IDIOMA[esInternacional ? "en" : "es"];
    const imagen = `${raiz}${tarjeta}`;
    const alt = await altDeTarjeta(tarjeta);
    const etiquetas =
      (faltaOg
        ? `<meta property="og:image" content="${imagen}"/><meta property="og:image:width" content="1200"/><meta property="og:image:height" content="630"/><meta property="og:image:alt" content="${alt}"/>`
        : "") + (faltaTw ? `<meta name="twitter:image" content="${imagen}"/><meta name="twitter:image:alt" content="${alt}"/>` : "");
    html = html.replace("</head>", `${etiquetas}</head>`);
    conImagenAnadida += 1;
  }

  if (html !== antes) {
    await writeFile(ruta, html, "utf8");
    conExtension += 1;
  }
}

// Guarda: una sola página sin imagen social, o una referencia sin extensión, para el despliegue.
const sinImagen = [];
for (const ruta of htmls) {
  const html = await readFile(ruta, "utf8");
  if (/\/(opengraph|twitter)-image(?!\.png)["'?]/.test(html)) {
    sinImagen.push(`${ruta} — referencia sin extensión`);
  } else if (!/property="og:image"/.test(html) || !/name="twitter:image"/.test(html)) {
    sinImagen.push(`${ruta} — sin og:image o sin twitter:image`);
  } else if (!/property="og:image:alt" content="[^"]/.test(html) || !/name="twitter:image:alt" content="[^"]/.test(html)) {
    sinImagen.push(`${ruta} — imagen social sin texto alternativo`);
  } else if (/(og:image|twitter:image)" content="\//.test(html)) {
    // Relativa: las redes la descartan.
    sinImagen.push(`${ruta} — imagen social con URL relativa`);
  } else {
    // La tarjeta debe estar en el idioma de su página: cada idioma trae las suyas.
    const relativa = ruta.replace(/\\/g, "/").replace(new RegExp(`^${OUT}/`), "");
    const otros = TABLA_IDIOMAS.filter((i) => i.codigo !== "es").map((i) => i.codigo);
    const idiomaPagina = otros.find((c) => relativa.startsWith(`${c}/`)) ?? "es";
    const m = html.match(/property="og:image" content="([^"]+)"/);
    if (m) {
      const camino = m[1].split("?")[0].replace(/^https?:\/\/[^/]+/, "");
      // El idioma se busca en cualquier posición y no tras el prefijo del entorno,
      // que está vacío en local mientras las URLs ya lo llevan desde `SITE_URL`.
      const idiomaTarjeta = camino.match(new RegExp(`/(${otros.join("|")})/`))?.[1] ?? "es";
      if (idiomaPagina !== idiomaTarjeta) {
        sinImagen.push(
          `${ruta} — tarjeta en el idioma equivocado: la página está en «${idiomaPagina}» y anuncia ${camino}`,
        );
      }
    }
  }
}
if (sinImagen.length) {
  console.error(`[postbuild] ${sinImagen.length} página(s) sin tarjeta social utilizable:`);
  for (const s of sinImagen.slice(0, 5)) console.error(`  ✗ ${s}`);
  process.exit(1);
}

console.log(
  `[postbuild] tarjetas sociales: ${tarjetas} imagen(es) servidas también como .png, ` +
    `${conExtension} página(s) reescritas, ${conImagenAnadida} que no tenían imagen ya la tienen.`
);

/* 4 · La política de contenido (src/lib/csp.ts): en cada página, con la huella
   de sus scripts en línea, porque GitHub Pages no deja poner cabeceras; y en
   `_headers` para el dominio propio. Solo abre los destinos que esta
   compilación usa. Va al final: cualquier retoque posterior del HTML cambiaría
   las huellas. */
// Los mismos `.env*` que leyó `next build` (este es otro proceso): sin esto, una
// dirección puesta solo en `.env.local` viajaría en el JS y la política la bloquearía.
const rutaCabeceras = join(OUT, "_headers");
await writeFile(rutaCabeceras, cabecerasConPolitica(await readFile(rutaCabeceras, "utf8"), entorno));
const conPolitica = await ficheros(OUT, (n) => n.endsWith(".html"));
for (const f of conPolitica) {
  try {
    await writeFile(f, conPoliticaEnMeta(await readFile(f, "utf8"), entorno, f.slice(OUT.length + 1)), "utf8");
  } catch (e) {
    console.error(`[postbuild] ${f}: ${e.message}`);
    process.exit(1);
  }
}
console.log(`[postbuild] CSP: ${conPolitica.length} página(s) con su política; connect-src ${politica(entorno, []).match(/connect-src ([^;]*)/)[1]}; venta ${entorno.venta ? `con Paddle (${entorno.venta.entorno})` : "cerrada"}.`);
