# CountPips Web — guía de trabajo

Estado del repositorio y reglas para tocarlo. El despliegue está en
[DESPLIEGUE.md](DESPLIEGUE.md) y el índice de pruebas en [TEST_INFRA.md](TEST_INFRA.md).
El porqué de cada decisión pasada vive en el historial de git y en el comentario
del propio código, no aquí.

## Qué es

Sitio estático de marketing y demo interactiva del diario de trading nativo de
Windows (WinUI 3, en otro repositorio).

- **Base**: Next.js 16 (App Router, `output: "export"`), React 19, TypeScript estricto, Bun.
- **Estilos**: Tailwind CSS v4 y tokens en `src/app/globals.css` (`--surface-*`,
  `--accent-*`, `--pnl-*`, `--sig-*`). Animación sólo con CSS/WAAPI: sin librería de
  movimiento (`tests/sin-framer.test.ts`).
- **Idiomas**: español en `/`, inglés en `/en/`, con paridad 1:1 vigilada por
  `tests/e2e/d4_bilingual_parity.test.ts`. Portugués, francés, alemán e italiano solo
  en las rutas de `RUTAS_NUEVOS_IDIOMAS` (`src/lib/locale.ts`), vigiladas por
  `tests/idiomas-nuevos.test.ts`.
- **Demo**: datos de muestra deterministas (`mulberry32`), cuatro pestañas y el
  detalle de operación; estado en `src/lib/trading/demoStore.ts`
  (`useSyncExternalStore`).
- **Analítica**: ninguna, ni cookies ni aviso; la privacidad lo promete y
  `d9_d10_security_editorial.test.ts` (D9-T1-2) lo vigila.
- **Formularios**: contacto por Web3Forms; acceso anticipado por el Worker de
  `services/beta-api/` (D1, KV, Turnstile), el Apps Script de
  `docs/waitlist-apps-script.js` o, sin ninguno, por Web3Forms al correo
  (`DESPLIEGUE.md`).
- **Política de contenido**: una sola fuente, `src/lib/csp.ts`. `postbuild.mjs` la
  escribe en cada página como `<meta>` con la huella de sus scripts en línea (sin
  `'unsafe-inline'`; protege aunque el sitio se sirva sin cabeceras) y en
  `out/_headers` para Cloudflare. Un script en línea nuevo no necesita nada: su huella sale sola.
  Un tercero nuevo (script, conexión, frame) se añade en `csp.ts` o lo bloquea.

## Sistema de diseño

- **Color**: blanco y negro con neutro frío. El color se reserva para el dinero
  (verde, rojo, ámbar) y las sesiones. El botón primario es tinta plena.
- **Tintas por familia**: `--accent-ink`, `--pnl-ink` y `--sig-ink` giran con el
  tema; ningún componente escribe `#fff` o `#000` a mano sobre un fondo de color.
- **Tipografía**: Newsreader sólo en `h1`/`h2`; todo lo demás en Instrument Sans;
  cifras en sans con `.tnum`.
- **Superficies**: `.tj-paper` opaca, `.tj-hoja` con canto de 1 px. Radios 3/4/6/8 px.
  Caja de contenido `.tj-container` (1200 px).
- **Una idea por pantalla**: bajo un `PageHeader` las secciones reciben `enPagina` y
  no repiten titular; cada página cierra con una sola llamada a la acción.
- **Cifras que caben**: `.caja-cifra` + `.cifra-xl/-lg/-sm` (consultas de contenedor),
  nunca `clamp()` contra el ancho de la ventana.
- **Toque**: 44 px en puntero grueso (`.toque-comodo`); campos a 16 px en móvil.
- **Movimiento**: cuatro duraciones y dos curvas, como tokens en `globals.css`; nada
  escribe un tiempo ni una curva a mano (`tests/movimiento-sistema.test.ts`).
  - `--dur-pulsa` 100 ms (el control se hunde al pulsar), `--dur-estado` 150 ms
    (pasar por encima, foco, elegido; también es el defecto de `transition-*`),
    `--dur-abre` 220 ms (menús, ventanas, pliegues y la flecha que los acompaña),
    `--dur-entra` 320 ms (lo que entra o recorre la pantalla; es el tope).
  - `--ease-suave` para lo que llega y `--ease-acelera` para lo que se va; las
    salidas bajan un peldaño de duración (abre en `--dur-abre`, cierra en
    `--dur-estado`). `linear` solo en lo atado al scroll.
  - Cascadas en múltiplos de `--escalon` (40 ms), sin pasar de 8 pasos (320 ms).
  - Lo que se mueve, se mueve con transform u opacidad; un estado cambia de tono
    (color, fondo, filete, anillo, filtro). Animar la maqueta (ancho, alto,
    posición, filas de rejilla) solo con su porqué en `EXCEPCIONES_CSS` de la
    prueba: pliegues, trazos SVG, recortes, barras que siguen a un valor y la
    guía del gráfico de métricas (trasladada, su línea de 1 px salía borrosa).
  - Un movimiento por rama: si el contenedor se desplaza, lo de dentro solo funde.
    Un bloque cuyas piezas entran solas, o que guarda un gráfico que se dibuja,
    aparece sin subir (`data-tj-funde`, Aparecer.tsx); `movimiento.mjs` lo vigila,
    también como un navegador sin `animation-timeline`. Única excepción: la página
    de la demo (`.tj-demo-entra`) entra como la del programa y sus piezas dentro
    de ella, porque la demo imita al programa.
  - Nada compite con la cifra: las cifras salen ya en su valor (no cuentan), nada
    crece por encima de su tamaño y ningún fotograma intermedio se pasa para volver
    (rebote). Lo vigilan `tests/movimiento-sistema.test.ts` en la hoja y
    `movimiento.mjs` en el navegador.
  - Pasar por encima solo cambia el tono (fondo, filete, color, sombra): nada sube,
    crece, gira ni se corre. Pulsar sí hunde (`:active`, `--dur-pulsa`).
  - Desde JavaScript, `curva()` y `duracion()` de `src/lib/motion.ts` leen los mismos
    tokens; `usePresencia` espera `--dur-estado`, lo que dura toda salida.
- **Afirmaciones técnicas**: sólo lo comprobado en el código del programa. Las cifras y
  listas que cita la web viven en `PROGRAMA` (`src/lib/producto.ts`) y las conexiones en
  `src/lib/conexiones.ts`; `tests/programa.test.ts` las compara con el código del programa
  si `COUNTPIPS_REPO` apunta a una copia (sin ella, se salta).

## Pendiente de decidir por el dueño

- Las capturas del programa sólo existen en español.

## Puertas

Nada está terminado sin estas cuatro en verde. Cloudflare Pages publica cada commit de `main`
en `countpips.com` sin correr ninguna: las corre `comprobar.yml`, con la prueba de humo, en
cada PR y en cada push a `main`, sobre el sitio compilado como lo compila Cloudflare (raíz,
sin prefijo, `countpips.com`) y con las cabeceras de seguridad de `public/_headers` puestas
(`cabeceras.mjs`):

```bash
bun run typecheck
bun run lint
bun run test
bun run build
```

Si el cambio se ve, además las auditorías sobre el sitio compilado (`out/`). Cada
script explica en su cabecera qué mide. El CI corre en cada PR y antes de publicar las
cinco que no abren navegador (`metadatos`, `enlaces`, `cifras`, `rotulos`, `equipaje`),
las pruebas que leen `out/` (con `COMPROBAR_OUT=1`, que convierte su ausencia en fallo) y
`humo`, `toque`, `alto-contraste`, `teclado` y `cabeceras`; las demás se pasan en local.
Después vuelve a compilar con la venta de prueba (`tests/utils/venta-sandbox.ts`, valores
ficticios) y repite toda la batería con `COMPROBAR_OUT=1`, las cinco sin navegador,
`toque`, `teclado` y `cabeceras`. En local, la segunda pasada se abre con esas mismas
variables (`bun tests/utils/venta-sandbox.ts` las imprime).
`/comprar` solo existe con la venta abierta: compilando con el sandbox ficticio, `legible`,
`toque` y `teclado` la suman a sus rutas, y `humo` (a 320 px) y `cabeceras` ya recorren todo `out/`:

```bash
node scripts/humo.mjs --serve out          # contraste, entradas, menú, sin JavaScript; a 320 px, desborde, miga, pestañas que se deslizan con aviso y texto espaciado (WCAG 1.4.12), sin partir cifras entre dígitos, con las cifras de cada fila de casillas a la misma altura y, de 320 a 390 px, sin partir un rótulo de casilla a mitad de palabra, y sin cortar el texto de ejemplo de un campo; letra de la demo ≥ 11 px
node scripts/legible.mjs --serve out       # contraste de todo el texto sobre fondo plano
node scripts/tinta.mjs --serve out         # texto sobre fondos de color, en los dos temas
node scripts/arranque.mjs --serve out --cpu 4  # tiempo hasta titular legible
node scripts/metadatos.mjs out             # título y H1 (con su búsqueda), descripción, canónico, hreflang, lang, ld+json
node scripts/enlaces.mjs out               # enlaces rotos, que cambian de idioma o que faltan (madre → hija, herramienta → glosario)
node scripts/cifras.mjs out                # convenciones de idioma y restos de plantilla
node scripts/rotulos.mjs out               # lo que oye un lector de pantalla (y ningún título que repita el h1); el nombre de cada botón o enlace contiene su texto visible (WCAG 2.5.3; lo que solo se pinta en el navegador, la demo, lo vigila tests/etiqueta-en-nombre.test.ts)
node scripts/equipaje.mjs out              # JS que cada página carga sin pedirlo y su tope comprimido; solo se precargan la sans y la serif
node scripts/copiado.mjs --serve out       # texto de los botones «Copiar»
node scripts/medida.mjs --serve out        # caracteres por línea
node scripts/papel.mjs --serve out         # impresión completa
node scripts/pesos.mjs --serve out         # grosores de la serif
node scripts/rejillas.mjs --serve out      # alineación de fichas, columnas y cifras; matriz sin ficha, al filo
node scripts/escala.mjs --serve out        # escala tipográfica e interlineado
node scripts/movimiento.mjs --serve out    # «reducir movimiento» respetado; nada se desplaza dentro de algo que se desplaza
node scripts/orden.mjs --serve out         # primera pantalla en orden de lectura; cambio de página sin solape
node scripts/proporcion.mjs --serve out    # textos de gráficos SVG sin estirar (también dentro de la demo)
node scripts/tema.mjs --serve out          # elección de tema, sin fogonazo blanco y barra del móvil del color del fondo
node scripts/alto-contraste.mjs --serve out  # alto contraste de Windows: foco, lo elegido y los interruptores
node scripts/anuncios.mjs --serve out      # resultados anunciados a lectores de pantalla
node scripts/deslizadores.mjs --serve out  # relleno, marcas y alturas de los deslizadores; `--navegador firefox|webkit` mide ese motor
node scripts/viudas.mjs --serve out        # titulares sin palabra sola al final
node scripts/teclado.mjs --serve out       # todo el sitio sin ratón; los atajos de una tecla se apagan
node scripts/toque.mjs --serve out         # zona que recoge el dedo, medida en móvil táctil: 44 px de alto; campos de texto a 16 px (si no, iOS amplía)
node scripts/cabeceras.mjs --serve out     # nada bloqueado por la CSP de `_headers` ni la de cada página, en los dos temas y con la demo; con la venta abierta, el camino portada → precios (navegación de cliente) → «Comprar» (documento nuevo); con clave de Turnstile, falla si el widget no carga en /beta (necesita red); `--navegador firefox|webkit` repite con ese motor
node scripts/motores.mjs --serve out       # Chromium, Firefox y WebKit a 375 y 1440 px, en los dos temas, rutas principales y las cuatro pestañas de la demo: sin errores, tema y fuentes cargadas, titular visible y ningún texto cortado a lo ancho (necesita `bunx playwright install firefox webkit`)
node scripts/corrobora-menus.mjs --base <url>  # menús; contra `npx serve out` (sin -s)
node scripts/barrido-rueda.mjs --base <url>    # ningún recuadro atrapa la rueda del ratón; mismo servidor
```

Trampas de medida conocidas: `npx serve -s` devuelve la portada en todas las rutas;
Chromium sin ventana va a ~60 Hz y no ve tirones a más frecuencia.

## Contratos de interfaz

- `src/lib/theme.tsx`: leer o guardar tema y paleta nunca lanza, aunque
  `localStorage` dé `SecurityError`.
- `src/components/tj/OverlayHost.tsx`: Ctrl/⌘+G abre el glosario. La web no tiene
  paleta de comandos; sólo la demo (`DemoCommandPalette`).
- `src/lib/atajos.ts`: los atajos de una sola tecla (`?`, `T`, `L`, `g` + letra) se
  apagan desde su ayuda (WCAG 2.1.4); entonces la abre el botón del pie. Las teclas
  de la demo solo actúan con el foco dentro de ella.
- `src/lib/trading/proyeccion.ts`: el `cagr` de `proyectaCapital` nunca es `NaN`; si el
  balance desborda es `Infinity` y marca `fueraDeEscala` (`tests/proyeccion-capital.test.ts`).
- `src/lib/trading/data.ts`: todas las métricas dan números finitos y deterministas
  con n=0, n=1, 100 % aciertos, 100 % pérdidas y desviación 0.

## Mapa de código

- `src/app/`: rutas (español en la raíz, inglés bajo `/en/`).
- `src/components/ui/`: primitivas sobre Radix (accordion, dialog, input, toast).
- `src/components/tj/`: maqueta, navegación, capas, capturas reales.
- `src/components/marketing/` y `herramientas/`: secciones de producto y calculadoras.
- `src/components/demo/`: la demo interactiva.
- `src/components/venta/`: la página de compra (checkout *inline* de Paddle, con su
  cabecera y pie mínimos; lógica en `src/lib/compra.ts` y `paddle-checkout.ts`) y
  las compras de `/gracias`.
- `src/components/glosario/`, `legal/`, `beta/`, `guia/`: sus páginas (la guía «Cómo llevar
  un diario de trading» sale de `src/lib/guia.ts`).
- `src/hooks/`: hooks compartidos (`use-viaje` anima la demo sin librería).
- `src/lib/`: idioma, tema, glosario, FAQ, formularios, sitio.
- `src/lib/trading/`: motor cuantitativo y datos de la demo.
- `scripts/`: auditorías, `postbuild.mjs`, marca (`generate-brand.py`) y capturas
  (`capturas.py`, originales en `assets/capturas-originales/`).
- `services/beta-api/`: Worker de acceso anticipado ([README](services/beta-api/README.md)).
- `tests/`: contratos del sitio; `tests/e2e/`: dimensiones de calidad.
