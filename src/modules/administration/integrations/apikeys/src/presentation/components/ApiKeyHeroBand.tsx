"use client";

import { useIsApiKeyFieldRestricted } from "../viewmodels/useApiKeyRestrictedFields";
import { Badge, type BadgeProps } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { ArrowLeft, ArrowRight, RotateCcw, Ban, Copy, Check } from "lucide-react";
import { useState, type Ref } from "react";
import { useRouter } from "@core/routing/navigation";
import { useI18n } from "@core/providers/i18n-provider";
import { formatDateTimeUtc, parseUtcDate, cn } from "@core/common/utils";
import type { ApiKeyDetail } from "../../domain/entities/ApiKeyDetail";

interface ApiKeyHeroBandProps {
  detail: ApiKeyDetail;
  isRotating: boolean;
  isRevoking?: boolean;
  busy?: boolean;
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
  isRevoking = false,
  busy = false,
  rotationUnconfirmed,
  headingRef,
  onRotate,
  onRevoke,
  canRotate,
  canRevoke,
}: ApiKeyHeroBandProps) {
  const router = useRouter();
  const { t, direction } = useI18n();
  const isRestricted = useIsApiKeyFieldRestricted();
  const prefix = isRestricted("prefix") ? null : detail.prefix;
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!prefix) return;
    await navigator.clipboard.writeText(prefix);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const status = detail.status;
  const actionsDisabled = busy || isRotating || isRevoking || status !== "active";
  const BackIcon = direction === "rtl" ? ArrowRight : ArrowLeft;

  const dates = [
    { field: "createdAt", label: t("apikeys.createdAt"), value: parseUtcDate(detail.createdAt) },
    detail.revokedAt
      ? { field: "revokedAt", label: t("apikeys.revokedAt"), value: parseUtcDate(detail.revokedAt) }
      : {
          field: "expiresAt",
          label: t("apikeys.expiresAt"),
          value: parseUtcDate(detail.expiresAt),
          fallback: detail.expiresAt === null ? t("apikeys.neverExpires") : null,
        },
    { field: "lastUsedAt", label: t("apikeys.lastUsed"), value: parseUtcDate(detail.lastUsedAt) },
  ];

  return (
    <div className="-mx-[var(--adaptive-canvas-pad,24px)] -mt-3 border-b border-nx-line bg-nx-surface px-[var(--adaptive-canvas-pad,24px)] pb-4 pt-2 lg:sticky lg:-top-4 lg:z-sticky lg:-mt-4">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => router.push("/integrations/apikeys")}
        className="-ms-3 gap-2 text-nx-ink-2"
      >
        <BackIcon className="h-4 w-4" aria-hidden="true" />
        {t("apikeys.backToList")}
      </Button>

      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-64">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="line-clamp-2 min-w-0 text-xl font-semibold leading-tight text-nx-ink [overflow-wrap:anywhere] md:text-2xl"
            >
              <bdi>
                {isRestricted("name")
                  ? t("apikeys.detailTitle")
                  : detail.name || t("apikeys.untitled")}
              </bdi>
            </h1>
            <Badge variant={STATUS_BADGE_VARIANT[status]} className="shrink-0 gap-1.5">
              <span
                className={cn("h-1.5 w-1.5 rounded-full", STATUS_DOT[status])}
                aria-hidden="true"
              />
              {t(`apikeys.status.${status}`)}
            </Badge>
          </div>
          {!isRestricted("description") && detail.description && (
            <p className="mt-1 line-clamp-2 text-sm text-nx-ink-2 [overflow-wrap:anywhere]">
              <bdi>{detail.description}</bdi>
            </p>
          )}
        </div>

        {(canRotate || canRevoke) && (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {canRotate && (
              <Button
                variant="outline"
                size="sm"
                onClick={onRotate}
                disabled={actionsDisabled || rotationUnconfirmed}
                loading={isRotating}
                className="min-h-11 grow gap-2 md:min-h-9"
              >
                {!isRotating && <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                {t("apikeys.rotateKey")}
              </Button>
            )}
            {canRevoke && (
              <Button
                variant="outline"
                size="sm"
                onClick={onRevoke}
                disabled={actionsDisabled || !detail.isActive}
                loading={isRevoking}
                className="min-h-11 grow gap-2 border-destructive/40 text-destructive hover:border-destructive hover:bg-destructive/10 md:min-h-9"
              >
                {!isRevoking && <Ban className="h-3.5 w-3.5" aria-hidden="true" />}
                {t("apikeys.revoke")}
              </Button>
            )}
          </div>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] items-center gap-x-4 gap-y-3 border-t border-nx-line pt-3 empty:hidden">
        {prefix && (
          <div className="relative w-fit pe-12">
            <dt className="text-xs text-nx-ink-2">{t("apikeys.prefix")}</dt>
            <dd className="mt-1 text-sm font-medium text-nx-ink">
              <code dir="ltr">{prefix}…</code>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleCopy}
                aria-label={t("apikeys.copyPrefix")}
                className="absolute end-0 top-1/2 h-11 w-11 -translate-y-1/2 p-0 text-nx-ink-2 md:h-9 md:w-9"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-success" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>
            </dd>
          </div>
        )}
        {dates.map(({ field, label, value, fallback }) =>
          !isRestricted(field) && (value || fallback) ? (
            <div key={field}>
              <dt className="text-xs text-nx-ink-2">{label}</dt>
              <dd className="mt-1 text-sm font-medium tabular-nums text-nx-ink">
                {value ? (
                  <time dateTime={value.toISOString()} dir="ltr" className="inline-block">
                    {formatDateTimeUtc(value)} {t("apikeys.utc")}
                  </time>
                ) : (
                  fallback
                )}
              </dd>
            </div>
          ) : null,
        )}
      </dl>
    </div>
  );
}
