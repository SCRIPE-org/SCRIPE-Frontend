/**
 * Scope vocabulary — one reading of a stored scope value for the whole surface.
 *
 * The matrix cell, the flat row and the config dialog all have to name the SAME
 * stored value; when each did its own mapping they drifted (one showed the raw
 * "Tenant" seed value, another showed "Default"). Introduces ZERO locale keys —
 * every branch resolves an existing `role.*` label.
 *
 * @module roles/presentation/components
 */

/** Scopes an operator explicitly picked. The seed default ("Tenant") is NOT one. */
export const EXPLICIT_SCOPES = new Set(["own", "own_tenant", "hierarchy", "all_tenants"]);

/** Explicit intra-tenant record scopes. */
export const EXPLICIT_RECORD_SCOPES = new Set([
  "own",
  "unassigned",
  "team",
  "managed_teams",
  "direct_reports",
  "reporting_tree",
  "branch",
  "department",
  "operational_unit",
  "pipeline_all",
  "tenant_all",
]);

/** Map a stored intra-tenant record scope value to its localized label. */
export function recordScopeLabel(
  t: (key: string) => string,
  recordScope?: string | null,
): string {
  switch (recordScope?.toLowerCase()) {
    case "own":
      return t("role.recordScopeOwn");
    case "unassigned":
      return t("role.recordScopeUnassigned");
    case "team":
      return t("role.recordScopeTeam");
    case "managed_teams":
      return t("role.recordScopeManagedTeams");
    case "direct_reports":
      return t("role.recordScopeDirectReports");
    case "reporting_tree":
      return t("role.recordScopeReportingTree");
    case "branch":
      return t("role.recordScopeBranch");
    case "department":
      return t("role.recordScopeDepartment");
    case "operational_unit":
      return t("role.recordScopeOperationalUnit");
    case "pipeline_all":
      return t("role.recordScopePipelineAll");
    case "tenant_all":
      return t("role.recordScopeTenantAll");
    default:
      return t("role.recordScopeDefault");
  }
}

/** Map a stored scope value to an existing locale label (no new keys). */
export function scopeLabel(t: (key: string) => string, scope?: string | null): string {
  switch (scope) {
    case "own":
      return t("role.scopeOwn");
    case "own_tenant":
      return t("role.scopeOwnTenant");
    case "hierarchy":
      return t("role.scopeHierarchy");
    case "all_tenants":
      return t("role.scopeAllTenants");
    case "Tenant":
    case "tenant":
      return t("role.scopeTenant");
    default:
      return t("role.scopeDefault");
  }
}

/**
 * Format the combined effective scope pill/tooltip label combining explicit RecordScope
 * (Axis 2) and non-default Tenant Boundary (Axis 1) so RecordScope is never hidden under "Default".
 */
export function effectiveScopeBadgeLabel(
  t: (key: string) => string,
  scopeOverride?: string | null,
  recordScope?: string | null,
): string {
  const normalizedRecord = recordScope?.trim().toLowerCase() ?? "";
  const normalizedBoundary = scopeOverride?.trim().toLowerCase() ?? "";

  if (normalizedRecord && EXPLICIT_RECORD_SCOPES.has(normalizedRecord)) {
    const recLabel = recordScopeLabel(t, normalizedRecord);
    if (normalizedBoundary === "hierarchy" || normalizedBoundary === "all_tenants") {
      return `${recLabel} · ${scopeLabel(t, scopeOverride)}`;
    }
    return recLabel;
  }

  return scopeLabel(t, scopeOverride);
}
