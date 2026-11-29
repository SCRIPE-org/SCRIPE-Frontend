"use client";

import React, { useState } from "react";
import { UploadCloud, CheckCircle2, FileSpreadsheet } from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { Badge } from "@core/ui/badge";
import { Checkbox } from "@core/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@core/ui/dialog";
import { useI18n } from "@core/providers/i18n-provider";
import type {
  CsvPreviewResult,
  CsvImportExecutionResult,
} from "../../domain/interfaces/IAttendanceRepository";

interface CsvImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPreview: (content: string, timezone: string) => Promise<CsvPreviewResult>;
  onExecuteImport: (
    content: string,
    timezone: string,
    overwrite: boolean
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
  const { t } = useI18n();
  const [csvContent, setCsvContent] = useState(SAMPLE_CSV);
  const [timezone, setTimezone] = useState("UTC");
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
                  <div className="font-mono text-lg font-bold text-info">
                    {result.updatedCount}
                  </div>
                </div>
                <div className="rounded-lg border border-nx-line bg-nx-surface p-2">
                  <div className="text-xs text-nx-ink-3">{t("attendance.csvModal.skipped")}</div>
                  <div className="font-mono text-lg font-bold text-warning">
                    {result.skippedCount}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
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
                  className="font-mono text-xs border-nx-line bg-nx-ground text-nx-ink text-left"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="overwrite-cb"
                      checked={overwrite}
                      onCheckedChange={(checked) => setOverwrite(Boolean(checked))}
                    />
                    <Label
                      htmlFor="overwrite-cb"
                      className="text-xs text-nx-ink-2 cursor-pointer"
                    >
                      {t("attendance.csvModal.overwriteLabel")}
                    </Label>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Label htmlFor="tz-input" className="text-xs text-nx-ink-3">
                      {t("attendance.csvModal.tzLabel")}
                    </Label>
                    <Input
                      id="tz-input"
                      dir="ltr"
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="h-7 w-20 rounded border border-nx-line bg-nx-ground px-1.5 text-xs text-nx-ink font-mono"
                    />
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePreview}
                  disabled={isPreviewing}
                  className="border-nx-line bg-nx-raised/40 text-nx-ink hover:bg-nx-raised"
                >
                  <UploadCloud className="me-1.5 h-3.5 w-3.5 text-primary" />
                  {isPreviewing ? t("attendance.csvModal.validating") : t("attendance.csvModal.previewBtn")}
                </Button>
              </div>

              {preview && (
                <div className="space-y-3 pt-2">
                  <div className="grid grid-cols-4 gap-2">
                    <div className="rounded-lg border border-nx-line bg-nx-raised/40 p-2 text-center">
                      <span className="text-[11px] text-nx-ink-3">{t("attendance.csvModal.total")}</span>
                      <p className="font-mono text-sm font-bold text-nx-ink">
                        {preview.totalRows}
                      </p>
                    </div>
                    <div className="rounded-lg border border-success/20 bg-success/10 p-2 text-center">
                      <span className="text-[11px] text-success">{t("attendance.csvModal.valid")}</span>
                      <p className="font-mono text-sm font-bold text-success">
                        {preview.validRows}
                      </p>
                    </div>
                    <div className="rounded-lg border border-warning/20 bg-warning/10 p-2 text-center">
                      <span className="text-[11px] text-warning">{t("attendance.csvModal.duplicates")}</span>
                      <p className="font-mono text-sm font-bold text-warning">
                        {preview.duplicateRows}
                      </p>
                    </div>
                    <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-2 text-center">
                      <span className="text-[11px] text-destructive">{t("attendance.csvModal.conflictsInvalid")}</span>
                      <p className="font-mono text-sm font-bold text-destructive">
                        {preview.invalidRows + preview.conflictRows}
                      </p>
                    </div>
                  </div>

                  <div className="max-h-48 overflow-y-auto rounded-lg border border-nx-line bg-nx-ground p-2">
                    <table className="w-full text-start text-xs">
                      <thead className="border-b border-nx-line text-nx-ink-3">
                        <tr>
                          <th className="py-1 px-2">{t("attendance.csvModal.colRow")}</th>
                          <th className="py-1 px-2">{t("attendance.csvModal.colCode")}</th>
                          <th className="py-1 px-2">{t("attendance.csvModal.colStaff")}</th>
                          <th className="py-1 px-2">{t("attendance.csvModal.colDate")}</th>
                          <th className="py-1 px-2">{t("attendance.csvModal.colStatus")}</th>
                          <th className="py-1 px-2">{t("attendance.csvModal.colNote")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-nx-line">
                        {preview.rows.map((row) => (
                          <tr key={row.rowIndex}>
                            <td className="py-1 px-2 font-mono">{row.rowIndex}</td>
                            <td className="py-1 px-2 font-mono font-medium">{row.employeeCode}</td>
                            <td className="py-1 px-2">{row.staffMemberName || "—"}</td>
                            <td className="py-1 px-2 font-mono">{row.date || "—"}</td>
                            <td className="py-1 px-2">
                              {row.isValid ? (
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
                              )}
                            </td>
                            <td className="py-1 px-2 text-[11px] text-nx-ink-3">
                              {row.errorMessage || `${row.totalWorkedHours}h`}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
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
                className="bg-primary text-nx-on-fill font-medium hover:opacity-90"
              >
                {isImporting ? t("attendance.csvModal.importing") : t("attendance.csvModal.executeBtn")}
              </Button>
            )}
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
