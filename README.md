# Argos Signal

> Cien ojos sobre el mercado cripto, con impacto medido, no opinado.

Monitor de noticias y catalizadores del mercado cripto. La diferencia con un feed más: cada noticia se publica con un **impacto predicho** y, cuando la ventana de precio se cumple, con el **movimiento real medido**. La página `/accuracy` audita ese contraste con los números a la vista.

## Stack

- React 18 + TypeScript + Vite
- Tailwind CSS 3 (design system propio, sin librería de componentes)
- Componentes estilo shadcn/ui escritos a mano sobre Radix (`select`, `slot`)
- Recharts para las series y gráficos de barras
- react-router-dom 6

## Scripts

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # tsc --noEmit
npm run build      # build de producción
npm run preview    # sirve el build
```

## Deploy

### Cloudflare Pages

1. Importá el repositorio en Cloudflare Pages y seleccioná el framework **Vite**.
2. Configuración de build:
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
3. Variables de entorno (opcionales): `VITE_DATA_SOURCE` (`static` por defecto), `VITE_DATA_BASE_URL` (`/data` por defecto).
4. La app lee JSON estáticos desde `public/data/`, así que funciona sin backend. Un pipeline externo (n8n) puede actualizar esos JSON vía GitHub API y disparar un nuevo deploy.

### Vercel

1. Importá el repositorio en Vercel y seleccioná el framework **Vite**.
2. Configuración de build: **Build Command** `npm run build`, **Output Directory** `dist`, **Install Command** `npm install`.
3. `vercel.json` incluye un rewrite SPA para que las rutas de React Router funcionen al refrescar o abrir deep links.
4. Si habilitás Supabase Auth, configurá en Supabase **Authentication > URL Configuration** la Site URL y agregá `https://<tu-dominio>/auth/callback` en Redirect URLs.

## Páginas

| Ruta             | Qué muestra                                                                   |
| ---------------- | ----------------------------------------------------------------------------- |
| `/`              | Inicio: cómo funciona el proyecto en tres pasos (ingesta, medición, auditoría). |
| `/calendar`      | Catalizadores agrupados por día, hora local, impacto y cuenta regresiva.        |
| `/feed`          | Noticias clasificadas por IA, con medición a +1 h y +24 h.                      |
| `/pulse`         | Fear & Greed, dominancia BTC, funding y open interest, con series 24 h / 7 d.   |
| `/accuracy`      | Impacto predicho vs. real por nivel y por tipo de evento.                       |
| `/login`         | Acceso opcional: email+password (sign-in/sign-up), magic link, Google, GitHub.  |
| `/auth/callback` | Callback público de OAuth/magic link; completa sesión y redirige de forma segura. |

La navegación conserva los nombres de módulo en inglés (Calendar, Feed, Pulse, Accuracy) y `Inicio` en español. Las rutas de auth son públicas y opcionales: no hay muro de registro.

### Ilustraciones

Las ilustraciones de la home son **SVG propios**, no imágenes exportadas:

- `src/components/home/HeroPanopticon.tsx` — el ojo de Argos con cinco ojos menores sobre un arco.
- `src/components/home/ImpactTimeline.tsx` — precio en t0, +1 h y +24 h sobre la curva de medición.
- `src/components/home/PipelineVisual.tsx` — el recorrido de una noticia hasta la señal publicada.
- `src/components/home/AuditBars.tsx` — nivel de impacto predicho vs. movimiento real, alimentado con `getImpactByLevel()`.

Escalan sin pérdida, heredan los tokens de color y no agregan peso al bundle de assets.

## Datos

**Todo** el acceso a datos vive en `src/lib/data.ts`. Ningún componente importa fixtures directamente; las páginas consumen estas funciones asíncronas:

```ts
getEvents(filtros)          // Event[]
getCalendarEvents(filtros)  // CalendarEvent[]
getLatestSnapshot()         // MarketSnapshot | null
getSnapshots(rango)         // MarketSnapshot[]  ("24h" | "7d")
getImpactByLevel()          // ImpactByLevel[]
getImpactStats()            // ImpactStat[]
```

### Fuentes de datos

`VITE_DATA_SOURCE` controla el origen (default `static`):

| Fuente | Uso | Comportamiento |
| --- | --- | --- |
| `static` | Deploy público (Cloudflare Pages/Vercel) | Lee JSON desde `VITE_DATA_BASE_URL` (`/data` por defecto). Si el fetch falla, cae a mock con warning. |
| `mock` | Desarrollo offline / demos | Fixtures en memoria, generados relativos a `Date.now()`. |
| `supabase` | Lecturas directas a Supabase | Usa anon key + RLS. Si falta config, cae a mock con warning. |

Los JSON estáticos viven en `public/data/`:

- `events.json`, `calendar-events.json`: filas bilingües (`title`/`title_en`, `summary_es`/`summary_en`); `data.ts` localiza según `locale`.
- `market-snapshots.json`: datos de mercado, sin idioma.
- `impact-stats.json`, `impact-by-level.json`: métricas precomputadas con la forma que devuelven `getImpactStats()` / `getImpactByLevel()`.

Los tipos (`Event`, `CalendarEvent`, `MarketSnapshot`, `ImpactByLevel`, `ImpactStat`) reflejan el esquema de Supabase, incluyendo nulabilidad de `move_1h_pct`, `move_24h_pct`, `funding_btc`, `oi_btc` y `hit_rate_24h`.

### Supabase

El modo `supabase` mantiene el contrato existente. Las vistas de impacto replican la semántica de `supabase_schema.sql`:

- `impact_by_level.sample_size` cuenta eventos con `move_1h_pct` no nulo.
- Los promedios usan valor absoluto del movimiento.
- `hit_rate_24h` se calcula solo sobre eventos direccionales (alcista/bajista) con medición a 24 h; los neutrales no cuentan y el resultado puede ser `null`.

### Autenticación opcional (Supabase Auth)

La autenticación es **opcional**: las rutas públicas y las lecturas de mercado siguen funcionando para usuarios anónimos. No hay rutas privadas activas; `RequireAuth` queda como primitiva lista para futuras features.

**Proveedores soportados por la UI** (configurar en Supabase > Authentication > Providers):

- Email + Password: incluye sign-up (registro) y sign-in.
- Magic Link / OTP por email.
- OAuth: Google.
- OAuth: GitHub.

**Redirect URLs** (Supabase > Authentication > URL Configuration):

- Site URL local: `http://localhost:5173`
- Site URL producción: `https://<tu-dominio-vercel>`
- Redirect URLs:
  - `http://localhost:5173/auth/callback`
  - `https://<tu-dominio-vercel>/auth/callback`
  - Agregar también URLs de preview de Vercel si se prueban flujos auth en previews.

**Comportamiento de sesión** (`src/lib/supabase.ts`):

- El cliente Supabase se crea solo si existen `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
- Con config presente: `persistSession: true`, `autoRefreshToken: true`, `detectSessionInUrl: true`.
- Sin config: `supabase` es `null`, la UI de auth muestra estado no configurado y el resto de la app cae a mocks/lecturas públicas según el flujo existente.
- Las sesiones se persisten en el navegador vía `@supabase/supabase-js`; el callback `/auth/callback` completa el intercambio de código/sesión y redirige a un path seguro.

**SQL de perfiles** (`supabase_schema.sql`):

- Crea `public.profiles` con `id uuid` referenciando `auth.users(id)` con cascade.
- Habilita RLS: cada usuario puede seleccionar/actualizar solo su propia fila.
- Define trigger `on_auth_user_created` + función `handle_new_user()` (SECURITY DEFINER) para bootstrap de perfil.
- Mantiene intactas las políticas públicas de lectura de `events`, `calendar_events` y `market_snapshots`.

## Estados

Cada página cubre carga (skeletons), vacío y error con reintento. En desarrollo, `?mockError=1` fuerza un fallo de datos para revisar el estado de error:

```
http://localhost:5173/feed?mockError=1
```

Los valores nulos del mercado se muestran como **No disponible** y los huecos de las series no se interpolan.

## Accesibilidad

- El nivel de impacto no depende solo del color: los puntos del badge codifican el nivel y el texto lo acompaña.
- Los gráficos exponen un resumen textual con `role="img"` y `aria-label`.
- Foco visible, contraste alto y navegación completa por teclado.

## Aviso

Información de mercado generada con IA. No es recomendación de inversión. Los movimientos de precio son correlaciones observadas, no prueba de causalidad.
