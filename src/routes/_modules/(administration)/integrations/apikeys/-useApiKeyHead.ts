import { useEffect } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { useTenantBranding } from "@core/providers/tenant-branding-provider";
import type { ApiKeyPage } from "./-head";

// A language switch should not invalidate route loaders or refetch key data.
export function useApiKeyHead(page: ApiKeyPage) {
  const { t } = useI18n();
  const { appName } = useTenantBranding();
  const title =
    t(
      page === "list"
        ? "apikeys.title"
        : page === "edit"
          ? "apikeys.flagship.edit.title"
          : "apikeys.detailTitle",
    ) +
    " | " +
    appName;
  const description = t(
    page === "list"
      ? "apikeys.description"
      : page === "edit"
        ? "apikeys.flagship.edit.subtitle"
        : "apikeys.detailDescription",
  );

  useEffect(() => {
    const heading = document.head.querySelector("title");
    const previousTitle = heading?.textContent;
    if (heading) heading.textContent = title;

    // The host may keep its fallback description alongside HeadContent.
    const previous = Array.from(
      document.head.querySelectorAll<HTMLMetaElement>('meta[name="description"]'),
      (node) => ({ node, content: node.content }),
    );
    for (const { node } of previous) node.content = description;

    return () => {
      // Never restore this page's metadata over a different route's nodes.
      if (heading?.isConnected && heading.textContent === title) {
        heading.textContent = previousTitle ?? "";
      }
      for (const { node, content } of previous) {
        if (node.isConnected && node.content === description) node.content = content;
      }
    };
  }, [title, description]);
}
