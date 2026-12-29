"use client";

import { Badge, type BadgeProps } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { ArrowLeft, ArrowRight, RotateCcw, Ban, Copy, Check } from "lucide-react";
import { useState, type Ref } from "react";
import { useRouter } from "@core/routing/navigation";
import { useI18n } from "@core/providers/i18n-provider";
import { formatDateTimeUtc, cn } from "@core/common/utils";
import type { ApiKeyDetail } from "../../domain/entities/ApiKeyDetail";

interface ApiKeyHeroBandProps {
  detail: ApiKeyDetail;
  isRotating: boolean;
  rotationUnconfirmed: boolean;
  headingRef: Ref<HTMLHeadingElement>;
  onRotate: () => void;
  onRevoke: () => void;
  /** Gates the Rotate button — mirrors the backend's apikeys.update requirement. */
  canRotate: boolean;
  /** Gates the Revoke button — mirrors the backend's apikeys.delete requirement (Revoke is a DELETE-verb endpoint). */
  canRevoke: boolean;
}

const STATUS_BADGE_VARIANT: Record<ApiKeyDetail["status"], BadgeProps["variant"]> = {
  active: "success",
  revoked: "destructive",
  expired: "warning",
};

const STATUS_DOT: Record<ApiKeyDetail["status"], string> = {
  active: "bg-success",
  revoked: "bg-destructive",
  expired: "bg-warning",
};

/**
 * Documentation for ApiKeyHeroBand
 */
export function ApiKeyHeroBand({
  detail,
  isRotating,
  rotationUnconfirmed,
  headingRef,
  onRotate,
  onRevoke,
  canRotate,
  canRevoke,
}: ApiKeyHeroBandProps) {
  const router = useRouter();
  const { t, direction } = useI18n();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(detail.prefix);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const status = detail.status;
  const BackIcon = direction === "rtl" ? ArrowRight : ArrowLeft;

  return (
    <div className="sticky -top-3 z-sticky -mx-[var(--adaptive-canvas-pad,24px)] -mt-3 border-b border-nx-line bg-nx-surface lg:-top-4 lg:-mt-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-[var(--adaptive-canvas-pad,24px)] py-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/integrations/apikeys")}
          className="gap-1.5"
        >
          <BackIcon className="h-4 w-4" aria-hidden="true" />
          {t("apikeys.backToList")}
        </Button>

        <div className="h-4 w-px bg-nx-line" />

        <div className="flex min-w-0 basis-full flex-wrap items-center gap-3 md:flex-1">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="min-w-0 max-w-full truncate text-base font-semibold text-nx-ink md:max-w-xs"
          >
            {detail.name}
          </h1>

          <div className="flex items-center gap-1.5 rounded-nx-sm border border-nx-line bg-nx-raised ps-2.5 pe-0.5 py-0.5 font-mono text-xs">
            <code dir="ltr" className="font-semibold text-nx-ink">
              {detail.prefix}…
            </code>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleCopy}
              aria-label={t("apikeys.copyPrefix")}
              className="ms-1 h-11 w-11 shrink-0 p-0 text-nx-ink-3 transition-colors duration-nx-micro ease-nx-enter hover:text-nx-ink motion-reduce:transition-none md:h-9 md:w-9"
            >
              {copied ? (
                <Check className="h-3 w-3 text-success" aria-hidden="true" />
              ) : (
                <Copy className="h-3 w-3" aria-hidden="true" />
              )}
            </Button>
          </div>

          <Badge variant={STATUS_BADGE_VARIANT[status]} className="gap-1.5">
            <span
              className={cn("h-1.5 w-1.5 rounded-full", STATUS_DOT[status])}
              aria-hidden="true"
            />
            {t(`apikeys.status.${status}`)}
          </Badge>

          {detail.lastUsedAt && (
            <span className="hidden text-xs text-nx-ink-2 md:block">
              {t("apikeys.lastUsedAt", { time: formatDateTimeUtc(detail.lastUsedAt) })}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {canRotate && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRotate}
              disabled={isRotating || rotationUnconfirmed || status !== "active"}
              loading={isRotating}
              className="gap-1.5"
            >
              {!isRotating && <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
              {t("apikeys.rotateKey")}
            </Button>
          )}
          {canRevoke && (
            <Button
              variant="destructive"
              size="sm"
              onClick={onRevoke}
              disabled={!detail.isActive}
              className="gap-1.5"
            >
              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
              {t("apikeys.revoke")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
