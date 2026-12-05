"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { getVenueContainer } from "@modules/venue/di";
import { useI18n } from "@core/providers/i18n-provider";
import { useTenantContext } from "@core/providers/tenant-context-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import type { BookingReportItem } from "../../domain/entities/VenueReports";
import { downloadReportSpreadsheet, ExportColumn } from "../../utils/excelReportExport";
import {
  ImportType,
  ParsedTableData,
  ValidationReport,
  parseDelimitedText,
  autoMapColumns,
  createImportRowIdempotencyKey,
  validateImportRows,
} from "../../utils/excelDataImport";
import type {
  MoneyInvoice,
  MoneyPayment,
  MoneyResourcePerformance,
  MoneySummaryResponse,
} from "@modules/venue/money/src/domain/entities/Money";

export type ReportCategory = "financial" | "bookings" | "court-performance" | "collections";

export interface ReportFilters {
  resourceId: string;
}

export type { BookingReportItem } from "../../domain/entities/VenueReports";

export function useVenueReportsViewModel() {
  const { t, language } = useI18n();
  const isRtl = language === "ar";
  const { currentTenant } = useTenantContext();
  const { success: toastSuccess, error: toastError } = useEnhancedToast();

  const [category, setCategory] = useState<ReportCategory>("financial");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Server-Side Sorting
  const [filters, setFilters] = useState<ReportFilters>({
    resourceId: "",
  });
  const [financialSort, setFinancialSort] = useState<{
    sortBy?: string;
    sortDirection?: "asc" | "desc";
  }>({});
  const [bookingsSort, setBookingsSort] = useState<{
    sortBy?: string;
    sortDirection?: "asc" | "desc";
  }>({});
  const [collectionsSort, setCollectionsSort] = useState<{
    sortBy?: string;
    sortDirection?: "asc" | "desc";
  }>({});

  const handleFinancialSortChange = useCallback((column: string, direction: "asc" | "desc") => {
    setFinancialSort({ sortBy: column, sortDirection: direction });
  }, []);

  const handleBookingsSortChange = useCallback((column: string, direction: "asc" | "desc") => {
    setBookingsSort({ sortBy: column, sortDirection: direction });
  }, []);

  const handleCollectionsSortChange = useCallback((column: string, direction: "asc" | "desc") => {
    setCollectionsSort({ sortBy: column, sortDirection: direction });
  }, []);

  // Reference Lookups
  const [sites, setSites] = useState<Array<{ id: string; name: string }>>([]);
  const [resources, setResources] = useState<Array<{ id: string; name: string }>>([]);
  const [customerLookup, setCustomerLookup] = useState<Map<string, string>>(new Map());

  // Report Data
  const [invoices, setInvoices] = useState<MoneyInvoice[]>([]);
  const [summary, setSummary] = useState<MoneySummaryResponse | null>(null);
  const [bookings, setBookings] = useState<BookingReportItem[]>([]);
  const [courtPerformance, setCourtPerformance] = useState<MoneyResourcePerformance[]>([]);
  const [payments, setPayments] = useState<MoneyPayment[]>([]);

  // Import Staged State (A12-A14)
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importStep, setImportStep] = useState<1 | 2 | 3 | 4>(1);
  const [importType, setImportType] = useState<ImportType>("customers");
  const [parsedTable, setParsedTable] = useState<ParsedTableData | null>(null);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [validationReport, setValidationReport] = useState<ValidationReport | null>(null);
  const [isCommitting, setIsCommitting] = useState(false);
  const [importSummaryResult, setImportSummaryResult] = useState<{
    successCount: number;
    errorCount: number;
    errors: string[];
  } | null>(null);
  const importBatchIdRef = useRef<string | null>(null);
  const successfulImportRowsRef = useRef(new Set<number>());
  const failedImportRowsRef = useRef(new Map<number, string>());

  // Load Reference Lookups (Branches, Resources, Customers)
  const loadLookups = useCallback(async () => {
    try {
      const container = getVenueContainer();
      const [sitesRes, resRes, custRes] = await Promise.allSettled([
        container.siteRepository.getAll({ page: 1, pageSize: 100 }),
        container.schedulableResourceRepository.getAll({ page: 1, pageSize: 100 }),
        container.customerRepository.search(""),
      ]);

      if (sitesRes.status === "fulfilled") {
        setSites(sitesRes.value.items.map((s) => ({ id: s.id, name: s.name })));
      }
      if (resRes.status === "fulfilled") {
        setResources(resRes.value.items.map((r) => ({ id: r.id, name: r.name })));
      }
      if (custRes.status === "fulfilled") {
        const map = new Map<string, string>();
        custRes.value.forEach((c) => map.set(c.id, c.displayName));
        setCustomerLookup(map);
      }
    } catch (e) {
      console.warn("Failed to load reference lookups for reports", e);
    }
  }, []);

  // Authoritative Query Execution based on active category and filters
  const loadReportData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const container = getVenueContainer();

      if (category === "financial") {
        const invoiceFilter = financialSort.sortBy
          ? { sortBy: financialSort.sortBy, sortDirection: financialSort.sortDirection }
          : undefined;
        const [invRes, sumRes] = await Promise.all([
          container.moneyRepository.getInvoices(1, 100, invoiceFilter),
          container.moneyRepository.getSummary(),
        ]);
        setInvoices(invRes.items || []);
        setSummary(sumRes || null);
      } else if (category === "bookings") {
        const rawBookings = await container.venueReportsRepository.getBookings({
          page: 1,
          pageSize: 100,
          resourceId: filters.resourceId || undefined,
          ...(bookingsSort.sortBy
            ? { sortBy: bookingsSort.sortBy, sortDirection: bookingsSort.sortDirection }
            : {}),
        });
        const resourceMap = new Map(resources.map((r) => [r.id, r.name]));
        const mapped = rawBookings.map((b) => ({
          ...b,
          resourceName: resourceMap.get(b.resourceId) || b.resourceId,
        }));
        setBookings(mapped);
      } else if (category === "court-performance") {
        const res = await container.moneyRepository.getByResource();
        setCourtPerformance(res || []);
      } else if (category === "collections") {
        const paymentFilter = collectionsSort.sortBy
          ? { sortBy: collectionsSort.sortBy, sortDirection: collectionsSort.sortDirection }
          : undefined;
        const res = await container.moneyRepository.getPayments(1, 100, paymentFilter);
        setPayments(res.items || []);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("venueReports.errors.loadFailed");
      setError(msg);
      toastError({ title: msg });
    } finally {
      setIsLoading(false);
    }
  }, [
    bookingsSort.sortBy,
    bookingsSort.sortDirection,
    category,
    collectionsSort.sortBy,
    collectionsSort.sortDirection,
    filters.resourceId,
    financialSort.sortBy,
    financialSort.sortDirection,
    resources,
    toastError,
    t,
  ]);

  useEffect(() => {
    loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    loadReportData();
  }, [loadReportData]);

  // Currency Isolation Totals calculation (Requirement A11: Never sum unlike currencies together)
  const currencyTotals = useMemo(() => {
    const totals: Record<
      string,
      { commercialValue: number; collected: number; outstanding: number }
    > = {};

    if (category === "financial" && summary?.items) {
      for (const item of summary.items) {
        totals[item.currencyCode] = {
          commercialValue: item.commercialValue,
          collected: item.collected,
          outstanding: item.outstanding,
        };
      }
    } else if (category === "court-performance" && courtPerformance.length > 0) {
      for (const row of courtPerformance) {
        const trimmed = row.currencyCode?.trim();
        const curr = trimmed ? trimmed.toUpperCase() : "UNSPECIFIED";
        if (!totals[curr]) totals[curr] = { commercialValue: 0, collected: 0, outstanding: 0 };
        totals[curr].commercialValue += row.commercialValue;
        totals[curr].collected += row.collected;
        totals[curr].outstanding += row.outstanding;
      }
    } else if (category === "collections" && payments.length > 0) {
      for (const p of payments) {
        const trimmed = p.currencyCode?.trim();
        const curr = trimmed ? trimmed.toUpperCase() : "UNSPECIFIED";
        if (!totals[curr]) totals[curr] = { commercialValue: 0, collected: 0, outstanding: 0 };
        totals[curr].collected += p.amount;
      }
    }

    return totals;
  }, [category, summary, courtPerformance, payments]);

  // Export the data currently loaded by the report query; query limits vary by report.
  const handleExport = useCallback(
    (format: "xls" | "xlsx" | "csv" = "xls") => {
      const tenantName = currentTenant?.name || t("venueReports.ui.tenantUnavailable");
      const categoryLabel = {
        financial: t("venueReports.categories.financial"),
        bookings: t("venueReports.categories.bookings"),
        "court-performance": t("venueReports.categories.utilization"),
        collections: t("venueReports.categories.payments"),
      }[category];
      const filterSummary: Record<string, string> = {
        [t("venueReports.ui.category")]: categoryLabel,
        [t("venueReports.ui.exportScope")]: t("venueReports.ui.exportCurrentLoadedData"),
      };
      if (category === "bookings" && filters.resourceId) {
        const rName =
          resources.find((r) => r.id === filters.resourceId)?.name || filters.resourceId;
        filterSummary[t("venueReports.ui.court")] = rName;
      }

      if (category === "financial") {
        const columns: ExportColumn<MoneyInvoice>[] = [
          { header: "Invoice Number", key: "invoiceNumber" },
          {
            header: "Customer / Payer",
            key: "payerDisplayName",
            getValue: (i) =>
              i.payerDisplayName?.trim() ||
              customerLookup.get(i.payerPartyId) ||
              t("venueReports.ui.payerUnavailable"),
          },
          { header: "Booking Reference", key: "reservationId" },
          { header: "Status", key: "status" },
          {
            header: "Issued Date",
            key: "issuedAtUtc",
            getValue: (i) => i.issuedAtUtc.slice(0, 10),
          },
          { header: "Currency", key: "currencyCode" },
          { header: "Total Amount", key: "totalAmount", format: "currency" },
          { header: "Paid Amount", key: "paidAmount", format: "currency" },
          { header: "Outstanding Amount", key: "outstandingAmount", format: "currency" },
        ];

        downloadReportSpreadsheet<MoneyInvoice>(
          {
            title: "SCRIPE Venue — Financial Report",
            categoryName: "Financial",
            tenantName,
            filters: filterSummary,
            columns,
            data: invoices,
            currencyTotals,
          },
          format,
        );
      } else if (category === "bookings") {
        const columns: ExportColumn<BookingReportItem>[] = [
          { header: "Reservation Reference", key: "reservationNumber" },
          { header: "Status", key: "status" },
          { header: "Court / Space", key: "resourceName" },
          { header: "Requested Start", key: "requestedStartUtc" },
          { header: "Requested End", key: "requestedEndUtc" },
          { header: "Quantity / Slots", key: "quantity", format: "number" },
          { header: "Created Date", key: "createdAt", getValue: (b) => b.createdAt.slice(0, 10) },
        ];

        downloadReportSpreadsheet<BookingReportItem>(
          {
            title: "SCRIPE Venue — Booking Operations Report",
            categoryName: "Bookings",
            tenantName,
            filters: filterSummary,
            columns,
            data: bookings,
          },
          format,
        );
      } else if (category === "court-performance") {
        const resMap = new Map(resources.map((r) => [r.id, r.name]));
        const columns: ExportColumn<MoneyResourcePerformance>[] = [
          {
            header: "Court / Space",
            key: "resourceId",
            getValue: (r) => resMap.get(r.resourceId) || r.resourceId,
          },
          { header: "Currency", key: "currencyCode" },
          { header: "Commercial Value", key: "commercialValue", format: "currency" },
          { header: "Collected", key: "collected", format: "currency" },
          { header: "Outstanding", key: "outstanding", format: "currency" },
          { header: "Invoices Count", key: "invoiceCount", format: "number" },
          { header: "Payments Count", key: "paymentCount", format: "number" },
        ];

        downloadReportSpreadsheet<MoneyResourcePerformance>(
          {
            title: "SCRIPE Venue — Court Performance Report",
            categoryName: "CourtPerformance",
            tenantName,
            filters: filterSummary,
            columns,
            data: courtPerformance,
            currencyTotals,
          },
          format,
        );
      } else if (category === "collections") {
        const columns: ExportColumn<MoneyPayment>[] = [
          { header: "Payment Number", key: "paymentNumber" },
          {
            header: "Payer",
            key: "payerDisplayName",
            getValue: (p) =>
              p.payerDisplayName?.trim() ||
              customerLookup.get(p.payerPartyId) ||
              t("venueReports.ui.payerUnavailable"),
          },
          { header: "Payment Method", key: "method" },
          { header: "Status", key: "status" },
          { header: "Currency", key: "currencyCode" },
          { header: "Amount", key: "amount", format: "currency" },
          { header: "Allocated", key: "allocatedAmount", format: "currency" },
          { header: "Unallocated", key: "unallocatedAmount", format: "currency" },
          {
            header: "Recorded Date",
            key: "recordedAtUtc",
            getValue: (p) => p.recordedAtUtc.slice(0, 10),
          },
          {
            header: "Reference",
            key: "externalReference",
            getValue: (p) => p.externalReference || "-",
          },
        ];

        downloadReportSpreadsheet<MoneyPayment>(
          {
            title: "SCRIPE Venue — Payments & Collections Report",
            categoryName: "Collections",
            tenantName,
            filters: filterSummary,
            columns,
            data: payments,
            currencyTotals,
          },
          format,
        );
      }

      toastSuccess({
        title: t("venueReports.exportSuccess"),
      });
    },
    [
      category,
      filters,
      currentTenant,
      invoices,
      bookings,
      courtPerformance,
      payments,
      customerLookup,
      resources,
      currencyTotals,
      toastSuccess,
      t,
    ],
  );

  // Import Staged Actions (A12-A14)
  const handleFileSelect = (rawContent: string) => {
    try {
      const parsed = parseDelimitedText(rawContent);
      if (parsed.headers.length === 0 || parsed.rowCount === 0) {
        toastError({
          title: t("venueReports.import.invalidFile"),
        });
        return;
      }
      importBatchIdRef.current = crypto.randomUUID();
      successfulImportRowsRef.current.clear();
      failedImportRowsRef.current.clear();
      setParsedTable(parsed);
      const autoMap = autoMapColumns(parsed.headers, importType);
      setColumnMapping(autoMap);
      setImportStep(2); // Move to Map Columns step
    } catch (e) {
      toastError({
        title: t("venueReports.import.parseFailed"),
      });
    }
  };

  const executeValidation = () => {
    if (!parsedTable) return;
    const existingEntities =
      importType === "customers"
        ? Array.from(customerLookup.entries()).map(([id, name]) => ({ id, name }))
        : resources;

    const report = validateImportRows(importType, parsedTable, columnMapping, existingEntities);
    setValidationReport(report);
    setImportStep(3); // Move to Preview / Validate step
  };

  const commitImport = async (retryFailedCustomers = false) => {
    if (!validationReport || !parsedTable) return;
    setIsCommitting(true);

    const validRows = validationReport.rows.filter((row) => {
      const isEligible = row.status === "valid" || row.status === "warning";
      const isUnfinished = !successfulImportRowsRef.current.has(row.rowNumber);
      const isRetryTarget = !retryFailedCustomers || failedImportRowsRef.current.has(row.rowNumber);
      return isEligible && isUnfinished && isRetryTarget;
    });

    try {
      const container = getVenueContainer();

      let cachedProfiles: Array<{
        id: string;
        name: string;
        resourceKindCode: string;
        timeZoneId?: string;
      }> = [];
      if (importType === "courts") {
        const profPage = await container.facilityResourceProfileRepository.getAll({
          page: 1,
          pageSize: 100,
        });
        cachedProfiles = profPage.items.map((p) => ({
          id: p.id,
          name: p.name,
          resourceKindCode: p.resourceKindCode,
          timeZoneId: p.operatingPolicy?.timeZoneId,
        }));
        if (cachedProfiles.length === 0) {
          throw new Error(t("venueReports.import.resourceProfilesRequired"));
        }
      }

      for (const row of validRows) {
        try {
          if (importType === "customers") {
            const displayName = String(row.data.name).trim();
            const type = row.data.type === "Organization" ? "Organization" : "Person";
            const batchId = importBatchIdRef.current ?? crypto.randomUUID();
            importBatchIdRef.current = batchId;
            await container.customerRepository.create(displayName, type, undefined, {
              idempotencyKey: createImportRowIdempotencyKey(batchId, row.rowNumber),
            });
            successfulImportRowsRef.current.add(row.rowNumber);
            failedImportRowsRef.current.delete(row.rowNumber);
          } else if (importType === "courts") {
            const name = String(row.data.name).trim();
            if (!name) {
              throw new Error(t("venueReports.import.courtNameRequired"));
            }
            const categoryVal = String(row.data.category || "Padel").trim();
            const matchedProfile =
              cachedProfiles.find(
                (p) =>
                  p.name.toLowerCase() === categoryVal.toLowerCase() ||
                  p.resourceKindCode.toLowerCase() === categoryVal.toLowerCase(),
              ) || cachedProfiles[0];

            await container.schedulableResourceRepository.create({
              facilityResourceProfileId: matchedProfile.id,
              name,
              description: `${categoryVal} Court imported from spreadsheet`,
              isComposite: false,
              unitCount: 1,
              allocationMode: "SingleUnit",
              maxConcurrentUsage: Number(row.data.capacity) || 1,
              slotPolicy: {
                slotDurationMinutes: 60,
                startIncrementMinutes: 60,
                timeZoneId: matchedProfile.timeZoneId || "UTC",
                allowMultiSlot: false,
              },
            });
            successfulImportRowsRef.current.add(row.rowNumber);
            failedImportRowsRef.current.delete(row.rowNumber);
          }
        } catch (rowErr) {
          const msg =
            rowErr instanceof Error ? rowErr.message : t("venueReports.errors.unknownImportError");
          failedImportRowsRef.current.set(
            row.rowNumber,
            `Row ${row.rowNumber} (${row.data.name || "unnamed"}): ${msg}`,
          );
        }
      }

      setImportSummaryResult({
        successCount: successfulImportRowsRef.current.size,
        errorCount: failedImportRowsRef.current.size,
        errors: Array.from(failedImportRowsRef.current.values()),
      });
      setImportStep(4); // Summary result step
      await loadLookups(); // Refresh lookups
      await loadReportData(); // Refresh current report

      toastSuccess({
        title: t("venueReports.import.successToast", {
          count: successfulImportRowsRef.current.size,
        }),
      });
    } catch (fatalErr) {
      const msg =
        fatalErr instanceof Error ? fatalErr.message : t("venueReports.errors.importFailed");
      toastError({ title: msg });
    } finally {
      setIsCommitting(false);
    }
  };

  const resetImport = () => {
    setParsedTable(null);
    setColumnMapping({});
    setValidationReport(null);
    setImportSummaryResult(null);
    setImportStep(1);
    setIsImportOpen(false);
  };

  return {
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
    refresh: loadReportData,
    sites,
    resources,
    customerLookup,
    invoices,
    summary,
    bookings,
    courtPerformance,
    payments,
    currencyTotals,
    handleExport,
    // Import state & actions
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
  };
}
