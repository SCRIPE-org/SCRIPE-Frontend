"use client";

import { ShieldCheck, Lock } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@core/ui/popover";
import { cn } from "@core/common/utils";

/** Canonical effective record access scope identifiers aligned with backend `RecordScopeNames`. */
export type EffectiveAccessScopeKind =
  | "own"
  | "unassigned"
  | "team"
  | "managed_teams"
  | "direct_reports"
  | "reporting_tree"
  | "branch"
  | "department"
  | "operational_unit"
  | "pipeline_all"
  | "tenant_all"
  | string;

/** Props for `<AccessScopeBadge />` (UX-AC-08: Security Scope Pill + Provenance Popover). */
export interface AccessScopeBadgeProps {
  /** Effective record scope resolved by the server Bound Grant evaluator. */
  effectiveScope: EffectiveAccessScopeKind;
  /** Human-readable provenance summary (e.g. role / pipeline / team grant source). */
  provenanceLabel?: string | null;
  /** Whether the active workspace contains restricted pipelines gated by Section 2B ACLs. */
  hasRestrictedPipelines?: boolean;
  /** Optional override for testability or compact layouts. */
  className?: string;
}

function resolveScopeLabelKey(scope: string): string {
  switch (scope.toLowerCase()) {
    case "tenant_all":
      return "role.recordScopeTenantAll";
    case "managed_teams":
      return "role.recordScopeManagedTeams";
    case "team":
      return "role.recordScopeTeam";
    case "direct_reports":
      return "role.recordScopeDirectReports";
    case "reporting_tree":
      return "role.recordScopeReportingTree";
    case "branch":
      return "role.recordScopeBranch";
    case "department":
      return "role.recordScopeDepartment";
    case "operational_unit":
      return "role.recordScopeOperationalUnit";
    case "pipeline_all":
      return "role.recordScopePipelineAll";
    case "unassigned":
      return "role.recordScopeUnassigned";
    default:
      return "role.recordScopeOwn";
  }
}

/**
 * Security Scope Pill (`<AccessScopeBadge />`):
 * Displays the user's server-computed effective data access ceiling on workspace headers
 * (never conflated with view-narrowing filters) with a provenance popover on click.
 */
export function AccessScopeBadge({
  effectiveScope,
  provenanceLabel,
  hasRestrictedPipelines = false,
  className,
}: AccessScopeBadgeProps) {
  const { t, language } = useI18n();
  const isRtl = language === "ar";
  const normalizedScope = (effectiveScope || "own").toLowerCase();
  const isBroadScope =
    normalizedScope === "tenant_all" ||
    normalizedScope === "managed_teams" ||
    normalizedScope === "reporting_tree" ||
    normalizedScope === "pipeline_all";
  const scopeDisplay = t(resolveScopeLabelKey(normalizedScope));

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="access-scope-badge"
          className={cn(
            "h-7 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
            "focus-visible:outline-none focus-visible:shadow-nx-focus",
            isBroadScope
              ? "border-nx-accent bg-nx-surface text-nx-ink hover:bg-nx-raised"
              : "border-nx-line bg-nx-raised text-nx-ink-2 hover:bg-nx-surface",
            className,
          )}
        >
          <ShieldCheck
            className={cn("size-3.5 shrink-0", isBroadScope ? "text-nx-accent" : "text-nx-ink-3")}
            aria-hidden="true"
          />
          <span className="truncate max-w-[14rem]">{scopeDisplay}</span>
          {hasRestrictedPipelines && (
            <Lock className="size-3 shrink-0 text-nx-warning-strong" aria-hidden="true" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align={isRtl ? "start" : "end"}
        dir={isRtl ? "rtl" : "ltr"}
        className="w-80 border-nx-line bg-nx-surface text-nx-ink p-3.5 space-y-2.5"
        data-testid="access-scope-popover"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-nx-ink">{t("role.recordScopeLabel")}</span>
          <Badge variant="outline" className="font-mono text-[10px]">
            <bdi dir="ltr">{normalizedScope}</bdi>
          </Badge>
        </div>
        <p className="text-xs text-nx-ink-2 leading-relaxed">{scopeDisplay}</p>
        {provenanceLabel && (
          <div className="rounded-nx-sm border border-nx-line bg-nx-ground px-2.5 py-1.5 text-[11px] text-nx-ink-2">
            {provenanceLabel}
          </div>
        )}
        {hasRestrictedPipelines && (
          <div className="flex items-start gap-2 rounded-nx-sm border border-nx-line bg-nx-ground px-2.5 py-1.5 text-[11px] text-nx-warning-strong">
            <Lock className="size-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{t("crm.scope.restrictedPipelinesNotice")}</span>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
