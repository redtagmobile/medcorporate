import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const DEFAULT_APP_TITLE = "Med Corporate";

/** Evita quebra de markup se o título tiver & ou < > */
function escapeForHtmlTitle(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// https://vite.dev/config/
// Base44 Vite plugin removed: entities live in src/entities/*.js and local mode uses localStorage (VITE_LOCAL_MODE=true).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const rawTitle = (env.VITE_APP_TITLE || "").trim() || DEFAULT_APP_TITLE;
  const htmlTitle = escapeForHtmlTitle(rawTitle);

  return {
    plugins: [
      react(),
      {
        name: "html-app-title",
        transformIndexHtml(html) {
          return html.replace(
            /<title>[^<]*<\/title>/,
            `<title>${htmlTitle}</title>`
          );
        },
      },
    ],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
