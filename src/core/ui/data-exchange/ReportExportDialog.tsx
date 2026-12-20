"use client";

import * as React from "react";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Filter,
  Languages,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { ExportIntervalSelect, type IntervalDates } from "@core/ui/export-interval-select";
import { Label } from "@core/ui/label";
import { LoadingSpinner } from "@core/ui/loading-spinner";
import { Progress } from "@core/ui/progress";
import { RadioGroup, RadioGroupItem } from "@core/ui/radio-group";
import { ToggleGroup, ToggleGroupItem } from "@core/ui/toggle-group";
import type { CanonicalReportFormat, ReportLocale, ReportOrientation } from "./types";
import { useReportExport } from "@core/reporting";

const DEFAULT_SUPPORTED_FORMATS: readonly CanonicalReportFormat[] = ["pdf", "xlsx", "csv"];

const FORMAT_META: Record<
  CanonicalReportFormat,
  {
    icon: typeof FileText;
    titleKey: string;
    badgeKey: string;
    descKey: string;
  }
> = {
  pdf: {
    icon: FileText,
    titleKey: "dataExchange.reportDialog.formats.pdf.title",
    badgeKey: "dataExchange.reportDialog.formats.pdf.badge",
    descKey: "dataExchange.reportDialog.formats.pdf.description",
  },
  xlsx: {
    icon: FileSpreadsheet,
    titleKey: "dataExchange.reportDialog.formats.xlsx.title",
    badgeKey: "dataExchange.reportDialog.formats.xlsx.badge",
    descKey: "dataExchange.reportDialog.formats.xlsx.description",
  },
  csv: {
    icon: FileCode2,
    titleKey: "dataExchange.reportDialog.formats.csv.title",
    badgeKey: "dataExchange.reportDialog.formats.csv.badge",
    descKey: "dataExchange.reportDialog.formats.csv.description",
  },
};

/** Props for {@link ReportExportDialog}. */
export interface ReportExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Canonical backend report dataset key (e.g. "venue.revenue-summary"). */
  reportKey: string;
  /** Optional custom dialog title override. */
  title?: string;
  /** Optional custom dialog description override. */
  description?: string;
  /** Output formats enabled by the report descriptor (defaults to pdf, xlsx, csv). */
  supportedFormats?: ReadonlyArray<CanonicalReportFormat>;
  /** Initial selected format (defaults to first supported format). */
  defaultFormat?: CanonicalReportFormat;
  /** Visible active security scope badge (e.g. "Branch: Main Campus"). */
  scopeBadgeLabel?: string | null;
  /** Optional summary of active UI filters, rendered distinctly from security scope. */
  activeFiltersSummary?: string | null;
  /** Structured filter payload forwarded to `/api/v1/reports/generate`. */
  filters?: Record<string, unknown> | null;
  /** Search string forwarded to `/api/v1/reports/generate`. */
  search?: string | null;
  /** Optional ISO date range start (YYYY-MM-DD). */
  dateFrom?: string;
  /** Optional ISO date range end (YYYY-MM-DD). */
  dateTo?: string;
  /** Show optional date interval selector inside the dialog (default: false). */
  showIntervalSelect?: boolean;
  /** Allow portrait/landscape orientation toggle when PDF is selected (default: true). */
  allowOrientation?: boolean;
  /** Default PDF page orientation (default: "portrait"). */
  defaultOrientation?: ReportOrientation;
  /** Optional fallback filename prefix. */
  filenamePrefix?: string;
  /** Override async job polling interval in milliseconds. */
  pollIntervalMs?: number;
  /** Callback fired once sync or async report download succeeds. */
  onExportComplete?: (result: { mode: "sync" | "async"; filename: string; jobId?: string }) => void;
}

/**
 * Nexus-compliant modal for generating and downloading canonical reports
 * (Executive PDF, Styled Excel XLSX, Machine CSV) via `/api/v1/reports/generate`
 * with security-scope visibility, EN/AR RTL selection, PDF orientation, and
 * automatic HTTP 202 progress polling with AbortController cancellation.
 */
export function ReportExportDialog({
  open,
  onOpenChange,
  reportKey,
  title,
  description,
  supportedFormats,
  defaultFormat,
  scopeBadgeLabel,
  activeFiltersSummary,
  filters,
  search,
  dateFrom,
  dateTo,
  showIntervalSelect = false,
  allowOrientation = true,
  defaultOrientation = "portrait",
  filenamePrefix,
  pollIntervalMs,
  onExportComplete,
}: ReportExportDialogProps) {
  const { t, language, direction } = useI18n();

  const availableFormats = useMemo<CanonicalReportFormat[]>(() => {
    const source =
      supportedFormats && supportedFormats.length > 0
        ? supportedFormats
        : DEFAULT_SUPPORTED_FORMATS;
    const deduped: CanonicalReportFormat[] = [];
    for (const fmt of source) {
      if ((fmt === "pdf" || fmt === "xlsx" || fmt === "csv") && !deduped.includes(fmt)) {
        deduped.push(fmt);
      }
    }
    return deduped.length > 0 ? deduped : ["pdf", "xlsx", "csv"];
  }, [supportedFormats]);

  const resolvedDefaultFormat = useMemo<CanonicalReportFormat>(() => {
    if (defaultFormat && availableFormats.includes(defaultFormat)) {
      return defaultFormat;
    }
    return availableFormats[0];
  }, [availableFormats, defaultFormat]);

  const [formatOverride, setFormatOverride] = useState<CanonicalReportFormat | null>(null);
  const [localeOverride, setLocaleOverride] = useState<ReportLocale | null>(null);
  const [orientationOverride, setOrientationOverride] = useState<ReportOrientation | null>(null);
  const [intervalOverride, setIntervalOverride] = useState<IntervalDates | null>(null);

  const selectedFormat =
    formatOverride && availableFormats.includes(formatOverride)
      ? formatOverride
      : resolvedDefaultFormat;
  const selectedLocale: ReportLocale = localeOverride ?? (language === "ar" ? "ar" : "en");
  const selectedOrientation: ReportOrientation = orientationOverride ?? defaultOrientation;
  const intervalDates: IntervalDates = intervalOverride ?? {
    dateFrom: dateFrom ?? "",
    dateTo: dateTo ?? "",
  };

  const titleId = React.useId();
  const formatGroupLabelId = React.useId();
  const formatOptionPrefixId = React.useId();

  const { startExport, cancelExport, reset, phase, isExporting, progress, error, lastFilename } =
    useReportExport({
      pollIntervalMs,
      onSuccess: (result) => {
        onExportComplete?.(result);
      },
    });

  const resetFormOverrides = () => {
    setFormatOverride(null);
    setLocaleOverride(null);
    setOrientationOverride(null);
    setIntervalOverride(null);
    reset();
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isExporting) {
      return;
    }
    if (!nextOpen) {
      resetFormOverrides();
    }
    onOpenChange(nextOpen);
  };

  const handleGenerate = () => {
    void startExport({
      reportKey,
      format: selectedFormat,
      locale: selectedLocale,
      orientation: selectedFormat === "pdf" && allowOrientation ? selectedOrientation : undefined,
      dateFrom: (showIntervalSelect ? intervalDates.dateFrom : dateFrom) || undefined,
      dateTo: (showIntervalSelect ? intervalDates.dateTo : dateTo) || undefined,
      search: search ?? undefined,
      filters: filters ?? undefined,
      filenamePrefix,
    });
  };

  const handleCancelOrClose = () => {
    if (isExporting) {
      void cancelExport();
      return;
    }
    resetFormOverrides();
    onOpenChange(false);
  };

  const resolvedTitle = title ?? t("dataExchange.reportDialog.title");
  const resolvedDescription = description ?? t("dataExchange.reportDialog.description");
  const hasScopeBadge = Boolean(scopeBadgeLabel && scopeBadgeLabel.trim().length > 0);
  const filterNote = activeFiltersSummary?.trim() || (search?.trim() ? search.trim() : "");

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        dir={direction}
        aria-labelledby={titleId}
        aria-busy={isExporting || undefined}
        className="sm:max-w-lg border-nx-line bg-nx-surface text-nx-ink"
      >
        <DialogHeader>
          <DialogTitle id={titleId} className="flex items-center gap-2 text-nx-ink">
            <FileText className="h-5 w-5 shrink-0 text-nx-accent" aria-hidden="true" />
            <span>{resolvedTitle}</span>
          </DialogTitle>
          <DialogDescription className="text-nx-ink-2">{resolvedDescription}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-1">
          {/* Active Security Scope vs UI Filters — visually distinct layers */}
          {(hasScopeBadge || filterNote) && (
            <div className="flex flex-col gap-2">
              {hasScopeBadge && (
                <div
                  data-testid="report-security-scope"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-nx-control border border-info/30 bg-info/10 px-3 py-2"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-nx-ink">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-info" aria-hidden="true" />
                    <span>{t("dataExchange.reportDialog.securityScopeLabel")}</span>
                  </span>
                  <Badge variant="info" className="max-w-full truncate">
                    {scopeBadgeLabel}
                  </Badge>
                </div>
              )}

              {filterNote && (
                <div
                  data-testid="report-ui-filters"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-nx-control border border-nx-line bg-nx-raised px-3 py-1.5"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs text-nx-ink-2">
                    <Filter className="h-3.5 w-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
                    <span>{t("dataExchange.reportDialog.activeFiltersLabel")}</span>
                  </span>
                  <Badge variant="secondary" className="max-w-full truncate font-normal">
                    {filterNote}
                  </Badge>
                </div>
              )}
            </div>
          )}

          {/* Optional Date Interval Selector */}
          {showIntervalSelect && (
            <div className="flex flex-col gap-2">
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("dataExchange.reportDialog.intervalLabel")}
              </Label>
              <ExportIntervalSelect value={intervalDates} onChange={setIntervalOverride} />
            </div>
          )}

          {/* Format Selector Cards */}
          <div className="flex flex-col gap-2">
            <Label id={formatGroupLabelId} className="text-xs font-medium text-nx-ink-2">
              {t("dataExchange.reportDialog.formatLabel")}
            </Label>
            <RadioGroup
              dir={direction}
              value={selectedFormat}
              onValueChange={(val) => {
                if (val === "pdf" || val === "xlsx" || val === "csv") {
                  setFormatOverride(val);
                }
              }}
              aria-labelledby={formatGroupLabelId}
              disabled={isExporting}
              className="flex flex-col gap-2"
            >
              {availableFormats.map((fmt) => {
                const meta = FORMAT_META[fmt];
                const Icon = meta.icon;
                const isActive = selectedFormat === fmt;
                const optionId = `${formatOptionPrefixId}-${fmt}`;

                return (
                  <Label
                    key={fmt}
                    htmlFor={optionId}
                    className={cn(
                      "flex w-full cursor-pointer items-start gap-3 rounded-nx-control border px-3 py-2.5 text-start transition-colors duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                      isActive
                        ? "border-nx-accent bg-nx-accent-wash text-nx-ink"
                        : "border-nx-line bg-nx-surface text-nx-ink hover:border-nx-line-hi hover:bg-nx-hover",
                      isExporting && "cursor-not-allowed text-nx-ink-3",
                    )}
                  >
                    <RadioGroupItem
                      id={optionId}
                      value={fmt}
                      disabled={isExporting}
                      data-testid={`report-format-${fmt}`}
                      className="mt-0.5"
                    />
                    <Icon
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5 h-4 w-4 shrink-0",
                        isActive && !isExporting ? "text-nx-accent" : "text-nx-ink-3",
                      )}
                    />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex items-center gap-2">
                        <span className="text-sm font-medium leading-5 text-nx-ink">
                          {t(meta.titleKey)}
                        </span>
                        <Badge
                          variant={isActive ? "accent" : "secondary"}
                          className="font-mono text-[max(11px,0.6875rem)]"
                        >
                          {t(meta.badgeKey)}
                        </Badge>
                      </span>
                      <span className="text-pretty text-xs font-normal leading-4 text-nx-ink-2">
                        {t(meta.descKey)}
                      </span>
                    </span>
                  </Label>
                );
              })}
            </RadioGroup>
          </div>

          {/* Language & Optional PDF Orientation Controls */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label className="inline-flex items-center gap-1.5 text-xs font-medium text-nx-ink-2">
                <Languages className="h-3.5 w-3.5 text-nx-ink-3" aria-hidden="true" />
                <span>{t("dataExchange.reportDialog.languageLabel")}</span>
              </Label>
              <ToggleGroup
                type="single"
                preset="segmented"
                value={selectedLocale}
                onValueChange={(val) => {
                  if (val === "en" || val === "ar") {
                    setLocaleOverride(val);
                  }
                }}
                aria-label={t("dataExchange.reportDialog.languageLabel")}
                className="w-full"
              >
                <ToggleGroupItem
                  value="en"
                  disabled={isExporting}
                  className="flex-1 text-xs"
                  data-testid="report-locale-en"
                >
                  {t("dataExchange.reportDialog.languages.en")}
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="ar"
                  disabled={isExporting}
                  className="flex-1 text-xs"
                  data-testid="report-locale-ar"
                >
                  {t("dataExchange.reportDialog.languages.ar")}
                </ToggleGroupItem>
              </ToggleGroup>
            </div>

            {selectedFormat === "pdf" && allowOrientation && (
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("dataExchange.reportDialog.orientationLabel")}
                </Label>
                <ToggleGroup
                  type="single"
                  preset="segmented"
                  value={selectedOrientation}
                  onValueChange={(val) => {
                    if (val === "portrait" || val === "landscape") {
                      setOrientationOverride(val);
                    }
                  }}
                  aria-label={t("dataExchange.reportDialog.orientationLabel")}
                  className="w-full"
                >
                  <ToggleGroupItem
                    value="portrait"
                    disabled={isExporting}
                    className="flex-1 text-xs"
                    data-testid="report-orientation-portrait"
                  >
                    {t("dataExchange.reportDialog.orientations.portrait")}
                  </ToggleGroupItem>
                  <ToggleGroupItem
                    value="landscape"
                    disabled={isExporting}
                    className="flex-1 text-xs"
                    data-testid="report-orientation-landscape"
                  >
                    {t("dataExchange.reportDialog.orientations.landscape")}
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>
            )}
          </div>

          {/* Async 202 Live Row Progress */}
          {(phase === "polling" || phase === "downloading") && (
            <output
              aria-live="polite"
              data-testid="report-async-progress"
              className="flex flex-col gap-2 rounded-nx-control border border-nx-line bg-nx-raised p-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-nx-ink">
                <span className="font-medium">
                  {phase === "downloading"
                    ? t("dataExchange.reportDialog.downloadingArtifact")
                    : progress && progress.totalRows > 0
                      ? t("dataExchange.reportDialog.rowProgress", {
                          processed: progress.processedRows,
                          total: progress.totalRows,
                          percent: progress.progressPercent,
                        })
                      : t("dataExchange.reportDialog.queuedStatus")}
                </span>
                <span className="font-mono text-nx-ink-2 tabular-nums">
                  {phase === "downloading" ? "100%" : `${progress?.progressPercent ?? 0}%`}
                </span>
              </div>
              <Progress
                value={phase === "downloading" ? 100 : (progress?.progressPercent ?? 0)}
                max={100}
                aria-label={t("dataExchange.reportDialog.progressAriaLabel")}
              />
            </output>
          )}

          {/* Error Feedback */}
          {error && (
            <Alert variant="destructive" data-testid="report-error-alert">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Completion Feedback */}
          {phase === "completed" && lastFilename && (
            <Alert variant="success" data-testid="report-success-alert">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <AlertDescription>
                {t("dataExchange.reportDialog.successToastDesc", { filename: lastFilename })}
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={handleCancelOrClose}
            data-testid="report-cancel-button"
          >
            {isExporting
              ? t("dataExchange.reportDialog.cancelAction")
              : t("dataExchange.reportDialog.closeAction")}
          </Button>
          <Button
            type="button"
            variant="default"
            onClick={handleGenerate}
            disabled={isExporting || availableFormats.length === 0}
            data-testid="report-generate-button"
          >
            {isExporting ? (
              <>
                <LoadingSpinner size="inline" className="me-2" />
                <span>
                  {phase === "submitting"
                    ? t("dataExchange.reportDialog.generating")
                    : t("dataExchange.reportDialog.processing")}
                </span>
              </>
            ) : (
              <>
                <Download className="me-2 h-4 w-4" aria-hidden="true" />
                <span>{t("dataExchange.reportDialog.generateAction")}</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
