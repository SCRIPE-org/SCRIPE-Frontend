"use client";

import { BookOpen, ExternalLink } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { portalLink } from "@core/routing/docs";
import Link from "@core/routing/link";
import { Button } from "@core/ui/button";

function setupGuideHref() {
  try {
    const docs = portalLink("/technical/modules/integrations-overview");
    if (docs.username || docs.password) return null;
    docs.hash = "api-key-usage";
    return docs.href;
  } catch {
    // A malformed optional portal URL must not interrupt key creation or recovery.
    return null;
  }
}

export function ApiKeySetupGuideLink({
  variant = "ghost",
  size = "sm",
  className,
  label,
}: {
  variant?: "ghost" | "outline";
  size?: "sm" | "default";
  className?: string;
  label?: string;
} = {}) {
  const { t } = useI18n();
  const href = setupGuideHref();
  if (!href) return null;
  return (
    <Button
      asChild
      variant={variant}
      size={size}
      className={className ? `gap-1.5 ${className}` : "gap-1.5"}
    >
      <Link href={href} target="_blank" rel="noopener noreferrer">
        <BookOpen aria-hidden className="size-4" />
        {label ?? t("apikeys.quickstart.docs")}
        <ExternalLink aria-hidden className="size-3.5" />
      </Link>
    </Button>
  );
}
