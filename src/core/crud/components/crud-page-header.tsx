import { useCallback, type ReactNode } from "react";
import {
  Users,
  Sliders,
  ListTodo,
  Activity,
  ShieldCheck,
  Key,
  FileText,
  Download,
  Upload,
  Printer,
  Plus,
  type LucideIcon,
} from "lucide-react";
import { useSettings } from "@core/providers/settings-provider";
import { PageHeader } from "@core/ui/page-header";
import { Button } from "@core/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@core/ui/tooltip";
import { cn } from "@core/common/utils";
import { useCrudI18n } from "../hooks/useCrudI18n";
import type { BulkAction, CustomAction } from "../crud-columns-actions";
import type { CrudConfig } from "../crud-config";

interface HeaderProps {
  title: string;
  subtitle: ReactNode;
  config?: Pick<
    CrudConfig<unknown>,
    "resource" | "bulkOptions" | "enableBulkActions" | "hideActionButtons" | "integratedToolbar"
  >;
  viewModel: {
    selectedItems: string[];
    setSelectedItems: (ids: string[]) => void;
    refresh: () => void;
  };
  ownsBulkBarInTable: boolean;
  canCreate: boolean;
  showAddButton: boolean;
  permittedCustomActions?: readonly CustomAction[];
  permittedBulkActions: readonly BulkAction[];
  handleBulkAction: (action: BulkAction, ids: string[]) => void;
  handleCustomAction: (action: CustomAction) => void;
  handleCreateClick: () => void;
  handleCsvExport: () => void;
  onImport: () => void;
  children: ReactNode;
}

export function CrudPageHeader({
  title,
  subtitle,
  config,
  viewModel,
  ownsBulkBarInTable,
  canCreate,
  showAddButton,
  permittedCustomActions,
  permittedBulkActions,
  handleBulkAction,
  handleCustomAction,
  handleCreateClick,
  handleCsvExport,
  onImport,
  children,
}: HeaderProps) {
  const { t } = useCrudI18n();
  const settings = useSettings();
  const isIntegratedToolbar = Boolean(config?.integratedToolbar);
  // The glyph only — PageHeader owns the tile, its size and its single accent
  // hue. The per-resource colours this used to hand out (success for parties,
  // danger for analytics…) gave each list page an accent found nowhere else in
  // the product, which is the incoherence the shared header exists to end.
  const getPageIcon = (): LucideIcon => {
    // Keyed off `resource` ONLY. This used to also match English substrings
    // against `title`, which is the TRANSLATED page title — so in Arabic none
    // of them matched and the page icon changed when the user switched
    // language.
    const res = config?.resource?.toLowerCase() || "";

    if (res.includes("staff") || res.includes("hrms") || res.includes("party")) return Users;
    if (res.includes("crm") || res.includes("lead")) return Users;
    if (res.includes("work") || res.includes("task")) return ListTodo;
    if (res.includes("custom") || res.includes("field")) return Sliders;
    if (res.includes("analytics") || res.includes("metric") || res.includes("event"))
      return Activity;
    if (res.includes("compliance") || res.includes("consent") || res.includes("gdpr"))
      return ShieldCheck;
    if (
      res.includes("entitlement") ||
      res.includes("quota") ||
      res.includes("plan") ||
      res.includes("billing")
    )
      return Key;
    return FileText;
  };

  const handlePdfPrint = useCallback(() => {
    if (typeof window !== "undefined") {
      window.print();
    }
  }, []);

  const getButtonSize = () => {
    switch (settings.spacingSize) {
      case "compact":
        return "sm";
      case "comfortable":
      case "spacious":
        return "lg";
      default:
        return "default";
    }
  };

  const buttonSize = getButtonSize();
  return (
    <PageHeader
      className="mb-0"
      compact={isIntegratedToolbar}
      icon={getPageIcon()}
      title={title}
      description={subtitle}
      actions={
        <>
          {children}
          {config?.bulkOptions?.enableCsvExport && (
            <Button
              type="button"
              variant="outline"
              size={buttonSize}
              onClick={handleCsvExport}
              className="flex-1 sm:flex-none"
            >
              <Download className="me-2 h-4 w-4" aria-hidden="true" />
              {t("common.exportCsv", { defaultValue: "CSV" })}
            </Button>
          )}
          {config?.bulkOptions?.enableCsvImport && canCreate && (
            <Button
              type="button"
              variant="outline"
              size={buttonSize}
              onClick={onImport}
              className="flex-1 sm:flex-none"
            >
              <Upload className="me-2 h-4 w-4" aria-hidden="true" />
              {t("common.importCsv", { defaultValue: "Import CSV" })}
            </Button>
          )}
          {config?.bulkOptions?.enablePdfPrint && (
            <Button
              type="button"
              variant="outline"
              size={buttonSize}
              onClick={handlePdfPrint}
              className="flex-1 sm:flex-none"
            >
              <Printer className="me-2 h-4 w-4" aria-hidden="true" />
              {t("common.printPdf", { defaultValue: "Print / PDF" })}
            </Button>
          )}
          {permittedCustomActions?.map((action, index) => {
            const buttonNode = (
              <Button
                key={action.tooltip ? undefined : index}
                onClick={() => handleCustomAction(action)}
                variant={action.variant || "default"}
                size={buttonSize}
                className={cn(
                  action.tooltip ? "w-full sm:w-auto" : "flex-1 sm:flex-none",
                  action.className,
                )}
                loading={action.loading}
                disabled={action.disabled}
              >
                {!action.loading && action.icon && (
                  <span className="me-2" aria-hidden="true">
                    {action.icon}
                  </span>
                )}
                {action.label}
              </Button>
            );

            if (!action.tooltip) {
              return buttonNode;
            }

            return (
              <TooltipProvider key={index} delayDuration={200}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span
                      className="inline-flex flex-1 sm:flex-none"
                      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                      tabIndex={action.disabled ? 0 : undefined}
                    >
                      {buttonNode}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>{action.tooltip}</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            );
          })}
          {!ownsBulkBarInTable &&
            config?.enableBulkActions === true &&
            viewModel.selectedItems.length > 0 &&
            permittedBulkActions.map((action, index) => {
              const meetsMin =
                !action.minItems || viewModel.selectedItems.length >= action.minItems;
              const meetsMax =
                !action.maxItems || viewModel.selectedItems.length <= action.maxItems;
              const enabled = meetsMin && meetsMax;

              return (
                <Button
                  key={index}
                  onClick={() => handleBulkAction(action, viewModel.selectedItems)}
                  variant={action.variant || "outline"}
                  size={buttonSize}
                  className="flex-1 sm:flex-none"
                  disabled={!enabled}
                >
                  {action.icon && (
                    <span className="me-2" aria-hidden="true">
                      {action.icon}
                    </span>
                  )}
                  {action.label.replace("{count}", viewModel.selectedItems.length.toString())}
                </Button>
              );
            })}
          {!ownsBulkBarInTable &&
            config?.enableBulkActions === true &&
            viewModel.selectedItems.length > 0 && (
              <Button
                onClick={() => viewModel.setSelectedItems([])}
                variant="outline"
                size={buttonSize}
                className="flex-1 sm:flex-none"
              >
                {t("common.clearSelection")}
              </Button>
            )}
          {(ownsBulkBarInTable ||
            !config ||
            config.enableBulkActions !== true ||
            viewModel.selectedItems.length === 0) &&
            !config?.hideActionButtons && (
              <>
                <Button
                  onClick={viewModel.refresh}
                  variant="outline"
                  size={isIntegratedToolbar ? "sm" : buttonSize}
                  className="flex-1 sm:flex-none"
                >
                  {t("common.refresh")}
                </Button>
                {/* No className: the primary variant IS the primary treatment. */}
                {showAddButton && (
                  <Button
                    onClick={handleCreateClick}
                    className="flex-1 sm:flex-none"
                    size={isIntegratedToolbar ? "sm" : buttonSize}
                  >
                    <Plus className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    {t("common.add")}
                  </Button>
                )}
              </>
            )}
        </>
      }
    />
  );
}
