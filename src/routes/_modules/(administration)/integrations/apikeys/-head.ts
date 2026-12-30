import { routeHead } from "@/shell/route-head";

export type ApiKeyPage = "list" | "detail";

// TanStack resolves metadata outside the provider, before the page mounts.
export async function apiKeyHead(page: ApiKeyPage) {
  const locales = await import("@modules/integrations/apikeys/locales");
  const lang = typeof document !== "undefined" ? document.documentElement.lang : "en";
  const language = lang === "en" || lang === "ar" ? lang : "en";
  const copy = locales[language].apikeys;
  return routeHead({
    title: page === "list" ? copy.title : copy.detailTitle,
    description: page === "list" ? copy.description : copy.detailDescription,
  });
}
