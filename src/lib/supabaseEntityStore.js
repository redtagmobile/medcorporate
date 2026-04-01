/**
 * Maps app entities to Supabase tables (colunas = schema em database/medcorporate_schema_completo.sql).
 */

import { getSupabase } from "@/lib/supabaseClient";
import { itemMatches, sortCollection } from "@/lib/entityFilters";
import { LOCAL_ENTITY_NAMES } from "@/lib/localEntityStore";

/** Entity class name -> Postgres table name */
export const ENTITY_TABLE_MAP = {
  Admin: "admins",
  AccessLog: "access_logs",
  Acompanhamento: "acompanhamentos",
  AnamneseModel: "anamnese_models",
  Appointment: "appointments",
  Atestado: "atestados",
  Atendimento: "atendimentos",
  Clinic: "clinics",
  ClinicUser: "clinic_users",
  ContaPagar: "contas_pagar",
  ContaReceber: "contas_receber",
  ConvenioEmpresa: "convenio_empresas",
  ConvenioServico: "convenio_servicos",
  Evolucao: "evolucoes",
  Pacote: "pacotes",
  PacotePaciente: "pacote_pacientes",
  Patient: "patients",
  Produto: "produtos",
  Professional: "professionals",
  ProfissionalComissao: "profissional_comissoes",
  Receita: "receitas",
  Service: "services",
  ServicoVinculado: "servicos_vinculados",
  User: "app_users",
};

const DEFAULT_FETCH_CAP = 12000;

export function fromRow(row) {
  if (!row) return null;
  if (row.payload != null && typeof row.payload === "object") {
    const p = { ...row.payload };
    return {
      ...p,
      id: row.id,
      created_date: p.created_date ?? row.created_date,
    };
  }
  const { payload: _legacy, ...rest } = row;
  return rest;
}

const cache = new Map();

export function createSupabaseEntity(entityName) {
  if (cache.has(entityName)) return cache.get(entityName);

  const table = ENTITY_TABLE_MAP[entityName];
  if (!table) {
    throw new Error(`[supabaseEntityStore] Unknown entity: ${entityName}`);
  }

  const api = {
    async list(sortArg, limitArg) {
      const supabase = getSupabase();
      if (!supabase) throw new Error("Supabase não configurado");

      const cap =
        typeof limitArg === "number" && limitArg >= 0
          ? Math.min(limitArg, DEFAULT_FETCH_CAP)
          : DEFAULT_FETCH_CAP;

      const { data, error } = await supabase
        .from(table)
        .select("*")
        .order("created_date", { ascending: false })
        .limit(cap);

      if (error) throw error;
      let items = (data || []).map(fromRow);
      sortCollection(items, sortArg || "-created_date");
      if (typeof limitArg === "number" && limitArg >= 0) {
        return items.slice(0, limitArg);
      }
      return items;
    },

    async filter(query, sortArg) {
      const supabase = getSupabase();
      if (!supabase) throw new Error("Supabase não configurado");

      const { data, error } = await supabase
        .from(table)
        .select("*")
        .order("created_date", { ascending: false })
        .limit(DEFAULT_FETCH_CAP);

      if (error) throw error;
      let items = (data || [])
        .map(fromRow)
        .filter((row) => itemMatches(row, query || {}));
      sortCollection(items, sortArg || "-created_date");
      return items;
    },

    async create(data) {
      const supabase = getSupabase();
      if (!supabase) throw new Error("Supabase não configurado");

      const id =
        data.id ||
        (typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `id_${Date.now()}_${Math.random().toString(36).slice(2)}`);

      const now = new Date().toISOString();
      const merged = {
        ...data,
        id,
        created_date: data.created_date || now,
        updated_date: data.updated_date || now,
      };

      const { data: inserted, error } = await supabase
        .from(table)
        .insert(merged)
        .select("*")
        .single();

      if (error) throw error;
      return fromRow(inserted);
    },

    async update(id, patch) {
      const supabase = getSupabase();
      if (!supabase) throw new Error("Supabase não configurado");

      const { data: row, error: fetchErr } = await supabase
        .from(table)
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (fetchErr) throw fetchErr;
      if (!row) {
        throw new Error(`${entityName}.update: not found ${id}`);
      }

      const current = fromRow(row);
      const next = { ...current, ...patch };
      const updatedAt = new Date().toISOString();
      const updatePayload = { ...patch, updated_date: updatedAt };

      const { error } = await supabase
        .from(table)
        .update(updatePayload)
        .eq("id", id);

      if (error) throw error;
      return { ...current, ...patch, updated_date: updatedAt };
    },

    async delete(id) {
      const supabase = getSupabase();
      if (!supabase) throw new Error("Supabase não configurado");

      const { data, error } = await supabase
        .from(table)
        .delete()
        .eq("id", id)
        .select("id");

      if (error) throw error;
      if (!data?.length) {
        throw new Error(`${entityName}.delete: not found ${id}`);
      }
    },
  };

  cache.set(entityName, api);
  return api;
}

export function assertAllEntitiesMapped() {
  for (const name of LOCAL_ENTITY_NAMES) {
    if (!ENTITY_TABLE_MAP[name]) {
      throw new Error(`ENTITY_TABLE_MAP falta entrada: ${name}`);
    }
  }
}
