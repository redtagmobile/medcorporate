/**
 * Escolhe onde os dados e auth de app vivem:
 * - supabase: VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY (tem prioridade se configurado)
 * - local: VITE_LOCAL_MODE=true (localStorage)
 * - base44: SDK Base44 (legado)
 *
 * Forçar: VITE_DATA_BACKEND=supabase|local|base44
 */

export type DataBackend = "supabase" | "local" | "base44";

export function isSupabaseConfigured(): boolean {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  return Boolean(String(url || "").trim() && String(key || "").trim());
}

export function getDataBackend(): DataBackend {
  const forced = String(import.meta.env.VITE_DATA_BACKEND || "").toLowerCase();
  if (forced === "supabase" || forced === "local" || forced === "base44") {
    if (forced === "supabase" && !isSupabaseConfigured()) {
      console.warn(
        "[MedCorporate] VITE_DATA_BACKEND=supabase mas VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY ausentes."
      );
    }
    return forced;
  }
  if (isSupabaseConfigured()) return "supabase";
  if (import.meta.env.VITE_LOCAL_MODE === "true") return "local";
  return "base44";
}

export function isSupabaseBackend(): boolean {
  return getDataBackend() === "supabase";
}

export function isLocalBackend(): boolean {
  return getDataBackend() === "local";
}
