/**
 * In-memory + localStorage collections for local / offline development.
 */

import { itemMatches, sortCollection } from "@/lib/entityFilters";

const STORAGE_KEY = "medcorporate_local_db_v1";

export const LOCAL_ENTITY_NAMES = [
  "Admin",
  "AccessLog",
  "Acompanhamento",
  "AnamneseModel",
  "Appointment",
  "Atestado",
  "Atendimento",
  "Clinic",
  "ClinicUser",
  "ContaPagar",
  "ContaReceber",
  "ConvenioEmpresa",
  "ConvenioServico",
  "Evolucao",
  "Pacote",
  "PacotePaciente",
  "Patient",
  "Produto",
  "Professional",
  "ProfissionalComissao",
  "Receita",
  "Service",
  "ServicoVinculado",
  "User",
] as const;

export type LocalEntityName = (typeof LOCAL_ENTITY_NAMES)[number];

type LocalRow = Record<string, unknown> & { id: string };

type LocalDb = { collections: Record<string, LocalRow[]> };

function readDb(): LocalDb {
  if (typeof localStorage === "undefined") {
    return { collections: {} };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as LocalDb;
  } catch (e) {
    console.warn("[localEntityStore] read failed", e);
  }
  return { collections: {} };
}

function writeDb(db: LocalDb): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (e) {
    console.warn("[localEntityStore] write failed", e);
  }
}

function ensureCollection(db: LocalDb, name: string): LocalRow[] {
  if (!db.collections[name]) db.collections[name] = [];
  return db.collections[name];
}

const cache = new Map<string, ReturnType<typeof buildApi>>();

function buildApi(collectionName: string) {
  return {
    async list(sortArg?: string, limitArg?: number) {
      const db = readDb();
      const col = ensureCollection(db, collectionName);
      const items = [...col];
      sortCollection(items, sortArg || "-created_date");
      if (typeof limitArg === "number" && limitArg >= 0) {
        return items.slice(0, limitArg);
      }
      return items;
    },

    async filter(query?: Record<string, unknown>, sortArg?: string) {
      const db = readDb();
      const col = ensureCollection(db, collectionName);
      const items = col.filter((row) => itemMatches(row, query));
      sortCollection(items, sortArg || "-created_date");
      return items;
    },

    async create(data: Record<string, unknown>) {
      const db = readDb();
      const col = ensureCollection(db, collectionName);
      const id =
        (data.id as string | undefined) ||
        (typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `id_${Date.now()}_${Math.random().toString(36).slice(2)}`);
      const row: LocalRow = {
        ...data,
        id,
        created_date: data.created_date || new Date().toISOString(),
      } as LocalRow;
      col.push(row);
      writeDb(db);
      return row;
    },

    async update(id: string, patch: Record<string, unknown>) {
      const db = readDb();
      const col = ensureCollection(db, collectionName);
      const idx = col.findIndex((r) => r.id === id);
      if (idx === -1) {
        throw new Error(`${collectionName}.update: not found ${id}`);
      }
      col[idx] = { ...col[idx], ...patch } as LocalRow;
      writeDb(db);
      return col[idx];
    },

    async delete(id: string) {
      const db = readDb();
      const col = ensureCollection(db, collectionName);
      const next = col.filter((r) => r.id !== id);
      if (next.length === col.length) {
        throw new Error(`${collectionName}.delete: not found ${id}`);
      }
      db.collections[collectionName] = next;
      writeDb(db);
    },
  };
}

export function createLocalEntity(collectionName: string) {
  if (cache.has(collectionName)) return cache.get(collectionName)!;
  const api = buildApi(collectionName);
  cache.set(collectionName, api);
  return api;
}
