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
        className="-ms-2 h-7 gap-1.5 px-2 text-xs font-medium text-nx-ink-3 hover:text-nx-ink"
      >
        <BackIcon className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
        {t("apikeys.backToList")}
      </Button>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-1 basis-64 items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-nx-lg border border-nx-line bg-nx-raised text-nx-ink">
            <KeyRound aria-hidden="true" className="size-5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="min-w-0 text-2xl font-semibold leading-tight text-nx-ink outline-none [--nx-focus:none] [--shadow-nx-focus:none] focus:outline-none focus-visible:outline-none [overflow-wrap:anywhere]"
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
              <p className="mt-0.5 text-sm text-nx-ink-2 [overflow-wrap:anywhere]">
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
                className="min-h-9 grow gap-2 font-medium"
              >
                {!isRotating && (
                  <RotateCcw className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                )}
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
                className="min-h-9 grow gap-2 border-destructive/40 bg-destructive/5 font-medium text-destructive hover:border-destructive hover:bg-destructive/10"
              >
                {!isRevoking && <Ban className="size-3.5" strokeWidth={1.75} aria-hidden="true" />}
                {t("apikeys.revoke")}
              </Button>
            )}
          </div>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-1 divide-y divide-nx-line rounded-nx-lg border border-nx-line bg-nx-surface sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 [&>div]:border-nx-line sm:[&>div:nth-child(even)]:border-s sm:[&>div:nth-child(n+3)]:border-t lg:[&>div]:border-t-0 lg:[&>div:not(:first-child)]:border-s empty:hidden">
        {prefix && (
          <div className="flex items-center gap-3 px-4 py-3">
            <KeyRound
              aria-hidden="true"
              className="size-4 shrink-0 text-nx-ink-3"
              strokeWidth={1.75}
            />
            <div className="min-w-0 flex-1">
              <dt className="text-xs text-nx-ink-3">{t("apikeys.prefix")}</dt>
              <dd className="mt-0.5 flex items-center gap-1.5">
                <code
                  dir="ltr"
                  className="truncate rounded-nx-sm bg-nx-raised px-1.5 py-0.5 font-mono text-xs font-medium text-nx-ink"
                >
                  {prefix}…
                </code>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleCopy}
                  aria-label={t("apikeys.copyPrefix")}
                  className="size-9 shrink-0 p-0 text-nx-ink-3 hover:text-nx-ink md:size-7"
                >
                  {copied ? (
                    <Check className="size-3.5 text-success" aria-hidden="true" />
                  ) : (
                    <Copy className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  )}
                </Button>
              </dd>
            </div>
          </div>
        )}
        {dates.map(({ field, label, value, fallback, icon: Icon }) =>
          !isRestricted(field) && (value || fallback) ? (
            <div key={field} className="flex items-center gap-3 px-4 py-3">
              <Icon
                aria-hidden="true"
                className="size-4 shrink-0 text-nx-ink-3"
                strokeWidth={1.75}
              />
              <div className="min-w-0 flex-1">
                <dt className="text-xs text-nx-ink-3">{label}</dt>
                <dd className="mt-0.5 text-sm font-medium tabular-nums text-nx-ink">
                  {value ? <ApiKeyTimestamp value={value} format={timeFormat} /> : fallback}
                </dd>
              </div>
            </div>
          ) : null,
        )}
      </dl>
    </div>
  );
}
