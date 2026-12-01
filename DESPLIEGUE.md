# Cómo se publica esta web

La web está en **`https://countpips.com`**, servida por **Cloudflare Pages**
(proyecto `countpips`, enlazado a este repositorio). Cada commit de `main` se
compila y se publica solo; cada PR recibe además una copia de prueba en
`*.countpips.pages.dev`, que `public/_headers` deja fuera del buscador
(`X-Robots-Tag: noindex`).

Cloudflare **no corre ninguna comprobación**: solo compila. Las barreras están
en `.github/workflows/comprobar.yml`, que compila el sitio igual que Cloudflare
(en la raíz y con `NEXT_PUBLIC_SITE_URL=https://countpips.com`) en cada PR y en
cada push a `main`. Por eso todo entra a `main` por PR y con esa comprobación en
verde, y GitHub lo obliga: `main` está protegida (*Settings → Branches*) y exige
el trabajo «Puertas y humo» firmado por GitHub Actions, también a los
administradores, sin forzar ni borrar la rama. Un push directo a `main` lo
rechaza GitHub. Si se renombra ese trabajo en `comprobar.yml`, hay que cambiar
también el nombre exigido en la protección, o ningún PR podrá entrar.

## La copia antigua de GitHub Pages

Hasta diciembre de 2026 el sitio también se publicaba en
`https://mmortexx.github.io/CountPipsWeb`. Ya no: esa dirección sirve
`redireccion-github-pages/index.html` (como portada y como `404.html`, así que
vale para cualquier ruta), que lleva cada dirección vieja a la misma página del
dominio, con su consulta y su ancla, y lleva `noindex` para que el buscador la
retire. GitHub Pages no sabe hacer redirecciones de servidor: es una redirección
en la página, con `refresh` para quien no tenga JavaScript.

`deploy.yml` solo publica esa página, y solo cuando cambia ella o el propio
flujo. No compila el sitio. Si algún día se quiere apagar del todo:
*Settings → Pages → Source: None* y borrar `deploy.yml` y la carpeta. Los
enlaces viejos darían entonces el 404 de GitHub.

El soporte de `NEXT_PUBLIC_BASE_PATH` (servir el sitio desde un subdirectorio)
sigue en el código y en sus pruebas; ningún flujo lo declara. **No** la definas
en Cloudflare: compilaría esperando un subdirectorio que no existe y todos los
enlaces y recursos darían 404.

---

## Configuración de Cloudflare Pages

Ya está hecha. Para rehacerla: panel de Cloudflare → **Workers & Pages** →
*Create* → *Pages* → conectar con el repositorio de GitHub, con esta compilación:

| Campo | Valor |
|---|---|
| Framework preset | *None* |
| Build command | `bun install --frozen-lockfile && bun run build` |
| Build output directory | `out` |
| Root directory | *(vacío)* |
| Production branch | `main` |

La instalación va en el propio comando, con `SKIP_DEPENDENCY_INSTALL=1`, porque
la de Cloudflare por su cuenta no garantiza usar Bun ni respetar `bun.lock`, y
su Bun por defecto (1.2) no es el del proyecto: `BUN_VERSION` lo fija al mismo
que `package.json` y `comprobar.yml`.

Variables, en *Settings → Variables and secrets* (producción):

- `BUN_VERSION` = `1.3.14` y `SKIP_DEPENDENCY_INSTALL` = `1` (ver arriba).
- `NEXT_PUBLIC_SITE_URL` = `https://countpips.com`. Es también el valor por
  defecto de `src/lib/site.ts`, así que sin ella sale lo mismo.
- `NEXT_PUBLIC_WEB3FORMS_KEY`: destino de los formularios. La clave es de la
  cuenta de Web3Forms del titular y los mensajes llegan a su correo.
- `NEXT_PUBLIC_WAITLIST_URL` y `NEXT_PUBLIC_BETA_API_URL`: destinos
  opcionales del formulario de `/beta` (ver abajo).
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`: site key pública de Turnstile. Sin
  ella no se renderiza el widget anti-bot en `/beta`.

Una variable nueva entra en la siguiente publicación: tras cambiarla, hay que
volver a publicar (*Deployments → Retry* en la última, o un commit nuevo).
Si faltan, el sitio se publica igual pero los formularios avisan del fallo en
vez de fingir que han enviado.

## A dónde van las solicitudes de acceso anticipado

El formulario de `/beta` envía cada solicitud a **un** destino. Sin configurar
nada más, es **Web3Forms con la misma clave que el formulario de contacto**: la
solicitud llega al correo del titular como un mensaje con un dato por línea. Dos
variables opcionales la desvían a un sitio con más control:

| Variable | Qué es |
|---|---|
| `NEXT_PUBLIC_WAITLIST_URL` | El Apps Script que guarda las solicitudes en una hoja de Google (`docs/waitlist-apps-script.js`; la dirección acaba en `/exec`) |
| `NEXT_PUBLIC_BETA_API_URL` | El Worker `services/beta-api` (`POST /v1/applications`), con base de datos y panel propio |

- Con **ninguna**, va al correo por Web3Forms. Es lo que hay publicado ahora.
  Sin deduplicación ni Turnstile (el filtro antibot es el campo trampa), y el
  plan gratuito de Web3Forms admite 250 envíos al mes entre los dos formularios;
  pasado el límite, el formulario avisa del fallo en vez de fingir el envío.
- Con **la hoja** (`WAITLIST_URL`), va a la hoja y ya no al correo.
- Con **el Worker** (`BETA_API_URL`), va al Worker, aunque esté la hoja: no es
  una copia de seguridad que salte si el Worker falla.
- Sin ninguna de las dos y sin la clave de Web3Forms, el formulario dice que no
  ha podido enviar; no finge que ha guardado nada.

Una variable vacía o en blanco cuenta como si no existiera
(`tests/destino-beta.test.ts`). Las dos direcciones son públicas por diseño:
viajan en el JavaScript de la página y solo permiten añadir solicitudes, no
leerlas.

## El dominio

`countpips.com` está registrado en Cloudflare Registrar (renovación automática)
y apunta al proyecto: en *Custom domains* están `countpips.com` y
`www.countpips.com`, cada uno con su registro `CNAME` a `countpips.pages.dev`
con el proxy de Cloudflare. El certificado HTTPS lo emite Cloudflare solo. El
canónico es siempre el de sin `www`: una regla de la zona (*Rules → Redirect
Rules*, «www.countpips.com -> countpips.com») responde a cualquier dirección
de `www` con un 301 a la misma ruta y consulta sin `www`.

## Buscadores

Hecho:

1. Google Search Console: propiedad de dominio `countpips.com`, verificada con
   un registro `TXT` (`google-site-verification=…`) en el DNS de Cloudflare.
   **No hay que borrar ese registro**: sin él se pierde la verificación.
2. Enviado `https://countpips.com/sitemap.xml`.

Pendiente:

3. Bing Webmaster Tools, que puede importar la propiedad de Search Console.
4. Pedir la indexación de la portada en cada idioma y, pasados unos días, mirar
   en el informe de páginas cuáles quedan fuera y por qué.
5. Conseguir enlaces desde otras webs: el perfil del repositorio, directorios de
   herramientas de trading y foros donde la calculadora o el glosario respondan
   una pregunta de verdad. Ninguno comprado.

El `noindex` de `*.pages.dev` en `public/_headers` **se queda**: solo cubre
las copias de Cloudflare, nunca el dominio.

## Cabeceras

`public/_headers` lleva las cabeceras de seguridad y de caché. Lo lee
Cloudflare.

La política de contenido (CSP) sale de `src/lib/csp.ts` y llega por dos vías:

- **En cada página**, como `<meta http-equiv>`, con la huella de cada script
  en línea de esa página y sin `'unsafe-inline'`. Protege aunque el sitio se
  sirva sin cabeceras, y en el dominio se suma a la de la cabecera.
- **En `out/_headers`**, que `postbuild.mjs` rellena. Añade `frame-ancestors`
  (que una `<meta>` no puede aplicar) y el resto de cabeceras: `X-Frame-Options`,
  `X-Content-Type-Options`, `Permissions-Policy`, COOP/CORP y HSTS.

Las dos solo abren los terceros que la compilación usa: Web3Forms siempre, y
Turnstile, la hoja o el Worker si su variable está definida. Una dirección de
destino que no sea `https` rompe la compilación. `comprobar.yml` recorre el
sitio con las dos políticas puestas (`scripts/cabeceras.mjs`): un servicio
externo nuevo que falte se ve ahí y no en público.

## Comprobar un cambio antes de publicarlo

```bash
bun run build      # compila para la raíz, igual que Cloudflare
npx serve out      # y se abre en http://localhost:3000
```
