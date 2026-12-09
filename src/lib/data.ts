/**
 * Única capa de acceso a datos de Argos Signal.
 *
 * Fuentes soportadas (`VITE_DATA_SOURCE`):
 * - `static` (default): lee JSON publicado bajo `VITE_DATA_BASE_URL` (default `/data`).
 * - `mock`: fixtures en memoria, útiles para desarrollo offline.
 * - `supabase`: consultas directas a Supabase (lecturas; auth se reserva para más adelante).
 *
 * Los modos `static` y `supabase` caen a mock con warning si la fuente no está disponible.
 * Ningún componente debe conocer ni importar los datos de ejemplo.
 */
import type { Locale } from "@/i18n/locale";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export type DataSource = "mock" | "static" | "supabase";

function resolveDataSource(raw: string | undefined): DataSource {
  if (raw === "mock" || raw === "static" || raw === "supabase") return raw;
  return "static";
}

export const DATA_SOURCE: DataSource = resolveDataSource(
  import.meta.env.VITE_DATA_SOURCE?.trim().toLowerCase(),
);

export const DATA_BASE_URL: string =
  import.meta.env.VITE_DATA_BASE_URL?.trim().replace(/\/+$/, "") || "/data";

export const EVENT_TYPES = [
  "regulation",
  "etf",
  "hack",
  "listing",
  "macro",
  "upgrade",
  "other",
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

export const SENTIMENTS = ["bullish", "bearish", "neutral"] as const;
export type Sentiment = (typeof SENTIMENTS)[number];

export type ImpactLevel = 1 | 2 | 3;

export const MARKET_ASSETS = [
  "BTC",
  "ETH",
  "SOL",
  "XRP",
  "ADA",
  "DOGE",
  "LINK",
  "AVAX",
  "ARB",
  "OP",
  "SUI",
  "TON",
  "BNB",
] as const;

export type Asset = (typeof MARKET_ASSETS)[number];

export const CALENDAR_CATEGORIES = [
  "Macro",
  "ETF",
  "Regulación",
  "Upgrade",
  "Token unlock",
  "Listado",
  "Derivados",
  "Evento",
] as const;

export type CalendarCategory = (typeof CALENDAR_CATEGORIES)[number];

export const EVENT_TYPE_LABELS: Record<Locale, Record<EventType, string>> = {
  es: {
    regulation: "Regulación",
    etf: "ETF",
    hack: "Hack",
    listing: "Listado",
    macro: "Macro",
    upgrade: "Upgrade",
    other: "Otro",
  },
  en: {
    regulation: "Regulation",
    etf: "ETF",
    hack: "Hack",
    listing: "Listing",
    macro: "Macro",
    upgrade: "Upgrade",
    other: "Other",
  },
};

export const SENTIMENT_LABELS: Record<Locale, Record<Sentiment, string>> = {
  es: {
    bullish: "Alcista",
    bearish: "Bajista",
    neutral: "Neutral",
  },
  en: {
    bullish: "Bullish",
    bearish: "Bearish",
    neutral: "Neutral",
  },
};

export const IMPACT_LABELS: Record<Locale, Record<ImpactLevel, string>> = {
  es: {
    1: "Bajo",
    2: "Medio",
    3: "Alto",
  },
  en: {
    1: "Low",
    2: "Medium",
    3: "High",
  },
};

export const CALENDAR_CATEGORY_LABELS: Record<Locale, Record<CalendarCategory, string>> = {
  es: {
    Macro: "Macro",
    ETF: "ETF",
    Regulación: "Regulación",
    Upgrade: "Upgrade",
    "Token unlock": "Token unlock",
    Listado: "Listado",
    Derivados: "Derivados",
    Evento: "Evento",
  },
  en: {
    Macro: "Macro",
    ETF: "ETF",
    Regulación: "Regulation",
    Upgrade: "Upgrade",
    "Token unlock": "Token unlock",
    Listado: "Listing",
    Derivados: "Derivatives",
    Evento: "Event",
  },
};

export interface Event {
  id: number;
  created_at: string;
  url: string;
  title: string;
  source: string;
  published_at: string;
  assets: string[];
  event_type: EventType;
  sentiment: Sentiment;
  impact_predicted: ImpactLevel;
  confidence: number;
  summary: string;
  price_t0: number | null;
  price_1h: number | null;
  price_24h: number | null;
  move_1h_pct: number | null;
  move_24h_pct: number | null;
}

export interface CalendarEvent {
  id: number;
  title: string;
  asset: string;
  category: string;
  scheduled_at: string;
  impact: ImpactLevel;
  source_url: string;
}

export interface MarketSnapshot {
  id: number;
  ts: string;
  fear_greed: number | null;
  btc_dominance: number | null;
  funding_btc: number | null;
  oi_btc: number | null;
}

export interface ImpactByLevel {
  impact_predicted: ImpactLevel;
  sample_size: number;
  avg_abs_move_1h: number;
  avg_abs_move_24h: number;
}

export interface ImpactStat {
  event_type: EventType;
  sample_size: number;
  avg_abs_move_1h: number;
  avg_abs_move_24h: number;
  /** null cuando no hay eventos direccionales medidos a 24 h */
  hit_rate_24h: number | null;
}

export type CalendarRange = "today" | "7d" | "30d";
export type SnapshotRange = "24h" | "7d";

export interface EventFilters {
  asset?: string;
  event_type?: EventType;
  sentiment?: Sentiment;
  min_impact?: ImpactLevel;
  search?: string;
  limit?: number;
  offset?: number;
  /** Idioma del texto devuelto; por defecto "es". */
  locale?: Locale;
}

export interface CalendarFilters {
  range?: CalendarRange;
  asset?: string;
  category?: string;
  min_impact?: ImpactLevel;
  /** Idioma del texto devuelto; por defecto "es". */
  locale?: Locale;
}

/* -------------------------------------------------------------------------- */
/*                                  Fixtures                                  */
/* -------------------------------------------------------------------------- */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const NOW = Date.now();

const BASE_PRICES: Record<string, number> = {
  BTC: 101_254,
  ETH: 3_742,
  SOL: 198.4,
  XRP: 2.42,
  ADA: 0.86,
  DOGE: 0.34,
  LINK: 24.8,
  AVAX: 41.6,
  ARB: 0.92,
  OP: 2.05,
  SUI: 3.62,
  TON: 5.85,
  BNB: 641,
};

/** Texto de fixture en los dos idiomas que expone la app. */
type LocalizedText = { es: string; en: string };

interface EventSeed {
  ageMin: number;
  title: LocalizedText;
  source: string;
  url: string;
  assets: string[];
  event_type: EventType;
  sentiment: Sentiment;
  impact: ImpactLevel;
  confidence: number;
  summary: LocalizedText;
  /** [movimiento a +1 h, movimiento a +24 h] en porcentaje */
  moves?: [number, number | null] | null;
}

const EVENT_SEEDS: EventSeed[] = [
  {
    ageMin: 12,
    title: {
      es: "BlackRock amplía su ETF de Bitcoin con una clase de acciones institucional",
      en: "BlackRock expands its Bitcoin ETF with an institutional share class",
    },
    source: "CoinDesk",
    url: "https://www.coindesk.com/markets/blackrock-bitcoin-etf-institutional-share-class",
    assets: ["BTC"],
    event_type: "etf",
    sentiment: "bullish",
    impact: 3,
    confidence: 0.94,
    summary: {
      es: "El nuevo vehículo apunta a asignadores institucionales y amplía el acceso al ETF spot más grande del mercado.",
      en: "The new vehicle targets institutional allocators and widens access to the market's largest spot ETF.",
    },
  },
  {
    ageMin: 28,
    title: {
      es: "La SEC vuelve a postergar su decisión sobre el ETF de XRP de Franklin Templeton",
      en: "SEC again delays its decision on Franklin Templeton's XRP ETF",
    },
    source: "The Block",
    url: "https://www.theblock.co/post/sec-delays-franklin-templeton-xrp-etf",
    assets: ["XRP"],
    event_type: "etf",
    sentiment: "bearish",
    impact: 2,
    confidence: 0.88,
    summary: {
      es: "El regulador pidió más tiempo para evaluar la propuesta, lo que extiende la incertidumbre sobre el vehículo.",
      en: "The regulator asked for more time to review the proposal, extending the uncertainty around the vehicle.",
    },
  },
  {
    ageMin: 47,
    title: {
      es: "Un exploit en un protocolo DeFi de Solana drena 12 millones de dólares",
      en: "Exploit on a Solana DeFi protocol drains $12 million",
    },
    source: "DL News",
    url: "https://www.dlnews.com/articles/defi/solana-defi-exploit-12-million",
    assets: ["SOL"],
    event_type: "hack",
    sentiment: "bearish",
    impact: 3,
    confidence: 0.96,
    summary: {
      es: "El ataque explotó una falla en el módulo de préstamos; el equipo pausó los retiros y pidió auditorías externas.",
      en: "The attack exploited a flaw in the lending module; the team paused withdrawals and called for external audits.",
    },
  },
  {
    ageMin: 65,
    title: {
      es: "Ethereum completa la prueba final de Pectra antes del despliegue en mainnet",
      en: "Ethereum completes Pectra's final test ahead of the mainnet rollout",
    },
    source: "Cointelegraph",
    url: "https://es.cointelegraph.com/news/ethereum-pectra-final-testnet",
    assets: ["ETH"],
    event_type: "upgrade",
    sentiment: "bullish",
    impact: 2,
    confidence: 0.85,
    summary: {
      es: "La actualización mejora la experiencia de las billeteras y eleva el límite de staking por validador.",
      en: "The upgrade improves the wallet experience and raises the staking limit per validator.",
    },
    moves: [0.85, null],
  },
  {
    ageMin: 100,
    title: {
      es: "Binance lista el token de un proyecto de infraestructura de datos",
      en: "Binance lists the token of a data infrastructure project",
    },
    source: "CryptoSlate",
    url: "https://cryptoslate.com/binance-lists-data-infrastructure-token",
    assets: ["TIA"],
    event_type: "listing",
    sentiment: "bullish",
    impact: 2,
    confidence: 0.8,
    summary: {
      es: "La cotización se abre con un par contra USDT y llega acompañada de un programa de market makers.",
      en: "Trading opens with a pair against USDT and comes with a market maker program.",
    },
    moves: [1.4, null],
  },
  {
    ageMin: 130,
    title: {
      es: "El IPC de EE. UU. sube 0,2% y alivia la presión sobre los activos de riesgo",
      en: "US CPI rises 0.2% and eases pressure on risk assets",
    },
    source: "Reuters",
    url: "https://www.reuters.com/markets/us/us-consumer-prices-october",
    assets: ["BTC", "ETH"],
    event_type: "macro",
    sentiment: "bullish",
    impact: 3,
    confidence: 0.91,
    summary: {
      es: "La inflación subyacente se mantuvo en línea con lo esperado y los futuros de tasas recortaron sus pérdidas.",
      en: "Core inflation stayed in line with expectations and rate futures pared their losses.",
    },
    moves: [0.95, null],
  },
  {
    ageMin: 175,
    title: {
      es: "MicroStrategy compra otros 5.200 BTC y eleva su tesorería",
      en: "MicroStrategy buys another 5,200 BTC and grows its treasury",
    },
    source: "Bitcoin Magazine",
    url: "https://bitcoinmagazine.com/markets/microstrategy-buys-5200-btc",
    assets: ["BTC"],
    event_type: "other",
    sentiment: "bullish",
    impact: 2,
    confidence: 0.86,
    summary: {
      es: "La compañía financió la compra con deuda convertible y ya acumula más de 400.000 bitcoin.",
      en: "The company funded the purchase with convertible debt and now holds more than 400,000 bitcoin.",
    },
    moves: [0.6, null],
  },
  {
    ageMin: 200,
    title: {
      es: "La CNMV advierte sobre una plataforma de inversión no registrada",
      en: "CNMV warns about an unregistered investment platform",
    },
    source: "CoinDesk",
    url: "https://www.coindesk.com/policy/cnmv-warns-unregistered-platform",
    assets: ["BTC"],
    event_type: "regulation",
    sentiment: "bearish",
    impact: 1,
    confidence: 0.72,
    summary: {
      es: "El supervisor español incluyó al sitio en su lista de advertencias por operar sin autorización.",
      en: "The Spanish watchdog added the site to its warning list for operating without authorization.",
    },
    moves: [-0.35, null],
  },
  {
    ageMin: 245,
    title: {
      es: "Solana supera los 4.000 TPS tras optimizar su cliente validador",
      en: "Solana tops 4,000 TPS after optimizing its validator client",
    },
    source: "Blockworks",
    url: "https://blockworks.co/news/solana-validator-client-throughput",
    assets: ["SOL"],
    event_type: "upgrade",
    sentiment: "bullish",
    impact: 1,
    confidence: 0.74,
    summary: {
      es: "La mejora reduce la latencia de confirmación y acerca a la red a su objetivo de rendimiento sostenido.",
      en: "The improvement cuts confirmation latency and brings the network closer to its sustained throughput target.",
    },
    moves: [0.42, null],
  },
  {
    ageMin: 312,
    title: {
      es: "Coinbase habilita opciones sobre ETH para clientes minoristas",
      en: "Coinbase enables ETH options for retail clients",
    },
    source: "The Block",
    url: "https://www.theblock.co/post/coinbase-retail-eth-options",
    assets: ["ETH"],
    event_type: "listing",
    sentiment: "bullish",
    impact: 2,
    confidence: 0.81,
    summary: {
      es: "El lanzamiento amplía la oferta de derivados del exchange y compite directo con las plataformas offshore.",
      en: "The launch broadens the exchange's derivatives lineup and competes head-on with offshore platforms.",
    },
    moves: [0.9, null],
  },
  {
    ageMin: 360,
    title: {
      es: "Un juez de Nueva York desestima parte de la demanda contra un exchange",
      en: "New York judge dismisses part of the lawsuit against an exchange",
    },
    source: "Reuters",
    url: "https://www.reuters.com/legal/new-york-judge-dismisses-exchange-case",
    assets: ["BNB", "BTC"],
    event_type: "regulation",
    sentiment: "bullish",
    impact: 2,
    confidence: 0.83,
    summary: {
      es: "La decisión reduce la exposición legal del exchange en EE. UU. y descomprime el riesgo regulatorio del sector.",
      en: "The ruling lowers the exchange's legal exposure in the US and relieves some of the sector's regulatory risk.",
    },
    moves: [0.55, null],
  },
  {
    ageMin: 450,
    title: {
      es: "La Reserva Federal mantiene las tasas y sugiere un recorte para diciembre",
      en: "Federal Reserve holds rates and hints at a December cut",
    },
    source: "Bloomberg",
    url: "https://www.bloomberg.com/news/articles/fed-holds-rates-december-cut",
    assets: ["BTC", "ETH"],
    event_type: "macro",
    sentiment: "bullish",
    impact: 3,
    confidence: 0.93,
    summary: {
      es: "El comunicado eliminó la referencia a una inflación persistente y abrió la puerta a un giro moderado.",
      en: "The statement dropped the reference to persistent inflation and opened the door to a dovish pivot.",
    },
    moves: [1.9, null],
  },
  {
    ageMin: 520,
    title: {
      es: "La stablecoin USDe supera los 5.000 millones en circulación",
      en: "USDe stablecoin passes $5 billion in circulation",
    },
    source: "Decrypt",
    url: "https://decrypt.co/news/usde-stablecoin-circulation-milestone",
    assets: ["ETH"],
    event_type: "other",
    sentiment: "neutral",
    impact: 1,
    confidence: 0.68,
    summary: {
      es: "El crecimiento del activo sintético refleja el apetito por rendimiento en dólares dentro de DeFi.",
      en: "The synthetic asset's growth reflects appetite for dollar yield inside DeFi.",
    },
    moves: [0.18, null],
  },
  {
    ageMin: 600,
    title: {
      es: "Hackean la billetera caliente de un exchange japonés: 30 millones sustraídos",
      en: "Japanese exchange's hot wallet hacked: $30 million stolen",
    },
    source: "CoinDesk",
    url: "https://www.coindesk.com/business/japanese-exchange-hot-wallet-hack",
    assets: ["BTC", "ETH"],
    event_type: "hack",
    sentiment: "bearish",
    impact: 3,
    confidence: 0.97,
    summary: {
      es: "La plataforma suspendió depósitos y retiros mientras investiga el movimiento de fondos hacia direcciones nuevas.",
      en: "The platform suspended deposits and withdrawals while it investigates funds moving to new addresses.",
    },
    moves: [-3.1, null],
  },
  {
    ageMin: 680,
    title: {
      es: "VanEck presenta un ETF de Solana ante la SEC",
      en: "VanEck files a Solana ETF with the SEC",
    },
    source: "The Block",
    url: "https://www.theblock.co/post/vaneck-solana-etf-filing",
    assets: ["SOL"],
    event_type: "etf",
    sentiment: "bullish",
    impact: 2,
    confidence: 0.82,
    summary: {
      es: "La solicitud incluye staking nativo y abre una nueva carrera entre emisores por el mercado de SOL.",
      en: "The filing includes native staking and kicks off a fresh race among issuers for the SOL market.",
    },
    moves: [1.2, null],
  },
  {
    ageMin: 770,
    title: {
      es: "Argentina regula el registro obligatorio de exchanges locales",
      en: "Argentina requires local exchanges to register",
    },
    source: "Cointelegraph",
    url: "https://es.cointelegraph.com/news/argentina-exchange-registry-regulation",
    assets: ["BTC"],
    event_type: "regulation",
    sentiment: "neutral",
    impact: 2,
    confidence: 0.77,
    summary: {
      es: "La norma exige capital mínimo y reportes de operaciones; el sector pide plazos de adaptación más amplios.",
      en: "The rule requires minimum capital and transaction reporting; the industry is asking for longer compliance deadlines.",
    },
    moves: [-0.4, null],
  },
  {
    ageMin: 850,
    title: {
      es: "Avalanche lanza una actualización que reduce el gas un 40%",
      en: "Avalanche ships an upgrade that cuts gas fees by 40%",
    },
    source: "CryptoSlate",
    url: "https://cryptoslate.com/avalanche-upgrade-cuts-gas-fees",
    assets: ["AVAX"],
    event_type: "upgrade",
    sentiment: "bullish",
    impact: 2,
    confidence: 0.79,
    summary: {
      es: "El cambio optimiza la ejecución de subnets y busca atraer aplicaciones de alto volumen a la red.",
      en: "The change streamlines subnet execution and aims to attract high-volume applications to the network.",
    },
    moves: [0.7, null],
  },
  {
    ageMin: 960,
    title: {
      es: "Un fondo soberano de Medio Oriente revela una posición en BTC",
      en: "Middle East sovereign fund discloses a BTC position",
    },
    source: "Bloomberg",
    url: "https://www.bloomberg.com/news/articles/sovereign-fund-bitcoin-position",
    assets: ["BTC"],
    event_type: "other",
    sentiment: "bullish",
    impact: 2,
    confidence: 0.84,
    summary: {
      es: "La divulgación en un informe trimestral confirma el interés de capital institucional de largo plazo.",
      en: "The disclosure in a quarterly report confirms long-term institutional interest.",
    },
    moves: [0.65, null],
  },
  {
    ageMin: 1105,
    title: {
      es: "Chainlink integra datos de mercado en una red de pagos institucional",
      en: "Chainlink integrates market data into an institutional payments network",
    },
    source: "Blockworks",
    url: "https://blockworks.co/news/chainlink-institutional-payments-network",
    assets: ["LINK"],
    event_type: "other",
    sentiment: "bullish",
    impact: 1,
    confidence: 0.73,
    summary: {
      es: "Los oráculos de la red alimentarán precios y referencias de liquidación para transferencias interbancarias.",
      en: "The network's oracles will feed prices and settlement references for interbank transfers.",
    },
    moves: [0.3, null],
  },
  {
    ageMin: 1240,
    title: {
      es: "La SEC emite una orden de cese contra un emisor de tokens no registrados",
      en: "SEC issues a cease-and-desist order against an unregistered token issuer",
    },
    source: "Reuters",
    url: "https://www.reuters.com/legal/sec-cease-and-desist-token-issuer",
    assets: ["BTC", "ETH"],
    event_type: "regulation",
    sentiment: "bearish",
    impact: 2,
    confidence: 0.8,
    summary: {
      es: "La medida apunta a la venta de tokens sin registro y refuerza la línea dura del regulador sobre ofertas iniciales.",
      en: "The action targets unregistered token sales and reinforces the regulator's hard line on initial offerings.",
    },
    moves: [-1.15, null],
  },
  {
    ageMin: 1350,
    title: {
      es: "Dogecoin cae tras la cancelación de un acuerdo de pagos",
      en: "Dogecoin falls after a payments deal is called off",
    },
    source: "Decrypt",
    url: "https://decrypt.co/news/dogecoin-payments-deal-cancelled",
    assets: ["DOGE"],
    event_type: "other",
    sentiment: "bearish",
    impact: 2,
    confidence: 0.7,
    summary: {
      es: "El socio comercial confirmó que el piloto no avanzará, lo que deja al token sin un catalizador de adopción cercano.",
      en: "The commercial partner confirmed the pilot won't move forward, leaving the token without a near-term adoption catalyst.",
    },
    moves: [-0.9, null],
  },
  {
    ageMin: 1560,
    title: {
      es: "Ethereum registra su mayor salida de ETH de exchanges en tres meses",
      en: "Ethereum posts its largest ETH exchange outflow in three months",
    },
    source: "CryptoSlate",
    url: "https://cryptoslate.com/ethereum-exchange-outflows-three-month-high",
    assets: ["ETH"],
    event_type: "other",
    sentiment: "bullish",
    impact: 3,
    confidence: 0.89,
    summary: {
      es: "Los retiros sugieren acumulación fuera de los exchanges, aunque el precio no acompañó en la primera jornada.",
      en: "The withdrawals suggest accumulation off exchanges, though price did not follow on the first day.",
    },
    moves: [1.4, -2.3],
  },
  {
    ageMin: 1740,
    title: {
      es: "El ETF spot de Bitcoin de BlackRock supera los 60.000 millones en activos",
      en: "BlackRock's spot Bitcoin ETF tops $60 billion in assets",
    },
    source: "CoinDesk",
    url: "https://www.coindesk.com/markets/blackrock-bitcoin-etf-60-billion",
    assets: ["BTC"],
    event_type: "etf",
    sentiment: "bullish",
    impact: 2,
    confidence: 0.9,
    summary: {
      es: "El hito consolida al fondo como el mayor vehículo de exposición a bitcoin del mercado regulado.",
      en: "The milestone cements the fund as the largest bitcoin exposure vehicle in the regulated market.",
    },
    moves: [0.8, 1.9],
  },
  {
    ageMin: 1920,
    title: {
      es: "Un tribunal europeo aclara el alcance de MiCA para stablecoins",
      en: "European court clarifies MiCA's scope for stablecoins",
    },
    source: "DL News",
    url: "https://www.dlnews.com/articles/regulation/eu-court-mica-stablecoins",
    assets: ["BTC"],
    event_type: "regulation",
    sentiment: "neutral",
    impact: 1,
    confidence: 0.69,
    summary: {
      es: "La sentencia precisa qué emisores deben obtener licencia y deja dudas sobre los tokens algorítmicos.",
      en: "The ruling spells out which issuers need a license and leaves open questions on algorithmic tokens.",
    },
    moves: [0.3, -1.2],
  },
  {
    ageMin: 2100,
    title: {
      es: "Upbit suspende retiros de una red por tareas de mantenimiento",
      en: "Upbit suspends withdrawals on a network for maintenance",
    },
    source: "The Block",
    url: "https://www.theblock.co/post/upbit-network-maintenance-withdrawals",
    assets: ["XRP"],
    event_type: "other",
    sentiment: "neutral",
    impact: 2,
    confidence: 0.66,
    summary: {
      es: "El exchange surcoreano informó una pausa temporal y aclaró que los fondos de los usuarios están respaldados.",
      en: "The South Korean exchange announced a temporary pause and clarified that user funds are fully backed.",
    },
    moves: [-0.5, 0.35],
  },
  {
    ageMin: 2280,
    title: {
      es: "Cardano activa su hard fork Chang 2 y mejora la escalabilidad",
      en: "Cardano activates its Chang 2 hard fork and improves scalability",
    },
    source: "Cointelegraph",
    url: "https://es.cointelegraph.com/news/cardano-chang-2-hard-fork",
    assets: ["ADA"],
    event_type: "upgrade",
    sentiment: "bullish",
    impact: 2,
    confidence: 0.81,
    summary: {
      es: "La actualización habilita gobernanza on-chain y prepara la red para contratos más complejos.",
      en: "The upgrade enables on-chain governance and prepares the network for more complex contracts.",
    },
    moves: [1.1, -1.8],
  },
  {
    ageMin: 2460,
    title: {
      es: "Un investigador descubre una vulnerabilidad crítica en un puente entre cadenas",
      en: "Researcher finds a critical vulnerability in a cross-chain bridge",
    },
    source: "Decrypt",
    url: "https://decrypt.co/news/bridge-critical-vulnerability-disclosure",
    assets: ["ARB", "LINK"],
    event_type: "hack",
    sentiment: "bearish",
    impact: 3,
    confidence: 0.92,
    summary: {
      es: "El fallo permitía falsificar mensajes entre redes; el equipo aplicó un parche de emergencia antes de un exploit.",
      en: "The flaw allowed forged messages between networks; the team shipped an emergency patch before an exploit landed.",
    },
    moves: [-2.0, -3.8],
  },
  {
    ageMin: 2640,
    title: {
      es: "La inflación de la eurozona se enfría y el mercado cripto reacciona al alza",
      en: "Eurozone inflation cools and crypto markets rally",
    },
    source: "Reuters",
    url: "https://www.reuters.com/markets/europe/eurozone-inflation-cools-october",
    assets: ["BTC"],
    event_type: "macro",
    sentiment: "bullish",
    impact: 2,
    confidence: 0.85,
    summary: {
      es: "El dato refuerza las expectativas de recortes del BCE y mejora el apetito global por riesgo.",
      en: "The reading reinforces expectations of ECB cuts and lifts global appetite for risk.",
    },
    moves: [0.7, 1.4],
  },
  {
    ageMin: 2880,
    title: {
      es: "Binance Futures lanza contratos perpetuos de un nuevo activo",
      en: "Binance Futures launches perpetual contracts on a new asset",
    },
    source: "CryptoSlate",
    url: "https://cryptoslate.com/binance-futures-new-perpetual-contract",
    assets: ["SUI"],
    event_type: "listing",
    sentiment: "bullish",
    impact: 1,
    confidence: 0.75,
    summary: {
      es: "El contrato llega con apalancamiento de hasta 50x y suma liquidez al mercado de derivados del token.",
      en: "The contract offers leverage of up to 50x and adds liquidity to the token's derivatives market.",
    },
    moves: [0.6, -0.9],
  },
  {
    ageMin: 3120,
    title: {
      es: "Bitcoin supera los 100.000 dólares por primera vez en dos semanas",
      en: "Bitcoin tops $100,000 for the first time in two weeks",
    },
    source: "CoinDesk",
    url: "https://www.coindesk.com/markets/bitcoin-reclaims-100000",
    assets: ["BTC"],
    event_type: "other",
    sentiment: "bullish",
    impact: 3,
    confidence: 0.95,
    summary: {
      es: "El movimiento rompió una resistencia clave y reactivó las entradas hacia los fondos spot.",
      en: "The move broke a key resistance level and revived inflows into spot funds.",
    },
    moves: [2.1, 3.9],
  },
  {
    ageMin: 3420,
    title: {
      es: "Un token unlock liberará el 8% del suministro de Arbitrum",
      en: "A token unlock will release 8% of Arbitrum's supply",
    },
    source: "The Block",
    url: "https://www.theblock.co/post/arbitrum-token-unlock-8-percent",
    assets: ["ARB"],
    event_type: "other",
    sentiment: "bearish",
    impact: 2,
    confidence: 0.83,
    summary: {
      es: "La liberación equivale a unos 200 millones de dólares y presiona la oferta disponible del token.",
      en: "The release is worth roughly $200 million and weighs on the token's available supply.",
    },
    moves: [-1.0, -2.6],
  },
  {
    ageMin: 3690,
    title: {
      es: "La Fed publica las minutas de su última reunión",
      en: "Fed releases minutes from its latest meeting",
    },
    source: "Bloomberg",
    url: "https://www.bloomberg.com/news/articles/fed-minutes-latest-meeting",
    assets: ["BTC"],
    event_type: "macro",
    sentiment: "neutral",
    impact: 2,
    confidence: 0.71,
    summary: {
      es: "Los miembros mostraron divisiones sobre el ritmo de recortes; el mercado no encontró una señal clara.",
      en: "Members were split on the pace of cuts; the market found no clear signal.",
    },
    moves: [0.15, -0.3],
  },
  {
    ageMin: 3960,
    title: {
      es: "Un exchange descentralizado sufre un ataque de gobernanza",
      en: "A decentralized exchange suffers a governance attack",
    },
    source: "DL News",
    url: "https://www.dlnews.com/articles/defi/dex-governance-attack",
    assets: ["OP"],
    event_type: "hack",
    sentiment: "bearish",
    impact: 3,
    confidence: 0.9,
    summary: {
      es: "Un actor acumuló votos y aprobó una propuesta que transfiere fondos del tesoro a una billetera externa.",
      en: "An actor accumulated votes and passed a proposal moving treasury funds to an external wallet.",
    },
    moves: [-1.7, -2.9],
  },
  {
    ageMin: 4260,
    title: {
      es: "Ripple firma una alianza con un banco asiático para pagos transfronterizos",
      en: "Ripple signs a partnership with an Asian bank for cross-border payments",
    },
    source: "Cointelegraph",
    url: "https://es.cointelegraph.com/news/ripple-asian-bank-cross-border-payments",
    assets: ["XRP"],
    event_type: "other",
    sentiment: "bullish",
    impact: 1,
    confidence: 0.78,
    summary: {
      es: "La integración usará el token para liquidar transferencias entre corredores de la región.",
      en: "The integration will use the token to settle transfers between brokers in the region.",
    },
    moves: [0.25, 0.8],
  },
  {
    ageMin: 4560,
    title: {
      es: "La SEC aprueba el ETF combinado de Bitcoin y Ethereum de Bitwise",
      en: "SEC approves Bitwise's combined Bitcoin and Ethereum ETF",
    },
    source: "Reuters",
    url: "https://www.reuters.com/markets/sec-approves-bitwise-combined-etf",
    assets: ["BTC", "ETH"],
    event_type: "etf",
    sentiment: "bullish",
    impact: 3,
    confidence: 0.94,
    summary: {
      es: "El vehículo permite una exposición balanceada a las dos mayores criptomonedas dentro de una cuenta regulada.",
      en: "The vehicle offers balanced exposure to the two largest cryptocurrencies inside a regulated account.",
    },
    moves: [1.9, -1.4],
  },
  {
    ageMin: 4920,
    title: {
      es: "Un informe de Glassnode muestra acumulación de ballenas de BTC",
      en: "Glassnode report shows BTC whale accumulation",
    },
    source: "Bitcoin Magazine",
    url: "https://bitcoinmagazine.com/markets/glassnode-bitcoin-whale-accumulation",
    assets: ["BTC"],
    event_type: "other",
    sentiment: "bullish",
    impact: 1,
    confidence: 0.7,
    summary: {
      es: "Las direcciones con más de 1.000 BTC volvieron a comprar después de seis semanas de distribución.",
      en: "Addresses holding more than 1,000 BTC started buying again after six weeks of distribution.",
    },
    moves: [0.6, 1.2],
  },
  {
    ageMin: 5220,
    title: {
      es: "Solana sufre una interrupción parcial de la red durante 40 minutos",
      en: "Solana suffers a partial network outage for 40 minutes",
    },
    source: "The Block",
    url: "https://www.theblock.co/post/solana-network-partial-outage",
    assets: ["SOL"],
    event_type: "other",
    sentiment: "bearish",
    impact: 1,
    confidence: 0.76,
    summary: {
      es: "Los validadores se coordinaron para reiniciar el consenso; los bloques se reanudaron sin pérdida de fondos.",
      en: "Validators coordinated to restart consensus; blocks resumed with no loss of funds.",
    },
    moves: [-0.5, -1.0],
  },
  {
    ageMin: 5700,
    title: {
      es: "El Banco de Japón mantiene su política y el yen se debilita",
      en: "Bank of Japan holds policy steady and the yen weakens",
    },
    source: "Bloomberg",
    url: "https://www.bloomberg.com/news/articles/boj-holds-policy-yen-weakens",
    assets: ["BTC"],
    event_type: "macro",
    sentiment: "neutral",
    impact: 2,
    confidence: 0.68,
    summary: {
      es: "La decisión sostiene el carry trade y mantiene el apetito por activos denominados en dólares.",
      en: "The decision keeps the carry trade alive and sustains appetite for dollar-denominated assets.",
    },
    moves: [0.2, 0.9],
  },
  {
    ageMin: 6180,
    title: {
      es: "Circle congela fondos vinculados a un hackeo de gran escala",
      en: "Circle freezes funds tied to a large-scale hack",
    },
    source: "Decrypt",
    url: "https://decrypt.co/news/circle-freezes-funds-linked-to-hack",
    assets: ["ETH"],
    event_type: "other",
    sentiment: "bearish",
    impact: 1,
    confidence: 0.72,
    summary: {
      es: "La emisora bloqueó direcciones asociadas al ataque y reabrió el debate sobre la censura en stablecoins.",
      en: "The issuer blocked addresses linked to the attack and reignited the debate over stablecoin censorship.",
    },
    moves: [-0.35, 0.6],
  },
  {
    ageMin: 6660,
    title: {
      es: "Kraken lanza una plataforma de staking institucional para ETH",
      en: "Kraken launches an institutional staking platform for ETH",
    },
    source: "Blockworks",
    url: "https://blockworks.co/news/kraken-institutional-eth-staking",
    assets: ["ETH"],
    event_type: "other",
    sentiment: "bullish",
    impact: 1,
    confidence: 0.74,
    summary: {
      es: "El servicio ofrece custodia separada y reportes de cumplimiento para fondos y tesorerías corporativas.",
      en: "The service offers segregated custody and compliance reporting for funds and corporate treasuries.",
    },
    moves: [0.2, 0.7],
  },
  {
    ageMin: 7140,
    title: {
      es: "Ethereum supera a Bitcoin en entradas de fondos por primera vez en el año",
      en: "Ethereum overtakes Bitcoin in fund inflows for the first time this year",
    },
    source: "CoinDesk",
    url: "https://www.coindesk.com/markets/ethereum-outpaces-bitcoin-fund-inflows",
    assets: ["ETH"],
    event_type: "other",
    sentiment: "bullish",
    impact: 2,
    confidence: 0.86,
    summary: {
      es: "Los inversores rotaron hacia ETH ante la expectativa de mejores rendimientos por staking.",
      en: "Investors rotated into ETH on expectations of better staking yields.",
    },
    moves: [0.75, 1.6],
  },
  {
    ageMin: 7680,
    title: {
      es: "La Unión Europea publica las guías técnicas finales de MiCA",
      en: "European Union publishes MiCA's final technical guidelines",
    },
    source: "DL News",
    url: "https://www.dlnews.com/articles/regulation/eu-mica-final-technical-standards",
    assets: ["BTC"],
    event_type: "regulation",
    sentiment: "neutral",
    impact: 2,
    confidence: 0.8,
    summary: {
      es: "Las guías aclaran requisitos de capital y divulgación para los emisores de tokens referenciados.",
      en: "The guidelines clarify capital and disclosure requirements for issuers of referenced tokens.",
    },
    moves: [0.1, -0.2],
  },
  {
    ageMin: 8160,
    title: {
      es: "Un protocolo de préstamos sufre una liquidación masiva de 200 millones",
      en: "A lending protocol suffers a $200 million liquidation cascade",
    },
    source: "The Block",
    url: "https://www.theblock.co/post/lending-protocol-200-million-liquidation",
    assets: ["ETH", "OP"],
    event_type: "hack",
    sentiment: "bearish",
    impact: 3,
    confidence: 0.91,
    summary: {
      es: "Una caída abrupta de garantías activó liquidaciones en cascada y dejó malos préstamos en el protocolo.",
      en: "A sharp drop in collateral triggered cascading liquidations and left bad debt on the protocol.",
    },
    moves: [-2.3, -4.4],
  },
  {
    ageMin: 8700,
    title: {
      es: "Toncoin integra pagos con una aplicación de mensajería masiva",
      en: "Toncoin integrates payments with a mass-market messaging app",
    },
    source: "CryptoSlate",
    url: "https://cryptoslate.com/toncoin-payments-messaging-app-integration",
    assets: ["TON"],
    event_type: "other",
    sentiment: "bullish",
    impact: 2,
    confidence: 0.79,
    summary: {
      es: "La integración permite enviar TON dentro del chat y suma un canal de distribución con millones de usuarios.",
      en: "The integration lets users send TON inside the chat and adds a distribution channel with millions of users.",
    },
    moves: [0.9, 1.9],
  },
];

function roundPrice(value: number): number {
  if (value >= 1_000) return Math.round(value);
  if (value >= 10) return Number(value.toFixed(2));
  return Number(value.toFixed(4));
}

/** Posición original de cada seed: de ahí salen los ids y el desvío de precios. */
const EVENT_INDEX = new Map<EventSeed, number>(
  EVENT_SEEDS.map((seed, index) => [seed, index]),
);

function localizeEvent(seed: EventSeed, locale: Locale): Event {
  const index = EVENT_INDEX.get(seed) ?? 0;
  const published = NOW - seed.ageMin * MINUTE;
  const mainAsset = seed.assets[0] ?? "BTC";
  const base = BASE_PRICES[mainAsset] ?? 100;
  const t0 = roundPrice(base * (1 + ((index % 7) - 3) * 0.0009));

  // Solo se publica una medición cuando la ventana de tiempo ya transcurrió.
  const canMeasure1h = seed.ageMin >= 60;
  const canMeasure24h = seed.ageMin >= 1440;
  const move1h = canMeasure1h ? (seed.moves?.[0] ?? null) : null;
  const move24h = canMeasure24h ? (seed.moves?.[1] ?? null) : null;

  return {
    id: 500 - index,
    created_at: new Date(published + 90_000).toISOString(),
    url: seed.url,
    title: seed.title[locale],
    source: seed.source,
    published_at: new Date(published).toISOString(),
    assets: seed.assets,
    event_type: seed.event_type,
    sentiment: seed.sentiment,
    impact_predicted: seed.impact,
    confidence: seed.confidence,
    summary: seed.summary[locale],
    price_t0: t0,
    price_1h: move1h === null ? null : roundPrice(t0 * (1 + move1h / 100)),
    price_24h: move24h === null ? null : roundPrice(t0 * (1 + move24h / 100)),
    move_1h_pct: move1h,
    move_24h_pct: move24h,
  };
}

/** Fixtures en español: las estadísticas de impacto no dependen del idioma. */
const EVENTS: Event[] = EVENT_SEEDS.map((seed) => localizeEvent(seed, "es"));

interface CalendarSeed {
  title: LocalizedText;
  asset: string;
  category: CalendarCategory;
  offsetHours: number;
  impact: ImpactLevel;
  source_url: string;
}

const CALENDAR_SEEDS: CalendarSeed[] = [
  {
    title: { es: "Publicación del IPC de EE. UU. (octubre)", en: "US CPI release (October)" },
    asset: "BTC",
    category: "Macro",
    offsetHours: 2.5,
    impact: 3,
    source_url: "https://www.bls.gov/news.release/cpi.nr0.htm",
  },
  {
    title: { es: "Vencimiento de opciones de BTC en Deribit", en: "BTC options expiry on Deribit" },
    asset: "BTC",
    category: "Derivados",
    offsetHours: 7,
    impact: 2,
    source_url: "https://www.deribit.com/statistics/BTC/options",
  },
  {
    title: { es: "Actualización de la red Solana v2.1", en: "Solana network upgrade v2.1" },
    asset: "SOL",
    category: "Upgrade",
    offsetHours: 11,
    impact: 2,
    source_url: "https://solana.com/news",
  },
  {
    title: {
      es: "Decisión de tasas de la Reserva Federal",
      en: "Federal Reserve rate decision",
    },
    asset: "BTC",
    category: "Macro",
    offsetHours: 26,
    impact: 3,
    source_url: "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm",
  },
  {
    title: {
      es: "Token unlock de Arbitrum (8% del suministro)",
      en: "Arbitrum token unlock (8% of supply)",
    },
    asset: "ARB",
    category: "Token unlock",
    offsetHours: 30,
    impact: 2,
    source_url: "https://arbitrum.foundation",
  },
  {
    title: { es: "Listado de nuevo par spot en Binance", en: "New spot pair listing on Binance" },
    asset: "SUI",
    category: "Listado",
    offsetHours: 34,
    impact: 1,
    source_url: "https://www.binance.com/en/support/announcement",
  },
  {
    title: { es: "Audiencia del caso SEC vs. Ripple", en: "SEC vs. Ripple hearing" },
    asset: "XRP",
    category: "Regulación",
    offsetHours: 49,
    impact: 3,
    source_url: "https://www.sec.gov/litigation",
  },
  {
    title: { es: "Datos de empleo no agrícola de EE. UU.", en: "US nonfarm payrolls" },
    asset: "BTC",
    category: "Macro",
    offsetHours: 53,
    impact: 3,
    source_url: "https://www.bls.gov/news.release/empsit.nr0.htm",
  },
  {
    title: { es: "Hard fork de Cardano (Chang 2)", en: "Cardano hard fork (Chang 2)" },
    asset: "ADA",
    category: "Upgrade",
    offsetHours: 58,
    impact: 2,
    source_url: "https://cardano.org",
  },
  {
    title: {
      es: "Actualización Pectra en Ethereum mainnet",
      en: "Pectra upgrade on Ethereum mainnet",
    },
    asset: "ETH",
    category: "Upgrade",
    offsetHours: 77,
    impact: 3,
    source_url: "https://ethereum.org/en/roadmap/pectra/",
  },
  {
    title: { es: "Inflación de la eurozona (octubre)", en: "Eurozone inflation (October)" },
    asset: "BTC",
    category: "Macro",
    offsetHours: 86,
    impact: 2,
    source_url: "https://ec.europa.eu/eurostat",
  },
  {
    title: {
      es: "Plazo de comentarios para el ETF de Solana",
      en: "Comment deadline for the Solana ETF",
    },
    asset: "SOL",
    category: "ETF",
    offsetHours: 120,
    impact: 2,
    source_url: "https://www.sec.gov/rules/sro",
  },
  {
    title: { es: "Actualización CCIP 2.0 de Chainlink", en: "Chainlink CCIP 2.0 upgrade" },
    asset: "LINK",
    category: "Upgrade",
    offsetHours: 134,
    impact: 1,
    source_url: "https://chain.link",
  },
  {
    title: {
      es: "Token unlock de Sui (3,5% del suministro)",
      en: "Sui token unlock (3.5% of supply)",
    },
    asset: "SUI",
    category: "Token unlock",
    offsetHours: 180,
    impact: 1,
    source_url: "https://sui.io",
  },
  {
    title: {
      es: "Decisión sobre el ETF de XRP de Franklin Templeton",
      en: "Decision on Franklin Templeton's XRP ETF",
    },
    asset: "XRP",
    category: "ETF",
    offsetHours: 240,
    impact: 3,
    source_url: "https://www.sec.gov/rules/sro",
  },
  {
    title: { es: "Breakpoint: conferencia de Solana", en: "Breakpoint: Solana conference" },
    asset: "SOL",
    category: "Evento",
    offsetHours: 260,
    impact: 2,
    source_url: "https://solana.com/breakpoint",
  },
  {
    title: { es: "Reunión del G20 sobre criptoactivos", en: "G20 meeting on crypto assets" },
    asset: "BTC",
    category: "Regulación",
    offsetHours: 330,
    impact: 1,
    source_url: "https://www.g20.org",
  },
  {
    title: {
      es: "Vencimiento trimestral de futuros de BTC",
      en: "Quarterly BTC futures expiry",
    },
    asset: "BTC",
    category: "Derivados",
    offsetHours: 420,
    impact: 3,
    source_url: "https://www.cmegroup.com/markets/cryptocurrencies/bitcoin/bitcoin.html",
  },
  {
    title: { es: "Actualización Durango 2 de Avalanche", en: "Avalanche Durango 2 upgrade" },
    asset: "AVAX",
    category: "Upgrade",
    offsetHours: 520,
    impact: 1,
    source_url: "https://www.avax.network",
  },
  {
    title: { es: "Datos del PCE de EE. UU.", en: "US PCE data" },
    asset: "BTC",
    category: "Macro",
    offsetHours: 620,
    impact: 2,
    source_url: "https://www.bea.gov/data/personal-consumption-expenditures-price-index",
  },
  {
    title: {
      es: "Token unlock de TON (2% del suministro)",
      en: "TON token unlock (2% of supply)",
    },
    asset: "TON",
    category: "Token unlock",
    offsetHours: 700,
    impact: 1,
    source_url: "https://ton.org",
  },
];

/** Posición original de cada seed: define el id del evento de calendario. */
const CALENDAR_INDEX = new Map<CalendarSeed, number>(
  CALENDAR_SEEDS.map((seed, index) => [seed, index]),
);

function localizeCalendarEvent(seed: CalendarSeed, locale: Locale): CalendarEvent {
  const index = CALENDAR_INDEX.get(seed) ?? 0;

  return {
    id: 100 + index,
    title: seed.title[locale],
    asset: seed.asset,
    category: seed.category,
    scheduled_at: new Date(NOW + seed.offsetHours * HOUR).toISOString(),
    impact: seed.impact,
    source_url: seed.source_url,
  };
}

function mulberry32(seed: number) {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSnapshots(): MarketSnapshot[] {
  const random = mulberry32(20261120);
  const total = 168; // una semana, con resolución horaria
  const nullFunding = new Set([40, 95, 130]);
  const nullOi = new Set([60, 120]);

  const snapshots: MarketSnapshot[] = [];
  for (let i = 0; i < total; i += 1) {
    const ts = NOW - 8 * MINUTE - (total - 1 - i) * HOUR;
    const noise = random() - 0.5;

    const fear = Math.round(
      Math.min(84, Math.max(16, 46 + i * 0.1 + Math.sin(i / 19) * 9 + noise * 3.2)),
    );
    const dominance = Number(
      Math.min(59.5, Math.max(52.5, 55.6 + Math.sin(i / 31) * 0.85 + noise * 0.22)).toFixed(2),
    );
    const funding = Number(
      (0.0105 + Math.sin(i / 17) * 0.0062 + noise * 0.0038).toFixed(4),
    );
    const oi = Math.round(36.2e9 + i * 27e6 + Math.sin(i / 12) * 1.1e9 + noise * 0.5e9);

    snapshots.push({
      id: 1_000 + i,
      ts: new Date(ts).toISOString(),
      fear_greed: fear,
      btc_dominance: dominance,
      funding_btc: nullFunding.has(i) ? null : funding,
      oi_btc: nullOi.has(i) ? null : oi,
    });
  }
  return snapshots;
}

const SNAPSHOTS = buildSnapshots();

/* -------------------------------------------------------------------------- */
/*                              Helpers de cálculo                            */
/* -------------------------------------------------------------------------- */

function average(values: number[]): number {
  if (values.length === 0) return 0;
  const total = values.reduce((sum, value) => sum + value, 0);
  return Number((total / values.length).toFixed(3));
}

function normalized(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function buildImpactByLevel(events: Event[]): ImpactByLevel[] {
  return ([1, 2, 3] as ImpactLevel[]).map((level) => {
    // Misma lógica que la vista impact_by_level de Supabase:
    // la muestra se define por tener medición a +1 h.
    const measured = events.filter(
      (event) => event.impact_predicted === level && event.move_1h_pct !== null,
    );
    const moves1h = measured
      .map((event) => event.move_1h_pct)
      .filter((value): value is number => value !== null)
      .map(Math.abs);
    const moves24h = measured
      .map((event) => event.move_24h_pct)
      .filter((value): value is number => value !== null)
      .map(Math.abs);

    return {
      impact_predicted: level,
      sample_size: measured.length,
      avg_abs_move_1h: average(moves1h),
      avg_abs_move_24h: average(moves24h),
    };
  });
}

function buildImpactStats(events: Event[]): ImpactStat[] {
  return EVENT_TYPES.map((type) => {
    const measured = events.filter(
      (event) => event.event_type === type && event.move_1h_pct !== null,
    );
    const moves1h = measured
      .map((event) => event.move_1h_pct)
      .filter((value): value is number => value !== null)
      .map(Math.abs);
    const moves24h = measured
      .map((event) => event.move_24h_pct)
      .filter((value): value is number => value !== null)
      .map(Math.abs);

    const directional = measured.filter(
      (event) =>
        event.sentiment !== "neutral" &&
        event.move_24h_pct !== null &&
        event.move_24h_pct !== undefined,
    );
    const hits = directional.filter((event) => {
      const move = event.move_24h_pct ?? 0;
      return (
        (event.sentiment === "bullish" && move > 0) ||
        (event.sentiment === "bearish" && move < 0)
      );
    });

    return {
      event_type: type,
      sample_size: measured.length,
      avg_abs_move_1h: average(moves1h),
      avg_abs_move_24h: average(moves24h),
      hit_rate_24h:
        directional.length > 0
          ? Number((hits.length / directional.length).toFixed(3))
          : null,
    };
  });
}

const IMPACT_BY_LEVEL = buildImpactByLevel(EVENTS);
const IMPACT_STATS = buildImpactStats(EVENTS);

/* -------------------------------------------------------------------------- */
/*                          Fuente estática (JSON público)                    */
/* -------------------------------------------------------------------------- */

const staticJsonCache = new Map<string, Promise<unknown>>();

async function fetchStaticJson<T>(fileName: string): Promise<T> {
  const key = `${DATA_BASE_URL}/${fileName}`;
  const cached = staticJsonCache.get(key);
  if (cached) return cached as Promise<T>;

  const request = (async () => {
    const response = await fetch(key, { headers: { Accept: "application/json" } });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} al cargar ${key}`);
    }
    return (await response.json()) as T;
  })().catch((error) => {
    staticJsonCache.delete(key);
    throw error;
  });

  staticJsonCache.set(key, request);
  return request;
}

function warnFallback(source: DataSource, reason: unknown): void {
  const message = reason instanceof Error ? reason.message : String(reason);
  console.warn(`[Argos Signal] Fuente "${source}" no disponible (${message}). Usando mock.`);
}

function staticEvents(filters: EventFilters): Promise<Event[]> {
  return fetchStaticJson<EventRow[]>("events.json").then((rows) => {
    const {
      asset,
      event_type,
      sentiment,
      min_impact,
      search,
      limit = 20,
      offset = 0,
      locale = "es",
    } = filters;

    const needle = search?.trim() ? normalized(search.trim()) : "";

    return rows
      .map((row) => mapEvent(row, locale))
      .filter((event) => {
        if (asset && !event.assets.includes(asset)) return false;
        if (event_type && event.event_type !== event_type) return false;
        if (sentiment && event.sentiment !== sentiment) return false;
        if (min_impact && event.impact_predicted < min_impact) return false;
        if (needle) {
          const row = rows.find((candidate) => asNumber(candidate.id, -1) === event.id);
          const haystack = normalized(
            [
              event.title,
              asText(row?.title_en, ""),
              event.summary,
              asText(row?.summary_en, ""),
              event.source,
              ...event.assets,
            ].join(" "),
          );
          if (!haystack.includes(needle)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.published_at).getTime() - new Date(a.published_at).getTime(),
      )
      .slice(offset, offset + limit)
      .map((event) => ({ ...event, assets: [...event.assets] }));
  });
}

function staticCalendarEvents(filters: CalendarFilters): Promise<CalendarEvent[]> {
  return fetchStaticJson<CalendarEventRow[]>("calendar-events.json").then((rows) => {
    const { range = "7d", asset, category, min_impact, locale = "es" } = filters;
    const now = Date.now();
    const endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 59, 999);
    const upperBound =
      range === "today" ? endOfToday.getTime() : now + (range === "7d" ? 7 : 30) * DAY;

    const deduped = new Map<string, CalendarEvent>();
    for (const row of rows) {
      const event = mapCalendarEvent(row, locale);
      // Stable dedupe key: normalized title + asset + category (defensive against duplicate rows).
      const key = `${event.title.trim().toLowerCase()}||${String(event.asset).trim().toUpperCase()}||${String(event.category).trim().toLowerCase()}`;
      const prev = deduped.get(key);
      if (!prev) {
        deduped.set(key, event);
        continue;
      }
      const prevTime = new Date(prev.scheduled_at).getTime();
      const nextTime = new Date(event.scheduled_at).getTime();
      const keepNext =
        (!Number.isFinite(prevTime) && Number.isFinite(nextTime)) ||
        (Number.isFinite(prevTime) && Number.isFinite(nextTime) && nextTime < prevTime);
      if (keepNext) deduped.set(key, event);
    }

    return Array.from(deduped.values())
      .filter((event) => {
        const time = new Date(event.scheduled_at).getTime();
        if (time < now || time > upperBound) return false;
        if (asset && event.asset !== asset) return false;
        if (category && event.category !== category) return false;
        if (min_impact && event.impact < min_impact) return false;
        return true;
      })
      .sort(
        (a, b) =>
          new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime(),
      );
  });
}

function staticLatestSnapshot(): Promise<MarketSnapshot | null> {
  return fetchStaticJson<MarketSnapshotRow[]>("market-snapshots.json").then((rows) => {
    if (rows.length === 0) return null;
    const sorted = [...rows].sort(
      (a, b) => new Date(asText(b.ts, "")).getTime() - new Date(asText(a.ts, "")).getTime(),
    );
    return mapSnapshot(sorted[0]);
  });
}

function staticSnapshots(range: SnapshotRange): Promise<MarketSnapshot[]> {
  return fetchStaticJson<MarketSnapshotRow[]>("market-snapshots.json").then((rows) => {
    const now = Date.now();
    const span = range === "24h" ? DAY : 7 * DAY;
    return rows
      .map(mapSnapshot)
      .filter((snapshot) => new Date(snapshot.ts).getTime() >= now - span)
      .sort((a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime());
  });
}

function staticImpactByLevel(): Promise<ImpactByLevel[]> {
  return fetchStaticJson<ImpactByLevelRow[]>("impact-by-level.json").then((rows) => {
    const byLevel = new Map<ImpactLevel, ImpactByLevel>();
    for (const row of rows) {
      const level = asImpactLevel(row.impact_predicted);
      if (level === null) continue;
      byLevel.set(level, {
        impact_predicted: level,
        sample_size: asNumber(row.sample_size, 0),
        avg_abs_move_1h: nullableMetric(row.avg_abs_move_1h),
        avg_abs_move_24h: nullableMetric(row.avg_abs_move_24h),
      });
    }
    return IMPACT_LEVELS.map((level) => byLevel.get(level) ?? emptyImpactLevel(level));
  });
}

function staticImpactStats(): Promise<ImpactStat[]> {
  return fetchStaticJson<ImpactStatRow[]>("impact-stats.json").then((rows) => {
    const known = new Set<string>(EVENT_TYPES);
    const byType = new Map<EventType, ImpactStat>();
    for (const row of rows) {
      const type = typeof row.event_type === "string" ? row.event_type : "";
      if (!known.has(type)) continue;
      const eventType = type as EventType;
      byType.set(eventType, {
        event_type: eventType,
        sample_size: asNumber(row.sample_size, 0),
        avg_abs_move_1h: nullableMetric(row.avg_abs_move_1h),
        avg_abs_move_24h: nullableMetric(row.avg_abs_move_24h),
        hit_rate_24h: asNullableNumber(row.hit_rate_24h),
      });
    }
    return EVENT_TYPES.map((type) => byType.get(type) ?? emptyImpactStat(type));
  });
}

/* -------------------------------------------------------------------------- */
/*                         Simulación de red (solo mock)                      */
/* -------------------------------------------------------------------------- */

const LATENCY_MS = 320;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function maybeFail(): void {
  if (!import.meta.env.DEV || typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);
  if (params.get("mockError") === "1") {
    throw new Error("No pudimos conectar con la fuente de datos. Reintentá en unos segundos.");
  }
}

async function simulate<T>(payload: T): Promise<T> {
  await delay(LATENCY_MS);
  maybeFail();
  return payload;
}

function mockEvents(filters: EventFilters): Promise<Event[]> {
  const {
    asset,
    event_type,
    sentiment,
    min_impact,
    search,
    limit = 20,
    offset = 0,
    locale = "es",
  } = filters;

  const needle = search?.trim() ? normalized(search.trim()) : "";

  const filtered = EVENT_SEEDS.map((seed) => ({ seed, event: localizeEvent(seed, locale) }))
    .filter(({ seed, event }) => {
      if (asset && !event.assets.includes(asset)) return false;
      if (event_type && event.event_type !== event_type) return false;
      if (sentiment && event.sentiment !== sentiment) return false;
      if (min_impact && event.impact_predicted < min_impact) return false;
      if (needle) {
        // La búsqueda cubre los dos idiomas: un término en inglés también matchea en español.
        const haystack = normalized(
          [
            seed.title.es,
            seed.title.en,
            seed.summary.es,
            seed.summary.en,
            seed.source,
            ...seed.assets,
          ].join(" "),
        );
        if (!haystack.includes(needle)) return false;
      }
      return true;
    })
    .sort(
      (a, b) =>
        new Date(b.event.published_at).getTime() - new Date(a.event.published_at).getTime(),
    )
    .slice(offset, offset + limit)
    .map(({ event }) => ({ ...event, assets: [...event.assets] }));

  return simulate(filtered);
}

function mockCalendarEvents(filters: CalendarFilters): Promise<CalendarEvent[]> {
  const { range = "7d", asset, category, min_impact, locale = "es" } = filters;
  const now = Date.now();
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);

  const upperBound =
    range === "today"
      ? endOfToday.getTime()
      : now + (range === "7d" ? 7 : 30) * DAY;

  const filtered = CALENDAR_SEEDS.map((seed) => localizeCalendarEvent(seed, locale))
    .filter((event) => {
      const time = new Date(event.scheduled_at).getTime();
      if (time < now || time > upperBound) return false;
      if (asset && event.asset !== asset) return false;
      if (category && event.category !== category) return false;
      if (min_impact && event.impact < min_impact) return false;
      return true;
    })
    .sort(
      (a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime(),
    );

  return simulate(filtered);
}

function mockLatestSnapshot(): Promise<MarketSnapshot | null> {
  const latest = SNAPSHOTS[SNAPSHOTS.length - 1] ?? null;
  return simulate(latest ? { ...latest } : null);
}

function mockSnapshots(range: SnapshotRange): Promise<MarketSnapshot[]> {
  const now = Date.now();
  const span = range === "24h" ? DAY : 7 * DAY;
  const filtered = SNAPSHOTS.filter(
    (snapshot) => new Date(snapshot.ts).getTime() >= now - span,
  ).map((snapshot) => ({ ...snapshot }));
  return simulate(filtered);
}

function mockImpactByLevel(): Promise<ImpactByLevel[]> {
  return simulate(IMPACT_BY_LEVEL.map((row) => ({ ...row })));
}

function mockImpactStats(): Promise<ImpactStat[]> {
  return simulate(IMPACT_STATS.map((row) => ({ ...row })));
}

/* -------------------------------------------------------------------------- */
/*                      Mapeo defensivo de filas de Supabase                  */
/* -------------------------------------------------------------------------- */

/**
 * Las columnas de la DB son más laxas que los tipos públicos: `source`,
 * `published_at`, `event_type`, `sentiment`, `impact_predicted`, `confidence`,
 * etc. admiten null. Normalizamos lo que tiene un valor neutro honesto y
 * casteamos en el borde lo que no lo tiene; la UI aplica fallbacks legibles,
 * así una fila incompleta nunca rompe un componente.
 */
interface EventRow {
  id: unknown;
  created_at: unknown;
  url: unknown;
  title: unknown;
  title_en: unknown;
  source: unknown;
  published_at: unknown;
  assets: unknown;
  event_type: unknown;
  sentiment: unknown;
  impact_predicted: unknown;
  confidence: unknown;
  summary_es: unknown;
  summary_en: unknown;
  price_t0: unknown;
  price_1h: unknown;
  price_24h: unknown;
  move_1h_pct: unknown;
  move_24h_pct: unknown;
}

interface CalendarEventRow {
  id: unknown;
  title: unknown;
  title_en: unknown;
  asset: unknown;
  category: unknown;
  scheduled_at: unknown;
  impact: unknown;
  source_url: unknown;
}

interface MarketSnapshotRow {
  id: unknown;
  ts: unknown;
  fear_greed: unknown;
  btc_dominance: unknown;
  funding_btc: unknown;
  oi_btc: unknown;
}

interface ImpactByLevelRow {
  impact_predicted: unknown;
  sample_size: unknown;
  avg_abs_move_1h: unknown;
  avg_abs_move_24h: unknown;
}

interface ImpactStatRow {
  event_type: unknown;
  sample_size: unknown;
  avg_abs_move_1h: unknown;
  avg_abs_move_24h: unknown;
  hit_rate_24h: unknown;
}

function asText(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() !== "" ? value : fallback;
}

function asNullableNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function asNumber(value: unknown, fallback: number): number {
  return asNullableNumber(value) ?? fallback;
}

function asIsoDate(value: unknown, fallback: string): string {
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return value;
  }
  return fallback;
}

function castEventType(value: unknown): EventType {
  // Si la DB trae un tipo desconocido o null, la UI muestra "Otro".
  return value as EventType;
}

function castSentiment(value: unknown): Sentiment {
  // Si la DB trae un sentimiento desconocido o null, la UI muestra "Sin clasificar".
  return value as Sentiment;
}

function castImpact(value: unknown): ImpactLevel {
  // Si la DB trae 0, null o un valor fuera de 1..3, ImpactBadge lo tolera.
  return asNullableNumber(value) as unknown as ImpactLevel;
}

function asImpactLevel(value: unknown): ImpactLevel | null {
  const parsed = asNullableNumber(value);
  return parsed === 1 || parsed === 2 || parsed === 3 ? parsed : null;
}

/**
 * Las vistas devuelven null cuando todavía no hay mediciones, pero los tipos
 * públicos declaran `number`. Conservamos el null en runtime (formatPct y los
 * gráficos lo toleran) y casteamos en este borde.
 */
function nullableMetric(value: unknown): number {
  return asNullableNumber(value) as unknown as number;
}

function mapEvent(row: EventRow, locale: Locale): Event {
  const createdAt = asIsoDate(row.created_at, new Date().toISOString());

  return {
    id: asNumber(row.id, 0),
    created_at: createdAt,
    url: asText(row.url, ""),
    title:
      locale === "en"
        ? asText(row.title_en, asText(row.title, "Sin título"))
        : asText(row.title, "Sin título"),
    source: asText(row.source, "Fuente desconocida"),
    published_at: asIsoDate(row.published_at, createdAt),
    assets: Array.isArray(row.assets)
      ? row.assets.filter(
          (asset: unknown): asset is string =>
            typeof asset === "string" && asset.trim() !== "",
        )
      : [],
    event_type: castEventType(row.event_type),
    sentiment: castSentiment(row.sentiment),
    impact_predicted: castImpact(row.impact_predicted),
    confidence: asNumber(row.confidence, 0),
    summary:
      locale === "en"
        ? asText(row.summary_en, asText(row.summary_es, ""))
        : asText(row.summary_es, ""),
    price_t0: asNullableNumber(row.price_t0),
    price_1h: asNullableNumber(row.price_1h),
    price_24h: asNullableNumber(row.price_24h),
    move_1h_pct: asNullableNumber(row.move_1h_pct),
    move_24h_pct: asNullableNumber(row.move_24h_pct),
  };
}

function mapCalendarEvent(row: CalendarEventRow, locale: Locale): CalendarEvent {
  return {
    id: asNumber(row.id, 0),
    title:
      locale === "en"
        ? asText(row.title_en, asText(row.title, "Sin título"))
        : asText(row.title, "Sin título"),
    asset: asText(row.asset, "—"),
    category: asText(row.category, "Sin categoría"),
    scheduled_at: asIsoDate(row.scheduled_at, new Date().toISOString()),
    impact: castImpact(row.impact),
    source_url: asText(row.source_url, ""),
  };
}

function mapSnapshot(row: MarketSnapshotRow): MarketSnapshot {
  return {
    id: asNumber(row.id, 0),
    ts: asIsoDate(row.ts, new Date().toISOString()),
    fear_greed: asNullableNumber(row.fear_greed),
    btc_dominance: asNullableNumber(row.btc_dominance),
    funding_btc: asNullableNumber(row.funding_btc),
    oi_btc: asNullableNumber(row.oi_btc),
  };
}

const IMPACT_LEVELS: readonly ImpactLevel[] = [1, 2, 3];

/** La vista `impact_by_level` omite grupos vacíos; el gráfico necesita los 3. */
function emptyImpactLevel(level: ImpactLevel): ImpactByLevel {
  return {
    impact_predicted: level,
    sample_size: 0,
    avg_abs_move_1h: null as unknown as number,
    avg_abs_move_24h: null as unknown as number,
  };
}

/** La vista `impact_stats` solo devuelve tipos con muestra; completamos los 7. */
function emptyImpactStat(eventType: EventType): ImpactStat {
  return {
    event_type: eventType,
    sample_size: 0,
    avg_abs_move_1h: null as unknown as number,
    avg_abs_move_24h: null as unknown as number,
    hit_rate_24h: null,
  };
}

/**
 * PostgREST separa las condiciones de `.or()` por comas y agrupa con
 * paréntesis. Sacamos esos caracteres (y comillas/backslashes) para que el
 * término del usuario no pueda reescribir el filtro.
 */
function sanitizeSearchTerm(value: string | undefined): string {
  if (!value) return "";
  return value
    .replace(/[,()"\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Columnas que existen desde la primera versión de la base. */
const EVENT_COLUMNS = [
  "id",
  "created_at",
  "url",
  "title",
  "source",
  "published_at",
  "assets",
  "event_type",
  "sentiment",
  "impact_predicted",
  "confidence",
  "summary_es",
  "price_t0",
  "price_1h",
  "price_24h",
  "move_1h_pct",
  "move_24h_pct",
].join(", ");

/** Columnas en inglés: pueden no existir todavía en la base. */
const EVENT_COLUMNS_EN = "title_en, summary_en";

const CALENDAR_COLUMNS = "id, title, asset, category, scheduled_at, impact, source_url";
const CALENDAR_COLUMNS_EN = "title_en";

interface QueryError {
  code?: string;
  message?: string;
}

/** Forma mínima de una respuesta de PostgREST; las filas se castean al mapear. */
interface QueryResponse {
  data: unknown;
  error: QueryError | null;
}

function isMissingColumnError(error: QueryError): boolean {
  // PostgREST responde 42703 (undefined_column) cuando la columna no existe.
  return error.code === "42703" || /column .* does not exist/i.test(error.message ?? "");
}

/** Búsqueda libre sobre las columnas de texto, sumando inglés cuando está disponible. */
function eventSearchFilter(needle: string, withEnglish: boolean): string {
  const filters = [`title.ilike.%${needle}%`, `summary_es.ilike.%${needle}%`];

  if (withEnglish) {
    filters.push(`title_en.ilike.%${needle}%`, `summary_en.ilike.%${needle}%`);
  }

  return filters.join(",");
}

/**
 * Intenta la consulta con las columnas en inglés y, si la base todavía no las
 * tiene, la repite sin ellas. En ese caso el contenido vuelve en español.
 */
async function withEnglishColumns<T>(
  build: (withEnglish: boolean) => PromiseLike<QueryResponse>,
  locale: Locale,
  errorPrefix: string,
): Promise<{ rows: T[]; locale: Locale }> {
  let effectiveLocale = locale;
  let result = await build(true);

  if (result.error && isMissingColumnError(result.error)) {
    result = await build(false);
    effectiveLocale = "es";
  }

  if (result.error) {
    throw new Error(`${errorPrefix}: ${result.error.message}`);
  }

  return { rows: (result.data ?? []) as T[], locale: effectiveLocale };
}

/* -------------------------------------------------------------------------- */
/*                              API pública de datos                          */
/* -------------------------------------------------------------------------- */

export async function getEvents(filters: EventFilters = {}): Promise<Event[]> {
  if (DATA_SOURCE === "mock") return mockEvents(filters);

  if (DATA_SOURCE === "static") {
    try {
      return await staticEvents(filters);
    } catch (error) {
      warnFallback("static", error);
      return mockEvents(filters);
    }
  }

  const client = supabase;
  if (!isSupabaseConfigured || !client) {
    warnFallback("supabase", "VITE_SUPABASE_URL/ANON_KEY no configuradas");
    return mockEvents(filters);
  }

  const {
    asset,
    event_type,
    sentiment,
    min_impact,
    search,
    limit = 20,
    offset = 0,
    locale = "es",
  } = filters;

  const needle = sanitizeSearchTerm(search);

  const buildQuery = (withEnglish: boolean) => {
    let query = client
      .from("events")
      .select(withEnglish ? `${EVENT_COLUMNS}, ${EVENT_COLUMNS_EN}` : EVENT_COLUMNS)
      .order("published_at", { ascending: false, nullsFirst: false });

    if (asset) query = query.contains("assets", [asset]);
    if (event_type) query = query.eq("event_type", event_type);
    if (sentiment) query = query.eq("sentiment", sentiment);
    if (min_impact) query = query.gte("impact_predicted", min_impact);
    if (needle) query = query.or(eventSearchFilter(needle, withEnglish));

    return query.range(offset, offset + limit - 1);
  };

  const { rows, locale: resolvedLocale } = await withEnglishColumns<EventRow>(
    buildQuery,
    locale,
    "No pudimos cargar las señales",
  );

  return rows.map((row) => mapEvent(row, resolvedLocale));
}

export async function getCalendarEvents(filters: CalendarFilters = {}): Promise<CalendarEvent[]> {
  if (DATA_SOURCE === "mock") return mockCalendarEvents(filters);

  if (DATA_SOURCE === "static") {
    try {
      return await staticCalendarEvents(filters);
    } catch (error) {
      warnFallback("static", error);
      return mockCalendarEvents(filters);
    }
  }

  const client = supabase;
  if (!isSupabaseConfigured || !client) {
    warnFallback("supabase", "VITE_SUPABASE_URL/ANON_KEY no configuradas");
    return mockCalendarEvents(filters);
  }

  const { range = "7d", asset, category, min_impact, locale = "es" } = filters;
  const now = new Date();
  const upperBound = new Date(now);

  if (range === "today") {
    upperBound.setHours(23, 59, 59, 999);
  } else {
    upperBound.setTime(now.getTime() + (range === "7d" ? 7 : 30) * DAY);
  }

  const buildQuery = (withEnglish: boolean) => {
    let query = client
      .from("calendar_events")
      .select(withEnglish ? `${CALENDAR_COLUMNS}, ${CALENDAR_COLUMNS_EN}` : CALENDAR_COLUMNS)
      .gte("scheduled_at", now.toISOString())
      .lte("scheduled_at", upperBound.toISOString())
      .order("scheduled_at", { ascending: true });

    if (asset) query = query.eq("asset", asset);
    if (category) query = query.eq("category", category);
    if (min_impact) query = query.gte("impact", min_impact);

    return query;
  };

  const { rows, locale: resolvedLocale } = await withEnglishColumns<CalendarEventRow>(
    buildQuery,
    locale,
    "No pudimos cargar el calendario",
  );

  return rows.map((row) => mapCalendarEvent(row, resolvedLocale));
}

export async function getLatestSnapshot(): Promise<MarketSnapshot | null> {
  if (DATA_SOURCE === "mock") return mockLatestSnapshot();

  if (DATA_SOURCE === "static") {
    try {
      return await staticLatestSnapshot();
    } catch (error) {
      warnFallback("static", error);
      return mockLatestSnapshot();
    }
  }

  if (!isSupabaseConfigured || !supabase) {
    warnFallback("supabase", "VITE_SUPABASE_URL/ANON_KEY no configuradas");
    return mockLatestSnapshot();
  }

  const { data, error } = await supabase
    .from("market_snapshots")
    .select("*")
    .order("ts", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`No pudimos cargar el último snapshot: ${error.message}`);
  }

  return data ? mapSnapshot(data as MarketSnapshotRow) : null;
}

export async function getSnapshots(range: SnapshotRange = "24h"): Promise<MarketSnapshot[]> {
  if (DATA_SOURCE === "mock") return mockSnapshots(range);

  if (DATA_SOURCE === "static") {
    try {
      return await staticSnapshots(range);
    } catch (error) {
      warnFallback("static", error);
      return mockSnapshots(range);
    }
  }

  if (!isSupabaseConfigured || !supabase) {
    warnFallback("supabase", "VITE_SUPABASE_URL/ANON_KEY no configuradas");
    return mockSnapshots(range);
  }

  const span = range === "24h" ? DAY : 7 * DAY;
  const since = new Date(Date.now() - span).toISOString();

  const { data, error } = await supabase
    .from("market_snapshots")
    .select("*")
    .gte("ts", since)
    .order("ts", { ascending: true });

  if (error) {
    throw new Error(`No pudimos cargar la serie de snapshots: ${error.message}`);
  }

  return ((data ?? []) as MarketSnapshotRow[]).map(mapSnapshot);
}

export async function getImpactByLevel(): Promise<ImpactByLevel[]> {
  if (DATA_SOURCE === "mock") return mockImpactByLevel();

  if (DATA_SOURCE === "static") {
    try {
      return await staticImpactByLevel();
    } catch (error) {
      warnFallback("static", error);
      return mockImpactByLevel();
    }
  }

  if (!isSupabaseConfigured || !supabase) {
    warnFallback("supabase", "VITE_SUPABASE_URL/ANON_KEY no configuradas");
    return mockImpactByLevel();
  }

  const { data, error } = await supabase.from("impact_by_level").select("*");

  if (error) {
    throw new Error(`No pudimos cargar el impacto por nivel: ${error.message}`);
  }

  const byLevel = new Map<ImpactLevel, ImpactByLevel>();

  for (const row of (data ?? []) as ImpactByLevelRow[]) {
    const level = asImpactLevel(row.impact_predicted);
    if (level === null) continue;

    byLevel.set(level, {
      impact_predicted: level,
      sample_size: asNumber(row.sample_size, 0),
      avg_abs_move_1h: nullableMetric(row.avg_abs_move_1h),
      avg_abs_move_24h: nullableMetric(row.avg_abs_move_24h),
    });
  }

  return IMPACT_LEVELS.map((level) => byLevel.get(level) ?? emptyImpactLevel(level));
}

export async function getImpactStats(): Promise<ImpactStat[]> {
  if (DATA_SOURCE === "mock") return mockImpactStats();

  if (DATA_SOURCE === "static") {
    try {
      return await staticImpactStats();
    } catch (error) {
      warnFallback("static", error);
      return mockImpactStats();
    }
  }

  if (!isSupabaseConfigured || !supabase) {
    warnFallback("supabase", "VITE_SUPABASE_URL/ANON_KEY no configuradas");
    return mockImpactStats();
  }

  const { data, error } = await supabase.from("impact_stats").select("*");

  if (error) {
    throw new Error(`No pudimos cargar las estadísticas de impacto: ${error.message}`);
  }

  const known = new Set<string>(EVENT_TYPES);
  const byType = new Map<EventType, ImpactStat>();

  for (const row of (data ?? []) as ImpactStatRow[]) {
    const type = typeof row.event_type === "string" ? row.event_type : "";
    if (!known.has(type)) continue;

    const eventType = type as EventType;

    byType.set(eventType, {
      event_type: eventType,
      sample_size: asNumber(row.sample_size, 0),
      avg_abs_move_1h: nullableMetric(row.avg_abs_move_1h),
      avg_abs_move_24h: nullableMetric(row.avg_abs_move_24h),
      hit_rate_24h: asNullableNumber(row.hit_rate_24h),
    });
  }

  return EVENT_TYPES.map((type) => byType.get(type) ?? emptyImpactStat(type));
}
