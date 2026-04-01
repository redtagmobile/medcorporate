/** Shared list/filter/sort helpers for local and Supabase entity layers. */

export function fieldMatches(itemVal, condition) {
  if (
    condition !== null &&
    typeof condition === "object" &&
    !Array.isArray(condition) &&
    !(condition instanceof Date)
  ) {
    if ("$gt" in condition) {
      const nItem = Number(itemVal);
      const nCond = Number(condition.$gt);
      if (!Number.isNaN(nItem) && !Number.isNaN(nCond)) return nItem > nCond;
      return String(itemVal) > String(condition.$gt);
    }
    if ("$gte" in condition) {
      const nItem = Number(itemVal);
      const nCond = Number(condition.$gte);
      if (!Number.isNaN(nItem) && !Number.isNaN(nCond)) return nItem >= nCond;
      return String(itemVal) >= String(condition.$gte);
    }
    if ("$in" in condition) {
      return Array.isArray(condition.$in) && condition.$in.includes(itemVal);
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

export function itemMatches(item, query) {
  if (!query || Object.keys(query).length === 0) return true;
  for (const [key, expected] of Object.entries(query)) {
    const val = item[key];
    if (!fieldMatches(val, expected)) return false;
  }
  return true;
}

export function sortCollection(items, sortArg) {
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
