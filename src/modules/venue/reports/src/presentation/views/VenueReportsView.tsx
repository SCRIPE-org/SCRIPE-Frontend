"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart3,
  CircleDollarSign,
  CalendarDays,
  Download,
  Upload,
  RefreshCw,
  Layers,
  Receipt,
  AlertCircle,
} from "lucide-react";
import { resolveIntlLocale } from "@core/common/utils";
import {
  CellDate,
  CellIdentity,
  CellNumeric,
  CellStatusDot,
  type CellStatusDotTone,
} from "@core/crud/cells";
import { TanStackCrudTable, type DataGridColumn } from "@core/crud/table";
import { Button } from "@core/ui/button";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import { PageHeader } from "@core/ui/page-header";
import { Badge } from "@core/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@core/ui/tabs";
import { ReportExportDialog } from "@core/ui/data-exchange";
import type {
  MoneyInvoice,
  MoneyPayment,
  MoneyResourcePerformance,
} from "@modules/venue/money/src/domain/entities/Money";
import {
  useVenueReportsViewModel,
  ReportCategory,
  type BookingReportItem,
} from "../viewmodels/useVenueReportsViewModel";
import { ImportDataModal } from "../components/ImportDataModal";

function getReportStatusTone(status: string): CellStatusDotTone {
  const normalized = status.toLowerCase();
  if (
    (normalized.includes("paid") && !normalized.includes("partial")) ||
    normalized === "confirmed" ||
    normalized === "checkedin" ||
    normalized === "completed" ||
    normalized === "allocated"
  ) {
    return "success";
  }
  if (normalized.includes("partial") || normalized === "held" || normalized === "pendingapproval") {
    return "warning";
  }
  if (
    normalized === "overdue" ||
    normalized === "cancelled" ||
    normalized === "void" ||
    normalized === "voided" ||
    normalized === "rejected" ||
    normalized === "refunded"
  ) {
    return "danger";
  }
  if (normalized === "issued" || normalized === "creditbalance") {
    return "info";
  }
  return "neutral";
}

function resolveReportCurrency(currencyCode: string | null | undefined): string | undefined {
  const trimmed = currencyCode?.trim();
  if (!trimmed || trimmed.toUpperCase() === "UNSPECIFIED") {
    return undefined;
  }
  return trimmed.toUpperCase();
}

export function VenueReportsView() {
  const vm = useVenueReportsViewModel();
  const {
    category,
    setCategory,
    filters,
    setFilters,
    financialSort,
    bookingsSort,
    collectionsSort,
    handleFinancialSortChange,
    handleBookingsSortChange,
    handleCollectionsSortChange,
    isLoading,
    error,
    refresh,
    resources,
    customerLookup,
    invoices,
    bookings,
    courtPerformance,
    payments,
    currencyTotals,
    isImportOpen,
    setIsImportOpen,
    importStep,
    setImportStep,
    importType,
    setImportType,
    parsedTable,
    columnMapping,
    setColumnMapping,
    validationReport,
    isCommitting,
    importSummaryResult,
    handleFileSelect,
    executeValidation,
    commitImport,
    resetImport,
    t,
    language,
    isRtl,
  } = vm;
  const intlLocale = resolveIntlLocale(language);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);

  const resourceNameById = useMemo(
    () => new Map(resources.map((r) => [r.id, r.name])),
    [resources],
  );

  const categoryLabel = useMemo(() => {
    const labels: Record<ReportCategory, string> = {
      financial: t("venueReports.categories.financial"),
      bookings: t("venueReports.categories.bookings"),
      "court-performance": t("venueReports.categories.utilization"),
      collections: t("venueReports.categories.payments"),
    };
    return labels[category];
  }, [category, t]);

  const exportFilters = useMemo(() => {
    const payload: Record<string, unknown> = { category };
    if (category === "bookings" && filters.resourceId) {
      payload.resourceId = filters.resourceId;
    }
    return payload;
  }, [category, filters.resourceId]);

  const activeFiltersSummary = useMemo(() => {
    if (category === "bookings" && filters.resourceId) {
      const resourceName = resourceNameById.get(filters.resourceId) || filters.resourceId;
      return `${categoryLabel} · ${resourceName}`;
    }
    return categoryLabel;
  }, [category, categoryLabel, filters.resourceId, resourceNameById]);

  const financialColumns = useMemo<DataGridColumn<MoneyInvoice>[]>(
    () => [
      {
        key: "invoiceNumber",
        label: t("venueReports.ui.invoiceNumber"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (value: string) => (
          <span className="font-mono text-xs font-semibold text-nx-ink" dir="ltr">
            {value}
          </span>
        ),
      },
      {
        key: "payerDisplayName",
        label: t("venueReports.ui.payer"),
        sortable: true,
        priority: "core",
        render: (_value: string | null | undefined, inv: MoneyInvoice) => {
          const payerName =
            inv.payerDisplayName?.trim() ||
            customerLookup.get(inv.payerPartyId) ||
            t("venueReports.ui.payerUnavailable");
          return <CellIdentity primary={payerName} />;
        },
      },
      {
        key: "status",
        label: t("venueReports.ui.status"),
        sortable: true,
        priority: "core",
        render: (value: string) => (
          <CellStatusDot label={value} tone={getReportStatusTone(value)} />
        ),
      },
      {
        key: "issuedAtUtc",
        label: t("venueReports.ui.issuedDate"),
        sortable: true,
        priority: "secondary",
        render: (value: string) => <CellDate value={value} format="medium" locale={intlLocale} />,
      },
      {
        key: "currencyCode",
        label: t("venueReports.table.currency"),
        priority: "secondary",
        render: (value: string) => <span className="font-mono text-xs">{value}</span>,
      },
      {
        key: "totalAmount",
        label: t("venueReports.ui.total"),
        sortable: true,
        priority: "core",
        numeric: true,
        align: "end",
        render: (value: number, inv: MoneyInvoice) => {
          const curr = resolveReportCurrency(inv.currencyCode);
          return (
            <CellNumeric
              value={value}
              format={curr ? "currency" : "number"}
              currency={curr}
              minimumFractionDigits={2}
              maximumFractionDigits={2}
              locale={intlLocale}
              emphasize
            />
          );
        },
      },
      {
        key: "paidAmount",
        label: t("venueReports.ui.paid"),
        sortable: true,
        priority: "secondary",
        numeric: true,
        align: "end",
        render: (value: number, inv: MoneyInvoice) => {
          const curr = resolveReportCurrency(inv.currencyCode);
          return (
            <CellNumeric
              value={value}
              format={curr ? "currency" : "number"}
              currency={curr}
              minimumFractionDigits={2}
              maximumFractionDigits={2}
              locale={intlLocale}
              tone="positive"
            />
          );
        },
      },
      {
        key: "outstandingAmount",
        label: t("venueReports.ui.outstanding"),
        sortable: true,
        priority: "core",
        numeric: true,
        align: "end",
        render: (value: number, inv: MoneyInvoice) => {
          const curr = resolveReportCurrency(inv.currencyCode);
          return (
            <CellNumeric
              value={value}
              format={curr ? "currency" : "number"}
              currency={curr}
              minimumFractionDigits={2}
              maximumFractionDigits={2}
              locale={intlLocale}
              tone={value > 0 ? "negative" : "default"}
              emphasize={value > 0}
            />
          );
        },
      },
    ],
    [customerLookup, intlLocale, t],
  );

  const bookingColumns = useMemo<DataGridColumn<BookingReportItem>[]>(
    () => [
      {
        key: "reservationNumber",
        label: t("venueReports.ui.reservationReference"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (value: string) => (
          <span className="font-mono text-xs font-semibold text-nx-ink" dir="ltr">
            {value}
          </span>
        ),
      },
      {
        key: "resourceName",
        label: t("venueReports.ui.court"),
        sortable: true,
        priority: "core",
        render: (_value: string, b: BookingReportItem) => (
          <span className="text-xs font-medium text-nx-ink">
            {b.resourceName || resourceNameById.get(b.resourceId) || b.resourceId}
          </span>
        ),
      },
      {
        key: "status",
        label: t("venueReports.ui.status"),
        sortable: true,
        priority: "core",
        render: (value: string) => (
          <CellStatusDot label={value} tone={getReportStatusTone(value)} />
        ),
      },
      {
        key: "requestedStartUtc",
        label: t("venueReports.ui.startTime"),
        sortable: true,
        priority: "core",
        render: (value: string) => <CellDate value={value} format="datetime" locale={intlLocale} />,
      },
      {
        key: "requestedEndUtc",
        label: t("venueReports.ui.endTime"),
        sortable: true,
        priority: "secondary",
        render: (value: string) => <CellDate value={value} format="datetime" locale={intlLocale} />,
      },
      {
        key: "quantity",
        label: t("venueReports.ui.slots"),
        sortable: true,
        priority: "secondary",
        numeric: true,
        align: "end",
        render: (value: number) => <CellNumeric value={value} locale={intlLocale} />,
      },
      {
        key: "createdAt",
        label: t("venueReports.ui.created"),
        sortable: true,
        priority: "detail",
        render: (value: string) => (
          <CellDate value={value} format="medium" locale={intlLocale} muted />
        ),
      },
    ],
    [intlLocale, resourceNameById, t],
  );

  const courtPerformanceColumns = useMemo<DataGridColumn<MoneyResourcePerformance>[]>(
    () => [
      {
        key: "resourceId",
        label: t("venueReports.ui.court"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (value: string) => (
          <span className="text-xs font-semibold text-nx-ink">
            {resourceNameById.get(value) || value}
          </span>
        ),
      },
      {
        key: "currencyCode",
        label: t("venueReports.table.currency"),
        priority: "secondary",
        render: (value: string) => <span className="font-mono text-xs">{value}</span>,
      },
      {
        key: "commercialValue",
        label: t("venueReports.ui.commercialValue"),
        sortable: true,
        priority: "core",
        numeric: true,
        align: "end",
        render: (value: number, row: MoneyResourcePerformance) => {
          const curr = resolveReportCurrency(row.currencyCode);
          return (
            <CellNumeric
              value={value}
              format={curr ? "currency" : "number"}
              currency={curr}
              minimumFractionDigits={2}
              maximumFractionDigits={2}
              locale={intlLocale}
              emphasize
            />
          );
        },
      },
      {
        key: "collected",
        label: t("venueReports.ui.collected"),
        sortable: true,
        priority: "core",
        numeric: true,
        align: "end",
        render: (value: number, row: MoneyResourcePerformance) => {
          const curr = resolveReportCurrency(row.currencyCode);
          return (
            <CellNumeric
              value={value}
              format={curr ? "currency" : "number"}
              currency={curr}
              minimumFractionDigits={2}
              maximumFractionDigits={2}
              locale={intlLocale}
              tone="positive"
            />
          );
        },
      },
      {
        key: "outstanding",
        label: t("venueReports.ui.outstanding"),
        sortable: true,
        priority: "core",
        numeric: true,
        align: "end",
        render: (value: number, row: MoneyResourcePerformance) => {
          const curr = resolveReportCurrency(row.currencyCode);
          return (
            <CellNumeric
              value={value}
              format={curr ? "currency" : "number"}
              currency={curr}
              minimumFractionDigits={2}
              maximumFractionDigits={2}
              locale={intlLocale}
              tone={value > 0 ? "negative" : "default"}
            />
          );
        },
      },
      {
        key: "invoiceCount",
        label: t("venueReports.ui.invoices"),
        sortable: true,
        priority: "secondary",
        numeric: true,
        align: "end",
        render: (value: number) => <CellNumeric value={value} locale={intlLocale} />,
      },
      {
        key: "paymentCount",
        label: t("venueReports.ui.payments"),
        sortable: true,
        priority: "detail",
        numeric: true,
        align: "end",
        render: (value: number) => <CellNumeric value={value} locale={intlLocale} />,
      },
    ],
    [intlLocale, resourceNameById, t],
  );

  const collectionColumns = useMemo<DataGridColumn<MoneyPayment>[]>(
    () => [
      {
        key: "paymentNumber",
        label: t("venueReports.ui.paymentNumber"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (value: string) => (
          <span className="font-mono text-xs font-semibold text-nx-ink" dir="ltr">
            {value}
          </span>
        ),
      },
      {
        key: "payerDisplayName",
        label: t("venueReports.ui.payer"),
        sortable: true,
        priority: "secondary",
        render: (_value: string | null | undefined, p: MoneyPayment) => {
          const payerName =
            p.payerDisplayName?.trim() ||
            customerLookup.get(p.payerPartyId) ||
            t("venueReports.ui.payerUnavailable");
          return <CellIdentity primary={payerName} />;
        },
      },
      {
        key: "method",
        label: t("venueReports.ui.method"),
        sortable: true,
        priority: "core",
        render: (value: string) => <CellStatusDot label={value} tone="neutral" />,
      },
      {
        key: "status",
        label: t("venueReports.ui.status"),
        sortable: true,
        priority: "core",
        render: (value: string) => (
          <CellStatusDot label={value} tone={getReportStatusTone(value)} />
        ),
      },
      {
        key: "currencyCode",
        label: t("venueReports.table.currency"),
        priority: "secondary",
        render: (value: string) => <span className="font-mono text-xs">{value}</span>,
      },
      {
        key: "amount",
        label: t("venueReports.ui.amount"),
        sortable: true,
        priority: "core",
        numeric: true,
        align: "end",
        render: (value: number, p: MoneyPayment) => {
          const curr = resolveReportCurrency(p.currencyCode);
          return (
            <CellNumeric
              value={value}
              format={curr ? "currency" : "number"}
              currency={curr}
              minimumFractionDigits={2}
              maximumFractionDigits={2}
              locale={intlLocale}
              tone="positive"
              emphasize
            />
          );
        },
      },
      {
        key: "allocatedAmount",
        label: t("venueReports.ui.allocated"),
        sortable: true,
        priority: "secondary",
        numeric: true,
        align: "end",
        render: (value: number, p: MoneyPayment) => {
          const curr = resolveReportCurrency(p.currencyCode);
          return (
            <CellNumeric
              value={value}
              format={curr ? "currency" : "number"}
              currency={curr}
              minimumFractionDigits={2}
              maximumFractionDigits={2}
              locale={intlLocale}
              tone="muted"
            />
          );
        },
      },
      {
        key: "recordedAtUtc",
        label: t("venueReports.ui.recordedDate"),
        sortable: true,
        priority: "secondary",
        render: (value: string) => <CellDate value={value} format="medium" locale={intlLocale} />,
      },
      {
        key: "externalReference",
        label: t("venueReports.ui.externalReference"),
        priority: "detail",
        render: (value: string | null) => (
          <span className="font-mono text-xs text-nx-ink-3">{value || "—"}</span>
        ),
      },
    ],
    [customerLookup, intlLocale, t],
  );

  return (
    <div
      className="mx-auto max-w-[1400px] space-y-6 text-nx-ink"
      dir={isRtl ? "rtl" : "ltr"}
      data-testid="venue-reports-view"
    >
      {/* Page Header */}
      <PageHeader
        icon={BarChart3}
        title={t("venueReports.title")}
        description={t("venueReports.description")}
      >
        <div className="flex flex-wrap items-center gap-2">
          {/* Refresh Action */}
          <Button
            variant="outline"
            size="sm"
            onClick={refresh}
            disabled={isLoading}
            className="h-9 gap-1.5 text-xs"
          >
            <RefreshCw className={`size-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>{t("venueReports.refresh")}</span>
          </Button>

          {/* Import Data Modal Trigger (A12-A14) */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsImportOpen(true)}
            className="hover:bg-nx-surface-subtle h-9 gap-1.5 border-nx-line text-xs text-nx-ink"
          >
            <Upload className="size-3.5" />
            <span>{t("venueReports.importAction")}</span>
          </Button>

          {/* Canonical Backend Report Export Trigger */}
          <Button
            type="button"
            size="sm"
            data-testid="export-reports-btn"
            onClick={() => setIsExportDialogOpen(true)}
            className="hover:bg-nx-accent hover:opacity-90 text-nx-on-fill h-9 gap-1.5 bg-nx-accent text-xs font-semibold"
          >
            <Download className="size-3.5" />
            <span>{t("venueReports.ui.exportReport")}</span>
          </Button>
        </div>
      </PageHeader>

      {/* Category Tabs (A8) */}
      <Tabs
        value={category}
        onValueChange={(val) => setCategory(val as ReportCategory)}
        className="w-full"
      >
        <TabsList className="bg-nx-surface-subtle rounded-nx-xl grid h-auto w-full grid-cols-2 border border-nx-line p-1 md:grid-cols-4">
          <TabsTrigger
            value="financial"
            className="data-[state=active]:gap-2 py-2.5 text-xs font-semibold data-[state=active]:bg-nx-surface"
          >
            <CircleDollarSign className="size-4 text-success" />
            <span>{t("venueReports.ui.financialReport")}</span>
          </TabsTrigger>
          <TabsTrigger
            value="bookings"
            className="data-[state=active]:gap-2 py-2.5 text-xs font-semibold data-[state=active]:bg-nx-surface"
          >
            <CalendarDays className="size-4 text-nx-accent" />
            <span>{t("venueReports.ui.bookingOperations")}</span>
          </TabsTrigger>
          <TabsTrigger
            value="court-performance"
            className="data-[state=active]:gap-2 py-2.5 text-xs font-semibold data-[state=active]:bg-nx-surface"
          >
            <Layers className="size-4 text-nx-accent" />
            <span>{t("venueReports.ui.courtPerformance")}</span>
          </TabsTrigger>
          <TabsTrigger
            value="collections"
            className="data-[state=active]:gap-2 py-2.5 text-xs font-semibold data-[state=active]:bg-nx-surface"
          >
            <Receipt className="size-4 text-warning" />
            <span>{t("venueReports.ui.collectionsReport")}</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Currency Isolation KPI Cards (Requirement A11 & A10: Never sum unlike currencies) */}
      {Object.keys(currencyTotals).length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1 text-xs text-nx-ink-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              {category === "financial"
                ? t("venueReports.ui.financeSummary")
                : t("venueReports.ui.loadedRecordsSummary")}
            </span>
            <span className="font-mono text-[11px]">
              {category === "financial"
                ? t("venueReports.ui.financeSummaryScope")
                : t("venueReports.ui.currentLoadedScope")}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            {Object.entries(currencyTotals).map(([curr, values]) => {
              const isUnspecified = curr === "UNSPECIFIED";
              return (
                <Card
                  key={curr}
                  className={`rounded-nx-xl border-nx-line bg-nx-surface ${
                    isUnspecified ? "border-warning/30 bg-warning/5" : ""
                  }`}
                >
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-center justify-between">
                      <Badge
                        variant={isUnspecified ? "destructive" : "outline"}
                        className="bg-nx-surface-subtle border-nx-line font-mono text-xs font-bold text-nx-ink"
                      >
                        {isUnspecified ? t("venueReports.ui.unspecifiedCurrency") : curr}
                      </Badge>
                      <span className="text-[11px] text-nx-ink-3">
                        {t("venueReports.ui.isolatedCurrencyBalance")}
                      </span>
                    </div>
                    <div className="border-nx-line grid grid-cols-3 gap-2 border-t pt-1 text-center">
                      <div>
                        <div className="text-[10px] font-semibold uppercase text-nx-ink-3">
                          {t("venueReports.ui.commercialValue")}
                        </div>
                        <div className="font-mono text-xs font-bold text-nx-ink sm:text-sm">
                          {values.commercialValue.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold uppercase text-nx-ink-3">
                          {t("venueReports.ui.collected")}
                        </div>
                        <div className="font-mono text-xs font-bold text-success sm:text-sm">
                          {values.collected.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold uppercase text-nx-ink-3">
                          {t("venueReports.ui.outstanding")}
                        </div>
                        <div className="font-mono text-xs font-bold text-warning sm:text-sm">
                          {values.outstanding.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter Bar (A9) */}
      {category === "bookings" && (
        <Card className="rounded-nx-xl border-nx-line bg-nx-surface">
          <CardContent className="p-4">
            <div className="max-w-sm space-y-1">
              <Label className="text-[11px] font-semibold text-nx-ink-2">
                {t("venueReports.ui.court")}
              </Label>
              <Select
                value={filters.resourceId || "all"}
                onValueChange={(resourceId) =>
                  setFilters((prev) => ({
                    ...prev,
                    resourceId: resourceId === "all" ? "" : resourceId,
                  }))
                }
              >
                <SelectTrigger aria-label={t("venueReports.ui.court")} className="h-9 text-xs">
                  <SelectValue placeholder={t("venueReports.filters.allResources")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("venueReports.filters.allResources")}</SelectItem>
                  {resources.map((resource) => (
                    <SelectItem key={resource.id} value={resource.id}>
                      {resource.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] text-nx-ink-3">{t("venueReports.ui.bookingFilterScope")}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Authoritative Live Preview Table (A10) */}
      <Card className="rounded-nx-xl overflow-hidden border-nx-line bg-nx-surface">
        <CardHeader className="flex flex-row items-center justify-between border-b border-nx-line bg-nx-raised pb-3">
          <div>
            <CardTitle className="text-sm font-bold">
              {category === "financial" && t("venueReports.ui.financialPreview")}
              {category === "bookings" && t("venueReports.ui.bookingPreview")}
              {category === "court-performance" && t("venueReports.ui.performancePreview")}
              {category === "collections" && t("venueReports.ui.collectionsPreview")}
            </CardTitle>
            <CardDescription className="text-xs">
              {t("venueReports.ui.previewDescription")}
            </CardDescription>
          </div>

          <Badge variant="secondary" className="font-mono text-xs">
            {category === "financial" &&
              t("venueReports.ui.invoiceCount", { count: invoices.length })}
            {category === "bookings" &&
              t("venueReports.ui.bookingCount", { count: bookings.length })}
            {category === "court-performance" &&
              t("venueReports.ui.courtCount", { count: courtPerformance.length })}
            {category === "collections" &&
              t("venueReports.ui.paymentCount", { count: payments.length })}
          </Badge>
        </CardHeader>

        <CardContent className="p-0">
          {error ? (
            <div className="space-y-1 py-12 text-center text-xs text-destructive">
              <AlertCircle className="mx-auto mb-1 size-6 text-destructive" />
              <div className="font-semibold">{error}</div>
            </div>
          ) : (
            <div className="p-3">
              {category === "financial" && (
                <TanStackCrudTable<MoneyInvoice>
                  tableId="venue.reports.financial"
                  data={invoices}
                  columns={financialColumns}
                  loading={isLoading}
                  emptyMessage={t("venueReports.ui.noInvoices")}
                  overrideTableStyle="minimal"
                  enableResponsiveColumns
                  enableDensityToggle
                  sortColumn={financialSort.sortBy}
                  sortDirection={financialSort.sortDirection}
                  onSortChange={handleFinancialSortChange}
                  hidePagination={invoices.length <= 25}
                />
              )}

              {category === "bookings" && (
                <TanStackCrudTable<BookingReportItem>
                  tableId="venue.reports.bookings"
                  data={bookings}
                  columns={bookingColumns}
                  loading={isLoading}
                  emptyMessage={t("venueReports.ui.noBookings")}
                  overrideTableStyle="minimal"
                  enableResponsiveColumns
                  enableDensityToggle
                  sortColumn={bookingsSort.sortBy}
                  sortDirection={bookingsSort.sortDirection}
                  onSortChange={handleBookingsSortChange}
                  getRowHref={(b) =>
                    b.id ? `/venue/bookings/${encodeURIComponent(b.id)}` : undefined
                  }
                  hidePagination={bookings.length <= 25}
                />
              )}

              {category === "court-performance" && (
                <TanStackCrudTable<MoneyResourcePerformance>
                  tableId="venue.reports.court-performance"
                  data={courtPerformance}
                  columns={courtPerformanceColumns}
                  loading={isLoading}
                  emptyMessage={t("venueReports.ui.noPerformance")}
                  overrideTableStyle="minimal"
                  enableResponsiveColumns
                  enableDensityToggle
                  getRowHref={(r) =>
                    r.resourceId
                      ? `/venue/resources/${encodeURIComponent(r.resourceId)}`
                      : undefined
                  }
                  hidePagination={courtPerformance.length <= 25}
                />
              )}

              {category === "collections" && (
                <TanStackCrudTable<MoneyPayment>
                  tableId="venue.reports.collections"
                  data={payments}
                  columns={collectionColumns}
                  loading={isLoading}
                  emptyMessage={t("venueReports.ui.noPayments")}
                  overrideTableStyle="minimal"
                  enableResponsiveColumns
                  enableDensityToggle
                  sortColumn={collectionsSort.sortBy}
                  sortDirection={collectionsSort.sortDirection}
                  onSortChange={handleCollectionsSortChange}
                  hidePagination={payments.length <= 25}
                />
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Staged Data Import Modal Component */}
      <ImportDataModal
        isOpen={isImportOpen}
        onClose={resetImport}
        importStep={importStep}
        setImportStep={setImportStep}
        importType={importType}
        setImportType={setImportType}
        parsedTable={parsedTable}
        columnMapping={columnMapping}
        setColumnMapping={setColumnMapping}
        validationReport={validationReport}
        isCommitting={isCommitting}
        importSummaryResult={importSummaryResult}
        onFileSelect={handleFileSelect}
        onExecuteValidation={executeValidation}
        onCommitImport={() => commitImport(false)}
        onRetryFailedCustomers={() => commitImport(true)}
        onReset={resetImport}
        isRtl={isRtl}
      />

      <ReportExportDialog
        open={isExportDialogOpen}
        onOpenChange={setIsExportDialogOpen}
        reportKey="venue.utilization"
        title={t("venueReports.title")}
        description={t("venueReports.ui.exportDialogDesc")}
        supportedFormats={["pdf", "xlsx", "csv"]}
        activeFiltersSummary={activeFiltersSummary}
        filters={exportFilters}
        showIntervalSelect={true}
        filenamePrefix="scripe-venue-utilization"
      />
    </div>
  );
}
