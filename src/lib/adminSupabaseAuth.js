/**
 * Login de administrador contra a tabela public.admins (sem Supabase Auth).
 * Usa apenas a chave anônima + RLS — garanta políticas que permitam SELECT/UPDATE em admins.
 */

import { getSupabase } from "@/lib/supabaseClient";

function stripPassword(row) {
  if (!row || typeof row !== "object") return row;
  const { password: _p, ...rest } = row;
  return rest;
}

/**
 * @returns {Promise<{ ok: true, admin: object } | { ok: false, code: 'not_found'|'inactive'|'bad_password'|'config'|'network' }>}
 */
export async function authenticateAdminByTable(email, password) {
  const supabase = getSupabase();
  if (!supabase) {
    return { ok: false, code: "config" };
  }

  const em = String(email || "").trim();
  const pwd = String(password || "");

  if (!em || !pwd) {
    return { ok: false, code: "bad_password" };
  }

  try {
    const { data: rows, error } = await supabase
      .from("admins")
      .select("*")
      .ilike("email", em)
      .limit(2);

    if (error) {
      console.error("[adminSupabaseAuth]", error);
      return { ok: false, code: "network" };
    }

    const list = rows || [];
    const admin =
      list.find((a) => String(a.email || "").toLowerCase() === em.toLowerCase()) ||
      list[0];

    if (!admin) {
      return { ok: false, code: "not_found" };
    }

    if (admin.status !== "active") {
      return { ok: false, code: "inactive" };
    }

    if (admin.password !== pwd) {
      return { ok: false, code: "bad_password" };
    }

    const now = new Date().toISOString();
    const { error: upErr } = await supabase
      .from("admins")
      .update({ last_login: now, updated_date: now })
      .eq("id", admin.id);

    if (upErr) {
      console.warn("[adminSupabaseAuth] last_login update:", upErr);
    }

    const safe = stripPassword({ ...admin, last_login: now });
    return { ok: true, admin: safe };
  } catch (e) {
    console.error("[adminSupabaseAuth]", e);
    return { ok: false, code: "network" };
  }
}
