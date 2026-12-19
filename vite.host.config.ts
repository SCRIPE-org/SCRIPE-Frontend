import { resolve } from "node:path";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import { defineConfig } from "vite";
// Bundle a Node-only entry independently of the browser's plugins, public
// assets and environment substitutions. Secrets are read at runtime.
export default defineConfig({
  root: import.meta.dirname,
  envDir: false,
  publicDir: false,
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  ssr: { noExternal: true },
  plugins: [
    {
      name: "scripe-public-asset-compression",
      apply: "build",
      async writeBundle() {
        // Only immutable, public Vite chunks. Never compress request-specific HTML
        // or identity responses. Sidecars are selected by the host, not URL paths.
        const assets = resolve(import.meta.dirname, "dist/assets");
        let count = 0;
        for (const entry of await readdir(assets, { withFileTypes: true })) {
          if (!entry.isFile() || !/\.(?:js|css)$/.test(entry.name)) continue;
          const file = resolve(assets, entry.name);
          const data = await readFile(file);
          if (data.length < 4096) continue;
          await writeFile(file + ".gz", gzipSync(data));
          await writeFile(
            file + ".br",
            brotliCompressSync(data, {
              params: { [constants.BROTLI_PARAM_QUALITY]: 5 },
            }),
          );
          count++;
        }
        console.log("Precompressed public JS and CSS chunks:", count);
      },
    },
  ],
  build: {
    target: "node22",
    ssr: "server/host.ts",
    outDir: "build-server",
    emptyOutDir: false,
    copyPublicDir: false,
    rolldownOptions: { output: { entryFileNames: "host.mjs" } },
  },
});
