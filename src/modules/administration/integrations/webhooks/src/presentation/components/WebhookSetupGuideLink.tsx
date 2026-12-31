"use client";

import { BookOpen, ExternalLink } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { portalLink } from "@core/routing/docs";
import Link from "@core/routing/link";
import { cn } from "@core/common/utils";
import { Button } from "@core/ui/button";

function setupGuideHref(hash?: string) {
  try {
    const docs = portalLink("/technical/modules/webhooks");
    if (docs.username || docs.password) return null;
    if (hash) docs.hash = hash;
    return docs.href;
  } catch {
    // A malformed optional portal URL must not interrupt webhook operations.
    return null;
  }
}

interface WebhookSetupGuideLinkProps {
  hash?: string;
  className?: string;
  variant?: "ghost" | "outline";
  size?: "sm" | "default";
}

/**
 * Verified Docs Portal link for webhook configuration and HMAC signature verification.
 */
export function WebhookSetupGuideLink({
  hash,
  className,
  variant = "ghost",
  size = "sm",
}: WebhookSetupGuideLinkProps) {
  const { t } = useI18n();
  const href = setupGuideHref(hash);
  if (!href) return null;
  return (
    <Button asChild variant={variant} size={size} className={cn("gap-1.5", className)}>
      <Link href={href} target="_blank" rel="noopener noreferrer">
        <BookOpen aria-hidden="true" className="size-4" strokeWidth={1.75} />
        {t("webhooks.setupGuideLink")}
        <ExternalLink aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
      </Link>
    </Button>
  );
}
