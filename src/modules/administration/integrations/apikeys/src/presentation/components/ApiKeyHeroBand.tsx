"use client";

import { type Ref } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  CalendarClock,
  CalendarDays,
  Clock,
  KeyRound,
  Pencil,
  RotateCcw,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { parseUtcDate } from "@core/common/utils";
import { CellStatusDot, type CellStatusDotTone } from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import { useRouter } from "@core/routing/navigation";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { CopyIdInline } from "@core/ui/copy-id-inline";
import { EntityIconTile } from "@core/ui/entity-icon-tile";
import type { ApiKeyDetail } from "../../domain/entities/ApiKeyDetail";
import {
  formatApiKeyDisplayPrefix,
  resolveApiKeyOwnerInitials,
} from "../../domain/entities/ApiKeyMetadata";
import {
  formatRelativeAge,
  resolveApiKeyEnvironmentBadgeVariant,
  resolveApiKeyIcon,
  resolveApiKeyIconTone,
} from "../apiKeyVisualMeta";
import {
  isApiKeyLifecycleRestricted,
  useIsApiKeyFieldRestricted,
} from "../viewmodels/useApiKeyRestrictedFields";
import { ApiKeyTimestamp, useApiKeyTimeFormat } from "./ApiKeyTimestamp";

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
  onEdit?: () => void;
  /** Gates the Rotate & Edit buttons — mirrors the backend's apikeys.update requirement. */
  canRotate: boolean;
  /** Gates the Edit button explicitly (defaults to `canRotate`). */
  canEdit?: boolean;
  /** Gates the Revoke button — mirrors the backend's apikeys.delete requirement (DELETE verb). */
  canRevoke: boolean;
  ownerDisplayName?: string | null;
  ownerInitials?: string | null;
}

const STATUS_DOT_TONE: Record<ApiKeyDetail["status"], CellStatusDotTone> = {
  active: "success",
  revoked: "danger",
  expired: "warning",
  unknown: "neutral",
};

/**
 * Executive Detail Hero Band with curated icon tile, Edit / Rotate / Revoke actions,
 * copyable public prefix (FLS-guarded, zero secrets), and unified 5-cell metadata strip.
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
  onEdit,
  canRotate,
  canEdit,
  canRevoke,
  ownerDisplayName,
  ownerInitials,
}: ApiKeyHeroBandProps) {
  const router = useRouter();
  const { t, direction, language = "en" } = useI18n();
  const timeFormat = useApiKeyTimeFormat();
  const isRestricted = useIsApiKeyFieldRestricted();
  const rawPrefix = verifying || isRestricted("prefix") ? null : detail.prefix;
  const displayPrefix = rawPrefix ? formatApiKeyDisplayPrefix(rawPrefix, detail.environment) : null;

  const hideLifecycle = isApiKeyLifecycleRestricted(isRestricted);
  const status = hideLifecycle || verifying ? "unknown" : detail.status;
  const actionsDisabled = busy || isRotating || isRevoking || status !== "active";
  const allowEdit = (canEdit ?? canRotate) && !hideLifecycle;
  const BackIcon = direction === "rtl" ? ArrowRight : ArrowLeft;

  const HeroIcon = resolveApiKeyIcon(detail.iconKey, detail.useCase);
  const heroTone = resolveApiKeyIconTone(detail.iconColor, detail.useCase, status);
  const environment = detail.environment ?? "Production";
  const resolvedOwnerName = ownerDisplayName ?? detail.ownerName ?? null;
  const resolvedOwnerInitials =
    ownerInitials || detail.ownerInitials || resolveApiKeyOwnerInitials(resolvedOwnerName);
  const createdDate = parseUtcDate(detail.createdAt);
  const lastUsedDate = parseUtcDate(detail.lastUsedAt);
  const lastUsedRelative = formatRelativeAge(detail.lastUsedAt, language);
  const expiresDate = parseUtcDate(detail.expiresAt);
  const handleEdit = onEdit ?? (() => router.push(`/integrations/apikeys/${detail.id}/edit`));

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
          <EntityIconTile icon={HeroIcon} tone={heroTone} size="lg" />
          <div className="min-w-0 space-y-1">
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
              {displayPrefix && (
                <>
                  <span className="sr-only">{t("apikeys.prefix")}</span>
                  <CopyIdInline
                    value={displayPrefix}
                    displayValue={displayPrefix}
                    ellipsis
                    copyLabel={t("apikeys.copyPrefix")}
                    copiedLabel={t("apikeys.copied")}
                  />
                </>
              )}
            </div>
            {!isRestricted("description") && detail.description && (
              <p className="text-sm text-nx-ink-2 [overflow-wrap:anywhere]">
                <bdi>{detail.description}</bdi>
              </p>
            )}
          </div>
        </div>

        {(allowEdit || (!hideLifecycle && (canRotate || canRevoke))) && (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {!hideLifecycle && canRotate && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRotate}
                disabled={actionsDisabled || rotationUnconfirmed}
                loading={isRotating}
                className="min-h-9 grow gap-2 font-medium sm:grow-0"
              >
                {!isRotating && (
                  <RotateCcw className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                )}
                {t("apikeys.rotateKey")}
              </Button>
            )}
            {!hideLifecycle && canRevoke && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRevoke}
                disabled={actionsDisabled}
                loading={isRevoking}
                className="min-h-9 grow gap-2 border-rose-200/80 bg-rose-50/80 font-medium text-rose-600 hover:border-rose-300 hover:bg-rose-100/70 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/50 sm:grow-0"
              >
                {!isRevoking && <Ban className="size-3.5" strokeWidth={1.75} aria-hidden="true" />}
                {t("apikeys.revoke")}
              </Button>
            )}
            {allowEdit && (
              <Button
                type="button"
                size="sm"
                onClick={handleEdit}
                disabled={busy || isRotating || isRevoking || status !== "active"}
                className="min-h-9 grow gap-2 font-semibold sm:grow-0"
              >
                <Pencil className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                {t("apikeys.flagship.detail.editKey")}
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Unified 5-Cell Hairline Metadata Strip */}
      <dl className="mt-4 grid grid-cols-1 divide-y divide-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] rounded-2xl border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-nx-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 [&>div]:border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] sm:max-lg:[&>div:nth-child(even)]:border-s sm:max-lg:[&>div:nth-child(n+3)]:border-t lg:[&>div]:border-t-0 lg:[&>div:not(:first-child)]:border-s empty:hidden">
        {!isRestricted("status") && (
          <div className="flex items-center gap-3 px-4 py-3">
            <ShieldCheck
              aria-hidden="true"
              className="size-4 shrink-0 text-nx-ink-3"
              strokeWidth={1.75}
            />
            <div className="min-w-0 flex-1">
              <dt className="text-xs text-nx-ink-3">{t("apikeys.flagship.table.status")}</dt>
              <dd className="mt-1">
                <CellStatusDot
                  label={t(`apikeys.status.${status}`)}
                  tone={STATUS_DOT_TONE[status]}
                />
              </dd>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 px-4 py-3">
          <KeyRound
            aria-hidden="true"
            className="size-4 shrink-0 text-nx-ink-3"
            strokeWidth={1.75}
          />
          <div className="min-w-0 flex-1">
            <dt className="text-xs text-nx-ink-3">{t("apikeys.flagship.table.environment")}</dt>
            <dd className="mt-1">
              <Badge
                variant={resolveApiKeyEnvironmentBadgeVariant(environment)}
                className="py-0.5 text-xs leading-normal"
              >
                {t(`apikeys.flagship.environments.${environment}`)}
              </Badge>
            </dd>
          </div>
        </div>

        <div className="flex items-center gap-3 px-4 py-3">
          <UserRound
            aria-hidden="true"
            className="size-4 shrink-0 text-nx-ink-3"
            strokeWidth={1.75}
          />
          <div className="min-w-0 flex-1">
            <dt className="text-xs text-nx-ink-3">{t("apikeys.flagship.owner.label")}</dt>
            <dd className="mt-0.5 flex min-w-0 items-center gap-1.5 text-sm font-medium text-nx-ink">
              {resolvedOwnerName ? (
                <>
                  <span
                    aria-hidden="true"
                    className="grid size-5 shrink-0 place-items-center rounded-full border border-nx-line bg-nx-raised text-xs font-semibold text-nx-ink-2"
                  >
                    {resolvedOwnerInitials.slice(0, 1)}
                  </span>
                  <span className="truncate">{resolvedOwnerName}</span>
                </>
              ) : (
                <span className="text-xs font-normal text-nx-ink-3">
                  {t("apikeys.flagship.owner.unassigned")}
                </span>
              )}
            </dd>
          </div>
        </div>

        {!isRestricted("createdAt") && createdDate && (
          <div className="flex items-center gap-3 px-4 py-3">
            <CalendarDays
              aria-hidden="true"
              className="size-4 shrink-0 text-nx-ink-3"
              strokeWidth={1.75}
            />
            <div className="min-w-0 flex-1">
              <dt className="text-xs text-nx-ink-3">{t("apikeys.createdAt")}</dt>
              <dd className="mt-0.5 text-sm font-medium tabular-nums text-nx-ink">
                <ApiKeyTimestamp value={createdDate} format={timeFormat} />
              </dd>
            </div>
          </div>
        )}

        {!isRestricted("lastUsedAt") && (
          <div className="flex items-center gap-3 px-4 py-3">
            <Clock
              aria-hidden="true"
              className="size-4 shrink-0 text-nx-ink-3"
              strokeWidth={1.75}
            />
            <div className="min-w-0 flex-1">
              <dt className="text-xs text-nx-ink-3">{t("apikeys.lastUsed")}</dt>
              <dd className="mt-0.5 text-sm font-medium tabular-nums text-nx-ink">
                {lastUsedDate ? (
                  <span>
                    {lastUsedRelative ?? (
                      <ApiKeyTimestamp value={lastUsedDate} format={timeFormat} />
                    )}
                  </span>
                ) : !isRestricted("expiresAt") && expiresDate ? (
                  <span className="inline-flex items-center gap-1 text-xs font-normal text-nx-ink-2">
                    <CalendarClock className="size-3.5" aria-hidden="true" />
                    <ApiKeyTimestamp value={expiresDate} format={timeFormat} />
                  </span>
                ) : (
                  <span className="text-xs font-normal text-nx-ink-3">
                    {t("apikeys.flagship.table.neverUsed")}
                  </span>
                )}
              </dd>
            </div>
          </div>
        )}
      </dl>
    </div>
  );
}
