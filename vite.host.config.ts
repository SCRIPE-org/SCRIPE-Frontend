import { defineConfig } from "vite";

// Bundle a Node-only entry independently of the browser's plugins, public
// assets and environment substitutions. Secrets are read at runtime.
export default defineConfig({
  root: import.meta.dirname,
  envDir: false,
  publicDir: false,
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  ssr: { noExternal: true },
  build: {
    target: "node22",
    ssr: "server/host.ts",
    outDir: "build-server",
    emptyOutDir: false,
    copyPublicDir: false,
    rolldownOptions: { output: { entryFileNames: "host.mjs" } },
  },
});
