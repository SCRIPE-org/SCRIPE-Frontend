/** Scoped entity coordinates shared across offerings and price quotes. */
export interface CatalogScopedEntity {
  branchId?: string | null;
  siteId?: string | null;
  departmentId?: string | null;
  schedulableResourceId?: string | null;
}

/** Lookup dictionaries and localized prefixes for scope chip formatting. */
export interface CatalogScopeFormatInput {
  branchNameById: ReadonlyMap<string, string>;
  siteNameById: ReadonlyMap<string, string>;
  departmentNameById: ReadonlyMap<string, string>;
  labels: {
    branch: string;
    site: string;
    department: string;
    venueResource: string;
    tenantWide: string;
  };
}

/** Formats human-readable scope pills without leaking raw UUIDs when lookup labels are available. */
export function buildCatalogScopeLabels(
  item: CatalogScopedEntity,
  { branchNameById, siteNameById, departmentNameById, labels }: CatalogScopeFormatInput,
): string[] {
  const parts: string[] = [];
  if (item.branchId) {
    parts.push(
      `${labels.branch}: ${branchNameById.get(item.branchId) ?? item.branchId.slice(0, 8)}`,
    );
  }
  if (item.siteId) {
    parts.push(`${labels.site}: ${siteNameById.get(item.siteId) ?? item.siteId.slice(0, 8)}`);
  }
  if (item.departmentId) {
    parts.push(
      `${labels.department}: ${departmentNameById.get(item.departmentId) ?? item.departmentId.slice(0, 8)}`,
    );
  }
  if (item.schedulableResourceId) {
    parts.push(labels.venueResource);
  }
  return parts.length > 0 ? parts : [labels.tenantWide];
}

/** Formats an amount with ISO currency display while keeping resilient fallback formatting. */
export function formatMoneyAmount(amount: number, currencyCode: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currencyCode || "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currencyCode} ${amount.toFixed(2)}`;
  }
}
