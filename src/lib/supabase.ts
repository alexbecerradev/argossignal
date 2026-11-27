/**
 * Cliente de Supabase de la app.
 *
 * Usa SIEMPRE la anon key (rol `anon`). RLS protege las lecturas públicas y
 * los datos de usuario. La `service_role` key es secreta y vive únicamente en
 * el pipeline (n8n).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

/** true solo cuando ambas variables de entorno están definidas y no vacías. */
export const isSupabaseConfigured: boolean = Boolean(url && anonKey);

/**
 * Cliente único de la app. Es `null` cuando falta configuración, y en ese caso
 * `src/lib/data.ts` cae a los fixtures en memoria. La sesión se persiste para
 * soportar Auth opcional sin romper las lecturas públicas anónimas.
 */
export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;
