"use client";

import * as React from "react";
import { useCallback, useState } from "react";
import {
  ArrowLeftRight,
  ChevronDown,
  FileDown,
  FileSpreadsheet,
  FileText,
  Upload,
} from "lucide-react";
import { DATA_TRANSFER_PERMISSIONS, type PermissionCode } from "@core/common/types/permissions";
import { cn } from "@core/common/utils";
import { getCoreContainer } from "@core/di";
import { DownloadInterceptedError } from "@core/errors/download-intercepted";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { usePermission } from "@core/hooks/use-permission";
import { useI18n } from "@core/providers/i18n-provider";
import { DataExchangeStudioOverlay } from "@core/data-exchange/presentation/components/DataExchangeStudioOverlay";
import { Button, type ButtonProps } from "@core/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@core/ui/dropdown-menu";

/** Props for {@link EntityDataTransferTrigger}. */
export interface EntityDataTransferTriggerProps {
  /** Canonical DataExchange entity key (e.g. "crm.lead", "academy.athlete"). */
  entityKey: string;
  /** Optional permission override for Export Template (defaults to `datatransfer.jobs.view`). */
  templatePermission?: PermissionCode;
  /** Optional permission override for Export Excel / CSV (defaults to `datatransfer.jobs.manage`). */
  exportPermission?: PermissionCode;
  /** Optional permission override for Import Wizard (defaults to `datatransfer.jobs.manage`). */
  importPermission?: PermissionCode;
  /** Optional active toolbar search text forwarded to quick exports. */
  activeSearch?: string;
  /** Optional active filter map forwarded to quick exports. */
  activeFilters?: Record<string, string>;
  /** Optional saved preset ID preloaded in the Import Wizard. */
  initialPresetId?: string;
  /** Enable multi-sheet migration toggle inside the Import Wizard. */
  enableMultiSheetMigration?: boolean;
  /** Optional ordered multi-sheet entity keys for migration mode. */
  multiSheetEntityKeys?: string[];
  /** Optional custom handler overriding template download. */
  onExportTemplate?: (format: "xlsx" | "csv") => Promise<void> | void;
  /** Optional custom handler overriding Excel export. */
  onExportExcel?: () => Promise<void> | void;
  /** Optional custom handler overriding CSV export. */
  onExportCsv?: () => Promise<void> | void;
  /** Optional custom handler overriding Import Wizard modal open. */
  onOpenImportWizard?: () => void;
  /** Callback fired after an import batch commits inside the wizard. */
  onImportComplete?: () => void;
  /** Optional trigger button label override. */
  label?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
  disabled?: boolean;
  defaultOpen?: boolean;
}

/**
 * Reusable `@core/ui` toolbar trigger menu exposing Export Template,
 * Export Excel, Export CSV, and Import Wizard actions gated by `usePermission`.
 * Keeps zero `@modules/*` dependencies (`FE-002`).
 */
export function EntityDataTransferTrigger({
  entityKey,
  templatePermission,
  exportPermission,
  importPermission,
  activeSearch,
  activeFilters,
  initialPresetId,
  enableMultiSheetMigration = false,
  multiSheetEntityKeys,
  onExportTemplate,
  onExportExcel,
  onExportCsv,
  onOpenImportWizard,
  onImportComplete,
  label,
  variant = "outline",
  size = "sm",
  className,
  disabled = false,
  defaultOpen = false,
}: EntityDataTransferTriggerProps) {
  const { t, language } = useI18n();
  const { success: toastSuccess, error: toastError } = useEnhancedToast();
  const locale = language === "ar" ? "ar" : "en";

  const canExportTemplate = usePermission(
    templatePermission ?? DATA_TRANSFER_PERMISSIONS.DATATRANSFER_JOBS_VIEW,
  );
  const canExportData = usePermission(
    exportPermission ?? DATA_TRANSFER_PERMISSIONS.DATATRANSFER_JOBS_MANAGE,
  );
  const canImportData = usePermission(
    importPermission ?? DATA_TRANSFER_PERMISSIONS.DATATRANSFER_JOBS_MANAGE,
  );

  const [isBusy, setIsBusy] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);

  const runAction = useCallback(
    async (action: () => Promise<void> | void, successTitleKey: string) => {
      setIsBusy(true);
      try {
        await action();
        toastSuccess({
          title: t(successTitleKey),
        });
      } catch (err) {
        if (!(err instanceof DownloadInterceptedError)) {
          const message =
            err instanceof Error && err.message.trim()
              ? err.message
              : t("dataExchange.trigger.actionFailed");
          toastError({
            title: t("dataExchange.trigger.actionFailed"),
            description: message,
          });
        }
      } finally {
        setIsBusy(false);
      }
    },
    [t, toastError, toastSuccess],
  );

  const handleExportTemplate = useCallback(() => {
    void runAction(async () => {
      if (onExportTemplate) {
        await onExportTemplate("xlsx");
        return;
      }
      await getCoreContainer().dataExchangeRepository.downloadTemplateFile({
        entityKey,
        format: "xlsx",
        locale,
        multiSheet: false,
      });
    }, "dataExchange.trigger.templateStarted");
  }, [entityKey, locale, onExportTemplate, runAction]);

  const handleExportExcel = useCallback(() => {
    void runAction(async () => {
      if (onExportExcel) {
        await onExportExcel();
        return;
      }
      await getCoreContainer().dataExchangeRepository.exportToFile({
        entityKey,
        format: "xlsx",
        locale,
        search: activeSearch ?? null,
        filters: activeFilters ?? null,
      });
    }, "dataExchange.trigger.exportStarted");
  }, [activeFilters, activeSearch, entityKey, locale, onExportExcel, runAction]);

  const handleExportCsv = useCallback(() => {
    void runAction(async () => {
      if (onExportCsv) {
        await onExportCsv();
        return;
      }
      await getCoreContainer().dataExchangeRepository.exportToFile({
        entityKey,
        format: "csv",
        locale,
        search: activeSearch ?? null,
        filters: activeFilters ?? null,
      });
    }, "dataExchange.trigger.exportStarted");
  }, [activeFilters, activeSearch, entityKey, locale, onExportCsv, runAction]);

  const handleOpenImportWizard = useCallback(() => {
    if (onOpenImportWizard) {
      onOpenImportWizard();
      return;
    }
    setWizardOpen(true);
  }, [onOpenImportWizard]);

  if (!canExportTemplate && !canExportData && !canImportData) {
    return null;
  }

  const triggerLabel = label ?? t("dataExchange.trigger.buttonLabel");

  return (
    <>
      <DropdownMenu defaultOpen={defaultOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant={variant}
            size={size}
            disabled={disabled || isBusy}
            loading={isBusy}
            aria-label={triggerLabel}
            data-print-hide=""
            data-testid={`entity-dx-trigger-${entityKey}`}
            className={cn("whitespace-nowrap print:hidden", className)}
          >
            <ArrowLeftRight className="me-1.5 h-4 w-4 text-nx-ink-2" aria-hidden="true" />
            <span>{triggerLabel}</span>
            <ChevronDown className="ms-1.5 h-3.5 w-3.5 text-nx-ink-3" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>{t("dataExchange.trigger.menuLabel")}</DropdownMenuLabel>
          <DropdownMenuSeparator />

          {canExportTemplate && (
            <DropdownMenuItem
              onClick={handleExportTemplate}
              disabled={isBusy}
              data-testid={`entity-dx-template-${entityKey}`}
            >
              <FileDown className="me-2 h-4 w-4 text-nx-ink-2" aria-hidden="true" />
              <span>{t("dataExchange.trigger.exportTemplate")}</span>
            </DropdownMenuItem>
          )}

          {canExportData && (
            <>
              <DropdownMenuItem
                onClick={handleExportExcel}
                disabled={isBusy}
                data-testid={`entity-dx-excel-${entityKey}`}
              >
                <FileSpreadsheet className="me-2 h-4 w-4 text-nx-ink-2" aria-hidden="true" />
                <span>{t("dataExchange.trigger.exportExcel")}</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleExportCsv}
                disabled={isBusy}
                data-testid={`entity-dx-csv-${entityKey}`}
              >
                <FileText className="me-2 h-4 w-4 text-nx-ink-2" aria-hidden="true" />
                <span>{t("dataExchange.trigger.exportCsv")}</span>
              </DropdownMenuItem>
            </>
          )}

          {canImportData && (
            <>
              {(canExportTemplate || canExportData) && <DropdownMenuSeparator />}
              <DropdownMenuItem
                onClick={handleOpenImportWizard}
                disabled={isBusy}
                data-testid={`entity-dx-import-${entityKey}`}
              >
                <Upload className="me-2 h-4 w-4 text-nx-accent" aria-hidden="true" />
                <span>{t("dataExchange.trigger.importWizard")}</span>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {wizardOpen && !onOpenImportWizard && (
        <DataExchangeStudioOverlay
          open={wizardOpen}
          onOpenChange={setWizardOpen}
          entityKey={entityKey}
          initialMultiSheet={enableMultiSheetMigration}
          multiSheetEntityKeys={multiSheetEntityKeys}
          initialPresetId={initialPresetId}
          onImportComplete={onImportComplete}
        />
      )}
    </>
  );
}
