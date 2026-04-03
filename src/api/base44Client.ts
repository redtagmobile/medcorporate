import { createClient, type Base44Client } from "@base44/sdk";
import { appParams } from "@/lib/app-params";
import { createLocalBase44Client } from "@/api/localBase44Client";
import { createSupabaseBase44Client } from "@/api/supabaseBase44Client";
import { getDataBackend } from "@/lib/dataBackend";

const backend = getDataBackend();

/** Cliente de dados: Supabase, modo local ou SDK Base44 (legado). */
export const base44: Base44Client =
  backend === "supabase"
    ? (createSupabaseBase44Client() as unknown as Base44Client)
    : backend === "local"
      ? (createLocalBase44Client() as unknown as Base44Client)
      : createClient({
          appId: appParams.appId ?? "",
          serverUrl: appParams.serverUrl ?? undefined,
          token: appParams.token ?? undefined,
          functionsVersion: appParams.functionsVersion ?? undefined,
          requiresAuth: false,
        });
