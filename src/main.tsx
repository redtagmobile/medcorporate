import React from "react";
import ReactDOM from "react-dom/client";
import App from "@/App";
import "@/index.css";

const appTitle = (import.meta.env.VITE_APP_TITLE || "").trim() || "Med Corporate";
document.title = appTitle;

const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error('Elemento raiz "#root" não encontrado no index.html');
}

ReactDOM.createRoot(rootEl).render(
  // <React.StrictMode>
  <App />
  // </React.StrictMode>,
);

if (import.meta.hot) {
  import.meta.hot.on("vite:beforeUpdate", () => {
    window.parent?.postMessage({ type: "sandbox:beforeUpdate" }, "*");
  });
  import.meta.hot.on("vite:afterUpdate", () => {
    window.parent?.postMessage({ type: "sandbox:afterUpdate" }, "*");
  });
}
