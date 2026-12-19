/** Only forward documentation paths to the configured portal origin. */
export function portalLink(path: string) {
  const origin =
    process.env.VITE_DOCS_URL ||
    (process.env.NODE_ENV === "development" ? "http://localhost:3002" : "https://docs.scripe.org");
  const target = new URL(origin);
  if (!["http:", "https:"].includes(target.protocol)) throw Error("Invalid docs origin");
  target.pathname = path;
  target.search = "";
  target.hash = "";
  return target;
}
