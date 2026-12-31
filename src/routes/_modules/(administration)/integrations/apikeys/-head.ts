import { routeHead } from "@/shell/route-head";

export type ApiKeyPage = "list" | "detail" | "edit";

// TanStack resolves metadata outside the provider, before the page mounts.
export async function apiKeyHead(page: ApiKeyPage) {
  const locales = await import("@modules/integrations/apikeys/locales");
  const lang = typeof document !== "undefined" ? document.documentElement.lang : "en";
  const language = lang === "en" || lang === "ar" ? lang : "en";
  const copy = locales[language].apikeys;
  return routeHead({
    title:
      page === "list" ? copy.title : page === "edit" ? copy.flagship.edit.title : copy.detailTitle,
    description:
      page === "list"
        ? copy.description
        : page === "edit"
          ? copy.flagship.edit.subtitle
          : copy.detailDescription,
  });
}
