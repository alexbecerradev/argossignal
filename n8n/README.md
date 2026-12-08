# Argos Signal — n8n Pipeline (Plan 2A, GitHub Static JSON)

Este documento describe la arquitectura y configuración de los workflows n8n que alimentan los datos de Argos Signal **sin Supabase para datos**. n8n genera/publica JSON estáticos en el repo; el frontend los lee en modo `static`.

> Objetivo: que otro agente/dev pueda importar, configurar y probar los workflows sin adivinar nada.

---

## 1. Arquitectura general

```text
Fuentes gratuitas / APIs públicas
        │
        ▼
   n8n (Docker Ubuntu)
   ├─ B1 News Ingestion + Classification
   ├─ B2 Calendar Ingestion
   ├─ B3 Market Snapshots
   └─ B4 Price Measurement
        │
        │  GitHub Contents API (PUT /repos/{owner}/{repo}/contents/{path})
        ▼
GitHub repo: alexbecerradev/argossignal (branch master)
public/data/
  ├─ events.json
  ├─ calendar-events.json
  ├─ market-snapshots.json
  ├─ impact-stats.json
  └─ impact-by-level.json
        │
        │  deploy / static serving
        ▼
Frontend (Vite + React SPA)
  VITE_DATA_SOURCE=static
  VITE_DATA_BASE_URL=/data   (default)
        │
        ▼
Usuario ve datos en /feed /calendar /pulse /accuracy
```

### Decisiones clave
- **Sin Supabase para datos** por ahora. Supabase queda reservado para Auth más adelante.
- **Fuente de verdad para el frontend**: archivos JSON en `public/data/`.
- **Publicación**: n8n usa GitHub Contents API (read-modify-write).
- **Deploy frontend**: Cloudflare Pages recomendado (gratis). Vercel también sirve, pero el usuario no quería pagar.
- **Frontend data mode**: `VITE_DATA_SOURCE=static` por defecto; fallback a mock si falla el fetch estático.

---

## 2. Estructura relevante del repo

```text
ArgosSignal/
├─ n8n/
│  ├─ README.md                              # este documento
│  ├─ B1-news-ingestion-classification.json  # workflow importable
│  ├─ B2-calendar-ingestion.json             # workflow importable
│  ├─ B3-market-snapshots.json               # workflow importable
│  └─ B4-price-measurement.json              # workflow importable
├─ public/
│  └─ data/
│     ├─ events.json
│     ├─ calendar-events.json
│     ├─ market-snapshots.json
│     ├─ impact-stats.json
│     └─ impact-by-level.json
├─ src/
│  └─ lib/
│     ├─ data.ts        # lógica de lectura/static/mock/supabase, filtros, localización, impacto
│     └─ supabase.ts    # cliente Supabase (auth futuro; no usado para data en modo static)
├─ supabase_schema.sql  # referencia de schema/contrato original
├─ .env.example
└─ README.md
```

---

## 3. Variables de entorno (n8n)

Configurar en n8n (Docker env / n8n variables / credentials según tu setup). **No hardcodear secretos en workflows.**

| Variable | Requerida | Default | Usada por | Descripción |
|---|---:|---|---|---|
| `GITHUB_TOKEN` | Sí | — | B1-B4 | Token con permiso de escritura en Contents del repo. Secreto. |
| `GITHUB_OWNER` | No | `alexbecerradev` | B1-B4 | Owner/org del repo GitHub. |
| `GITHUB_REPO` | No | `argossignal` | B1-B4 | Nombre del repo. |
| `GITHUB_BRANCH` | No | `master` | B1-B4 | Branch donde se publican los JSON. |
| `GITHUB_DATA_PATH` | No | `public/data` | B1-B4 | Carpeta dentro del repo. |
| `OLLAMA_URL` | No | `http://ollama:11434` | B1 | URL base de Ollama local. |
| `OLLAMA_MODEL` | No | `llama3.1` | B1 | Modelo Ollama para clasificación. |

### Permisos del GitHub token
- Fine-grained PAT recomendado: acceso al repo `alexbecerradev/argossignal`, permiso **Contents: Read and write**.
- El token se usa en header: `Authorization: Bearer $GITHUB_TOKEN`.

---

## 4. Contrato de datos (JSON en `public/data/`)

Estos shapes son los que el frontend espera/normaliza. Mantenerlos estables.

### 4.1 `events.json`
Array de eventos. Bilingüe crudo (el frontend localiza por `locale`).

```json
[
  {
    "id": 500,
    "created_at": "2026-11-27T12:00:00Z",
    "url": "https://...",
    "title": "Título ES",
    "title_en": "English title",
    "source": "CoinDesk",
    "published_at": "2026-11-27T11:40:00Z",
    "assets": ["BTC", "ETH"],
    "event_type": "regulation|etf|hack|listing|macro|upgrade|other",
    "sentiment": "bullish|bearish|neutral",
    "impact_predicted": 1,
    "confidence": 0.92,
    "summary_es": "Resumen en español",
    "summary_en": "English summary",
    "price_t0": 101000.5,
    "price_1h": 101800.1,
    "price_24h": null,
    "move_1h_pct": 0.79,
    "move_24h_pct": null
  }
]
```

Notas:
- `impact_predicted`: 1=bajo, 2=medio, 3=alto.
- `confidence`: 0..1.
- Campos de precio/movimiento pueden ser `null` si no están medidos.
- B1 mantiene cap de **200** eventos (newest-first) para evitar repo bloat.

### 4.2 `calendar-events.json`
Array de eventos de calendario.

```json
[
  {
    "id": 1,
    "title": "US CPI release",
    "title_en": "US CPI release",
    "asset": "BTC",
    "category": "Macro",
    "scheduled_at": "2026-11-28T13:30:00Z",
    "impact": 3,
    "source_url": "https://..."
  }
]
```

B2 hace merge por `(title, scheduled_at)`.

### 4.3 `market-snapshots.json`
Array de snapshots, neutro en idioma.

```json
[
  {
    "id": 1,
    "ts": "2026-11-27T12:00:00Z",
    "fear_greed": 68,
    "btc_dominance": 54.2,
    "funding_btc": 0.008,
    "oi_btc": 38500000000
  }
]
```

Contrato de unidades (importante):
- `funding_btc`: **porcentaje**, no fracción. Binance devuelve fracción (ej. `0.0001` = 0.01%) → multiplicar por 100.
- `oi_btc`: USD nocional = `openInterest * markPrice`. Si falta `markPrice`, guardar `null`, **nunca 0**.
- `btc_dominance`: porcentaje 0-100.

B3 mantiene últimos **500** snapshots.

### 4.4 `impact-stats.json`
Precomputado por `event_type`. B1/B4 lo recalculan.

```json
[
  {
    "event_type": "hack",
    "sample_size": 4,
    "avg_abs_move_1h": 2.3,
    "avg_abs_move_24h": 3.7,
    "hit_rate_24h": 1.0
  }
]
```

Reglas:
- `sample_size`: eventos con `event_type == type` y `move_1h_pct != null`.
- `avg_abs_move_1h`: promedio de `abs(move_1h_pct)` sobre sample.
- `avg_abs_move_24h`: promedio de `abs(move_24h_pct)` sobre sample con 24h no null.
- `hit_rate_24h`: sobre eventos direccionales (`sentiment bullish|bearish` y `move_24h_pct != null`); acierto si bullish y move>0, o bearish y move<0. `null` si no hay muestra direccional.
- Redondeo 3 decimales.

### 4.5 `impact-by-level.json`
Precomputado por nivel de impacto 1..3. B1/B4 lo recalculan.

```json
[
  {
    "impact_predicted": 3,
    "sample_size": 9,
    "avg_abs_move_1h": 1.9,
    "avg_abs_move_24h": 3.1
  }
]
```

---

## 5. Workflows n8n (detalle)

### B1 — News Ingestion + Classification
**Archivo**: `n8n/B1-news-ingestion-classification.json`  
**Trigger**: cada 10 min.

**Flujo**:
1. Leer RSS gratuitos (CoinDesk, CoinTelegraph, Bitcoin Magazine; editables).
2. Normalizar items (`title`, `url`, `source`, `published_at`).
3. Dedupe en corrida por URL.
4. GET `public/data/events.json` desde GitHub.
5. Filtrar URLs ya existentes.
6. Clasificar con Ollama (`/api/generate`, `format: json`) → JSON estricto: `assets`, `event_type`, `sentiment`, `impact_predicted`, `confidence`, `summary_es`, `summary_en`, `primary_asset`.
7. Obtener `price_t0` desde CoinGecko simple price (mapeo asset->coin id).
8. Merge por `url`, newest-first, cap 200.
9. Recalcular `impact-stats.json` e `impact-by-level.json`.
10. PUT `events.json`, `impact-stats.json`, `impact-by-level.json` a GitHub.

**No commitea** si no hay ítems nuevos.

### B2 — Calendar Ingestion
**Archivo**: `n8n/B2-calendar-ingestion.json`  
**Trigger**: cada 12 h.

**Flujo**:
1. Fuente demo/placeholder en Code node (EDIT ME; reemplazar por API/RSS real).
2. Normalizar a shape de `calendar-events.json`.
3. GET `calendar-events.json` de GitHub.
4. Merge por `(title, scheduled_at)`, sort por `scheduled_at` asc.
5. PUT solo si hubo cambios.

### B3 — Market Snapshots
**Archivo**: `n8n/B3-market-snapshots.json`  
**Trigger**: cada 15 min.

**Flujo**:
1. Fetch Fear & Greed (`api.alternative.me/fng/?limit=1`).
2. Fetch dominancia BTC (CoinGecko `/global`).
3. Fetch funding + OI (Binance `premiumIndex` + `openInterest`).
4. Normalizar unidades (contrato arriba).
5. GET `market-snapshots.json`, append, mantener últimos 500.
6. PUT a GitHub.

**Comportamiento esperado**: commitea cada 15 min (snapshot nuevo).

### B4 — Price Measurement
**Archivo**: `n8n/B4-price-measurement.json`  
**Trigger**: cada 15 min.

**Flujo**:
1. GET `events.json` de GitHub.
2. Seleccionar eventos pendientes: +1h (`move_1h_pct == null`, `published_at` +1h cumplido, `price_t0` presente) y +24h análogo.
3. Fetch precio actual por asset (CoinGecko).
4. Calcular `move_pct = ((price_now - price_t0) / price_t0) * 100` (4 decimales).
5. Actualizar eventos, newest-first.
6. Recalcular impactos.
7. PUT `events.json`, `impact-stats.json`, `impact-by-level.json`.

**No commitea** si no hay cambios.

---

## 6. Patrón GitHub Contents API

### Leer archivo
```http
GET https://api.github.com/repos/{owner}/{repo}/contents/{path}?ref={branch}
Authorization: Bearer ${GITHUB_TOKEN}
Accept: application/vnd.github+json
X-GitHub-Api-Version: 2022-11-28
```

Respuesta: incluye `sha` y `content` (base64). Si 404, tratar como archivo inexistente (`sha=null`).

### Escribir archivo
```http
PUT https://api.github.com/repos/{owner}/{repo}/contents/{path}
Authorization: Bearer ${GITHUB_TOKEN}
Accept: application/vnd.github+json
X-GitHub-Api-Version: 2022-11-28
Content-Type: application/json

{
  "message": "chore(data): update events",
  "content": "<base64 del JSON>",
  "sha": "<sha actual si existe>",
  "branch": "master"
}
```

- Si el archivo existe, incluir `sha`.
- Si no existe (404 previo), omitir `sha`.
- Codificar contenido en base64 desde Code node.

---

## 7. Guía de configuración en n8n (paso a paso)

1. **Importar workflows**
   - n8n → Workflows → *Import from File*.
   - Importar los 4 JSON de `n8n/`.

2. **Configurar env vars**
   - En Docker/compose de n8n, definir: `GITHUB_TOKEN`, `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_BRANCH`, `GITHUB_DATA_PATH`, `OLLAMA_URL`, `OLLAMA_MODEL`.
   - Reiniciar n8n si hace falta para que tome env vars.

3. **Verificar Ollama (B1)**
   - Ollama accesible desde el contenedor de n8n. Si n8n corre en Docker, `localhost` no apunta al host; usar `http://host.docker.internal:11434` o la red docker correcta.
   - Modelo instalado (ej. `ollama pull llama3.1`).

4. **Verificar GitHub token**
   - PAT con Contents Read/Write sobre el repo.
   - Probar primero con B3 (el más simple).

5. **Probar en orden recomendado**
   - **B3**: debería crear/actualizar `market-snapshots.json`.
   - **B2**: actualiza `calendar-events.json` con seed demo.
   - **B1**: requiere Ollama + RSS + CoinGecko; valida clasificación y publish.
   - **B4**: solo tendrá efecto cuando haya eventos con `price_t0` y ventanas cumplidas.

6. **Activar**
   - Cuando cada uno funcione manualmente, pasar `active` a true o activarlos desde UI.

---

## 8. Verificación / smoke test

- [ ] B3 crea commit en `public/data/market-snapshots.json`.
- [ ] B2 crea/actualiza `calendar-events.json`.
- [ ] B1 agrega eventos nuevos en `events.json` y recalcula `impact-stats.json` / `impact-by-level.json`.
- [ ] B4 actualiza `move_1h_pct`/`move_24h_pct` cuando corresponde.
- [ ] Frontend con `VITE_DATA_SOURCE=static` muestra datos.
- [ ] No hay secretos hardcodeados en workflows exportados.
- [ ] 404 de archivo inexistente se maneja creando sin `sha`.

---

## 9. Limitaciones y caveats

- **Concurrencia**: read-modify-write completo; si dos workflows pisan el mismo archivo al mismo tiempo, puede ganar el último. Serializar si hace falta.
- **Rate limits**: GitHub API y CoinGecko free tienen límites. B3 commitea cada 15 min por diseño.
- **Cap de eventos**: B1 recorta a 200. Los stats se recalculan sobre lo que queda en el archivo.
- **404 handling**: depende de la versión del nodo HTTP de n8n; si 404 se trata como error duro, configurar el nodo a “Never Error / include response”.
- **B2 es demo**: la fuente es placeholder; reemplazar por calendario real.
- **Ollama desde Docker**: revisar networking (`host.docker.internal`, red compartida, o IP host).
- **Auth Supabase**: diferida. El frontend tiene base auth, pero la data ahora sale de JSON estático.

---

## 10. Deploy frontend (referencia)

- **Cloudflare Pages** (recomendado ahora): framework Vite, build `npm run build`, output `dist`.
- Agregar env vars si hace falta: `VITE_DATA_SOURCE=static`, `VITE_DATA_BASE_URL=/data`.
- Hacer rewrite SPA a `index.html` (equivalente a `vercel.json`).
- Los JSON en `public/data/` se sirven como assets estáticos.
