import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { promisify } from "node:util";
import { brotliCompress, constants, gzip } from "node:zlib";
import type { Plugin } from "vite";

const compressBrotli = promisify(brotliCompress);
const compressGzip = promisify(gzip);

// Read final bytes after Vite rewrites preload URLs. Never process
// request-specific HTML, server code or session responses.
export function publicCompression(): Plugin {
  return {
    name: "scripe-public-asset-compression",
    apply: "build",
    enforce: "post",
    async writeBundle(options, bundle) {
      const dir = options.dir;
      if (!dir) return;
      const files = Object.values(bundle).values();
      const worker = async () => {
        for (const entry of files) {
          const fileName = entry.fileName;
          if (!/^assets\/[^/]+\.(js|css)$/.test(fileName)) continue;
          const path = resolve(dir, fileName);
          const data = await readFile(path);
          if (fileName.endsWith(".js") && data.length < 4096) continue;
          const gz = await compressGzip(data);
          const br = await compressBrotli(data, {
            params: { [constants.BROTLI_PARAM_QUALITY]: 5 },
          });
          if (gz.length >= data.length || br.length >= data.length) continue;
          await writeFile(path + ".gz", gz);
          await writeFile(path + ".br", br);
        }
      };
      // Bound active jobs even for hundreds of routes.
      await Promise.all(Array.from({ length: 4 }, worker));
    },
  };
}
