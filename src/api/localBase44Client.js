import {
  createLocalEntity,
  LOCAL_ENTITY_NAMES,
} from "@/lib/localEntityStore";

export function createLocalBase44Client() {
  const entities = {};
  for (const name of LOCAL_ENTITY_NAMES) {
    entities[name] = createLocalEntity(name);
  }
  entities.Query = {
    async run() {
      throw new Error("Query.run is not available in local mode");
    },
  };

  const Core = {
    async UploadFile({ file }) {
      if (!file) return { file_url: "" };
      if (typeof file === "string") return { file_url: file };
      try {
        const url = URL.createObjectURL(file);
        return { file_url: url };
      } catch {
        return { file_url: "" };
      }
    },
    async InvokeLLM() {
      return { error: "Indisponível em modo local" };
    },
    async SendEmail() {
      return { ok: false };
    },
    async SendSMS() {
      return { ok: false };
    },
    async GenerateImage() {
      return { error: "Indisponível em modo local" };
    },
    async ExtractDataFromUploadedFile() {
      return {};
    },
  };

  return {
    entities,
    auth: {
      async me() {
        return {
          id: "local-dev",
          email: "dev@localhost",
          full_name: "Desenvolvimento local",
          user_type: "user",
        };
      },
      logout() {
        try {
          localStorage.removeItem("base44_access_token");
          const keys = Object.keys(localStorage);
          keys.forEach((k) => {
            if (k.startsWith("base44_")) localStorage.removeItem(k);
          });
        } catch (_) {}
      },
      redirectToLogin() {
        console.info("[modo local] redirectToLogin ignorado");
      },
      loginWithRedirect() {
        console.info("[modo local] loginWithRedirect ignorado");
      },
      async updateMe(data) {
        return { id: "local-dev", ...data };
      },
    },
    integrations: { Core },
    appLogs: {
      logUserInApp: async () => {},
    },
  };
}
