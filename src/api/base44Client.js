import { createClient } from "@base44/sdk";
import { appParams } from "@/lib/app-params";
import { createLocalBase44Client } from "@/api/localBase44Client";
import { createSupabaseBase44Client } from "@/api/supabaseBase44Client";
import { getDataBackend } from "@/lib/dataBackend";

const backend = getDataBackend();

export const base44 =
  backend === "supabase"
    ? createSupabaseBase44Client()
    : backend === "local"
      ? createLocalBase44Client()
      : createClient({
          appId: appParams.appId,
          serverUrl: appParams.serverUrl,
          token: appParams.token,
          functionsVersion: appParams.functionsVersion,
          requiresAuth: false,
        });
