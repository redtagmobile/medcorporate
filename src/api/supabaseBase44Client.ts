import { LOCAL_ENTITY_NAMES, type LocalEntityName } from "@/lib/localEntityStore";
import {
  assertAllEntitiesMapped,
  createSupabaseEntity,
} from "@/lib/supabaseEntityStore";
import { getSupabase } from "@/lib/supabaseClient";

type SupabaseEntityApi = ReturnType<typeof createSupabaseEntity>;

export function createSupabaseBase44Client() {
  assertAllEntitiesMapped();

  const entities = {} as Record<LocalEntityName, SupabaseEntityApi> & {
    Query: { run: () => Promise<never> };
  };
  for (const name of LOCAL_ENTITY_NAMES) {
    entities[name] = createSupabaseEntity(name);
  }
  entities.Query = {
    async run() {
      throw new Error(
        "Query.run não está disponível; use RPC no Supabase se precisar."
      );
    },
  };

  const supabase = getSupabase();

  const Core = {
    async UploadFile({ file }: { file?: File | string | null }) {
      if (!file) return { file_url: "" };
      if (typeof file === "string") return { file_url: file };

      const bucket = import.meta.env.VITE_SUPABASE_STORAGE_BUCKET || "uploads";
      const safeName = (file.name || "file").replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${Date.now()}-${safeName}`;

      if (!supabase) {
        try {
          return { file_url: URL.createObjectURL(file) };
        } catch {
          return { file_url: "" };
        }
      }

      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(path, file, { upsert: false });

      if (error) {
        console.warn("[UploadFile] Storage Supabase falhou, usando blob URL:", error);
        try {
          return { file_url: URL.createObjectURL(file) };
        } catch {
          return { file_url: "" };
        }
      }

      const { data: pub } = supabase.storage.from(bucket).getPublicUrl(data.path);
      return { file_url: pub.publicUrl };
    },
    async InvokeLLM() {
      return { error: "Configure Edge Function ou integração externa" };
    },
    async SendEmail() {
      return { ok: false };
    },
    async SendSMS() {
      return { ok: false };
    },
    async GenerateImage() {
      return { error: "Indisponível" };
    },
    async ExtractDataFromUploadedFile() {
      return {};
    },
  };

  return {
    entities,
    auth: {
      async me() {
        if (!supabase) {
          return {
            id: "supabase-offline",
            email: "offline@local",
            full_name: "Supabase não configurado",
            user_type: "user",
          };
        }
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();
        if (error || !user) {
          return {
            id: "anon",
            email: null,
            full_name: null,
            user_type: "guest",
          };
        }
        return {
          id: user.id,
          email: user.email,
          full_name:
            (user.user_metadata?.full_name as string | undefined) ??
            (user.user_metadata?.name as string | undefined) ??
            user.email,
          user_type: "user",
        };
      },
      logout(redirectUrl?: string) {
        if (supabase) {
          void supabase.auth.signOut().catch(() => {});
        }
        try {
          localStorage.removeItem("base44_access_token");
        } catch {
          /* ignore */
        }
        if (redirectUrl && typeof redirectUrl === "string" && redirectUrl.length > 0) {
          window.location.href = redirectUrl;
        }
      },
      redirectToLogin() {
        console.info(
          "[MedCorporate] auth: configure login no Supabase (Email, Magic Link, OAuth em Authentication > Providers)."
        );
      },
      loginWithRedirect() {
        console.info(
          "[MedCorporate] auth: use supabase.auth.signInWithOtp / signInWithOAuth conforme seu fluxo."
        );
      },
      async updateMe(data: unknown) {
        if (!supabase) return { id: "anon", ...(typeof data === "object" && data ? data : {}) };
        const { data: res, error } = await supabase.auth.updateUser({
          data: typeof data === "object" && data !== null ? (data as Record<string, unknown>) : {},
        });
        if (error) throw error;
        const u = res.user;
        return {
          id: u.id,
          email: u.email,
          ...(u.user_metadata || {}),
        };
      },
    },
    integrations: { Core },
    appLogs: {
      logUserInApp: async () => {},
    },
  };
}
