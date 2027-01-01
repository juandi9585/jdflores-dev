# HANDOFF — Portfolio Juan Diego Flores (`jdflores-dev`)

> Estado del proyecto al **2026-09-08**. Documento de continuidad: qué se
> construyó, cómo, y qué queda pendiente con el procedimiento exacto para retomar.
>
> **Decisión cerrada (2026-09-08):** `spinimage` y `sticker-peel` quedan descartados por falta
> de assets (trabajo bajo confidencialidad del cliente) → ver **§5.3**.
> **Cambio mayor (2026-09-08):** pasada de diseño `/impeccable` que eliminó el patrón
> eyebrow → título → lead de las 7 secciones → ver **§11**.
> **Cambio mayor (2026-09-11):** el texto sale del código a `src/content/*.json`, se edita en
> `/admin` y cada push a `main` publica solo → ver **§19**.

---

## 1. Snapshot

| Área | Estado |
|------|--------|
| Scaffold Vite + React + TS | ✅ Completo |
| Sistema de diseño (tokens, tipografía, base) | ✅ Completo |
| Bilingüe EN/ES (toggle, persistencia) | ✅ Completo |
| 8 secciones con contenido real del CV | ✅ Completo |
| Originkit `particlesphere` (hero) | ✅ Integrado |
| Originkit `reactive-lines` (About), `kineticgrid` (Trajectory) | ✅ Integrados (interino ahora = fallback reduced-motion) |
| Originkit `sticker-peel` (Stack), `spinimage` (AI-First) | ❌ Descartados — sin assets disponibles (§5.3) |
| Motion (GSAP hero + reveals + CSS) | ✅ Completo |
| Responsive + accesibilidad + reduced-motion | ✅ Completo |
| Build de producción | ✅ Verde |
| Config Vercel | ✅ Lista |
| Deploy | ✅ **En vivo** — GitHub Pages, rama `gh-pages` |
| URL de LinkedIn real | ✅ Completo |
| Edición del contenido sin código | ✅ Editor en `/admin` (Sveltia CMS) — §19 |
| Despliegue automático | ✅ GitHub Actions en cada push a `main` — §19 |

**Preview local:** `npm run dev` → http://localhost:5173

---

## 2. Stack y dependencias

- **Runtime:** Node 24, npm 11.
- **Framework:** Vite 6 + React 18.3 + TypeScript 5.7 (modo `strict`).
- **Dependencias de producción:**
  - `react` / `react-dom` `^18.3.1`
  - `gsap` `^3.12.5` — animación de entrada del hero (y disponible para más).
  - `three` `0.174.0` — usado por el `particlesphere` de Originkit.
  - `framer-motion` `^11.15` — **instalado pero aún sin usar**; lo requiere `sticker-peel` cuando se integre.
  - `simple-icons` — marcas monocromas de las herramientas (logos del Stack y la órbita).
- **Dev:** `@vitejs/plugin-react`, `typescript`, `@types/*`, `playwright` (solo para screenshots de QA).
- **Fuentes:** autoalojadas en `public/fonts/` (ver §16): Michroma + Saira en oscuro, Neuropol + Source Sans 3 en claro. Ya no hay Google Fonts en runtime.

---

## 3. Sistema de diseño — "Deployed Systems Console"

Definido en `src/styles/tokens.css`.

**Paleta**
```
--ink    #0A0C10   base            --bone   #ECEEF3   texto principal
--ink-2  #111520   paneles         --muted  #8B93A4   texto secundario
--line   #222836   hairlines       --amber  #FFB84D   ÚNICO acento (CTAs, métrica, activo)
                                    --cyan   #57E0D8   señal — solo en canvas generativo
```

**Tipografía**
- Display: Michroma (oscuro) / Neuropol (claro). Un solo peso cada una: la jerarquía va por fuente y tamaño.
- Body: Saira (oscuro) / Source Sans 3 (claro).
- Labels y cifras: la misma familia del body, sin monoespaciada (ver §16).
- Escala fluida `--step--2 … --step-7` con `clamp()`.

**Firma:** el sitio se lee como el panel de lectura de los sistemas desplegados; los
componentes generativos de Originkit son los momentos protagonistas, todo lo demás es
editorial y disciplinado.

---

## 4. Qué está implementado (detalle)

### 4.1 Configuración
- `package.json`, `vite.config.ts`, `tsconfig.json` (+ `tsconfig.app.json`, `tsconfig.node.json`), `index.html` (con meta OG, theme-color, preconnect a fuentes), `.gitignore`.

### 4.2 Internacionalización (`src/i18n/`)
- `content.ts`: todo el texto en **EN y ES**, transcrito de ambos CVs. Tipado con `Content`.
  Incluye `LINKS` (email, teléfono, LinkedIn, rutas de CV).
- `I18nProvider.tsx`: contexto React, hook `useI18n()`, persiste en `localStorage`,
  default EN (respeta navegador en español), fija `document.documentElement.lang`.
- El hero se compone de "segmentos" (`Segment[]`) para resaltar en ámbar las frases clave.

### 4.3 Secciones (`src/components/sections/`)
| Sección | id | Contenido | Visual |
|---------|-----|-----------|--------|
| **Hero** | `#top` | Nombre, rol, tesis (−90%), CTAs, disponibilidad | `particlesphere` (integrado) + entrada GSAP |
| **About** | `#about` | Bio + ángulo freelance/IA | Originkit `reactive-lines` (líneas cyan, lazy) |
| **Impact** | `#impact` | 4 tiles: −90% costos, −90% horas, End-to-end, Core | Contadores animados (`Counter`) |
| **Trajectory** | `#trajectory` | Timeline de **6 roles** con badge "NOW" | Originkit `kineticgrid` (dot-grid reactivo, lazy) |
| **Stack** | `#stack` | Marquee de 12 logos + 6 grupos de chips | Marquee CSS — interino, **decisión pendiente §5.3** |
| **AI-First** | `#ai-first` | Diferenciador freelance + specs | Órbita CSS con Claude Code al centro — interino, **decisión pendiente §5.3** |
| **Credentials** | `#credentials` | Formación, certs, idiomas, "beyond" (karate, violín) | Grid editorial |
| **Contact** | `#contact` | CTA + email/teléfono/LinkedIn/ubicación | — |
| **Nav / Footer** | — | Nav fija con burger móvil, toggle EN/ES, CTA CV | — |

### 4.4 Motion
- **Hero:** timeline GSAP `useLayoutEffect` (stagger de entrada), se salta con reduced-motion.
- **Reveals de scroll:** `useReveal` (IntersectionObserver) con stagger de hijos — `src/hooks/useReveal.ts` + `src/styles/motion.css`.
- **CSS:** marquee de logos, órbita rotatoria, pulso de disponibilidad, línea de scroll.
- **Contadores:** `src/components/ui/Counter.tsx` cuenta al entrar en viewport.

### 4.5 Accesibilidad y performance
- Skip-link, `:focus-visible` visible, `prefers-reduced-motion` respetado en todo.
- `scroll-margin-top` en secciones para que las anclas no queden bajo el nav.
- La esfera WebGL va **code-split** (chunk lazy) y **solo se monta cuando es visible** y si no hay reduced-motion (`LazyViz`).
- Iconos SVG inline (sin requests), fuentes con `display=swap` + preconnect.

### 4.6 Assets
- `public/favicon.svg` (esfera ámbar).
- `public/Juan-Diego-Flores-CV-EN.pdf` y `-ES.pdf` (tus CVs; los botones descargan según idioma).

### 4.7 Deploy
- `vercel.json` (`framework: vite`, `outputDirectory: dist`, cache headers de assets).
- `npm run build` verde. Tamaños: CSS 23 KB (5.4 gzip), JS principal 266 KB (93 gzip),
  chunk `ParticleSphere` (three.js) 480 KB (122 gzip, lazy).

---

## 5. Integración Originkit — detalle

### 5.1 Hecho: `particlesphere`
- Traído con `get_component({ name, stack:'vite', styling:'css', typescript:true })`.
- Guardado en `src/components/originkit/ParticleSphere.tsx`.
- Montado en el hero vía `LazyViz` + `React.lazy`, con props:
  `particlesCount=8000, particleScale=3.4, speed=13, sphereColor="#57E0D8", cursorOn`, etc.

### 5.2 Hecho (2026-07-16): `reactive-lines` + `kineticgrid`
- Los 4 componentes crudos se **re-fetchearon del MCP y quedaron en `_originkit-raw/`** (gitignoreado) — los swaps ya **no dependen del límite diario**.
- `reactive-lines` → `src/components/originkit/ReactiveLines.tsx`, montado en **About** vía `LazyViz` + `React.lazy`. Canvas 2D (sin deps). Escucha el mouse en `document`, así que funciona con el fondo en `pointer-events:none`. Props: `backgroundColor="#0A0C10"`, `lineColor="rgba(87,224,216,0.6)"`, `minLines=6`, `maxLines=30`, `fade`.
- `kineticgrid` → `src/components/originkit/KineticGrid.tsx`, montado en **Trajectory**. Canvas 2D (sin deps). **Requirió**: shim de `useIsStaticRenderer` (hook solo-Framer → `() => false`) y `style={{ pointerEvents:'auto' }}` (escucha en su host, no en `document`). Props: `background="transparent"`, `dotColor="#ECEEF3"`, `lineColor/trailColor="#57E0D8"`, `spacing=48`, `radius=220`.
- **El interino CSS ahora es el `reducedFallback`**: `.lineflow` / `.dotgrid` se muestran bajo `prefers-reduced-motion`; el canvas vivo, en el resto.
- Verificado con `_verify-viz.mjs` (helper local: motion ON + barrido de mouse simulado; `_shot.mjs` no sirve para canvas vivo porque usa `reducedMotion`). Build verde; chunks lazy: KineticGrid 3.5 KB, ReactiveLines 4.7 KB.

### 5.3 ✅ DECISIÓN CERRADA (2026-09-08) — `spinimage` + `sticker-peel` descartados

Juan confirmó que **solo tiene GitHub** como material publicable: la mayor parte de lo que el
sitio describe pertenece a **procesos confidenciales** de los bancos y empresas donde trabajó,
así que no hay capturas de proyectos ni se puede exponer trabajo real.

- **`spinimage`** (AI-First) necesitaba 4–8 imágenes reales. **Descartado.** La sección ahora usa
  la órbita CSS como *fondo a sangre* detrás del texto (ver §11), no como columna lateral.
- **`sticker-peel`** (Stack) necesitaba una foto. **Descartado**, tal como recomendaba esta misma
  guía si no había foto que justificara el peso de WebGL. El Stack ya no tiene marquee ni chips:
  es una ficha técnica (§11).
- **Consecuencia:** `framer-motion` queda como **dependencia sin usar** y se puede desinstalar.
- El crudo de los 4 sigue en `_originkit-raw/` por si algún día aparecen los assets.

### 5.4 Procedimiento de swap (integrar desde `_originkit-raw/`)
El crudo de los 4 ya está staged, así que **no hace falta el MCP**. Para cada pendiente:
1. Copiar el `.tsx` crudo a `src/components/originkit/<Nombre>.tsx` y anteponer el header de vendorizado: `// @ts-nocheck` + `/* eslint-disable */` + comentario "Generated". (`sticker-peel` sale del `.raw.json`: extraer el bloque ```` ```tsx ```` primero.)
2. Normalizar (a mano o con `_extract.mjs`): reescribir imports CDN → npm (`three`, `three/examples/jsm/*`, `framer-motion`); quitar imports de `framer`/`unframer`; añadir shims de runtime que use (p. ej. `RenderTarget`, `useIsStaticRenderer`).
3. Instalar deps que declare (p. ej. `sticker-peel` → `framer-motion`, ya instalado).
4. Sustituir el interino: `React.lazy` + `LazyViz`, con el CSS interino como `reducedFallback`. Si el componente escucha el mouse en su host (no en `document`), pasar `style={{ pointerEvents:'auto' }}`.
5. `npx tsc -b` (o `npm run build`) y verificar el **canvas vivo** con `node _verify-viz.mjs` (motion ON + mouse simulado). `_shot.mjs` solo sirve para layout/fallback (usa `reducedMotion`).

> Ver la memoria `originkit-mcp-quirks` para los gotchas completos.

---

## 6. Pendiente / TODO (priorizado)

0. ~~Overflow del título en Stack~~ **✅ RESUELTO (2026-09-11), ver §16.** La pista pasó a
   `minmax(min-content, 24%)` y el título a `--step-2`; `.cred` recibió el mismo piso porque
   "reconocimientos." también desbordaba con las fuentes nuevas. Medido en ambos temas, EN y ES,
   de 360 a 1440 px: 0 desbordes. Lección que queda: un `getBoundingClientRect()` de la caja no
   detecta esto; hay que medir el `Range` del texto contra la caja.

1. ~~💧 Un ornamento equivalente a las burbujas para el tema oscuro~~ **✅ PUBLICADO (2026-09-11), ver §17.** Petición de Juan
   el 2026-09-08: le gustan las burbujas del mundo claro y quiere "un efecto similar" en el
   oscuro. Hoy el tema oscuro no tiene capa de ornamento: `.bubbles` solo se renderiza en claro
   (`Bubbles.tsx` devuelve `null` fuera de él) y el mundo oscuro es deliberadamente plano, sin
   sombras, solo hairlines.
   **Restricciones que ya están en DESIGN.md y que el ornamento tiene que respetar:**
   *The Signal Reservation Rule* — el cian está reservado a lo generativo, así que un ornamento
   en cian es coherente; *The One Accent Rule* — hacerlo ámbar rompería el sistema, porque el
   ámbar se gasta una vez por sección; y *The Hairline Structure Rule* — el mundo oscuro no
   proyecta sombras, así que el ornamento no puede traer resplandores de offset cero (además el
   detector los marca).
   No es un simple recolor de `.bubble`: una burbuja se lee como agua y el mundo oscuro no tiene
   agua. Vale la pena decidir primero **qué es** en ese mundo (motas de señal a la deriva,
   partículas de datos, brasas frías) antes de escribir CSS.
   La infraestructura ya sirve: la capa es fija, `aria-hidden`, sin `pointer-events` y respeta
   `prefers-reduced-motion`; se reusa cambiando el guard de tema en `Bubbles.tsx`.


1. **Prueba verificable (lo más importante).** El sitio sigue sin mostrar nada que un cliente
   pueda abrir. GitHub ya está enlazado (nav footer + ledger de contacto). Falta **un caso de
   estudio compatible con confidencialidad**: problema / qué construí / qué eliminó / stack,
   sin visuales del cliente ni nombres protegidos.
2. ~~Conflicto de fechas~~ **✅ RESUELTO (2026-09-08).** `trajectory.lead` decía *"Cinco años
   construyendo"* / *"Five years of building"*, pero los roles fechados arrancan en **04/2023**
   (3 años y 5 meses a hoy). Cambiado a **"Más de tres años" / "Over three years"**, que ya no
   se contradice con el `2023` que el timeline deriva de los datos. Si algún día se cuentan los
   años de estudios (2020–2024), habría que ajustar también el extremo del raíl.
3. **El claim "90%+" sigue sin denominador.** Aparece en Hero, About, Impact ×2 y Trajectory ×2,
   sin línea base ni marco temporal. Una sola frase con dos números reales haría más trabajo.
4. ~~Deploy~~ **✅ HECHO (2026-09-08)** — ver §12.
5. **Desinstalar `framer-motion`** (ya no se usa; ver §5.3).
6. **Opcional:** GSAP ScrollTrigger para parallax / pin del timeline.

## 7. Notas técnicas y gotchas (aprendidos)

- **Reset global `canvas { max-width: 100% }` rompe WebGL**: el canvas se auto-agranda y debe desbordar; limitar el ancho (pero no el alto) lo deforma en elipse. Por eso `canvas` está **excluido** del reset en `base.css`.
- **Los canvases WebGL salen en negro en screenshots headless de Playwright** ("GPU stall due to ReadPixels"). Los navegadores reales los ven bien. Para QA: capturar con `reducedMotion: 'reduce'` (la esfera no se monta) o forzar `--use-angle=swiftshader`.
- **Componentes Originkit vienen "para Framer"**: aun en variante `vite` traen `three` por CDN, `RenderTarget` de `framer` (undefined en runtime) y código con `any` que rompe `strict`. El `_extract.mjs` lo normaliza.
- **`framer-motion` instalado pero sin importar** todavía → tree-shaking lo deja fuera del bundle hasta que se integre `sticker-peel`.

---

## 8. Mapa de archivos

```
jdflores-dev/
├─ index.html                 # entry + fuentes + meta
├─ vite.config.ts, tsconfig*  # config
├─ vercel.json                # deploy
├─ README.md, HANDOFF.md
├─ .github/workflows/deploy.yml   # valida, compila y publica en cada push a main
├─ scripts/           check-content.mjs (valida el contenido), make-og.mjs
├─ public/
│  ├─ favicon.svg
│  ├─ admin/          index.html + config.yml   # el editor (Sveltia CMS)
│  └─ Juan-Diego-Flores-CV-EN.pdf / -ES.pdf
├─ src/
│  ├─ main.tsx, App.tsx
│  ├─ content/        content.en.json, content.es.json, links.json   # el texto del sitio
│  ├─ i18n/           content.ts (tipos + import del JSON), I18nProvider.tsx
│  ├─ data/           tools.ts (simple-icons)
│  ├─ hooks/          useReveal.ts, useReducedMotion.ts
│  ├─ styles/         index.css → tokens / base / motion / sections
│  └─ components/
│     ├─ Nav.tsx, LangToggle.tsx, Footer.tsx
│     ├─ ui/          Counter.tsx, BrandIcon.tsx
│     ├─ originkit/   ParticleSphere, ReactiveLines, KineticGrid (vendored), LazyViz.tsx
│     └─ sections/    Hero, About, Impact, Trajectory, Stack, AIFirst, Credentials, Contact
├─ _originkit-raw/            # crudo Originkit staged (gitignoreado) — los 4 componentes
└─ _extract.mjs, _shot.mjs, _verify-viz.mjs   # helpers locales (gitignoreados)
```

---

## 9. Comandos

```bash
npm install
npm run dev            # dev server (HMR)
npm run check:content  # valida src/content/*.json; `npm run build` lo corre primero
npm run build          # check:content && tsc -b && vite build → /dist
npm run preview        # sirve /dist
npm run lint           # type-check
node _shot.mjs    # screenshots de QA — layout/fallback (reducedMotion)
URL=http://localhost:5183 node _verify-viz.mjs   # verifica canvas VIVO (motion ON + mouse simulado)
```
> Nota: vite preview/dev bindea a `localhost` (IPv6), no a `127.0.0.1` — apunta los scripts a `localhost`.

**Publicar ya no es manual:** cada push a `main` dispara `.github/workflows/deploy.yml`, que
valida, compila y sobrescribe `gh-pages`. El despliegue a mano (build + force-push de `dist`)
sigue funcionando si hace falta.

**Editar el contenido sin cuenta ni token:** `npm run dev` y abrir
`http://localhost:5173/admin/index.html` en Chrome o Edge → «Trabajar con un repositorio local» →
elegir la carpeta del repo. Escribe directo en `src/content/*.json`, sin commits. En el sitio
publicado el editor está en `/admin/` y entra con un token fine-grained (Contents: read/write).

---

## 10. Origen del contenido

- Todo el texto proviene de tus dos CVs (EN y ES), incluidos los datos de contacto:
  `juandi9585@gmail.com`, `+58 414 925 7525`, Caracas.
- Se añadió, según pediste, el ángulo de **freelance con herramientas de IA modernas (principalmente Claude Code)** en Hero, About y la sección AI-First.
- El toggle EN/ES cambia también el PDF de CV que se descarga.
- **Desde el 2026-09-11 el texto ya no vive en el código**: está en `src/content/content.en.json`,
  `content.es.json` y `links.json`, y se edita en `/admin` (§19). `src/i18n/content.ts` solo
  declara los tipos.

---

## 11. Pasada de diseño `/impeccable` (2026-09-08)

Encargo de Juan: que el portafolio **no tenga vibra "vibecodeada"**, con prohibición dura del
patrón *tag pequeño → título enorme → texto pequeño → otro tag*.

### 11.1 Diagnóstico
Crítica `/impeccable critique` con dos evaluaciones aisladas (revisión de diseño + detector).
Resultado **21/36** en heurísticas de Nielsen. Snapshot en
`.impeccable/critique/2026-09-08T18-55-16Z__src-app-tsx.md`.

El patrón estaba **7 veces**, sostenido por una primitiva reutilizable `.section__head`
(`base.css`). Cuatro cabeceras eran **pixel-idénticas** (`left:161, width:485`). Seis de las
siete composiciones sobrevivían un trasplante total de contenido sin tocar CSS.

### 11.2 Regla estructural nueva
**No existe primitiva de cabecera de sección.** `.eyebrow`, `.section__head`, `.section__title`
y `.section__lead` fueron **borradas** de `base.css`, y el campo `eyebrow` fue **eliminado del
tipo `Content`** y de los 14 literales de `content.ts`. El patrón no tiene de dónde regenerarse.

Cada sección abre con su propia mecánica, en su propio namespace, y **ninguna se repite**:

| Sección | Mecánica | Clases |
|---|---|---|
| **Hero** | **Masthead + barra de instrumentos**: nombre y tesis como una sola masa tipográfica; todo el metadato baja a una franja anclada al fondo | `.hero__grid` / `.hero__status` |
| About | Run-in: el h2 va inline y el párrafo sigue en el mismo flujo | `.about__runin` / `.about__lead-in` |
| Impact | Ledger con reglas; las cifras llevan el display, el h2 baja a `<caption>` | `.ledger*` |
| Trajectory | Espina + regla; los extremos del raíl (Now → 2023) llevan el display | `.tj__spine` / `.tj__bracket` |
| Stack | Ficha técnica; el h2 ocupa la primera fila de la propia rejilla | `.specsheet*` |
| AI-First | Marginalia en esquina; órbita a sangre detrás | `.aifirst__runhead` |
| Credentials | Sangría francesa; "beyond" promovido a filas pares | `.cred__hang` / `.cred__group` |
| Contact | Par alineado por línea base, 50/50 | `.contact__pair` |

Los 7 h2 de sección siguen existiendo y en orden de DOM (accesibilidad), con tamaños de 16 a
34 px: ninguno es un título apilado. El `h1` del hero es el nombre.

### 11.3 Bugs corregidos
- **P0 — titular ES cortado en móvil.** A 390 px, `.contact__title` medía **424,8 px** con borde
  derecho en **446,1** dentro de una caja de 390 (`docScrollWidth` 446). La palabra
  *"Construyamos"* sola era más ancha que el viewport; `body{overflow-x:hidden}` lo ocultaba, así
  que **en inglés se veía bien y en español se amputaba**. Ahora: borde derecho **368,7**,
  `docScrollWidth` = 390, sin scroll horizontal.
- **P0 — dos métricas 90%+ idénticas** una al lado de otra. El ledger pone la etiqueta junto a la
  cifra, así que se leen como dos medidas distintas; solo la primera va en ámbar.
- **CV en inglés para visitantes ES:** `Hero.tsx` fijaba `LINKS.resumeEn`. Ahora respeta el idioma.
- **Contraste:** `--muted-2` (3,40:1, falla AA) se usaba en `.lang__btn` y `.metric__index`.
  Movido a `--muted` (6,34:1).
- **Drawer móvil invisible capturaba el foco** en desktop (5 enlaces en las posiciones 11–15 de
  tabulación). Ahora `inert` al cerrar, + Escape, scroll-lock y scrim.
- **Quiebre de alineación de 150 px** en `#contact` (tenía `.container` *y* `max-width:900px`).
- `#ai-first` y `#credentials` no tenían entrada en el nav; se añadió AI-first + scroll-spy con
  `aria-current`.

### 11.4 Señales de "generado por IA" eliminadas
Detector en navegador: **12 hallazgos primarios → 1**, y ese único restante es intencional.

- 4 × `dark-glow` (halos ámbar/cyan de offset cero) y 1 × `radial-spotlight-glow` → eliminados.
- 2 × `marquee` (el muro de logos que repetía la lista, y la línea del scroll cue) → eliminados;
  los logos son ahora una banda estática.
- 2 × `all-caps-body` → el rol del hero deja el mono en mayúsculas; el footer perdió su línea.
- `tight-leading`, `line-length` (115 car.), `gpt-thin-border-wide-shadow` → corregidos.
- **24 chips** en Stack → prosa. Numeración decorativa `01/02/03` en Impact → fuera.
- Flechas Unicode `→` `↗` → SVG dibujado (`ui/Icon.tsx`).
- Superficies de navegador tematizadas: scrollbar, `caret-color`, `text-underline-offset`,
  cifras tabulares (`.tnum`).
- **Ámbar disciplinado:** de 11 papeles a 4 (botón primario, la cifra titular del ledger, el nodo
  "ahora" del timeline, y el estado activo de nav/idioma).

**Falsos positivos documentados** (no tocar):
- `clipped-overflow-container` en `#top`: el canvas WebGL **debe** desbordar y el hero lo recorta.
  Es el gotcha de §7, no un defecto.
- `dark-glow (#ffba00)` a nivel de `body`: verificado que **las 6 sombras de la página pertenecen
  al propio overlay del detector**; el sitio tiene cero.
- `em-dash-overuse` (25, advisory): están en el texto del CV, que Juan marcó como intocable.

### 11.5 Verificación
`npm run build` verde · `npx tsc -b` limpio · consola sin errores · sin scroll horizontal a 390 px
en **ES** e **EN** · página 18 % más corta en móvil (13.058 → ~11.200 px).

---

## 12. Deploy — GitHub Pages (2026-09-08)

**En vivo:** https://juandi9585.github.io/jdflores-dev/

### 12.1 Por qué el repo es público
GitHub Pages **no funciona en repos privados con el plan gratuito** (la API devuelve
`422 Your current plan does not support GitHub Pages for this repository`). Juan optó por
**hacer el repo público** en vez de pagar Pro o mudarse a Vercel. Consecuencia: el código
fuente, el historial de git y los datos de contacto en `content.ts` son públicos.

### 12.2 Base path — el detalle que rompe todo si se olvida
Es un *project site*, así que se sirve desde `/jdflores-dev/`, no desde la raíz.

- `vite.config.ts` define `base: '/jdflores-dev/'` **solo en modo producción**; en dev sigue
  siendo `/`, así que las URLs locales no cambian. `vite preview` corre en modo producción, por
  lo que refleja el deploy real.
- Vite reescribe las URLs absolutas dentro de `index.html` (favicon, JS, CSS), **pero no los
  literales de string en JS**. Por eso los PDFs del CV en `LINKS` se construyen con
  `import.meta.env.BASE_URL`. Requiere `src/vite-env.d.ts` para que TS conozca `import.meta.env`.
- **Si alguna vez se renombra el repo, hay que cambiar `base`** o todos los assets dan 404.

### 12.3 Procedimiento de publicación
Cada push a `main` dispara `.github/workflows/deploy.yml`: valida el contenido, compila y publica
`dist/` con force push a `gh-pages`, la rama que sirve GitHub Pages. No hace falta publicar a mano.

### 12.4 Nota de cuentas
El repo pertenece a la cuenta `juandi9585`: el push y la API se hacen con ella.

### 12.5 Verificado en producción
`/`, JS, CSS, favicon y ambos PDFs devuelven **200** con el content-type correcto. En el sitio
real: 94% en la tesis del hero y en el ledger, enlace de CV correcto por idioma
(`/jdflores-dev/Juan-Diego-Flores-CV-ES.pdf`), GitHub enlazado, **0 elementos del patrón
prohibido**, 7 `h2`, y a 390 px en español el titular cierra en **368,7 px** sin scroll
horizontal.

---

## 13. Segunda pasada: el hero (2026-09-08)

**El hero se había quedado fuera de §11** porque la crítica lo había marcado como "la parte
autorada" de la página. Juan lo detectó al entrar al sitio ya desplegado: era **exactamente el
patrón prohibido** — etiqueta pequeña con punto cian → nombre enorme → tesis → texto gris
pequeño → fila de metadatos. El patrón completo, incluido el "otro tag pequeño" del final.

### 13.1 Composición nueva: masthead + barra de instrumentos
- **Nada etiqueta al nombre por arriba y nada lo describe por abajo.** `hero__role`,
  `hero__dot`, `hero__tagline`, `hero__meta` y `hero__scroll` fueron eliminados.
- El **nombre y la tesis** se leen como un solo bloque tipográfico (`margin-top: 0.35em` entre
  ambos), no como "título grande + descripción".
- Todo el metadato (rol, ubicación, disponibilidad, señal de scroll) baja a una **franja de
  estado anclada al fondo del viewport**, con hairline superior y separadores verticales. Es el
  concepto "Deployed Systems Console" tomado literalmente, y es la **octava mecánica**: ninguna
  otra sección la usa.
- El campo `hero.tagline` quedó sin uso y **se eliminó del tipo y de ambos idiomas** (el mismo
  punto de freelance/Claude Code ya lo hacen About y AI-First).

### 13.2 ⚠️ Modificación local a `ParticleSphere.tsx` (componente vendorizado)
La esfera **impedía scrollear en móvil**. La causa estaba en el componente de Originkit:
`handleTouchMove` llamaba `event.preventDefault()` con el comentario literal
`// Prevent scrolling`, y ambos listeners estaban registrados con `passive: false`. Es decir,
la esfera se tragaba cada gesto vertical sobre el canvas.

**Bloquear la esfera no era la solución** (Juan quiere conservar la interacción). El arreglo:

1. Quitados los `preventDefault()` de `handleTouchMove` y `handleTouchStart`.
2. Ambos listeners pasan a `passive: true`.
3. El canvas declara **`touch-action: pan-y`** (`.hero__viz, .hero__viz canvas`).

Resultado: el navegador se queda con el gesto vertical (la página scrollea) mientras el
componente **sigue recibiendo las coordenadas táctiles**, así que un swipe scrollea *y* agita
las partículas a la vez, y un tap sigue disparando el scatter.

> **Las tres modificaciones están marcadas con `LOCAL MODIFICATION` en el archivo.** Si alguna
> vez se re-extrae el componente desde `_originkit-raw/`, **hay que volver a aplicarlas** o el
> scroll móvil se rompe otra vez sin aviso.

Verificado despachando un `touchmove` cancelable sobre el canvas: `defaultPrevented === false`
en producción, con `touch-action: pan-y` computado.

### 13.3 La esfera ya no tapa el texto
En móvil la esfera se renderizaba **justo detrás de la tesis**, destrozando la legibilidad
(visible en la captura que envió Juan). Como el nombre está alineado a la izquierda y con medida
corta, el **cuadrante superior derecho es la única región sin copy**: ahí se ancló
(`top: 6%; right: -34%; width: min(82vw, 400px); opacity: .5`).

### 13.4 Detector
El hero nuevo introdujo 2 hallazgos que se corrigieron en el momento — `all-caps-body` (41
caracteres en mayúsculas en la franja) y "children flush against border-top" — más un tercero
derivado (`letter-spacing: 0.08em` sobre texto en minúsculas, que es tracking de versalitas).
La franja quedó en minúsculas con el tracking por defecto de `.mono` y padding real bajo la
regla. **Saldo neto: 0 hallazgos nuevos**; siguen solo los 3 ya clasificados como no-defectos
en §11.4.

---

## 14. Pasada mobile-first (2026-09-08)

Segunda crítica `/impeccable`, esta vez tratando el **móvil como caso principal**.
Puntuó **16/32** con lente móvil (no comparable con el 21/36 anterior: otro conjunto de
heurísticas y otra pregunta). Snapshot en
`.impeccable/critique/2026-09-08T21-35-12Z__src-app-tsx.md`.

### 14.1 El diagnóstico
La hoja de estilos tenía **tres media queries, todas `max-width`**: cada regla de teléfono era
una *resta* de una composición de escritorio. Consecuencia directa: **cinco de las ocho
mecánicas de §11 no existían a 390px** (Credentials, Contact y Stack colapsaban a `1fr`;
`.tj__rule` quedaba en un guion de 32px; la marginalia de AI-First en una línea gris suelta).
La página cuya premisa era "ninguna primitiva de cabecera compartida" llegaba al teléfono con
una primitiva de facto: **título en negrita + lista**.

### 14.2 Peso — lo que más cambió
- ~~`LazyViz` aborta en punteros gruesos~~ **❌ REVERTIDO — ver §15.** Fue un error: eliminó los
  tres canvas en móvil, que son lo más distintivo del sitio.
- **El fallback del hero se rediseñó como esfera de puntos** (`radial-gradient` de 0,9px +
  máscara), para que el teléfono reciba un objeto diseñado y no una ausencia.
- **GSAP eliminado** (viajaba en el bundle principal por *una* animación, ahora `@keyframes`)
  junto con `framer-motion`, que ya estaba muerto.
- **`KineticGrid` y `ReactiveLines` capan el `devicePixelRatio`** a 1.5, como ya hacía
  `ParticleSphere`. Sin tope, el canvas del timeline se dimensionaba a ~9,9 megapíxeles.
- **Resultado medido en producción: JS móvil de ~214 KB a 66 KB transferidos.**

> ⚠️ **Trampa que costó encontrar:** el import dinámico **se disparaba igual** aunque el canvas
> no montara. `useMediaQuery` resolvía en un `useEffect`, así que en el primer render
> `coarse` era `false`, `LazyViz` montaba el hijo una vez, y eso bastaba para bajar el chunk.
> Se arregló evaluando la media query **de forma síncrona** en el inicializador de `useState`.
> Verificado contra el build de producción, no contra el dev server (donde Vite pre-empaqueta
> `three` y el resultado engaña).

### 14.3 Alcance
- **Barra de acción fija en móvil** (`MobileActionBar.tsx`) con CV · WhatsApp · Escríbeme. El CV
  existía en la pantalla 1 y en ningún otro sitio; el email era un enlace de 20px en la 11.
- **Drawer rehecho como hoja inferior**: `role="dialog"`, `aria-modal`, foco gestionado, barra
  de cierre alcanzable, y **lock con `position: fixed`** (el de `overflow` no funciona en iOS
  Safari). 5 de 7 enlaces quedan en la zona del pulgar; antes 0.
- **Objetivos táctiles: de 18 incumplimientos a 0.** El suelo tipográfico `--step--2` subió a
  12px, lo que arregla de raíz los avisos de `tiny-text`.

### 14.4 Extensión
`Disclosure` (`ui/Disclosure.tsx`) colapsa Trajectory y Credentials **solo en el teléfono**; en
viewport ancho renderiza todo expandido y **sin ningún control**, así que el desktop queda
intacto. Usa el patrón canónico `heading > button`.
**Español móvil: 13,07 → 10,26 pantallas** (Trajectory −45%, Credentials −68%).

### 14.5 Mercado
`og:image` generado con `npm run og` (`scripts/make-og.mjs`, compone la tarjeta en vez de
capturar el sitio, porque el WebGL sale negro en headless), `canonical`, `og:locale`, y
**título y descripción que cambian con el idioma** desde `I18nProvider`. Enlace `wa.me`,
"Caracas" de vuelta en la franja del hero, y un `<noscript>` con los datos de contacto.

### 14.6 Detector — falsos positivos a no perseguir
La corrida final deja 6 hallazgos y **ninguno es accionable**:
- `hero__sphere-fallback` / `lineflow` marcados como "Cyan gradient background": el primero es
  un **patrón de puntos** de 0,9px (no un degradado) y el segundo está en `display: none` en
  móvil — **el detector inspecciona elementos que no se renderizan**.
- `dark-glow (#ffba00)`: el overlay del propio detector (el proyecto no tiene ni una sombra).
- `clipped-overflow-container` en `#top`: el recorte intencional del canvas (§7).
- `em-dash-overuse`: texto del CV.

---

## 15. Corrección: los canvas vuelven al móvil (2026-09-08)

**Qué salió mal.** En §14 interpreté "rediseño móvil radical" como *quitar peso* y desactivé
los tres canvas de Originkit en `(pointer: coarse)`. Juan lo rechazó: son los elementos más
distintivos del sitio, y además dejó la esfera del hero **sin interacción en móvil**, lo que
contradecía una instrucción suya anterior y explícita ("me gusta que se pueda interactuar con
la esfera, bloquearla no es la solución").

El propio reference de `adapt` lo dice sin ambigüedad: **"NEVER hide core functionality on
mobile — if it matters, make it work"** y *"the trap is treating adaptation as scaling"*. Yo lo
traté como eliminación, que es peor.

**Regla para el futuro: el costo se resuelve donde se origina, nunca quitando la función.**

### 15.1 Los tres vuelven, adaptados
| Componente | Problema real | Adaptación |
|---|---|---|
| `ParticleSphere` | 121 KB gzip; aparcada fuera del alcance del pulgar | Se mantiene e **interactúa al tacto**; en `coarse` usa 4200 partículas en vez de 8000, mayor `particleScale` y `cursorRadiusUI` 92. Reubicada para tener presencia real |
| `ReactiveLines` | **Congelada**: arrancaba el rAF solo con `mousemove`, sin ningún listener táctil | `touchstart`/`touchmove` en `document` + arranque al hacer scroll estando visible. Marcado `LOCAL MODIFICATION` |
| `KineticGrid` | Se dimensionaba a los ~2800px de la sección → 9,91 MP (~37,8 MB) | `.trajectory__bg` capado a `min(100%, 130svh)` con máscara inferior: **3,7 MB**. Ya tenía listeners táctiles; nunca estuvo roto, solo inactivo sin input |

**Memoria total de canvas: ~59 MB → ~10 MB, sin quitar nada.**

### 15.2 Trampa de verificación
Al comprobar si un canvas anima, **muestrea el canvas completo y corre antes un control con
`mousemove`**. Muestrear una esquina pequeña da "estático" aunque el efecto esté corriendo:
así diagnostiqué mal a `KineticGrid` la primera vez. La prueba buena compara
`mouseDrivesIt` contra `touchDrivesIt` sobre todo el buffer.

### 15.3 Lo de §14 que SÍ se mantiene
Divulgación progresiva en Trajectory/Credentials (solo teléfono), barra de acción fija, drawer
como hoja inferior con lock `position: fixed`, objetivos táctiles ≥44×44, suelo tipográfico de
12px, GSAP y framer-motion fuera, `og:image` y meta por idioma, WhatsApp y "Caracas".

---

## 16. Tipografía nueva (2026-09-11)

**Por qué.** Juan pidió con urgencia cambiar las fuentes: Archivo expandida con etiquetas en IBM
Plex Mono, en mayúsculas espaciadas, leía como "vibe coded" (IBM Plex está en la lista de fuentes
reflejo de Impeccable). Pidió explícitamente opciones **gratuitas y sin problemas de licencia**.

| Mundo | Display | Texto, etiquetas y cifras |
|---|---|---|
| Consola (oscuro) | Michroma (OFL), vía la familia compuesta `Console Display` | Saira (OFL, variable `wdth` 50–125, `wght` 100–900) |
| Acuario (claro) | Neuropol de 1996 (Typodermic, **CC0**) | Source Sans 3 (OFL), con Segoe UI como respaldo métrico |

- **Sin monoespaciada.** El token `--font-mono` pasó a `--font-label` y la clase `.mono` a
  `.label`. Las cifras tabulares salen de Saira (`tnum` real) y de Source Sans 3 (tabulares por
  defecto).
- **Licencias.** Los WOFF2 están en `public/fonts/` tal como los publica su autor: el corte latin
  de Google Fonts para las OFL y el WOFF2 oficial de Typodermic para Neuropol, sin subsetting ni
  conversión propios. Las licencias van en `public/fonts/licenses/`. **Neuropol X** (la versión
  nueva de la referencia de Juan) no se usa porque es comercial: Adobe Fonts exige suscripción
  activa y no permite autoalojar, y la licencia de escritorio de MyFonts excluye la web.
- **Solo baja el mundo activo.** Los nombres de familia viven en tokens por tema (`tokens.css` /
  `aero.css`), así que cada visita descarga dos archivos. El script previo al pintado de
  `index.html` precarga esos dos con rutas relativas, que resuelven igual bajo `/jdflores-dev/`
  y en `/` en dev. Peso medido: 131 KB antes; **114 KB** la Consola (Michroma 17 + Saira 97) y
  **58 KB** el Acuario (Neuropol 30 + Source Sans 3 28).
- **El % de Michroma** se dibuja "°/o". `Console Display` toma U+0025 de Saira con
  `unicode-range`, ensanchado a 125% en `.ledger__figure`. **Trampa:** las dos caras de una
  familia compuesta deben declarar los mismos rangos de `font-weight` y `font-stretch`; si no, el
  emparejamiento de CSS descarta Michroma en cualquier elemento con `font-stretch` y toda la
  línea cae a una serif del sistema.
- **Un solo peso.** Michroma y Neuropol dibujan un peso; se declaran con rango 100–900 para que
  el navegador no invente negritas, y los titulares pasaron de 800 a 400. El nombre del hero se
  escala con `--masthead-scale` (0,72 / 0,8) en vez de con `font-stretch`, y la tesis pasó a la
  fuente de texto (`--lead-weight`).
- **Etiquetas por tema.** `--label-case`, `--label-track`, `--label-track-tight` y
  `--label-weight`: mayúsculas espaciadas en la Consola, minúscula normal en el Acuario, como
  rotulaban Vista y 7.
- **Pendiente #0 de §6, resuelto.** Las columnas que llevan un titular display
  (`.specsheet__row`, `.cred`) tienen ahora piso `minmax(min-content, …)` en vez de un píxel fijo,
  y el título de Stack bajó a `--step-2`. Medido con `Range.getBoundingClientRect()` contra la
  caja de cada elemento, en ambos temas, EN y ES, de 360 a 1440 px: **0 desbordes**.
- **Share card** regenerada con Michroma + Saira (`npm run og`).
- **Trampa de verificación en dev:** fijar `jdf-lang` en localStorage antes de cargar no sirve,
  porque el doble efecto de StrictMode escribe `'en'` antes de la segunda lectura. Para capturar
  en español hay que pulsar `.lang__btn`. En producción no pasa.

### 16.1 Segunda pasada del Acuario (mismo día)
Juan revisó el sitio en su teléfono: Neuropol saturaba los titulares largos, no casaba con
Source Sans 3 y los títulos quedaban enormes en móvil; el oscuro no tenía ninguno de esos
problemas. Una revisión tipográfica independiente (`/impeccable typeset`) lo midió con el
gris de página (tinta ÷ avance × altura x): Michroma 0,352 y Saira 0,346 casan; Neuropol 0,418
es 1,86× más grueso que Source Sans 3 al mismo tamaño y su minúscula es casi versal.

- **Neuropol queda solo en palabras sueltas y cifras:** el nombre, las cifras del ledger y los
  años del raíl (regla *Short Signature* en DESIGN.md).
- **Titulares de frase en Unbounded 300** (OFL, 20 KB, solo ese corte) vía el token nuevo
  `--font-head`. En la Consola `--font-head` resuelve a `Console Display`, así que el oscuro no
  cambia. Unbounded 300 mide 0,353, el mismo gris que Michroma.
- A 390 px en español los titulares ocupan ahora las mismas líneas en los dos temas: About 3,
  Trayectoria 3, Stack 2, Credenciales 2, Contacto 3.
- **Bug de ambos temas, corregido:** en ≤640 px `.ledger__caption` seguía siendo
  `table-caption` dentro de una tabla `display: block`, se encogía a ~150 px y apilaba el título
  palabra por palabra.
- **Zoom (260 px ≈ 150%):** tres elementos desbordaban porque su pista grid o flex no podía
  encoger por debajo de la palabra más larga. En móvil `.cred` y `.tl` pasan a
  `minmax(0, 1fr)`, `.tj__title` y `.disclosure__label` reciben `min-width: 0`, y los titulares
  llevan `overflow-wrap: break-word`. Con `anywhere` se rompería el piso `min-content` de las
  columnas de escritorio. Medido: 0 desbordes a 260, 390 y 1440 px en ambos temas.
- **Peso del Acuario:** 78 KB (Neuropol 30 + Source Sans 3 28 + Unbounded 20). Unbounded no se
  precarga porque aparece bajo el pliegue.

## 17. Lluvia de código (Matrix): el ornamento del tema oscuro (2026-09-11)
Juan pidió para el oscuro "un efecto similar" a las burbujas, algo tecnológico, estilo
hacker/Matrix. Un tablero comparó "con letras" (katakana en espejo, en cian) con "solo señal"
(trazos finos sin caracteres). Juan eligió primero solo señal y, ya implementada, cambió a
**con letras**: la lluvia de Matrix, en el cian de la consola en vez de verde (el verde sería un
quinto color).

- **Qué es:** columnas de katakana de ancho medio y números, en espejo como en la película. Todo
  en cian; el carácter que encabeza cada columna va en un cian aclarado, casi blanco, y algunos
  caracteres cambian mientras caen. Dos planos: cerca (más brillante, rápido y largo) y lejos
  (tenue, lento y corto). 7 columnas en el teléfono, 16 en escritorio.
- **Sin fuente japonesa no llueven cajas vacías:** al crearse, el motor dibuja un katakana y un
  punto de código sin asignar; si salen iguales, el sistema no tiene fuente japonesa y la lluvia
  usa solo números.
- **No es monospace:** los caracteres se dibujan en el canvas, no son texto de la página, así que
  el sitio sigue sin monospace.
- **Archivos:** `src/components/CodeRain.tsx` (montaje y reglas) y
  `src/components/codeRainEngine.ts` (el dibujo, sin React). El motor no se llama `codeRain.ts`
  porque en Windows choca con `CodeRain.tsx` al resolver módulos sin distinguir mayúsculas.
  Estilos en `.rain` (`base.css`); se monta en `App.tsx` junto a `Bubbles`.
- **Capa:** `position: fixed; z-index: -1`. Queda sobre el fondo tinta y debajo de todas las
  secciones, así que ningún carácter cruza el texto y las franjas de Impacto y AI-First la tapan
  como paneles. Solo se monta en oscuro.
- **Regla de Juan: nunca comparte pantalla con la esfera.** Un IntersectionObserver sobre `#top`
  con `rootMargin: '25% 0px 0px 0px'` cuenta el hero como presente un cuarto de pantalla antes de
  que asome. Al volver hacia arriba, la lluvia ya se está desvaneciendo cuando aparece el borde
  del hero.
- **Siempre se desvanece, nunca se apaga de golpe** (pedido de Juan tras el primer tablero):
  aparece en 1,6 s y se va en 1,1 s con `cubic-bezier(0.37, 0, 0.63, 1)`. Los caracteres siguen
  cayendo durante el desvanecido y el bucle se detiene 100 ms después; la duración se lee del CSS,
  no está duplicada en JS.
- **Costo:** canvas 2D con `devicePixelRatio` tope 1,5 y altura `100lvh`, para que la barra del
  navegador móvil no lo redimensione. Son unas 300 letras por cuadro en escritorio y unas 120 en
  el teléfono, y el `requestAnimationFrame` corre solo mientras la lluvia se ve. Con reducir
  movimiento dibuja un único cuadro quieto.
- **Gotchas de verificación:** una captura de página completa con Playwright repetía su primera
  mitad (el sitio usa `scroll-behavior: smooth`); hay que capturar por tramos con `clip` y el
  scroll suave apagado. En headless con SwiftShader la página corre a 6–10 fps mientras la esfera
  está activa, así que las transiciones CSS parecen atrasadas; no es un bug del sitio.

## 18. Escala tipográfica a la medida de la pantalla (2026-09-11)
Juan vio el sitio en su laptop (HP, 1536×864 al 125%, en Opera GX; queda una ventana de unos
1486×690) y varios tamaños eran enormes: el hero no cabía y los botones quedaban al borde, el
texto de Perfil iba a 24 px y el título de Contacto partía "necesi-tas".

- **Causa:** la escala fluida solo miraba el ancho y se afinó en un marco de 1440×900. Ninguna
  laptop real tiene esa proporción una vez que el navegador y la barra de tareas toman su parte,
  así que recibía tamaños de monitor en tres cuartos de la altura.
- **Cambio de sistema:** `tokens.css` define `--screen: min(1vw, 1.6vh)` y los diez pasos usan
  esa unidad en vez de `vw`. Una pantalla más baja que 16:10 escala por su altura. Un teléfono en
  vertical siempre es más angosto que eso, así que sus tamaños no cambian (regla *First Screen*
  en DESIGN.md).
- **Roles que bajaron:**
  - La tesis del hero pasa a `--step-2` con medida de 36ch, en tres líneas.
  - El texto de Perfil es cuerpo (`--step-0`) y su titular va a `--step-1`, como ya estaba en
    el teléfono.
  - Las afirmaciones de AI-first van a `--step-1`, y su medida se cuenta en su propio tamaño.
    Antes eran unas veinte letras por línea en una columna más alta que la pantalla.
  - Los cargos de Trayectoria van un paso por debajo del título de la sección; antes empataban.
  - El título de Contacto queda en `--step-4` en todo ancho, sin guiones, con `break-word` en
    vez de `anywhere`. A 1920 px el oscuro partía "Cuént|ame".
- **Pantallas cortas:** el `padding-top` del hero es `clamp(88px, 15vh, 108px)`, y un teléfono
  acostado (menos de 480 px de alto) toma el masthead del teléfono.
- **Medido en español e inglés, ambos temas:** el primer pantallazo entero (nombre, tesis, botones y
  franja de estado) en 1280×600, 1366×625, 1440×790, 1486×690, 1920×960, 2560×1300 y en tablet.
  Antes el hero medía 763 px en la pantalla de Juan y en 1366×625 los botones no se veían. Sin
  palabras partidas ni desbordes. El teléfono en vertical queda igual salvo los cargos
  (23,5 → 19,5 px).
- **En la pantalla de Juan (antes → ahora):** nombre 114 → 92 px, tesis 41 → 29, Perfil 24 → 18,
  afirmaciones 32 → 23, Contacto 74 → 48.
- **Para verificar escritorio no basta 1440×900:** hay que usar ventanas reales de laptop
  (1310×610, 1486×690, 1366×625, 1280×600).
- **Segunda vuelta, el mismo día.** Juan lo vio publicado en su laptop, que en realidad deja
  una ventana de unos 1310×610 (1366×768 al 100%, no 1536×864 al 125%). El nombre quedaba en
  una sola línea de 83 px que cruzaba la esfera y la tesis en 28 px. El título de AI-first se
  veía diminuto y el texto chico se sentía un poco pequeño.
  - El masthead se mide contra el primer pantallazo: `min(--step-7, 13.5vh)` por la escala de
    cada tema, siempre en dos líneas ("Juan Diego" sobre "Flores", medida de 9em). La tesis es
    0,28 de ese tamaño, así nombre y tesis escalan como un bloque. En su pantalla el nombre
    queda en 66 px y la tesis en 23 px.
  - Los pasos de texto (−2 a 0) vuelven a leer solo el ancho, y la etiqueta llega a 14 px en
    laptop. En su pantalla el cuerpo pasa de 17,5 a 18,3 px y las etiquetas de 12,9 a 13,8 px.
    El teléfono no cambia.
  - El encabezado de AI-first pasa de `--step-0` a `--step-2`, como los títulos de las otras
    secciones.
  - `I18nProvider` leía y escribía `localStorage` sin `try`: con el almacenamiento bloqueado la
    app quedaba en blanco. Ahora está protegido igual que el tema.
  - **Vista previa sin tocar el sitio:** `npx vite build --base ./ --outDir <carpeta>` genera una
    copia con rutas relativas que se puede publicar como página privada (artifact de claude.ai).

## 19. El contenido sale del código: CMS en /admin (2026-09-11)
Juan preguntó si podía insertar y editar campos sin tocar código. Hasta aquí el texto vivía en
`src/i18n/content.ts`, 443 líneas de TypeScript, y cada despliegue salía de su laptop. Eligió un
CMS con formularios.

- **Contenido en JSON:** `src/content/content.en.json`, `content.es.json` y `links.json`.
  `src/i18n/content.ts` ya solo declara los tipos y los importa; `tsconfig.app.json` lleva
  `resolveJsonModule`. Los archivos se generaron **ejecutando** el `content.ts` original (esbuild
  más import dinámico), no a mano, y se verificó que el objeto `{en, es, LINKS}` resultante es
  idéntico al anterior campo por campo. El render en ambos idiomas también se comparó: 6 cargos
  con viñetas 4,1,3,2,1,1, 4 mediciones, 6 grupos de stack, 13 filas de credenciales.
- **Los tipos ya no validan el JSON:** un import de JSON ensancha `kind` fuera de su unión, así
  que `en`/`es` se pasan con `as unknown as Content`. Quien valida de verdad es
  `scripts/check-content.mjs`, que corre primero en `npm run build`: campos obligatorios, nada de
  claves inventadas, mediciones `count` (con número) o `text` (con texto), y listas emparejadas
  del mismo largo en los dos idiomas, porque un cargo agregado solo en español dejaría la
  trayectoria distinta según el idioma. Prueba negativa hecha: cuatro errores legibles y salida
  distinta de cero, con lo que el build no llega a desplegar.
- **CMS:** Sveltia CMS en `public/admin/` (`index.html` y `config.yml`), sin servidor propio.
  Inglés y español lado a lado: los dos archivos se manejan con `{{locale}}` en la ruta del
  archivo y con `i18n: true` en **cada** campo (sin eso, un idioma se guardaría incompleto). Las
  mediciones de Impacto usan tipos variables con `typeKey: kind`. El config se cruzó contra el
  contenido con un script: cada campo del formulario existe en el JSON, cada clave del JSON es
  editable, y todos los campos localizados llevan `i18n`.
- **Login sin infraestructura:** Sveltia trae "Sign In with Token". GitHub genera un token con los
  permisos ya preseleccionados y queda en el navegador. El worker OAuth de Cloudflare
  (`sveltia/sveltia-cms-auth`) queda como mejora opcional, no como requisito.
- **Despliegue automático:** `.github/workflows/deploy.yml` corre en cada push a main, valida,
  compila y hace force-push de `dist` a `gh-pages` con el `GITHUB_TOKEN`. Si el repo tiene el
  token en modo solo lectura, hay que poner Settings > Actions > General > Workflow permissions en
  "Read and write". El despliegue manual desde la laptop sigue funcionando igual.
- **Sigue en código:** diseño, fuentes, tamaños y los iconos del Stack y del orbe
  (`src/data/tools.ts`), porque cada uno es un SVG dibujado. Los textos del Stack sí son editables.
- **Publicado (commit `ad12167`).** El primer despliegue automático corrió solo y en verde: validó
  el contenido, compiló y actualizó `gh-pages` (`737bc52` → `08801a4`), sin tener que tocar ningún
  ajuste de permisos del repo. En vivo se comprobó que el contenido quedó idéntico en los dos
  idiomas (6 cargos con viñetas 4,1,3,2,1,1, 4 mediciones, 6 grupos de stack, 13 filas de
  credenciales, el CV correcto por idioma) y que `/admin/` y su `config.yml` se sirven.
- **Falta una sola cosa y necesita la sesión de Juan:** guardar una edición desde el editor
  publicado y confirmar que escribe completos los dos archivos de idioma. Si guardara uno
  incompleto, la validación detiene el despliegue y el sitio sigue sirviendo la versión anterior.
- **El token es solo del editor:** vive en el navegador de Juan. Para editar desde una sesión de
  Claude Code no hace falta: se editan los JSON del repo y se hace push. Como ahora los dos lados
  escriben en `main`, conviene `git pull` antes de tocar contenido.

## 20. Boost de animaciones: una entrada por mundo (2026-09-29)
Juan pidió más animación, sobre todo al entrar, acorde a cada tema. La especificación está en
DESIGN.md → Components → Motion; el código en `src/styles/motion.css`.

- **Entrada (una vez, al cargar):** el script pre-paint de `index.html` pone `html.intro`, salvo
  que se pida movimiento reducido. `Hero.tsx` (`useIntro`) la quita a los 2,8 s, y también si se
  cambia de tema a mitad de la entrada, para no reproducir la del otro mundo.
  - **Consola:** una línea de escaneo ámbar de 1 px baja por la pantalla. El nombre se decodifica
    desde numerales: cada letra es un `span.ch` y su sustituto se pinta encima con `::after`, así
    que la línea no se reacomoda. La tesis se imprime con `clip-path`, las lecturas de la franja
    se encienden con un parpadeo y la esfera crece.
  - **Acuario:** las letras suben desde un desenfoque una a una, la repisa de cristal sube, un
    brillo cruza el botón principal y `Bubbles.tsx` lanza una ráfaga de 12 burbujas cada vez que
    se entra al mundo claro.
- **Cambio de tema:** `ThemeToggle.tsx` usa `document.startViewTransition` con `flushSync`, y el
  mundo nuevo crece en círculo desde el interruptor. Sin soporte o con movimiento reducido, cambia
  sin animación.
- **Reveals por mundo:** en la consola cada entrada se imprime de arriba abajo; en el acuario sube
  desde un desenfoque. Son transiciones, no keyframes, porque un keyframe se reinicia al cambiar
  de tema. `useReveal` añade `.is-settled` al terminar para quitar el clip y el filtro, porque el
  riel del timeline cuelga 6 px bajo cada entrada.
- **Lecciones:**
  - Ningún bloque de texto del hero empieza en `opacity: 0`: Chrome no lo cuenta como pintado y
    el LCP se iba a unos 2,9 s. Medido después del arreglo en 390 px: 0,79 s en oscuro y 0,13 s
    en claro.
  - Un estado inicial con alcance de tema necesita estados finales con el mismo alcance. Si no,
    pierden por especificidad: los ítems del modo claro se quedaban borrosos.
- **Arnés:** en headless, capturar el móvil después de bajar hasta Trayectoria se cuelga. Ya
  pasaba antes de este cambio. Hay que lanzar un navegador por contexto y usar `page.clock` más
  `getAnimations()` para congelar los fotogramas de la entrada.

## 21. Ajedrez en el reel, con el conector MCP demostrado (2026-12-31)
Primer proyecto del reel. El video enseña la app arriba y, debajo, un asistente de IA que la maneja
por su conector MCP: mira el tablero, analiza, dibuja una flecha y juega la variante.

- **La demo es real.** `node scripts/capture-ajedrez.mjs [es] [en]` graba a la vez la app y a Claude
  Code sin interfaz, conectado a `/mcp`. Solo están escritas las dos preguntas del usuario y unas
  instrucciones de estilo (idioma, respuestas cortas, una jugada por llamada). Después se recortan
  las esperas; no se reordena nada. Cada toma da respuestas distintas: hay que releerlas.
- **Sin datos de nadie.** Corre contra `wrangler dev` en `ajedrez/worker` con `AUTH_DEV`, que da un
  usuario de prueba nuevo en cada toma. El panel del chat es propio, no imita a ningún asistente.
- **Un video por idioma.** Campos opcionales de un proyecto: `clip` (nombre del mp4 y el jpg cuando
  cambian con el idioma) y `shows` (qué se ve, para lectores de pantalla). Están en el editor.
- **Letra del chat a 21 px sobre 390:** en un teléfono el marco medía entonces unos 205 px de ancho (ahora más, ver §22).
- **Arreglado de paso:** el video activo a veces no arrancaba (3 de 36 cargas). El observador leía el
  primer aviso del lote en vez del último. Tras el arreglo, 40 de 40.

## 22. Reel en móvil: todo en una pantalla, vecinos detrás y ampliable (2026-12-31)
JD vio el reel en su teléfono: el marco era una cápsula estrecha y cortaba el contenido. Una primera
versión con el marco grande tampoco le sirvió: no cabían el video entero, el título y la descripción.

- **Tamaño:** `--band` es el alto del video en móvil: lo que dejan libre la cabecera, el título de la
  sección, el nombre, hasta cuatro líneas de texto y la barra inferior. Comprobado de 360×600 a
  422×740. Los videos apaisados se centran en esa misma banda, así el nombre no se mueve. Verlo en
  grande es cosa de ampliar. El menú aterriza en el título y el texto de la sección va tras el reel.
- **Sin recorte:** los marcos de teléfono usan `box-sizing: content-box`. La proporción es la del
  video, no la del video más el borde. Radio de 28/34 px a 16/18 px, también en escritorio.
- **Ampliar:** todo el marco es un botón. El `<dialog>` está siempre montado: cerrado es el video
  pequeño y `showModal()` sube ese mismo elemento, así que no se corta ni se recarga. El vuelo es
  FLIP con WAAPI y se puede invertir a mitad. Cierra con la X, un toque, Escape o atrás en Android.
- **Videos apaisados:** se amplían derechos, al ancho de la pantalla; girando el teléfono la llenan.
  Se probó a girarlos 90° y JD lo leyó como un error.
- **Pista:** la chapa de la esquina despliega «Ampliar» al llegar a cada proyecto, hasta que se usa
  una vez. Con movimiento reducido la palabra queda fija y el video solo corre ampliado.
- **Vecinos a los lados (móvil):** el anterior y el siguiente asoman detrás del activo, más pequeños y
  apagados; un toque los trae al frente. Cada página del carrusel se desliza como siempre y
  `fanOut()` solo dibuja su marco más cerca. El anillo es cerrado: el primero tiene al último a su
  izquierda.
- **Sin temblor:** el abanico va atado al scroll con `ScrollTimeline`. Moverlo desde el evento de
  scroll llega un cuadro tarde y la tarjeta retrocedía hasta 9 px unas 25 veces por deslizamiento; eso
  queda solo como respaldo donde no existe la API. `.reel__strip` mide páginas exactas: si un vecino
  alarga el scroll, todo se descentra. Un `!important` sobre opacity o transform devuelve el temblor.
- **Rendimiento:** con la CPU frenada 6x, deslizar iba a 38 fps frente a 50 del sitio anterior; ahora
  46-47 en claro (anterior: 46) y 54 en oscuro (anterior: 55,5). Lo que pesaba, medido con trazas:
  - Código en cada cuadro de scroll. Ahora la tarjeta activa la decide un `IntersectionObserver` y solo
    se animan las tres que se ven.
  - Animaciones de ancho (la palabra «Ampliar» y los puntos), que recolocan la página en cada cuadro.
  - Animaciones infinitas fuera de pantalla (la órbita de logos y la flecha del hero): se paran solas
    con `content-visibility: auto`.
  - El fondo: burbujas y lluvia se congelan mientras se desliza (`data-reel-moving` en `<html>`).
- **Cruces limpios:** los vecinos se apagan con un velo (`::after`), no con transparencia, y las
  tarjetas se separan a mitad de camino. Su video se precarga para no fundirse con la miniatura.
- **Revisar animaciones cuadro a cuadro** (30 por segundo), no con una hoja de un cuadro por segundo.
- **Al probar:** `Input.synthesizeScrollGesture` no mueve el reel; usar `Input.dispatchTouchEvent`.

## 23. Reel en bucle y el mismo carrusel en PC (2027-01-01)
JD pidió que el carrusel diera la vuelta completa, porque ya se veía el último al principio, y que en PC
quedara parecido. Ahora es un solo carrusel con dos medidas; lo de §22 sigue valiendo salvo lo de aquí.

- **Bucle sin clonar videos ni saltar el scroll:** `.reel__strip` mide 40 vueltas de páginas vacías
  (`LAPS`) y abre en la del medio. Los 8 proyectos comparten la primera celda y `translate` lleva cada uno a la vuelta que lo
  deja más cerca del activo; cambia de vuelta a media rueda de distancia, donde no se ve. El estado es la
  página absoluta (`at`) y el proyecto es `at % n`. Hay 20 vueltas por lado antes de un tope.
- **PC:** la presentación con contador y flechas queda a la izquierda y el carrusel a la derecha, con el
  activo al centro y hasta dos vecinos por lado, a 24 px y sin cruzarse. Un clic en un vecino lo trae; un
  clic en el activo lo amplía. `--band` deja la sección entera en una laptop de 1310×610; antes no cabía.
- **Páginas de píxeles enteros** (`round(down, …)`): Safari redondea unas páginas y otras no, y a lo largo
  de las vueltas el carrusel quedaba 40 px descentrado. Por lo mismo el ancho se mide en una página
  (`pageWidth`), nunca con `clientWidth`.
- **Medido:** Chromium y WebKit, con y sin `ScrollTimeline`; 56 fps con la CPU a 6x, igual que antes.
- **Al probar gestos:** con `Input.dispatchTouchEvent` el ajuste final a veces no arranca y el siguiente
  gesto empieza a medio camino. Le pasa igual a la versión anterior: es del arnés, no del reel.

## 24. Perfil e Impacto, en una franja (2027-01-01)
JD: las dos secciones casi no aportaban y retrasaban los proyectos. Ahora hay una sola frase sin título
visible entre la portada y el carrusel (`About.tsx`, `#about`, «Sobre mí» en el menú).

- **Contenido:** `about.text`, por trozos con «Resaltado», igual que la tesis de la portada y editable en
  `/admin`. Desaparecen `impact`, `nav.impact`, `Impact.tsx`, `Counter.tsx` y el ledger.
- **Nada quedó solo en lo borrado:** UNIMET y la mención están en Credenciales; Claude Code, freelance, n8n y
  Google Cloud en AI-First y Stack; AS/400 y las dos cifras en Trayectoria.
- **Las líneas de `ReactiveLines` se conservan** detrás de la franja.
- **Menú → Proyectos:** aterriza en el título en todos los anchos, y el carrusel cabe entero en 1310×610.
- **El 94% vive solo en la portada** (decisión de JD): la franja lleva únicamente las horas-hombre.

## 25. Panel del carrusel y rendimiento en móvil (2027-01-01)
**Panel izquierdo (PC).** Se estiraba hasta cubrir también el texto bajo el clip: 511–766 px de alto con
183–387 vacíos, en PC real y en «sitio de escritorio». Ahora mide lo que su contenido (349–420 px).

**Causas del lag, medidas** quitando piezas una a una con GPU por software a 411×780 y DPR 2.75. Son números
relativos: dicen dónde está el coste, no los fps de un teléfono. Falta confirmarlo en el Android de JD.

| Sección (claro) | antes | después |
|---|---|---|
| Portada | 8–9 fps | 61 |
| Franja | 47–48 | 60–61 |
| Proyectos | 13–24 | 61 |
| Credenciales / Contacto | 41–42 | 61 |

En oscuro: portada 11–13 → 60, Proyectos 30–39 → 44–45.

- **Esfera** (`ParticleSphere`, LOCAL MODIFICATION): un dibujo pasó de 86 a 3,5 ms. Cada partícula era una malla
  de 112 triángulos y ahora es un punto redondeado en el shader, del mismo diámetro. El lienzo era 2,5× su hueco
  y la máscara de `.hero__viz` ocultaba el 84%: ahora 1× hasta 900px y 1,5× en otras pantallas táctiles. Las
  posiciones solo se suben mientras algo las empuja. Mismo aspecto y misma respuesta al dedo.
- **Desenfoque de fondo:** en pantallas táctiles o hasta 900px, las placas y la barra son más opacas y no
  desenfocan (final de `aero.css`).
- **`ReactiveLines`** para su bucle cuando las líneas se asientan, como ya hacía `KineticGrid`.
- **Descartado:** burbujas y lluvia de código apenas cambiaban la medida.
- **Trabajo constante en toda la página** (JD lo nota «en todo momento», y también en el sitio publicado). Hilo
  principal ocupado en Trayectoria y Stack con la página quieta, CPU a 1/6: oscuro 30–36 % → 13–18 %, claro
  36–41 % → 25–31 %. Los pulsos y giros de secciones fuera de pantalla seguían vivos: `App.tsx` las marca con
  `data-away` y el CSS los pausa. La lluvia de código dibuja a 20 fps, porque sus filas avanzan cada 70–170 ms.
  Lo que queda en claro son las burbujas; da igual cuántas haya, solo quitarlas baja más.

## 26. Carga inicial en móvil (2027-01-01)
JD probó la vista previa en su Android: «mucho mejor», pero la carga desde cero seguía pesada. Medido en frío
(CPU 4×, red lenta, GPU por software, 411×780 a DPR 2.75):

- **La entrada del tema claro animaba un desenfoque** en cada letra, la frase y los botones: la GPU acumulaba
  ~1,7 s de trabajo justo cuando llegaba la esfera. No volver a animar `filter: blur`.
  A JD le gustaba el desenfoque, así que se conserva sin animarlo: cada pieza lleva dos copias ya desenfocadas
  (`.ch::before/::after` en las letras, `Haze` en `Hero.tsx` para la frase y los botones) y solo cambia su opacidad.
  La copia cercana se va cuando la tinta ya está completa; si se adelanta, el texto palidece a media entrada.
  La cola de la GPU (`MakeCurrent`) varía mucho entre pasadas iguales (50-500 ms): medir 5 veces, no una.
- **La página se construía dos veces en español:** el idioma se resolvía tras montar en inglés. Ahora, de entrada.
- **La esfera se pide en cuanto corre el JS**, no tras montar la página: llega ~1 s antes.
- **Trayectoria a Contacto usan `content-visibility: auto`** con alturas estimadas (`--est`, final de
  `sections.css`). Si una sección cambia mucho de alto, actualizar su valor.
- **La lluvia de código** espera 3,5 s en la primera visita: buscar la fuente japonesa bloqueaba en plena entrada.
- **Un chunk decorativo que no se descarga** dejaba la página en blanco; `decor()` en `LazyViz.tsx` lo evita.
