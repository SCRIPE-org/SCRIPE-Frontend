"use client";

import { Button } from "@core/ui/button";
import { useI18n } from "@core/providers/i18n-provider";
import { AccessScopeBadge } from "@core/components/authorization/AccessScopeBadge";
import { cn } from "@core/common/utils";
import type { CrmAccessScopeSummaryData } from "../../types/crmSettingsSharedTypes";
import { CrmEntitySearchSelect } from "./CrmEntitySearchSelect";

/** Supported view-narrowing scope tabs (always intersected with server bound grants). */
export type CrmWorkspaceScopeFilter = "all" | "mine" | "team" | "unassigned";

/** Props for `<CrmWorkspaceScopeBar />`. */
export interface CrmWorkspaceScopeBarProps {
  scopeSummary: CrmAccessScopeSummaryData;
  scopeFilter: CrmWorkspaceScopeFilter;
  onScopeFilterChange: (next: CrmWorkspaceScopeFilter) => void;
  ownerUserId?: string;
  onOwnerUserIdChange?: (next: string) => void;
  ownerTeamId?: string;
  onOwnerTeamIdChange?: (next: string) => void;
  className?: string;
}

/**
 * Unified CRM workspace authorization & view-narrowing bar:
 * 1. Displays `<AccessScopeBadge />` (the immutable server security ceiling).
 * 2. Provides adaptive view-narrowing scope tabs (`All Accessible`, `Owned by Me`, `My Team`, `Unassigned`)
 *    and Owner/Team filters ONLY when the user's server ceiling is broader than `own`.
 */
export function CrmWorkspaceScopeBar({
  scopeSummary,
  scopeFilter,
  onScopeFilterChange,
  ownerUserId,
  onOwnerUserIdChange,
  ownerTeamId,
  onOwnerTeamIdChange,
  className,
}: CrmWorkspaceScopeBarProps) {
  const { t, language } = useI18n();
  const isRtl = language === "ar";
  const showNarrowingControls =
    scopeSummary.canFilterByOwner || scopeSummary.canFilterByTeam || scopeSummary.canViewUnassigned;
  const hasActiveNarrowing = scopeFilter !== "all" || Boolean(ownerUserId) || Boolean(ownerTeamId);

  const tabs: Array<{ key: CrmWorkspaceScopeFilter; label: string; visible: boolean }> = [
    { key: "all", label: t("crm.scope.filterAllAccessible"), visible: showNarrowingControls },
    { key: "mine", label: t("crm.scope.filterMine"), visible: showNarrowingControls },
    {
      key: "team",
      label: t("crm.scope.filterMyTeam"),
      visible: scopeSummary.canFilterByTeam,
    },
    {
      key: "unassigned",
      label: t("crm.scope.filterUnassigned"),
      visible: scopeSummary.canViewUnassigned,
    },
  ];

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      data-testid="crm-workspace-scope-bar"
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 rounded-nx-md border border-nx-line bg-nx-surface px-3 py-2",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <AccessScopeBadge
          effectiveScope={scopeSummary.effectiveScope}
          provenanceLabel={scopeSummary.provenanceLabel}
          hasRestrictedPipelines={scopeSummary.hasRestrictedPipelines}
        />

        {showNarrowingControls && (
          <div
            data-testid="crm-scope-tabs"
            className="flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-full border border-nx-line bg-nx-ground p-1"
          >
            {tabs
              .filter((tab) => tab.visible)
              .map((tab) => (
                <Button
                  key={tab.key}
                  type="button"
                  size="sm"
                  variant={scopeFilter === tab.key ? "default" : "ghost"}
                  aria-pressed={scopeFilter === tab.key}
                  onClick={() => onScopeFilterChange(tab.key)}
                  data-testid={`crm-scope-tab-${tab.key}`}
                  className="h-7 shrink-0 whitespace-nowrap rounded-full px-3 text-xs font-medium focus-visible:ring-inset"
                >
                  {tab.label}
                </Button>
              ))}
          </div>
        )}
      </div>

      {showNarrowingControls && (onOwnerUserIdChange || onOwnerTeamIdChange) && (
        <div className="flex flex-wrap items-center gap-2">
          {scopeSummary.canFilterByOwner && onOwnerUserIdChange && (
            <div className="w-48">
              <CrmEntitySearchSelect
                id="crm-scope-filter-owner"
                entityKind="user"
                value={ownerUserId ?? ""}
                onChange={onOwnerUserIdChange}
                placeholder={t("crm.scope.filterOwnerPlaceholder")}
                aria-label={t("crm.scope.filterOwnerPlaceholder")}
                allowClear
              />
            </div>
          )}
          {scopeSummary.canFilterByTeam && onOwnerTeamIdChange && (
            <div className="w-44">
              <CrmEntitySearchSelect
                id="crm-scope-filter-team"
                entityKind="team"
                value={ownerTeamId ?? ""}
                onChange={onOwnerTeamIdChange}
                placeholder={t("crm.scope.filterTeamPlaceholder")}
                aria-label={t("crm.scope.filterTeamPlaceholder")}
                allowClear
              />
            </div>
          )}
          {hasActiveNarrowing && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 text-xs text-nx-ink-2"
              onClick={() => {
                onScopeFilterChange("all");
                onOwnerUserIdChange?.("");
                onOwnerTeamIdChange?.("");
              }}
            >
              {t("crm.scope.clearScopeFilters")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
