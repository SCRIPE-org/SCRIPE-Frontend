"use client";

import React, { useMemo, useState } from "react";
import { Download, Eye, ShieldAlert } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useDetailSheetUrlState } from "@core/hooks/use-detail-sheet-url-state";
import { useNavigationFeatureEnabled } from "@core/navigation/presentation/hooks/useNavigationFeatureEnabled";
import {
  CellIdentity,
  CellNumeric,
  CellStatusDot,
  GenericCrudView,
  type CellStatusDotTone,
  type CrudAction,
  type CrudColumn,
  type CrudConfig,
  type CrudStatusTabItem,
} from "@core/crud";
import { DataExchangeToolbarActions } from "@core/data-exchange";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { AcademyWorkspaceGate, preferredName } from "@modules/academy/shared";
import type { AcademyFeeReceivableItem } from "../../domain/entities/AcademyReceivable";
import { useAcademyFeesReceivablesViewModel } from "../viewmodels/useAcademyFeesReceivablesViewModel";
import { FeesFilterBar } from "../components/FeesFilterBar";
import { FeesSummaryCards } from "../components/FeesSummaryCards";
import { InvoiceDetailPanel } from "../components/InvoiceDetailSheet";
import { getBillingStatusVariant, resolveBillingStatusLabel } from "../components/billing-status";

const ALL_STATUS = "all";

interface ReceivableCrudRow extends AcademyFeeReceivableItem {
  id: string;
}

export function AcademyFeesReceivablesView() {
  const { t, language, direction } = useI18n();
  useModuleLocales(() => import("../../../locales"), "academy.feesReceivables");
  const vm = useAcademyFeesReceivablesViewModel();
  const { items: feeItems, rawItems: rawFeeItems } = vm;
  const { selectedId, open: openDetail, close: closeDetail } = useDetailSheetUrlState();
  const financeEnabled = useNavigationFeatureEnabled({
    workspaceKey: "finance",
    featureFlag: "Finance.Enabled",
    routePrefixes: ["/finance"],
    fallbackWhenUnloadedAndUnauthenticated: true,
  });
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const locale = language === "ar" ? "ar-EG-u-nu-latn" : "en-US";

  const rows: ReceivableCrudRow[] = useMemo(
    () => feeItems.map((item) => ({ ...item, id: item.enrollmentId })),
    [feeItems],
  );

  const statusTabs: CrudStatusTabItem[] = useMemo(() => {
    const countFor = (st: string) => rawFeeItems.filter((i) => i.billingStatus === st).length;
    return [
      {
        key: ALL_STATUS,
        label: t("academy.feesReceivables.filters.all"),
        count: rawFeeItems.length,
      },
      {
        key: "Unbilled",
        label: t("academy.feesReceivables.status.unbilled"),
        count: countFor("Unbilled"),
      },
      {
        key: "Invoiced",
        label: t("academy.feesReceivables.status.invoiced"),
        count: countFor("Invoiced"),
        tone: "info",
      },
      {
        key: "PartiallyPaid",
        label: t("academy.feesReceivables.status.partiallyPaid"),
        count: countFor("PartiallyPaid"),
        tone: "warning",
      },
      {
        key: "Paid",
        label: t("academy.feesReceivables.status.paid"),
        count: countFor("Paid"),
        tone: "success",
      },
      {
        key: "Overdue",
        label: t("academy.feesReceivables.status.overdue"),
        count: countFor("Overdue"),
        tone: "danger",
      },
      {
        key: "Waived",
        label: t("academy.feesReceivables.status.waived"),
        count: countFor("Waived"),
      },
      ...(countFor("FinanceUnavailable") > 0
        ? [
            {
              key: "FinanceUnavailable",
              label: t("academy.feesReceivables.status.financeUnavailable"),
              count: countFor("FinanceUnavailable"),
              tone: "warning" as const,
            },
          ]
        : []),
      ...(countFor("PendingExternalReference") > 0
        ? [
            {
              key: "PendingExternalReference",
              label: t("academy.feesReceivables.status.pendingExternalReference"),
              count: countFor("PendingExternalReference"),
              tone: "warning" as const,
            },
          ]
        : []),
      ...(countFor("ExternallyConfirmed") > 0
        ? [
            {
              key: "ExternallyConfirmed",
              label: t("academy.feesReceivables.status.externallyConfirmed"),
              count: countFor("ExternallyConfirmed"),
              tone: "info" as const,
            },
          ]
        : []),
      ...(countFor("FreeNonCommercial") > 0
        ? [
            {
              key: "FreeNonCommercial",
              label: t("academy.feesReceivables.status.freeNonCommercial"),
              count: countFor("FreeNonCommercial"),
            },
          ]
        : []),
    ];
  }, [rawFeeItems, t]);

  const mapBillingTone = (status: string): CellStatusDotTone => {
    const variant = getBillingStatusVariant(status);
    if (variant === "success") return "success";
    if (variant === "warning") return "warning";
    if (variant === "destructive") return "danger";
    if (variant === "info") return "info";
    return "neutral";
  };

  const columns: CrudColumn<ReceivableCrudRow>[] = useMemo(
    () => [
      {
        key: "athleteNameEn",
        label: t("academy.feesReceivables.table.athlete"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_, item) => {
          const name =
            preferredName(item.athleteNameEn, item.athleteNameAr, language) ||
            t("academy.feesReceivables.details.unassignedAthlete");
          return (
            <CellIdentity
              primary={<bdi>{name}</bdi>}
              secondary={
                <span className="font-mono">
                  {item.financeInvoiceReference ||
                    item.externalSettlementReference ||
                    t("academy.feesReceivables.details.noInvoiceAssigned")}
                </span>
              }
            />
          );
        },
      },
      {
        key: "programNameEn",
        label: t("academy.feesReceivables.table.programOffering"),
        priority: "secondary",
        hideWhenSplit: true,
        render: (_, item) => (
          <CellIdentity
            primary={<bdi>{preferredName(item.programNameEn, item.programNameAr, language)}</bdi>}
            secondary={
              <bdi>{preferredName(item.offeringNameEn, item.offeringNameAr, language)}</bdi>
            }
          />
        ),
      },
      {
        key: "totalInvoicedAmount",
        label: t("academy.feesReceivables.table.invoiced"),
        sortable: true,
        priority: "detail",
        numeric: true,
        align: "end",
        hideOnMobile: true,
        render: (_, item) => (
          <CellNumeric
            value={item.totalInvoicedAmount}
            format="currency"
            currency={item.priceCurrency || undefined}
            minimumFractionDigits={2}
            maximumFractionDigits={2}
            locale={locale}
          />
        ),
      },
      {
        key: "paidAmount",
        label: t("academy.feesReceivables.table.paid"),
        sortable: true,
        priority: "secondary",
        numeric: true,
        align: "end",
        hideWhenSplit: true,
        render: (_, item) => (
          <CellNumeric
            value={item.paidAmount}
            format="currency"
            currency={item.priceCurrency || undefined}
            minimumFractionDigits={2}
            maximumFractionDigits={2}
            locale={locale}
            tone="positive"
          />
        ),
      },
      {
        key: "outstandingAmount",
        label: t("academy.feesReceivables.table.balance"),
        sortable: true,
        priority: "core",
        numeric: true,
        align: "end",
        render: (_, item) => (
          <CellNumeric
            value={item.outstandingAmount}
            format="currency"
            currency={item.priceCurrency || undefined}
            minimumFractionDigits={2}
            maximumFractionDigits={2}
            locale={locale}
            tone={item.outstandingAmount > 0 ? "negative" : "default"}
            emphasize
          />
        ),
      },
      {
        key: "billingStatus",
        label: t("academy.feesReceivables.table.status"),
        priority: "core",
        render: (_, item) => (
          <div className="flex flex-col items-start gap-1">
            <CellStatusDot
              label={resolveBillingStatusLabel(item.billingStatus, t)}
              tone={mapBillingTone(item.billingStatus)}
            />
            {item.isOverdue && (
              <span className="text-xs text-destructive font-medium">
                {t("academy.feesReceivables.table.daysOverdue", { days: item.daysOverdue })}
              </span>
            )}
          </div>
        ),
      },
    ],
    [language, locale, t],
  );

  const crudViewModel = useMemo(
    () => ({
      items: rows,
      loading: vm.loading,
      error: vm.error,
      selectedItems,
      setSelectedItems,
      refreshItems: async () => {
        await vm.fetchReceivables();
      },
      isCreateModalOpen: false,
      setIsCreateModalOpen: () => undefined,
      isEditModalOpen: false,
      closeEditModal: () => undefined,
      pagination: {
        page: vm.page,
        pageSize: vm.pageSize,
        totalCount: vm.totalCount,
        pagesCount: Math.max(1, Math.ceil(vm.totalCount / vm.pageSize)),
      },
      changePage: vm.setPage,
      changePageSize: vm.setPageSize,
    }),
    [rows, selectedItems, vm],
  );

  const crudConfig: CrudConfig<ReceivableCrudRow> = useMemo(
    () => ({
      tableId: "academy.fees-receivables",
      defaultSummaryCollapsed: true,
      titleKey: "academy.feesReceivables.title",
      subtitleKey: "academy.feesReceivables.subtitle",
      resource: "academy.fees-receivable",
      layoutPreset: "operational-split",
      integratedToolbar: true,
      kpiStyle: "compact",
      enableDensityToggle: true,
      statusTabsVariant: "underline",
      hideAddButton: true,
      kpiCards: (
        <div className="space-y-3">
          <Alert>
            <AlertDescription className="text-xs flex flex-wrap items-center justify-between gap-2">
              <span>{t("academy.feesReceivables.sourceFinanceNotice")}</span>
              {vm.asOfUtc && (
                <Badge variant="outline" className="font-mono">
                  {t("academy.feesReceivables.asOf")}:{" "}
                  {new Date(vm.asOfUtc).toLocaleDateString(locale)}
                </Badge>
              )}
            </AlertDescription>
          </Alert>
          {vm.blockedCapabilities.length > 0 && (
            <Alert>
              <ShieldAlert className="h-4 w-4 text-nx-warning" aria-hidden="true" />
              <AlertTitle>{t("academy.feesReceivables.blocked.title")}</AlertTitle>
              <AlertDescription className="text-xs space-y-1">
                {vm.blockedCapabilities.map((cap) => (
                  <p key={cap}>{cap}</p>
                ))}
              </AlertDescription>
            </Alert>
          )}
          <FeesSummaryCards summaries={vm.summaries} items={vm.rawItems} loading={vm.loading} />
        </div>
      ),
      statusTabs,
      activeStatusTab: vm.statusFilter || ALL_STATUS,
      onStatusTabChange: (key) => vm.setStatusFilter(key === ALL_STATUS ? "" : key),
      selectedRowId: selectedId,
      onRowSelect: (row) => {
        if (row) {
          openDetail(row.id);
        } else {
          closeDetail();
        }
      },
      columns,
      permissions: {
        canView: vm.canView,
        canCreate: false,
        canUpdate: false,
        canDelete: false,
      },
      searchConfig: { enabled: true },
      getActions: (): CrudAction<ReceivableCrudRow>[] => [
        {
          label: t("academy.feesReceivables.table.viewDetails"),
          icon: <Eye className="h-4 w-4" aria-hidden="true" />,
          onClick: async (row) => {
            openDetail(row.id);
          },
        },
      ],
      toolbarContent: (
        <div className="flex flex-wrap items-center gap-2.5">
          <FeesFilterBar
            items={vm.rawItems}
            branchFilter={vm.branchFilter}
            programFilter={vm.programFilter}
            currencyFilter={vm.currencyFilter}
            overdueOnly={vm.overdueOnly}
            onBranchChange={vm.setBranchFilter}
            onProgramChange={vm.setProgramFilter}
            onCurrencyChange={vm.setCurrencyFilter}
            onOverdueChange={vm.setOverdueOnly}
          />
          <DataExchangeToolbarActions
            entityKey="academy.fees-receivable"
            enableMultiSheetMigration={false}
            activeSearch={vm.searchQuery}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={vm.exporting || vm.loading}
            onClick={() => void vm.handleExportCsv()}
            className="gap-1.5"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {vm.exporting
                ? t("academy.feesReceivables.exporting")
                : t("academy.feesReceivables.exportCsv")}
            </span>
          </Button>
        </div>
      ),
      renderSplitDetail: (row) => (
        <InvoiceDetailPanel
          item={row}
          onNotifyAction={vm.notifyFinanceOwnedAction}
          financeEnabled={financeEnabled}
        />
      ),
    }),
    [closeDetail, columns, financeEnabled, locale, openDetail, selectedId, statusTabs, t, vm],
  );

  if (!vm.canView) {
    return (
      <AcademyWorkspaceGate>
        <div dir={direction} className="p-6">
          <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <AlertTitle>{t("academy.feesReceivables.unauthorizedTitle")}</AlertTitle>
            <AlertDescription>
              {t("academy.feesReceivables.unauthorizedDescription")}
            </AlertDescription>
          </Alert>
        </div>
      </AcademyWorkspaceGate>
    );
  }

  return (
    <AcademyWorkspaceGate>
      <div dir={direction} className="p-4 md:p-6">
        <GenericCrudView<ReceivableCrudRow>
          config={crudConfig}
          viewModel={crudViewModel}
          search={{
            value: vm.searchQuery,
            onChange: vm.setSearchQuery,
            placeholder: t("academy.feesReceivables.filters.searchPlaceholder"),
          }}
        />
      </div>
    </AcademyWorkspaceGate>
  );
}
