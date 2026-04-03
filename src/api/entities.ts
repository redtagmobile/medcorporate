import { base44 } from "@/api/base44Client";

export const Query = base44.entities.Query;

/** Reexport do módulo auth do SDK / adaptadores (nome legado no app). */
export const User = base44.auth;
