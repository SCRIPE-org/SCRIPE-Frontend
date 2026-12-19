import { resolve } from "node:path";
import { defineConfig, loadEnv } from "vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import scripeServer from "./server/plugin";
import { PRE_PAINT_INIT_SCRIPT } from "./server/pre-paint";
import tsconfig from "./tsconfig.json";

// Use the same workspace and sub-module mapping as TypeScript, most specific first.
const alias = Object.entries(tsconfig.compilerOptions.paths)
  .filter(([key]) => !key.startsWith("vitest") && key.endsWith("/*"))
  .map(([key, [path]]) => ({
    find: key.slice(0, -2),
    replacement: resolve(import.meta.dirname, path.slice(0, -2)),
  }))
  .sort((a, b) => b.find.length - a.find.length);

export default defineConfig(({ mode, command, isPreview }) => {
  // Never spread process.env or server-only relay settings into browser code.
  const env = loadEnv(mode, import.meta.dirname, ["SCRIPE_", "NEXT_PUBLIC_", "VITE_"]);
  const target = env.SCRIPE_API_INTERNAL_URL || "http://localhost:5035";
  const browser = Object.fromEntries(
    Object.entries(env)
      .filter(([key]) => key.startsWith("NEXT_PUBLIC_"))
      .map(([key, value]) => ["VITE_" + key.slice(12), value]),
  );
  for (const [key, value] of Object.entries(env)) {
    if (key.startsWith("VITE_")) browser[key] = value;
  }
  // Use an explicit, opt-in local profile for the .NET development origin
  // policy. Never expose the internal relay address in browser configuration.
  const integration = mode === "integration" || mode === "development";
  const port = Number(process.env.PORT ?? "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error("Invalid PORT");
  browser.VITE_APP_URL ??= "http://localhost:" + port;
  browser.VITE_API_URL ??= integration
    ? "http://localhost:5035/api"
    : browser.VITE_APP_URL + "/api";
  const appOrigin = new URL(browser.VITE_APP_URL);
  if (integration || !["localhost", "127.0.0.1", "[::1]"].includes(appOrigin.hostname)) {
    for (const api of [browser.VITE_API_URL, browser.VITE_IDENTITY_API_URL]) {
      if (api && new URL(api).origin === appOrigin.origin) {
        throw new Error("Set a distinct public API origin for SCRIPE authentication redirects.");
      }
    }
  }
  Object.assign(process.env, env, browser);
  process.env.SCRIPE_API_INTERNAL_URL ??= target;
  const proxy = {
    "^/api(?:/|$)": { target: new URL(target).origin, changeOrigin: true },
    "^/hubs(?:/|$)": { target: new URL(target).origin, changeOrigin: true, ws: true },
  };
  return {
    plugins: [
      scripeServer(),
      {
        name: "scripe-pre-paint",
        transformIndexHtml: (html) =>
          html.replace("__SCRIPE_PRE_PAINT__", () => PRE_PAINT_INIT_SCRIPT),
      },
      tanstackRouter({
        target: "react",
        quoteStyle: "double",
        semicolons: true,
        autoCodeSplitting: true,
        routeFileIgnorePrefix: "-",
      }),
      react(),
    ],
    resolve: { alias },
    html: { cspNonce: "__SCRIPE_NONCE__" },
    define: {
      "process.env": JSON.stringify({
        ...browser,
        NODE_ENV: command === "serve" && !isPreview ? "development" : "production",
      }),
    },
    server: { port, strictPort: true, proxy },
    preview: { port, strictPort: true, proxy },
  };
});
