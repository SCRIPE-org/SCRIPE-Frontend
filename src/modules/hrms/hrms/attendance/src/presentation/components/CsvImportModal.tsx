"use client";

import React, { useMemo, useState } from "react";
import { UploadCloud, CheckCircle2, FileSpreadsheet } from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { Badge } from "@core/ui/badge";
import { Checkbox } from "@core/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { TanStackCrudTable, type DataGridColumn } from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveDefaultAttendanceTimezone } from "../../../../shared/utils/attendanceTimezone";
import type {
  CsvPreviewResult,
  CsvImportExecutionResult,
} from "../../domain/interfaces/IAttendanceRepository";

type CsvPreviewTableRow = CsvPreviewResult["rows"][number] & { id: string };

function CsvPreviewWorkbench({ rows }: { rows: CsvPreviewResult["rows"] }) {
  const { t } = useI18n();
  const data = useMemo<CsvPreviewTableRow[]>(
    () => rows.map((row) => ({ ...row, id: String(row.rowIndex) })),
    [rows],
  );
  const columns = useMemo<DataGridColumn<CsvPreviewTableRow>[]>(
    () => [
      {
        key: "rowIndex",
        label: t("attendance.csvModal.colRow"),
        render: (_v, row) => <span className="font-mono">{row.rowIndex}</span>,
      },
      {
        key: "employeeCode",
        label: t("attendance.csvModal.colCode"),
        render: (_v, row) => (
          <span className="font-mono font-medium" dir="ltr">
            {row.employeeCode}
          </span>
        ),
      },
      {
        key: "staffMemberName",
        label: t("attendance.csvModal.colStaff"),
        render: (_v, row) => <span>{row.staffMemberName || "—"}</span>,
      },
      {
        key: "date",
        label: t("attendance.csvModal.colDate"),
        render: (_v, row) => (
          <span className="font-mono" dir="ltr">
            {row.date || "—"}
          </span>
        ),
      },
      {
        key: "status",
        label: t("attendance.csvModal.colStatus"),
        render: (_v, row) =>
          row.isValid ? (
            <Badge className="border-success/20 bg-success/10 text-success text-[10px]">
              {t("attendance.csvModal.valid")}
            </Badge>
          ) : row.isDuplicate ? (
            <Badge className="border-warning/20 bg-warning/10 text-warning text-[10px]">
              {t("attendance.csvModal.duplicate")}
            </Badge>
          ) : row.isConflict ? (
            <Badge className="border-info/20 bg-info/10 text-info text-[10px]">
              {t("attendance.csvModal.manualLock")}
            </Badge>
          ) : (
            <Badge className="border-destructive/20 bg-destructive/10 text-destructive text-[10px]">
              {t("attendance.csvModal.invalid")}
            </Badge>
          ),
      },
      {
        key: "note",
        label: t("attendance.csvModal.colNote"),
        render: (_v, row) => (
          <span className="text-[11px] text-nx-ink-3">
            {row.errorMessage || `${row.totalWorkedHours}h`}
          </span>
        ),
      },
    ],
    [t],
  );

  return (
    <div className="max-h-60 overflow-y-auto rounded-lg border border-nx-line bg-nx-ground">
      <TanStackCrudTable<CsvPreviewTableRow>
        tableId="hrms.attendance.csv-preview"
        data={data}
        columns={columns}
        hideToolbar
        hidePagination
        enableResponsiveColumns
        emptyMessage={t("attendance.noRecords")}
      />
    </div>
  );
}

interface CsvImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPreview: (content: string, timezone: string) => Promise<CsvPreviewResult>;
  onExecuteImport: (
    content: string,
    timezone: string,
    overwrite: boolean,
  ) => Promise<CsvImportExecutionResult>;
  preview: CsvPreviewResult | null;
  isPreviewing: boolean;
  isImporting: boolean;
  result: CsvImportExecutionResult | null;
  error?: string | null;
}

const SAMPLE_CSV = `EmployeeCode,Date,CheckInTime,CheckOutTime
EMP-000001,2026-06-01,08:30,17:00
EMP-000002,2026-06-01,09:00,18:00
EMP-000001,2026-06-02,22:00,06:00`;

export function CsvImportModal({
  open,
  onOpenChange,
  onPreview,
  onExecuteImport,
  preview,
  isPreviewing,
  isImporting,
  result,
  error,
}: CsvImportModalProps) {
  const { t, language } = useI18n();
  const [csvContent, setCsvContent] = useState(SAMPLE_CSV);
  const [timezone, setTimezone] = useState(() => resolveDefaultAttendanceTimezone(language));
  const [overwrite, setOverwrite] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handlePreview = async () => {
    setLocalError(null);
    if (!csvContent.trim()) {
      setLocalError(t("attendance.csvModal.emptyCsvError"));
      return;
    }
    try {
      await onPreview(csvContent, timezone);
    } catch {
      // Error handled by parent
    }
  };

  const handleExecute = async () => {
    setLocalError(null);
    try {
      await onExecuteImport(csvContent, timezone, overwrite);
    } catch {
      // Error handled by parent
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto border-nx-line bg-nx-surface text-nx-ink">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-nx-ink">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            {t("attendance.csvModal.title")}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {(localError || error) && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              {localError || error}
            </div>
          )}

          {result ? (
            <div className="space-y-4 rounded-xl border border-success/20 bg-success/10 p-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
              <h3 className="text-base font-semibold text-success">
                {t("attendance.csvModal.completeTitle")}
              </h3>
              <div className="grid grid-cols-4 gap-2 pt-2">
                <div className="rounded-lg border border-nx-line bg-nx-surface p-2">
                  <div className="text-xs text-nx-ink-3">{t("attendance.csvModal.processed")}</div>
                  <div className="font-mono text-lg font-bold text-nx-ink">
                    {result.processedCount}
                  </div>
                </div>
                <div className="rounded-lg border border-nx-line bg-nx-surface p-2">
                  <div className="text-xs text-nx-ink-3">{t("attendance.csvModal.created")}</div>
                  <div className="font-mono text-lg font-bold text-success">
                    {result.createdCount}
                  </div>
                </div>
                <div className="rounded-lg border border-nx-line bg-nx-surface p-2">
                  <div className="text-xs text-nx-ink-3">{t("attendance.csvModal.updated")}</div>
                  <div className="font-mono text-lg font-bold text-info">{result.updatedCount}</div>
                </div>
                <div className="rounded-lg border border-nx-line bg-nx-surface p-2">
                  <div className="text-xs text-nx-ink-3">{t("attendance.csvModal.skipped")}</div>
                  <div className="font-mono text-lg font-bold text-warning">
                    {result.skippedCount}
                  </div>
                </div>
              </div>
              {result.errors && result.errors.length > 0 && (
                <div className="max-h-40 overflow-y-auto rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-start">
                  <ul className="list-disc ps-4 space-y-1 text-xs text-destructive">
                    {result.errors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <Label className="text-xs font-medium text-nx-ink-2">
                    {t("attendance.csvModal.pasteLabel")}
                  </Label>
                  <span className="text-[11px] text-nx-ink-3 font-mono">
                    {t("attendance.csvModal.expectedFormat")}
                  </span>
                </div>
                <Textarea
                  dir="ltr"
                  value={csvContent}
                  onChange={(e) => setCsvContent(e.target.value)}
                  rows={6}
                  placeholder="EmployeeCode,Date,CheckInTime,CheckOutTime..."
                  className="font-mono text-xs border-nx-line bg-nx-ground text-nx-ink text-start"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="overwrite-cb"
                      checked={overwrite}
                      onCheckedChange={(checked) => setOverwrite(Boolean(checked))}
                    />
                    <Label htmlFor="overwrite-cb" className="text-xs text-nx-ink-2 cursor-pointer">
                      {t("attendance.csvModal.overwriteLabel")}
                    </Label>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Label htmlFor="tz-input" className="text-xs text-nx-ink-3 shrink-0">
                      {t("attendance.csvModal.tzLabel")}
                    </Label>
                    <Input
                      id="tz-input"
                      dir="ltr"
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="h-7 w-44 min-w-[10.5rem] max-w-full rounded border border-nx-line bg-nx-ground px-2 text-xs text-nx-ink font-mono text-start"
                    />
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePreview}
                  disabled={isPreviewing}
                  className="border-nx-line bg-nx-raised text-nx-ink hover:bg-nx-raised"
                >
                  <UploadCloud className="me-1.5 h-3.5 w-3.5 text-primary" />
                  {isPreviewing
                    ? t("attendance.csvModal.validating")
                    : t("attendance.csvModal.previewBtn")}
                </Button>
              </div>

              {preview && (
                <div className="space-y-3 pt-2">
                  <div className="grid grid-cols-4 gap-2">
                    <div className="rounded-lg border border-nx-line bg-nx-raised p-2 text-center">
                      <span className="text-[11px] text-nx-ink-3">
                        {t("attendance.csvModal.total")}
                      </span>
                      <p className="font-mono text-sm font-bold text-nx-ink">{preview.totalRows}</p>
                    </div>
                    <div className="rounded-lg border border-success/20 bg-success/10 p-2 text-center">
                      <span className="text-[11px] text-success">
                        {t("attendance.csvModal.valid")}
                      </span>
                      <p className="font-mono text-sm font-bold text-success">
                        {preview.validRows}
                      </p>
                    </div>
                    <div className="rounded-lg border border-warning/20 bg-warning/10 p-2 text-center">
                      <span className="text-[11px] text-warning">
                        {t("attendance.csvModal.duplicates")}
                      </span>
                      <p className="font-mono text-sm font-bold text-warning">
                        {preview.duplicateRows}
                      </p>
                    </div>
                    <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-2 text-center">
                      <span className="text-[11px] text-destructive">
                        {t("attendance.csvModal.conflictsInvalid")}
                      </span>
                      <p className="font-mono text-sm font-bold text-destructive">
                        {preview.invalidRows + preview.conflictRows}
                      </p>
                    </div>
                  </div>

                  <CsvPreviewWorkbench rows={preview.rows} />
                </div>
              )}
            </>
          )}

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-nx-line bg-transparent text-nx-ink hover:bg-nx-raised"
            >
              {result ? t("attendance.close") : t("attendance.cancel")}
            </Button>
            {!result && (
              <Button
                type="button"
                onClick={handleExecute}
                disabled={!preview || preview.validRows === 0 || isImporting}
                className="font-medium"
              >
                {isImporting
                  ? t("attendance.csvModal.importing")
                  : t("attendance.csvModal.executeBtn")}
              </Button>
            )}
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
