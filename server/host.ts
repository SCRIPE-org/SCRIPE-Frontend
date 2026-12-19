import { createReadStream } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname, join, resolve } from "node:path";
import { pipeline } from "node:stream";
import { middleware } from "./plugin";

// Keep this listener private. The reverse proxy terminates HTTPS, preserves
// Host and routes only the five first-party auth paths here under /api.
// All other /api and /hubs traffic, including upgrades, belongs to .NET.
const port = Number(process.env.PORT ?? "3000");
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error("Invalid PORT");

function publicOrigins() {
  const hosts = new Map<string, string>();
  const configured = process.env.SCRIPE_PUBLIC_ORIGINS;
  if (configured === undefined) {
    for (const name of ["localhost", "127.0.0.1"]) {
      const origin = new URL("http://" + name + ":" + port);
      hosts.set(origin.host, origin.origin);
    }
    return hosts;
  }
  for (const item of configured.split(",")) {
    const value = item.trim();
    if (!/^https:\/\/[-a-z0-9.[\]:]+\/?$/i.test(value)) {
      throw Error("SCRIPE_PUBLIC_ORIGINS requires explicit HTTPS origins");
    }
    const origin = new URL(value);
    hosts.set(origin.host, origin.origin);
    if (!origin.port) hosts.set(origin.host + ":443", origin.origin);
  }
  const backend = process.env.SCRIPE_API_INTERNAL_URL ?? "";
  if (!URL.canParse(backend)) throw Error("Set SCRIPE_API_INTERNAL_URL to a valid backend URL");
  const api = new URL(backend);
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(api.hostname);
  if (
    api.username ||
    api.password ||
    !(api.protocol === "https:" || (local && api.protocol === "http:"))
  ) {
    throw Error("SCRIPE_API_INTERNAL_URL must use HTTPS or loopback HTTP");
  }
  return hosts;
}

const mime = new Map([
  [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json"],
  [".html", "text/html; charset=utf-8"],
  [".ico", "image/x-icon"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".webp", "image/webp"],
  [".avif", "image/avif"],
  [".gif", "image/gif"],
  [".ttf", "font/ttf"],
  [".woff", "font/woff"],
  [".woff2", "font/woff2"],
]);
const dist = resolve(import.meta.dirname, "../dist");
const template = await readFile(join(dist, "index.html"), "utf8");
if (!template.includes("__SCRIPE_NONCE__")) throw Error("Missing nonce marker in built index.html");

// Resolve only files enumerated at startup. Never join a request URL to a
// filesystem path or expose symlinks, source maps, dotfiles or raw index.html.
const assets = new Map<string, { file: string; type: string; compressed: boolean }>();
async function collectAssets(folder: string, prefix: string) {
  const entries = await readdir(folder, { withFileTypes: true });
  const files = new Set(entries.filter((e) => e.isFile()).map((e) => e.name));
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const key = prefix + encodeURIComponent(entry.name);
    const file = join(folder, entry.name);
    if (entry.isDirectory()) {
      await collectAssets(file, key + "/");
    } else if (entry.isFile()) {
      const type = mime.get(extname(entry.name).toLowerCase());
      if (!type || (type.startsWith("text/html") && key !== "/offline.html")) continue;
      const compressed =
        prefix === "/assets/" &&
        /\.(js|css)$/.test(entry.name) &&
        files.has(entry.name + ".br") &&
        files.has(entry.name + ".gz");
      assets.set(key, { file, type, compressed });
    }
  }
}
await collectAssets(dist, "/");

function acceptedEncoding(header: string) {
  const preferences = new Map<string, number>();
  for (const part of header.toLowerCase().split(",")) {
    const [name, weight] = part.trim().split(/\s*;\s*q\s*=\s*/);
    const q = Number(weight ?? 1);
    preferences.set(name, q >= 0 && q <= 1 ? q : 0);
  }
  const quality = (name: string) => preferences.get(name) ?? preferences.get("*") ?? 0;
  const br = quality("br");
  const gzip = quality("gzip");
  const identity = preferences.get("identity") ?? (preferences.get("*") === 0 ? 0 : 1);
  if (br > 0 && br >= gzip && br >= identity) return "br";
  if (gzip > 0 && gzip >= identity) return "gzip";
  return identity > 0 ? "identity" : null;
}

function sendAsset(req: IncomingMessage, res: ServerResponse) {
  const path = new URL("http://localhost" + req.url).pathname;
  if (/^\/(api|hubs)(\/|$)/i.test(path)) {
    res.writeHead(503, { "Cache-Control": "no-store" }).end();
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  const asset = assets.get(path);
  if (!asset) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader("Content-Type", asset.type);
  let file = asset.file;
  if (asset.compressed) {
    res.setHeader("Vary", "Accept-Encoding");
    const encoding = acceptedEncoding(req.headers["accept-encoding"] ?? "");
    if (!encoding) {
      res.writeHead(406).end();
      return;
    }
    if (encoding !== "identity") {
      res.setHeader("Content-Encoding", encoding);
      file += encoding === "br" ? ".br" : ".gz";
    }
  }
  res.setHeader(
    "Cache-Control",
    path.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache",
  );
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  pipeline(createReadStream(file), res, (error) => {
    if (error && !res.destroyed) res.destroy();
  });
}

const handle = middleware({
  isDev: false,
  originByHost: publicOrigins(),
  // Opt in with a dedicated random 32-byte hex key. On all five auth paths the
  // loopback TLS terminator must strip client copies, then inject X-Scripe-Proxy-Secret
  // and one X-Scripe-Client-IP from its verified peer. Never log the key.
  trustedProxySecret: process.env.SCRIPE_TRUSTED_PROXY_SECRET,
  html: async () => template,
});
const server = createServer((req, res) => {
  handle(req, res, (error) => {
    if (!error) return sendAsset(req, res);
    if (res.headersSent) return res.destroy();
    res.writeHead(500, { "Cache-Control": "no-store" }).end();
  });
});
server.listen(port, "127.0.0.1", () => console.log("SCRIPE listening on 127.0.0.1:" + port));
