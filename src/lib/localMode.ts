/**
 * When true, the app uses in-browser storage and mock auth — no Base44 API calls.
 * Set VITE_LOCAL_MODE=true in .env.development (included) or .env.local.
 */
export function isLocalMode(): boolean {
  return import.meta.env.VITE_LOCAL_MODE === "true";
}
