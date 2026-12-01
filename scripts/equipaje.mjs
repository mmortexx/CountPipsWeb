/**
 * EQUIPAJE: lee los `<script src>` de todas las páginas compiladas y busca en
 * esos ficheros dos módulos que solo deben viajar adonde se usan:
 *  1. La librería de avisos emergentes (Radix Toast): solo la demo lanza
 *     avisos y va dentro de su módulo, que se baja al montarse; no puede estar
 *     en el arranque de ninguna página.
 *  2. El diccionario completo del glosario: solo lo necesita el índice de
 *     /glosario, que filtra en el navegador.
 *  3. Los textos de la compra (`compra.ts`): solo precios y la compra.
 * Cada módulo se reconoce por una cadena que la minificación no toca: la
 * etiqueta por defecto de Radix («({hotkey})») y un término del diccionario
 * («Wald-Wolfowitz»). Si una marca deja de existir en el sitio, la guarda
 * falla y hay que buscar otra. No mira lo que se descarga después, al abrir
 * una ventana.
 * Y las tipografías precargadas: solo la sans y la serif de los titulares.
 * Cada precarga compite con ellas por la red del arranque; la mono y la
 * cursiva se piden cuando algo las pinta.
 * Y el peso: el JavaScript de arranque de cada página, comprimido con brotli,
 * no pasa de PRESUPUESTO_BR. Los `<script nomodule>` no cuentan: los
 * navegadores actuales no los descargan.
 *
 * Uso:  node scripts/equipaje.mjs out
 */
import { readFileSync, globSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { brotliCompressSync, constants } from "node:zlib";

// Medido el 24/10/2026: 146–178 KB por página. Margen para crecer sin que nadie lo note, no para duplicar.
const PRESUPUESTO_BR = 190 * 1024;

const dir = process.argv.slice(2).find((a) => !a.startsWith("-")) || "out";
if (!existsSync(dir)) {
  console.log(`[equipaje] no encuentro el directorio «${dir}». ¿Falta compilar el sitio con \`npm run build\`?`);
  process.exit(1);
}
const PREFIJO = process.env.NEXT_PUBLIC_BASE_PATH || "";

const MODULOS = [
  {
    // Ni siquiera en /demo: viaja con su módulo, que se descarga al montarse (la precarga de Next desde la barra lo traería).
    nombre: "la librería de avisos emergentes",
    marca: "({hotkey})",
    permitida: () => false,
    donde: "en ninguna: va con el módulo de la demo",
  },
  {
    nombre: "el diccionario entero del glosario",
    marca: "Wald-Wolfowitz",
    permitida: (ruta) => /^\/(en\/)?glosario\/$/.test(ruta),
    donde: "solo en el índice de /glosario",
  },
  {
    // La barra, el pie y los atajos solo reconocen la ruta (`ruta-compra.ts`), sin estos textos.
    nombre: "los textos de la compra (`compra.ts`)",
    marca: "Le socle du journal",
    permitida: (ruta) => /^\/((en|pt|fr|de|it)\/)?(pricing|comprar)\/$/.test(ruta),
    donde: "solo en precios y en la compra",
  },
];

// Nombre del fichero de origen, que `next/font` conserva como prefijo del servido.
const FUENTES_PRECARGABLES = ["InstrumentSans-", "Newsreader-s"];
const FUENTES_DEL_SITIO = ["GeistMono-", "Newsreader_Italic-"];

const cache = new Map();
const leeChunk = (src) => {
  if (!cache.has(src)) {
    const rel = src.startsWith(PREFIJO) ? src.slice(PREFIJO.length) : src;
    const f = join(dir, rel);
    if (!existsSync(f)) cache.set(src, null);
    else {
      const crudo = readFileSync(f);
      const br = brotliCompressSync(crudo, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length;
      cache.set(src, { texto: crudo.toString("utf8"), bytes: statSync(f).size, br });
    }
  }
  return cache.get(src);
};

const ficheros = globSync(`${dir}/**/index.html`);
const fallos = new Map();
const pesos = [];
let sinChunk = 0;
let conNomodule = 0;
const precargasDeMas = new Map();
let paginasConPrecarga = 0;
for (const f of ficheros) {
  const ruta = "/" + f.replace(/\\/g, "/").slice(dir.length + 1).replace(/index\.html$/, "");
  const html = readFileSync(f, "utf8");
  const fuentes = [...html.matchAll(/<link[^>]*rel="preload"[^>]*>/g)]
    .map((m) => m[0])
    .filter((l) => /\sas="font"/.test(l))
    .map((l) => (l.match(/href="[^"]*\/([^/"]+)"/) || [])[1] || l);
  if (fuentes.length) paginasConPrecarga++;
  for (const fuente of fuentes) {
    if (FUENTES_PRECARGABLES.some((p) => fuente.startsWith(p))) continue;
    if (!precargasDeMas.has(fuente)) precargasDeMas.set(fuente, []);
    precargasDeMas.get(fuente).push(ruta);
  }
  const etiquetas = [...html.matchAll(/<script[^>]*\ssrc="([^"]+\.js)"[^>]*>/g)];
  const srcs = [...new Set(etiquetas.filter((m) => !/\snomodule(?:[\s=>])/i.test(m[0])).map((m) => m[1]))];
  if (etiquetas.length > srcs.length) conNomodule++;
  let bytes = 0;
  let br = 0;
  for (const src of srcs) {
    const c = leeChunk(src);
    if (!c) {
      sinChunk++;
      continue;
    }
    bytes += c.bytes;
    br += c.br;
    for (const m of MODULOS) {
      if (!m.permitida(ruta) && c.texto.includes(m.marca)) {
        if (!fallos.has(m)) fallos.set(m, new Set());
        fallos.get(m).add(ruta);
      }
    }
  }
  pesos.push({ ruta, bytes, br, n: srcs.length });
}

pesos.sort((a, b) => a.br - b.br);
const kb = (b) => `${(b / 1024).toFixed(1).replace(".", ",")} KB`;
const mediana = pesos[Math.floor(pesos.length / 2)];
console.log(`[equipaje] ${pesos.length} páginas · JavaScript al cargar, con brotli (sin comprimir):`);
console.log(`   la más ligera  ${kb(pesos[0].br)} (${kb(pesos[0].bytes)})  ${pesos[0].ruta}`);
console.log(`   la mediana     ${kb(mediana.br)} (${kb(mediana.bytes)})  ${mediana.ruta}`);
console.log(`   la más pesada  ${kb(pesos.at(-1).br)} (${kb(pesos.at(-1).bytes)})  ${pesos.at(-1).ruta}`);

let problemas = 0;
const pesadas = pesos.filter((p) => p.br > PRESUPUESTO_BR);
if (pesadas.length) {
  problemas += pesadas.length;
  console.log(`\n  ${pesadas.length} página(s) pasan de ${kb(PRESUPUESTO_BR)} de JavaScript comprimido:`);
  for (const p of pesadas.slice(-8).reverse()) console.log(`     ${kb(p.br)}  ${p.ruta}`);
}
if (!conNomodule) {
  console.log(`[equipaje] ninguna página trae un <script nomodule>: si Next dejó de emitirlo, bien; si no, el filtro ya no lo reconoce`);
}
for (const [m, rutas] of fallos) {
  problemas += rutas.size;
  const lista = [...rutas].sort();
  console.log(`\n  ${m.nombre} viaja a ${lista.length} página(s); debe ir ${m.donde}:`);
  for (const r of lista.slice(0, 8)) console.log(`     ${r}`);
  if (lista.length > 8) console.log(`     … y ${lista.length - 8} más`);
}
// Una guarda de ausencias aprueba sola si deja de leer: sin scripts resueltos no ha mirado nada, y sin la marca no reconocería el módulo.
const todos = globSync(`${dir}/_next/static/chunks/**/*.js`).map((f) => readFileSync(f, "utf8"));
for (const m of MODULOS) {
  if (!todos.some((t) => t.includes(m.marca))) {
    console.log(`[equipaje] ningún fichero del sitio contiene «${m.marca}»: la guarda ya no reconoce ${m.nombre}; busca otra marca`);
    process.exit(1);
  }
}
if (pesos.every((p) => p.bytes === 0)) {
  console.log(`[equipaje] no resolví ningún <script src> en ${dir}: la guarda no está leyendo los ficheros (¿prefijo ${PREFIJO || "vacío"}?)`);
  process.exit(1);
}
const medios = globSync(`${dir}/_next/static/media/*.woff2`).map((f) => f.replace(/\\/g, "/").split("/").at(-1));
for (const prefijo of [...FUENTES_PRECARGABLES, ...FUENTES_DEL_SITIO]) {
  if (!medios.some((m) => m.startsWith(prefijo))) {
    console.log(`[equipaje] ninguna tipografía de ${dir}/_next/static/media empieza por «${prefijo}»: la guarda de precargas ya no la reconoce`);
    process.exit(1);
  }
}
if (!paginasConPrecarga) {
  console.log(`[equipaje] ninguna página precarga tipografías: la guarda de precargas no está leyendo los <link>`);
  process.exit(1);
}
for (const [fuente, rutas] of precargasDeMas) {
  problemas += rutas.length;
  console.log(`\n  la tipografía ${fuente} se precarga en ${rutas.length} página(s); solo la sans y la serif de titulares:`);
  for (const r of rutas.slice(0, 4)) console.log(`     ${r}`);
  if (rutas.length > 4) console.log(`     … y ${rutas.length - 4} más`);
}
if (sinChunk) console.log(`[equipaje] aviso: ${sinChunk} referencias a scripts que no están en ${dir}`);
if (problemas) {
  console.log(`\n[equipaje] ${problemas} fallo(s): página que carga lo que no usa o pasa del tope`);
  process.exit(1);
}
console.log(`[equipaje] correcto — ni los avisos ni el diccionario viajan adonde no se usan, solo se precargan la sans y la serif y ninguna página pasa de ${kb(PRESUPUESTO_BR)}`);
