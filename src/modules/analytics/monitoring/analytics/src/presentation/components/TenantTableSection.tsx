"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Building, ExternalLink, MoreHorizontal, ShieldAlert } from "lucide-react";
import {
  TanStackCrudTable,
  CellAvatar,
  CellDate,
  CellNumeric,
  CellStatusDot,
  type CellStatusDotTone,
  type DataGridColumn,
} from "@core/crud";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { EmptyState } from "@core/ui/empty-state";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@core/ui/dropdown-menu";
import { useI18n } from "@core/providers/i18n-provider";
import type { TenantAnalyticsListItem } from "../../domain/entities/AnalyticsEntities";

interface TenantTableSectionProps {
  tenants: TenantAnalyticsListItem[];
  totalCount: number;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  page: number;
  setPage: (page: number) => void;
  totalPages: number;
  isLoading: boolean;
}

function getTenantStatusMeta(tenant: TenantAnalyticsListItem): {
  label: string;
  tone: CellStatusDotTone;
} {
  if (tenant.isSuspended) {
    return { label: "Suspended", tone: "danger" };
  }
  const status = tenant.subscriptionStatus ?? (tenant.isActive ? "Active" : "Inactive");
  if (status === "Active") return { label: status, tone: "success" };
  if (status === "Trial") return { label: status, tone: "info" };
  if (status === "Suspended") return { label: status, tone: "danger" };
  return { label: status, tone: "warning" };
}

/**
 * TenantTableSection
 */
export function TenantTableSection({
  tenants,
  totalCount,
  searchQuery,
  onSearchChange,
  page,
  setPage,
  totalPages,
  isLoading,
}: TenantTableSectionProps) {
  const { t } = useI18n();

  const columns = useMemo<DataGridColumn<TenantAnalyticsListItem>[]>(
    () => [
      {
        key: "name",
        label: t("tenantAnalytics.table.columns.tenant") || "Tenant",
        priority: "core",
        locked: true,
        minWidth: 200,
        render: (_, tenant) => (
          <CellAvatar name={tenant.name} subtitle={tenant.code} size="sm" />
        ),
      },
      {
        key: "primaryDomain",
        label: t("tenantAnalytics.table.columns.domain") || "Domain / Identifier",
        priority: "secondary",
        minWidth: 180,
        render: (_, tenant) => (
          <span className="text-sm text-nx-ink-2" dir="ltr">
            {tenant.primaryDomain || `${tenant.code.toLowerCase()}.scripe.io`}
          </span>
        ),
      },
      {
        key: "editionName",
        label: t("tenantAnalytics.table.columns.edition") || "Edition",
        priority: "secondary",
        width: "140px",
        render: (_, tenant) =>
          tenant.editionName ? (
            <Badge
              variant="secondary"
              className="border-nx-line bg-nx-raised text-xs font-medium capitalize text-nx-ink-2"
            >
              {tenant.editionName.replace("-", " ")}
            </Badge>
          ) : (
            <span className="text-xs text-nx-ink-3">-</span>
          ),
      },
      {
        key: "countryCode",
        label: t("tenantAnalytics.table.columns.region") || "Region",
        priority: "detail",
        width: "130px",
        render: (_, tenant) => (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-nx-ink">
            <span className="flex h-5 min-w-6 items-center justify-center rounded-nx-sm border border-nx-line bg-nx-raised px-1 text-xs font-medium text-nx-ink-2">
              {tenant.countryCode || "GL"}
            </span>
            <span className="text-nx-ink-2">
              {tenant.countryCode ? tenant.countryCode.toUpperCase() : "Global"}
            </span>
          </span>
        ),
      },
      {
        key: "subscriptionStatus",
        label: t("tenantAnalytics.table.columns.status") || "Status",
        priority: "core",
        width: "130px",
        render: (_, tenant) => {
          const status = getTenantStatusMeta(tenant);
          return <CellStatusDot label={status.label} tone={status.tone} />;
        },
      },
      {
        key: "domainCount",
        label: t("tenantAnalytics.table.columns.domains") || "Domains",
        priority: "detail",
        numeric: true,
        align: "end",
        width: "100px",
        render: (_, tenant) => <CellNumeric value={tenant.domainCount} />,
      },
      {
        key: "hierarchyLevel",
        label: t("tenantAnalytics.table.columns.hierarchy") || "Hierarchy",
        priority: "detail",
        width: "120px",
        render: (_, tenant) => (
          <Badge variant="outline" className="border-nx-line text-xs font-medium text-nx-ink-2">
            {tenant.hierarchyLevel === 0 ? "Root Org" : "Child Unit"}
          </Badge>
        ),
      },
      {
        key: "createdAt",
        label: t("tenantAnalytics.table.columns.created") || "Created",
        priority: "secondary",
        width: "140px",
        render: (_, tenant) => <CellDate value={tenant.createdAt} format="medium" muted />,
      },
    ],
    [t]
  );

  return (
    <section className="space-y-3">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Building className="h-4 w-4 text-nx-accent" aria-hidden="true" />
          <h2 className="text-base font-semibold text-nx-ink">
            {t("tenantAnalytics.table.title") || "Tenants"}
          </h2>
          <Badge
            variant="outline"
            className="border-nx-line bg-nx-raised px-2 py-0.5 text-xs font-medium tabular-nums text-nx-ink-2"
          >
            {totalCount} {t("tenantAnalytics.table.total") || "Total"}
          </Badge>
        </div>
        <p className="text-xs text-nx-ink-3">
          {t("tenantAnalytics.table.subtitle") ||
            "Detailed view of tenants with key metrics, current tier and operational status."}
        </p>
      </div>

      <TanStackCrudTable
        tableId="monitoring.analytics.tenants"
        data={tenants}
        columns={columns}
        loading={isLoading}
        enableResponsiveColumns
        enableColumnVisibility
        enableDensityToggle
        getRowHref={(tenant) => `/tenants/${encodeURIComponent(tenant.id)}`}
        searchValue={searchQuery}
        onSearch={(term) => {
          onSearchChange(term);
          setPage(1);
        }}
        searchDebounceMs={0}
        searchPlaceholder={
          t("tenantAnalytics.table.searchPlaceholder") || "Search by name, domain, ID..."
        }
        hasActiveFilters={Boolean(searchQuery.trim())}
        onClearFilters={() => {
          onSearchChange("");
          setPage(1);
        }}
        renderActions={(tenant) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 cursor-pointer text-nx-ink-3 hover:text-nx-ink"
                aria-label={t("tenantAnalytics.table.columns.actions") || "Actions"}
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40 text-xs">
              <DropdownMenuItem asChild>
                <Link
                  href={`/tenants/${encodeURIComponent(tenant.id)}`}
                  className="flex cursor-pointer items-center justify-between"
                >
                  <span>{t("tenantAnalytics.table.actions.viewTenant") || "View Tenant"}</span>
                  <ExternalLink className="h-3 w-3 text-nx-ink-3" aria-hidden="true" />
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/audit" className="flex cursor-pointer items-center justify-between">
                  <span>{t("tenantAnalytics.table.actions.viewAudit") || "View Audit Logs"}</span>
                  <ShieldAlert className="h-3 w-3 text-nx-ink-3" aria-hidden="true" />
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        emptyState={
          <EmptyState
            size="sm"
            bare
            icon={Building}
            title={t("tenantAnalytics.table.noTenantsFound") || "No tenants found"}
            description={
              t("tenantAnalytics.table.noTenantsMatchFilters") ||
              "There are no tenants matching your search or active filters."
            }
          />
        }
        pagination={{
          currentPage: page,
          pageSize: 10,
          itemsCount: totalCount,
          pagesCount: totalPages,
          onPageChange: setPage,
        }}
      />
    </section>
  );
}
