import { resolve } from "node:path";
import { defineConfig, loadEnv } from "vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { publicCompression } from "./server/public-compression.ts";
import scripeServer from "./server/plugin.ts";
import { PRE_PAINT_INIT_SCRIPT } from "./server/pre-paint.ts";
import tsconfig from "./tsconfig.json" with { type: "json" };

// Use the same workspace and sub-module mapping as TypeScript, most specific first.
const alias = Object.entries(tsconfig.compilerOptions.paths)
  .filter(([key]) => !key.startsWith("vitest") && key.endsWith("/*"))
  .map(([key, [path]]) => ({
    find: key.slice(0, -2),
    replacement: resolve(import.meta.dirname, path.slice(0, -2)),
  }))
  .sort((a, b) => b.find.length - a.find.length);

// Keep the login graph separate from workspace-only tools and translations.
const initial = {
  tags: ["$initial" as const],
  priority: 20,
  includeDependenciesRecursively: false,
};
const split = {
  entriesAware: true,
  minSize: 140_000,
  includeDependenciesRecursively: false,
  maxSize: 460_000,
};

export default defineConfig(({ mode, command, isPreview }) => {
  // Never spread process.env or server-only relay settings into browser code.
  const env = loadEnv(mode, import.meta.dirname, ["SCRIPE_", "VITE_"]);
  const target = env.SCRIPE_API_INTERNAL_URL || "http://localhost:5035";
  const browser = Object.fromEntries(
    Object.entries(env).filter(([key]) => key.startsWith("VITE_")),
  );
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
        // Split page views by route. Shared loading, error and not-found views
        // must be available even if the page chunk is slow or fails to load.
        codeSplittingOptions: { defaultBehavior: [["component"]] },
      }),
      react(),
      publicCompression(),
    ],
    resolve: {
      // XYFlow imports only the memo cache helper provided by React 19.
      alias: [
        { find: /^react-compiler-runtime$/, replacement: "react/compiler-runtime" },
        ...alias,
      ],
    },
    build: {
      // Single indivisible lazy `charts` chunk (`echarts/core` + `zrender`, ~549 kB raw / ~184 kB gzip)
      // avoids Rolldown circular ESM splitting; keep warning threshold just above it for `--strict`.
      chunkSizeWarningLimit: 600,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: "react", test: /\/node_modules\/(react|react-dom|scheduler)\//, ...initial },
              { name: "tanstack", test: /\/node_modules\/@tanstack\//, ...initial },
              {
                name: "motion",
                test: /\/node_modules\/(framer-motion|motion-dom|motion-utils)\//,
                ...initial,
              },
              { name: "validation", test: /\/node_modules\/zod\//, ...initial },
              { name: "transport", test: /\/node_modules\/axios\//, ...initial },
              {
                name: "core-locales",
                priority: 20,
                includeDependenciesRecursively: false,
                test: /\/core\/locales\/(en|ar)\.ts$/,
              },
              {
                name: "primitives",
                test: /\/node_modules\/(@radix-ui|@floating-ui|tailwind-merge|@base-ui)\//,
                ...initial,
              },
              {
                name: "utility",
                test: /\/node_modules\/(dompurify|date-fns|clsx|zustand)\//,
                ...initial,
              },
              {
                name: "startup",
                tags: ["$initial"],
                priority: 10,
                includeDependenciesRecursively: false,
                test: /\/node_modules\//,
              },
              {
                name: "app-core",
                tags: ["$initial"],
                priority: 5,
                includeDependenciesRecursively: false,
                test: /\/src\/core\//,
              },
              { ...split, name: "icons", test: /\/lucide-react\/dist\/esm\/icons\// },
              { ...split, name: "locales", test: /\/locales\/.*\.(en|ar)\.ts$/ },
              { ...split, name: "code-editor", test: /\/node_modules\/@(codemirror|lezer)\// },
              // Keep ProseMirror's eager data structures with the editor. Splitting
              // RopeSequence into the UI chunk creates a cycle during history initialization.
              {
                ...split,
                name: "rich-text",
                test: /\/node_modules\/(?:@tiptap\/|prosemirror-|rope-sequence\/|orderedmap\/)/,
              },
              { ...split, name: "flow", test: /\/node_modules\/@xyflow\// },
              // Keep ECharts, ZRender, and their recursive dep (`tslib`) indivisible in
              // one lazy chunk. Splitting across maxSize/entriesAware creates circular ESM
              // bindings (`TypeError: L is not a constructor` in zrender/lib/tool/color.js),
              // and `includeDependenciesRecursively: false` hoists `tslib.__extends` into
              // `chart-*.js` creating a 2-chunk cycle (`charts-*.js <-> chart-*.js`).
              {
                name: "charts",
                priority: 20,
                includeDependenciesRecursively: true,
                test: /\/node_modules\/(?:echarts|zrender)\//,
              },
            ],
          },
        },
      },
    },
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
