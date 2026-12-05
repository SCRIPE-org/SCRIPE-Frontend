/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { GenericCrudView, CellDate, CellStatusDot } from "@core/crud";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import { useMessageTemplatesViewModel } from "../viewmodels/useMessageTemplatesViewModel";
import { PreviewDialog } from "../components/PreviewDialog";
import type {
  MessageTemplate,
  TemplateCategory,
  ExportedTemplate,
} from "../../domain/entities/MessageTemplate";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Copy, Eye, Pencil, Trash2, Download, Upload, BarChart3 } from "lucide-react";
import { formatUtc } from "@core/common/utils";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";

// Template category is a taxonomy, not a status — painting "security" in the
// destructive token reads as "this failed", and reusing the same wash for
// "marketing"/"notification" made them indistinguishable. One neutral chip
// for every category; the label text is what tells them apart.
//
// TemplateCategory values are lowercase (backend contract); the
// `messaging.templates.categories.*` locale keys are PascalCase, so the
// lookup capitalizes before translating — the raw lowercase value rendered
// untranslated in the Arabic build otherwise.
function categoryLabel(value: TemplateCategory, t: (key: string) => string): string {
  const key = value.charAt(0).toUpperCase() + value.slice(1);
  return t(`messaging.templates.categories.${key}`);
}

/**
 * Presentation UI component rendering the message templates view.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*). Coordinates text fields, submit indicators, and validation warning messages.
 */
export function MessageTemplatesView() {
  const router = useRouter();
  const {
    vm,
    configBase,
    handleClone,
    handlePreview,
    isCloning,
    previewResult,
    previewOpen,
    setPreviewOpen,
    isPreviewLoading,
    t,
  } = useMessageTemplatesViewModel();
  const { success, error: toastError } = useEnhancedToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ─── Export ────────────────────────────────────────────────
  const handleExport = useCallback(
    (item: MessageTemplate) => {
      const exported: ExportedTemplate = {
        key: item.key,
        channel: item.channel,
        subject: item.subject,
        body: item.body,
        language: item.language,
        description: item.description,
        placeholderSchema: item.placeholderSchema,
        designVariables: item.designVariables,
        category: item.category,
        tags: item.tags,
        exportedAt: new Date().toISOString(),
        version: item.version,
      };
      const blob = new Blob([JSON.stringify(exported, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `template-${item.key}.json`;
      a.click();
      URL.revokeObjectURL(url);
      success({ title: t("messaging.templates.exportSuccess") });
    },
    [success, t],
  );

  const handleImportClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleImportFile = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(reader.result as string);
          // Navigate to template creation form with imported data
          const params = new URLSearchParams({
            key: data.key || "",
            channel: data.channel || "Email",
            subject: data.subject || "",
            body: data.body || "",
            language: data.language || "en",
            description: data.description || "",
            imported: "true",
          });
          router.push(`/communication/templates/new?${params.toString()}`);
        } catch {
          toastError({ title: t("messaging.templates.importError") });
        }
      };
      reader.readAsText(file);
      // Reset so same file can be re-imported
      e.target.value = "";
    },
    [router, toastError, t],
  );

  // Navigate to full-page form instead of opening modal
  const handleCreateClick = useCallback(() => {
    router.push("/communication/templates/new");
  }, [router]);

  const handleEdit = useCallback(
    (item: MessageTemplate) => {
      router.push(`/communication/templates/${item.id}/edit`);
    },
    [router],
  );

  // Columns with JSX render functions defined in View (not ViewModel)
  const config: CrudConfig<MessageTemplate> = useMemo(
    () => ({
      ...configBase,
      integratedToolbar: true,
      stickyActions: true,
      createFields: [], // No modal form — we navigate to full-page form
      // Override: navigate to full-page form instead of modal
      onCreateClick: handleCreateClick,
      columns: [
        {
          key: "key",
          label: t("messaging.templates.key"),
          sortable: true,
          priority: "core",
        },
        {
          key: "category",
          label: t("messaging.templates.category"),
          priority: "secondary",
          render: (value: TemplateCategory | undefined) => {
            if (!value)
              return (
                <Badge variant="outline" className="text-xs">
                  —
                </Badge>
              );
            return (
              <Badge variant="secondary" className="text-xs">
                {categoryLabel(value, t)}
              </Badge>
            );
          },
        },
        {
          key: "channel",
          label: t("messaging.templates.channel"),
          priority: "core",
        },
        {
          key: "language",
          label: t("messaging.templates.language"),
          priority: "secondary",
        },
        {
          key: "isActive",
          label: t("common.status"),
          priority: "core",
          render: (value: boolean) => (
            <CellStatusDot
              label={value ? t("common.active") : t("common.inactive")}
              tone={value ? "success" : "neutral"}
            />
          ),
        },
        {
          key: "usageCount",
          label: t("messaging.templates.usage"),
          priority: "secondary",
          numeric: true,
          render: (value: number | undefined, item: MessageTemplate) => (
            <div className="flex items-center justify-end gap-1.5 tabular-nums">
              <BarChart3 className="h-3.5 w-3.5 text-nx-ink-3" aria-hidden="true" />
              <span className="font-medium">{value ?? 0}</span>
              {item.lastUsedAt && (
                <span className="text-xs text-nx-ink-3">
                  · {formatUtc(item.lastUsedAt, "MMM d")}
                </span>
              )}
            </div>
          ),
        },
        {
          key: "version",
          label: t("messaging.templates.version"),
          priority: "detail",
          render: (value: number) => (
            <Badge variant="outline" className="font-mono text-xs tabular-nums">
              v{value}
            </Badge>
          ),
        },
        {
          key: "createdAt",
          label: t("common.createdAt"),
          priority: "detail",
          render: (value: string) => <CellDate value={value} format="medium" muted />,
        },
      ],
      getActions: (_vm: any, _t: any, handleDelete?: any): CrudAction<MessageTemplate>[] => [
        {
          label: t("common.edit"),
          icon: <Pencil className="h-4 w-4" aria-hidden="true" />,
          onClick: (item: MessageTemplate) => handleEdit(item),
        },
        {
          label: t("messaging.templates.preview"),
          icon: <Eye className="h-4 w-4" aria-hidden="true" />,
          onClick: (item: MessageTemplate) => handlePreview(item),
        },
        {
          label: t("messaging.templates.clone"),
          icon: <Copy className="h-4 w-4" aria-hidden="true" />,
          onClick: (item: MessageTemplate) => handleClone(item.id),
          disabled: () => isCloning,
        },
        {
          label: t("messaging.templates.export"),
          icon: <Download className="h-4 w-4" aria-hidden="true" />,
          onClick: (item: MessageTemplate) => handleExport(item),
        },
        {
          label: t("common.delete"),
          icon: <Trash2 className="h-4 w-4" aria-hidden="true" />,
          onClick: handleDelete,
          confirmTitle: t("messaging.templates.deleteTitle"),
          confirmDescription: t("messaging.templates.deleteDescription"),
          confirmVariant: "destructive" as const,
        },
      ],
    }),
    [
      configBase,
      t,
      handlePreview,
      handleClone,
      isCloning,
      handleEdit,
      handleCreateClick,
      handleExport,
    ],
  );

  return (
    <>
      {/* Import/Export Toolbar */}
      <div className="mb-4 flex justify-end">
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={handleImportClick}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            {t("messaging.templates.import")}
          </Button>
          <Input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleImportFile}
          />
        </div>
      </div>

      <GenericCrudView viewModel={vm} config={config} onCreateClick={handleCreateClick} />

      <PreviewDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        result={previewResult}
        isLoading={isPreviewLoading}
      />
    </>
  );
}
