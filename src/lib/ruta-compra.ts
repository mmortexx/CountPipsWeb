import { asset } from "./asset";
import { sinPrefijo, type Lang } from "./locale";

/* Aparte de `compra.ts` y sus textos: la barra, el pie y los atajos de todas
   las páginas, y «Tus compras», solo necesitan las rutas, no lo que dice la
   compra (`scripts/equipaje.mjs` lo vigila). */
export const RUTA_COMPRA = "/comprar";

/** ¿Es la página de compra, en cualquier idioma y con o sin barra final? */
export function esRutaDeCompra(pathname: string): boolean {
  return sinPrefijo(pathname).replace(/\/+$/, "") === RUTA_COMPRA;
}

/** «Tus compras»: solo existe en español e inglés. */
export const rutaDeGracias = (lang: Lang) => asset(lang === "es" ? "/gracias/" : "/en/gracias/");
