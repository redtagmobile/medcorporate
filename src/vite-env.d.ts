/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_TITLE?: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_SUPABASE_STORAGE_BUCKET?: string;
  readonly VITE_LOCAL_MODE?: string;
  readonly VITE_DATA_BACKEND?: string;
  readonly VITE_PACIENTE_CADASTRO_CLINIC_ID?: string;
  readonly VITE_BASE44_APP_ID?: string;
  readonly VITE_BASE44_BACKEND_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
