import type { MetadataRoute } from "next";
import { COLOR_BARRA } from "@/lib/color-barra";

export const dynamic = "force-static";

/**
 * Next no prefija con el basePath lo que devuelve esta función (sí los iconos
 * de archivo como `app/favicon.ico`), así que las rutas se construyen a mano
 * con el basePath de next.config.ts. Si no, publicado en un subdirectorio,
 * `start_url: "/"` apuntaría a la raíz del servidor y abriría otro sitio.
 */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CountPips",
    short_name: "CountPips",
    description:
      "El diario de trading profesional, nativo de Windows. Demo interactiva, métricas institucionales, disciplina y tus datos en tu equipo.",
    start_url: `${BASE}/`,
    display: "standalone",
    // El fondo del tema oscuro: la app instalada abre como el programa de escritorio.
    background_color: COLOR_BARRA.dark,
    theme_color: COLOR_BARRA.dark,
    lang: "es",
    icons: [
      {
        // El logotipo de la app de escritorio, de scripts/generate-brand.py.
        src: `${BASE}/logo.png`,
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
