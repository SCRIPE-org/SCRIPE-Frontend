"use client";

import { useMemo } from "react";
import { GenericCrudView } from "@core/crud/components/generic-crud-view";
import type { CrudConfig } from "@core/crud/components/generic-crud-view";
import {
  CellIdentity,
  CellStatusDot,
  CellNumeric,
  CellDate,
  type CellStatusDotTone,
} from "@core/crud";
import { useInvoiceViewModel } from "../viewmodels/useInvoiceViewModel";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { Button } from "@core/ui/button";
import { LoadingSpinner } from "@core/ui/loading-spinner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@core/ui/dropdown-menu";
import { MoreHorizontal, Download, Mail, FileDown } from "lucide-react";
import type { InvoiceListItem } from "../../domain/entities/Invoice";
import { CurrencyDisplayToggle } from "@core/ui/currency-display-toggle";

const STATUS_TONE: Record<string, CellStatusDotTone> = {
  Draft: "neutral",
  Pending: "warning",
  Paid: "success",
  Overdue: "danger",
  Void: "neutral",
  Refunded: "info",
};

/**
 * InvoiceListView — Pure presentation component.
 *
 * All business logic (download, email, loading states, toasts) lives in
 * the ViewModel (useInvoiceViewModel), following the strict architecture:
 *   View → ViewModel → Repository → Service → IApiService → HTTP
 */
export function InvoiceListView() {
  useModuleLocales(() => import("../../../../core/locales"), "billing");

  const { t } = useI18n();
  const vm = useInvoiceViewModel();

  const config: CrudConfig<InvoiceListItem> = useMemo(
    () => ({
      titleKey: "billing.title",
      subtitleKey: "billing.description",
      resource: "invoices",
      integratedToolbar: true,
      enableColumnResizing: true,
      enableDensityToggle: true,
      stickyActions: true,
      hideAddButton: true,
      searchable: false,
      customActions: [
        {
          label: t("billing.actions.exportAllPdf"),
          onClick: vm.handleBulkDownloadPdf,
          variant: "outline" as const,
          icon: <FileDown className="h-4 w-4" aria-hidden="true" />,
          loading: vm.loadingAction["bulk-pdf"] ?? false,
          disabled: !vm.items || vm.items.length === 0,
        },
      ],
      toolbarContent: <CurrencyDisplayToggle />,
      columns: [
        {
          key: "invoiceNumber",
          label: t("billing.columns.invoiceNumber"),
          priority: "core",
          sortable: true,
          render: (value: string) => <CellIdentity primary={value} />,
        },
        {
          key: "tenantName",
          label: t("billing.columns.tenantName"),
          priority: "core",
          render: (value: string) => <CellIdentity primary={value || "—"} />,
        },
        {
          key: "total",
          label: t("billing.columns.total"),
          priority: "core",
          numeric: true,
          align: "end",
          render: (value: number, item: InvoiceListItem) => (
            <CellNumeric
              value={value}
              format="currency"
              currency={item.currency?.toUpperCase() ?? "USD"}
              emphasize
            />
          ),
        },
        {
          key: "status",
          label: t("billing.columns.status"),
          priority: "core",
          groupable: true,
          render: (value: string) => (
            <CellStatusDot
              tone={STATUS_TONE[value] ?? "neutral"}
              label={t(`billing.status.${value}`)}
            />
          ),
        },
        {
          key: "billingCycle",
          label: t("billing.columns.billingCycle"),
          priority: "secondary",
          groupable: true,
          render: (value: string) => <span className="capitalize text-nx-ink-2">{value}</span>,
        },
        {
          key: "dueDate",
          label: t("billing.columns.dueDate"),
          priority: "secondary",
          render: (value: string) => <CellDate value={value} format="medium" muted />,
        },
        {
          key: "paidAt",
          label: t("billing.columns.paidAt"),
          priority: "detail",
          render: (value: string) => <CellDate value={value} format="medium" muted />,
        },
        {
          key: "createdAt",
          label: t("common.createdAt"),
          priority: "detail",
          render: (value: string) => <CellDate value={value} format="medium" muted />,
        },
      ],

      getItemDisplayName: (item: InvoiceListItem) => item.invoiceNumber,
      hideActionsColumn: false,
      renderActions: (item: InvoiceListItem) => {
        const pdfLoading = vm.loadingAction[`pdf-${item.id}`];
        const emailLoading = vm.loadingAction[`email-${item.id}`];
        const anyLoading = pdfLoading || emailLoading;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="relative h-8 w-8"
                loading={anyLoading}
                aria-label={t("common.actions")}
              >
                {!anyLoading && <MoreHorizontal className="h-4 w-4" aria-hidden="true" />}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[200px]">
              <DropdownMenuItem
                onClick={() => vm.handleDownloadPdf(item)}
                disabled={pdfLoading}
                className="gap-2"
              >
                {pdfLoading ? (
                  <LoadingSpinner size="inline" showText={false} />
                ) : (
                  <Download className="h-4 w-4" aria-hidden="true" />
                )}
                {pdfLoading ? t("billing.actions.downloading") : t("billing.actions.downloadPdf")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => vm.handleSendEmail(item)}
                disabled={emailLoading}
                className="gap-2"
              >
                {emailLoading ? (
                  <LoadingSpinner size="inline" showText={false} />
                ) : (
                  <Mail className="h-4 w-4" aria-hidden="true" />
                )}
                {emailLoading ? t("billing.actions.sending") : t("billing.actions.sendEmail")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    }),
    [t, vm],
  );

  return <GenericCrudView viewModel={vm} config={config} />;
}
