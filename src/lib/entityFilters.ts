/** Shared list/filter/sort helpers for local and Supabase entity layers. */

type FieldCondition = {
  $gt?: unknown;
  $gte?: unknown;
  $in?: unknown[];
};

export function fieldMatches(itemVal: unknown, condition: unknown): boolean {
  if (
    condition !== null &&
    typeof condition === "object" &&
    !Array.isArray(condition) &&
    !(condition instanceof Date)
  ) {
    const c = condition as FieldCondition;
    if ("$gt" in c && c.$gt !== undefined) {
      const nItem = Number(itemVal);
      const nCond = Number(c.$gt);
      if (!Number.isNaN(nItem) && !Number.isNaN(nCond)) return nItem > nCond;
      return String(itemVal) > String(c.$gt);
    }
    if ("$gte" in c && c.$gte !== undefined) {
      const nItem = Number(itemVal);
      const nCond = Number(c.$gte);
      if (!Number.isNaN(nItem) && !Number.isNaN(nCond)) return nItem >= nCond;
      return String(itemVal) >= String(c.$gte);
    }
    if ("$in" in c && Array.isArray(c.$in)) {
      return c.$in.includes(itemVal);
    }
    return false;
  }
  if (
    Array.isArray(itemVal) &&
    (typeof condition === "string" || typeof condition === "number")
  ) {
    return itemVal.includes(condition);
  }
  return itemVal === condition;
}

export function itemMatches(
  item: Record<string, unknown>,
  query: Record<string, unknown> | null | undefined
): boolean {
  if (!query || Object.keys(query).length === 0) return true;
  for (const [key, expected] of Object.entries(query)) {
    const val = item[key];
    if (!fieldMatches(val, expected)) return false;
  }
  return true;
}

export function sortCollection(
  items: Record<string, unknown>[],
  sortArg: string | null | undefined
): void {
  if (!sortArg || typeof sortArg !== "string") return;
  const desc = sortArg.startsWith("-");
  const field = desc ? sortArg.slice(1) : sortArg;
  items.sort((a, b) => {
    const av = a[field];
    const bv = b[field];
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    let cmp = 0;
    if (typeof av === "number" && typeof bv === "number") cmp = av - bv;
    else cmp = String(av).localeCompare(String(bv));
    return desc ? -cmp : cmp;
  });
}
