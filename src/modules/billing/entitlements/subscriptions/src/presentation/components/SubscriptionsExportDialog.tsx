// FILE-EXCEPTION: file length
/**
 * SubscriptionsExportDialog
 *
 * Uses GenericModal (which sets modal={false} to fix select focus issues).
 * All text is fully localized via t() function.
 *
 * SOLID: Pure UI — delegates all logic to useExportSubscriptions hook.
 */
"use client";

import { useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { useExportSubscriptions, type ExportFormat } from "../viewmodels/useExportSubscriptions";
import { GenericModal } from "@core/crud/components/generic-modal";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Label } from "@core/ui/label";
import { Input } from "@core/ui/input";
import { Alert, AlertDescription } from "@core/ui/alert";
import GenericSelect from "@core/crud/components/generic-select";
import type { GenericSelectOption } from "@core/crud/components/generic-select";
import {
  FileSpreadsheet,
  FileText,
  FileDown,
  CheckCircle,
  AlertCircle,
  Calendar,
  Clock,
  Globe,
} from "lucide-react";

// ── Types ────────────────────────────────────────────────

interface SubscriptionsExportDialogProps {
  open: boolean;
  onClose: () => void;
  statusFilter: string;
  typeFilter: string;
  totalCount: number;
}

type DatePreset = "all" | "last7" | "last30" | "last90" | "lastYear" | "custom";

// ── Helpers ──────────────────────────────────────────────

function getDateRange(preset: DatePreset): { from?: string; to?: string } {
  if (preset === "all" || preset === "custom") return {};
  const now = new Date();
  const to = now.toISOString().split("T")[0];
  const from = new Date(now);
  switch (preset) {
    case "last7":
      from.setDate(from.getDate() - 7);
      break;
    case "last30":
      from.setDate(from.getDate() - 30);
      break;
    case "last90":
      from.setDate(from.getDate() - 90);
      break;
    case "lastYear":
      from.setFullYear(from.getFullYear() - 1);
      break;
  }
  return { from: from.toISOString().split("T")[0], to };
}

// ── Component ────────────────────────────────────────────

/**
 * Presentation UI component rendering the subscriptions export dialog.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*). Coordinates text fields, submit indicators, and validation warning messages.
 */
export function SubscriptionsExportDialog({
  open,
  onClose,
  statusFilter,
  typeFilter,
  totalCount,
}: SubscriptionsExportDialogProps) {
  const { t } = useI18n();
  const { exportSubscriptions, isExporting, error } = useExportSubscriptions();
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>("excel");
  const [selectedCurrency, setSelectedCurrency] = useState("_native");
  const [datePreset, setDatePreset] = useState<DatePreset>("all");
  const [customDateFrom, setCustomDateFrom] = useState("");
  const [customDateTo, setCustomDateTo] = useState("");
  const [expiringInDays, setExpiringInDays] = useState("0");
  const [success, setSuccess] = useState(false);

  // ── Translated options (rebuilt each render for language switch) ──

  const te = (key: string) => t(`entSubscriptions.export.${key}`);

  const FORMAT_OPTIONS: {
    value: ExportFormat;
    icon: React.ReactNode;
    label: string;
    description: string;
    color: string;
    borderActive: string;
  }[] = [
    {
      value: "csv",
      icon: <FileText className="h-8 w-8" aria-hidden="true" />,
      label: te("formatCsv"),
      description: te("formatCsvDesc"),
      color: "text-success",
      borderActive: "border-success bg-success/10",
    },
    {
      value: "excel",
      icon: <FileSpreadsheet className="h-8 w-8" aria-hidden="true" />,
      label: te("formatXlsx"),
      description: te("formatXlsxDesc"),
      color: "text-info",
      borderActive: "border-info bg-info/10",
    },
    {
      value: "pdf",
      icon: <FileDown className="h-8 w-8" aria-hidden="true" />,
      label: te("formatPdf"),
      description: te("formatPdfDesc"),
      color: "text-destructive",
      borderActive: "border-destructive bg-destructive/10",
    },
  ];

  const CURRENCY_OPTIONS: GenericSelectOption[] = [
    {
      value: "_native",
      label: te("currencyHint").split(".")[0],
      icon: <Globe className="h-3.5 w-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />,
    },
    { value: "USD", label: "🇺🇸  USD — US Dollar" },
    { value: "EUR", label: "🇪🇺  EUR — Euro" },
    { value: "GBP", label: "🇬🇧  GBP — British Pound" },
    { value: "SAR", label: "🇸🇦  SAR — Saudi Riyal" },
    { value: "AED", label: "🇦🇪  AED — UAE Dirham" },
    { value: "EGP", label: "🇪🇬  EGP — Egyptian Pound" },
    { value: "TRY", label: "🇹🇷  TRY — Turkish Lira" },
    { value: "INR", label: "🇮🇳  INR — Indian Rupee" },
  ];

  const dateOptionIcon = (
    <Calendar className="h-3.5 w-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
  );
  const DATE_PRESET_OPTIONS: GenericSelectOption[] = [
    { value: "all", label: te("allTime"), icon: dateOptionIcon },
    { value: "last7", label: te("last7Days"), icon: dateOptionIcon },
    { value: "last30", label: te("last30Days"), icon: dateOptionIcon },
    { value: "last90", label: te("last90Days"), icon: dateOptionIcon },
    { value: "lastYear", label: te("lastYear"), icon: dateOptionIcon },
    { value: "custom", label: te("customRange"), icon: dateOptionIcon },
  ];

  const EXPIRING_OPTIONS: GenericSelectOption[] = [
    {
      value: "0",
      label: te("expiringNoFilter"),
      icon: <Clock className="h-3.5 w-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />,
    },
    {
      value: "5",
      label: te("expiringIn5Days"),
      icon: <span className="h-2 w-2 shrink-0 rounded-full bg-destructive" aria-hidden="true" />,
    },
    {
      value: "7",
      label: te("expiringIn7Days"),
      icon: <span className="h-2 w-2 shrink-0 rounded-full bg-destructive" aria-hidden="true" />,
    },
    {
      value: "14",
      label: te("expiringIn14Days"),
      icon: <span className="h-2 w-2 shrink-0 rounded-full bg-warning" aria-hidden="true" />,
    },
    {
      value: "30",
      label: te("expiringIn30Days"),
      icon: <span className="h-2 w-2 shrink-0 rounded-full bg-warning" aria-hidden="true" />,
    },
    {
      value: "60",
      label: te("expiringIn60Days"),
      icon: <span className="h-2 w-2 shrink-0 rounded-full bg-success" aria-hidden="true" />,
    },
    {
      value: "90",
      label: te("expiringIn90Days"),
      icon: <span className="h-2 w-2 shrink-0 rounded-full bg-success" aria-hidden="true" />,
    },
  ];

  const handleExport = async () => {
    setSuccess(false);
    try {
      let dateFrom: string | undefined;
      let dateTo: string | undefined;
      if (datePreset === "custom") {
        dateFrom = customDateFrom || undefined;
        dateTo = customDateTo || undefined;
      } else {
        const range = getDateRange(datePreset);
        dateFrom = range.from;
        dateTo = range.to;
      }

      await exportSubscriptions({
        format: selectedFormat,
        statusFilter,
        typeFilter,
        displayCurrency: selectedCurrency === "_native" ? undefined : selectedCurrency,
        dateFrom,
        dateTo,
        expiringInDays: parseInt(expiringInDays) || undefined,
      });
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 1500);
    } catch {
      // Error handled by hook
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen && !isExporting) {
      setSuccess(false);
      onClose();
    }
  };

  // Active filter summary
  const activeFilters: string[] = [];
  if (statusFilter !== "all") activeFilters.push(`${t("common.status")}: ${statusFilter}`);
  if (typeFilter !== "all") activeFilters.push(`${t("common.type")}: ${typeFilter}`);
  if (datePreset !== "all") {
    if (datePreset === "custom") {
      if (customDateFrom || customDateTo)
        activeFilters.push(
          `${te("dateRange")}: ${customDateFrom || "..."} → ${customDateTo || "..."}`,
        );
    } else {
      const opt = DATE_PRESET_OPTIONS.find((o) => o.value === datePreset);
      if (opt) activeFilters.push(opt.label);
    }
  }
  if (parseInt(expiringInDays) > 0) {
    const opt = EXPIRING_OPTIONS.find((o) => o.value === expiringInDays);
    if (opt) activeFilters.push(opt.label);
  }

  return (
    <GenericModal
      open={open}
      onOpenChange={handleOpenChange}
      title={te("title")}
      description={te("description")}
      size="lg"
    >
      <div className="space-y-4">
        {/* Record Count */}
        <div className="flex items-center justify-between rounded-nx-control bg-nx-raised px-3 py-2 text-sm">
          <span className="text-nx-ink-2">{te("records")}</span>
          <Badge variant="secondary" className="font-mono">
            {totalCount}
          </Badge>
        </div>

        {/* Format Cards */}
        <div className="grid grid-cols-3 gap-3">
          {FORMAT_OPTIONS.map((opt) => (
            <Button
              key={opt.value}
              type="button"
              variant="ghost"
              onClick={() => setSelectedFormat(opt.value)}
              disabled={isExporting}
              className={`flex h-auto flex-col items-center gap-1.5 whitespace-normal rounded-nx-md border-2 p-3 transition-colors duration-nx-micro ease-nx-enter focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none ${
                selectedFormat === opt.value
                  ? opt.borderActive
                  : "border-nx-line hover:border-nx-line-hi"
              } ${isExporting ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
            >
              <span className={opt.color}>{opt.icon}</span>
              <span className="text-sm font-semibold text-nx-ink">{opt.label}</span>
              <span className="text-center text-[10px] leading-tight text-nx-ink-3">
                {opt.description}
              </span>
            </Button>
          ))}
        </div>

        {/* Filters Grid — 2 columns */}
        <div className="grid grid-cols-2 gap-3">
          {/* Date Range */}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1 text-xs">
              <Calendar className="h-3 w-3" aria-hidden="true" />
              {te("dateRange")}
            </Label>
            <GenericSelect
              options={DATE_PRESET_OPTIONS}
              value={datePreset}
              onValueChange={(v: string | string[]) => setDatePreset(v as DatePreset)}
              placeholder={te("dateRange")}
              searchable
              searchType="client"
              searchPlaceholder={t("common.search")}
            />
          </div>

          {/* Expiring Soon */}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1 text-xs">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {te("expiringSoon")}
            </Label>
            <GenericSelect
              options={EXPIRING_OPTIONS}
              value={expiringInDays}
              onValueChange={(v: string | string[]) => setExpiringInDays(v as string)}
              placeholder={te("expiringNoFilter")}
              searchable
              searchType="client"
              searchPlaceholder={t("common.search")}
            />
          </div>
        </div>

        {/* Custom Date Range */}
        {datePreset === "custom" && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-[10px]">{te("dateFrom")}</Label>
              <Input
                type="date"
                value={customDateFrom}
                onChange={(e) => setCustomDateFrom(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px]">{te("dateTo")}</Label>
              <Input
                type="date"
                value={customDateTo}
                onChange={(e) => setCustomDateTo(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
          </div>
        )}

        {/* Currency Selector */}
        <div className="space-y-1.5">
          <Label className="text-xs">{te("currency")}</Label>
          <GenericSelect
            options={CURRENCY_OPTIONS}
            value={selectedCurrency}
            onValueChange={(v: string | string[]) => setSelectedCurrency(v as string)}
            placeholder={te("currencyPlaceholder")}
            searchable
            searchType="client"
            searchPlaceholder={t("common.search")}
          />
          <p className="text-[10px] text-nx-ink-3">{te("currencyHint")}</p>
        </div>

        {/* Active Filters Summary */}
        {activeFilters.length > 0 && (
          <div className="space-y-1.5 rounded-nx-control bg-nx-raised p-3">
            <p className="text-xs font-medium text-nx-ink-2">{te("appliedFilters")}</p>
            <div className="flex flex-wrap gap-1.5">
              {activeFilters.map((f, i) => (
                <Badge key={i} variant="secondary" className="text-[10px]">
                  {f}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Success */}
        {success && (
          <Alert variant="success">
            <CheckCircle aria-hidden="true" />
            <AlertDescription>{te("success")}</AlertDescription>
          </Alert>
        )}

        {/* Footer */}
        <div className="flex justify-end gap-2 border-t border-nx-line pt-2">
          <Button variant="outline" onClick={onClose} disabled={isExporting}>
            {t("common.cancel")}
          </Button>
          <Button onClick={handleExport} loading={isExporting}>
            {!isExporting && <FileDown className="me-2 h-4 w-4" aria-hidden="true" />}
            {isExporting ? te("generating") : te("download")}
          </Button>
        </div>
      </div>
    </GenericModal>
  );
}
