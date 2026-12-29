"use client";

import {
  isApiKeyLifecycleRestricted,
  useIsApiKeyFieldRestricted,
} from "../viewmodels/useApiKeyRestrictedFields";
import { Badge, type BadgeProps } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import {
  ArrowLeft,
  ArrowRight,
  KeyRound,
  CalendarDays,
  Clock,
  CalendarClock,
  RotateCcw,
  Ban,
  Copy,
  Check,
} from "lucide-react";
import { useState, type Ref } from "react";
import { useRouter } from "@core/routing/navigation";
import { useI18n } from "@core/providers/i18n-provider";
import { parseUtcDate, cn } from "@core/common/utils";
import { ApiKeyTimestamp, useApiKeyTimeFormat } from "./ApiKeyTimestamp";
import type { ApiKeyDetail } from "../../domain/entities/ApiKeyDetail";

interface ApiKeyHeroBandProps {
  detail: ApiKeyDetail;
  isRotating: boolean;
  isRevoking?: boolean;
  busy?: boolean;
  verifying?: boolean;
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
  unknown: "secondary",
};

const STATUS_DOT: Record<ApiKeyDetail["status"], string> = {
  active: "bg-success",
  revoked: "bg-destructive",
  expired: "bg-warning",
  unknown: "bg-nx-ink-3",
};

/**
 * Documentation for ApiKeyHeroBand
 */
export function ApiKeyHeroBand({
  detail,
  isRotating,
  isRevoking = false,
  busy = false,
  verifying = false,
  rotationUnconfirmed,
  headingRef,
  onRotate,
  onRevoke,
  canRotate,
  canRevoke,
}: ApiKeyHeroBandProps) {
  const router = useRouter();
  const { t, direction } = useI18n();
  const timeFormat = useApiKeyTimeFormat();
  const isRestricted = useIsApiKeyFieldRestricted();
  const prefix = verifying || isRestricted("prefix") ? null : detail.prefix;
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!prefix) return;
    await navigator.clipboard.writeText(prefix);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const hideLifecycle = isApiKeyLifecycleRestricted(isRestricted);
  const status = hideLifecycle || verifying ? "unknown" : detail.status;
  const actionsDisabled = busy || isRotating || isRevoking || status !== "active";
  const BackIcon = direction === "rtl" ? ArrowRight : ArrowLeft;

  const dates = [
    {
      field: "createdAt",
      icon: CalendarDays,
      label: t("apikeys.createdAt"),
      value: parseUtcDate(detail.createdAt),
    },
    !isRestricted("revokedAt") && detail.revokedAt
      ? {
          field: "revokedAt",
          icon: Ban,
          label: t("apikeys.revokedAt"),
          value: parseUtcDate(detail.revokedAt),
        }
      : {
          field: "expiresAt",
          icon: CalendarClock,
          label: t("apikeys.expiresAt"),
          value: parseUtcDate(detail.expiresAt),
          fallback: detail.expiresAt === null ? t("apikeys.neverExpires") : null,
        },
    {
      field: "lastUsedAt",
      icon: Clock,
      label: t("apikeys.lastUsed"),
      value: parseUtcDate(detail.lastUsedAt),
    },
  ];

  return (
    <div className="min-w-0">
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
        <div className="flex min-w-0 flex-1 basis-64 items-start gap-3">
          <span className="shrink-0 rounded-nx-lg border border-nx-line bg-nx-accent-fill/20 p-2.5 text-nx-accent sm:p-3">
            <KeyRound aria-hidden="true" className="size-6" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="min-w-0 text-xl font-bold leading-tight text-nx-ink [overflow-wrap:anywhere] md:text-3xl ltr:tracking-tight"
              >
                <bdi>
                  {isRestricted("name")
                    ? t("apikeys.detailTitle")
                    : detail.name || t("apikeys.untitled")}
                </bdi>
              </h1>
              {!isRestricted("status") && (
                <Badge variant={STATUS_BADGE_VARIANT[status]} className="shrink-0 gap-1.5">
                  <span
                    className={cn("h-1.5 w-1.5 rounded-full", STATUS_DOT[status])}
                    aria-hidden="true"
                  />
                  {t(`apikeys.status.${status}`)}
                </Badge>
              )}
            </div>
            {!isRestricted("description") && detail.description && (
              <p className="mt-1 text-sm text-nx-ink-2 [overflow-wrap:anywhere]">
                <bdi>{detail.description}</bdi>
              </p>
            )}
          </div>
        </div>
        {!hideLifecycle && (canRotate || canRevoke) && (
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
                disabled={actionsDisabled}
                loading={isRevoking}
                className="min-h-11 grow gap-2 border-destructive/40 bg-destructive/5 text-destructive hover:border-destructive hover:bg-destructive/10 md:min-h-9"
              >
                {!isRevoking && <Ban className="h-3.5 w-3.5" aria-hidden="true" />}
                {t("apikeys.revoke")}
              </Button>
            )}
          </div>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] items-center gap-y-3 rounded-nx-lg border border-nx-line bg-nx-surface py-3 empty:hidden">
        {prefix && (
          <div className="relative ms-4 w-fit pe-12">
            <dt className="text-xs font-medium text-nx-ink-2">{t("apikeys.prefix")}</dt>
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
        {dates.map(({ field, label, value, fallback, icon: Icon }) =>
          !isRestricted(field) && (value || fallback) ? (
            <div
              key={field}
              className="grid grid-cols-[auto_1fr] items-center gap-x-3 border-nx-line px-4 sm:border-s sm:first:border-s-0"
            >
              <dt className="col-span-2 grid grid-cols-subgrid text-xs font-medium text-nx-ink-2">
                <Icon aria-hidden="true" className="size-6 translate-y-3 text-nx-accent" />
                {label}
              </dt>
              <dd className="col-start-2 text-sm font-medium tabular-nums text-nx-ink">
                {value ? <ApiKeyTimestamp value={value} format={timeFormat} /> : fallback}
              </dd>
            </div>
          ) : null,
        )}
      </dl>
    </div>
  );
}
