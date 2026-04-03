import { base44 } from "@/api/base44Client";

/** Core real + shims locais/Supabase (ex.: SendSMS não existe no tipo do SDK). */
type AppCore = typeof base44.integrations.Core & {
  SendSMS: (params?: unknown) => Promise<{ ok: boolean }>;
};

const Core = base44.integrations.Core as AppCore;

export { Core };

export const InvokeLLM = Core.InvokeLLM;

export const SendEmail = Core.SendEmail;

export const SendSMS = Core.SendSMS;

export const UploadFile = Core.UploadFile;

export const GenerateImage = Core.GenerateImage;

export const ExtractDataFromUploadedFile = Core.ExtractDataFromUploadedFile;
