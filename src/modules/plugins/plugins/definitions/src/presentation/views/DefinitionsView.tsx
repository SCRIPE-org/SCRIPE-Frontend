// FILE-EXCEPTION: file length
"use client";

import { useMemo } from "react";
import {
  Code2,
  RefreshCw,
  Plus,
  Globe,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  ShieldCheck,
  ArrowDownFromLine,
  Pencil,
} from "lucide-react";
import { useDefinitionsViewModel } from "../viewmodels/useDefinitionsViewModel";
import { DefinitionFormDialog } from "../components/DefinitionFormDialog";
import { DeleteDefinitionDialog } from "../components/DeleteDefinitionDialog";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Skeleton } from "@core/ui/skeleton";
import { Separator } from "@core/ui/separator";
import { StatCard } from "@core/ui/stat-card";
import { ErrorMessage } from "@core/ui/error-message";
import { PageHeader } from "@core/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import {
  TanStackCrudTable,
  CellDate,
  CellIdentity,
  CellStatusDot,
  type CellStatusDotTone,
  type DataGridColumn,
} from "@core/crud";
import { cn, resolveBilingualLabel } from "@core/common/utils";
import type { PluginDefinition } from "@modules/plugins/core";

// ── Status Cell ──────────────────────────────────────────────────────────────

function resolveDefinitionStatus(
  def: PluginDefinition,
  t: (key: string) => string,
): { tone: CellStatusDotTone; label: string } {
  if (def.isPublished) return { tone: "success", label: t("plugins.defStatusPublished") };
  if (def.isInReview) return { tone: "info", label: t("plugins.defStatusPending") };
  if (def.isSuspended) return { tone: "danger", label: t("plugins.defStatusSuspended") };
  if (def.isDeprecated) return { tone: "warning", label: t("plugins.defStatusDeprecated") };
  if (def.isApproved) return { tone: "accent", label: t("plugins.defStatusApproved") };
  return { tone: "neutral", label: t("plugins.defStatusDraft") };
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function DefinitionsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-nx-lg" />
        ))}
      </div>
      <Skeleton className="h-[400px] rounded-nx-lg" />
    </div>
  );
}

// ── Main View ─────────────────────────────────────────────────────────────────

/**
 * Presentation UI component rendering the definitions view.
 * Uses `TanStackCrudTable` with `CellIdentity`, `CellStatusDot`, `CellDate`,
 * and `priority` column tiers over the core design library (@core/ui/*).
 */
export function DefinitionsView() {
  useModuleLocales(() => import("../../../locales"), "plugins-definitions");
  const { t, language } = useI18n();
  const {
    definitions,
    isLoading,
    isError,
    refetch,
    stats,
    sortBy,
    sortDirection,
    handleSortChange,
    // Form
    isFormOpen,
    editingDefinition,
    openCreateForm,
    openEditForm,
    closeForm,
    handleFormSubmit,
    isSubmitting,
    // Custom fields
    customFieldConfigs,
    customFieldsLoading,
    customFieldValues,
    updateCustomFieldValue,
    refetchCustomFields,
    // Delete confirmation
    deletingDefinition,
    openDeleteConfirm,
    closeDeleteConfirm,
    // Actions
    publish,
    deprecate,
    deleteDefinition,
    isPublishing,
    isDeprecating,
    isDeleting,
  } = useDefinitionsViewModel();

  const columns = useMemo<DataGridColumn<PluginDefinition>[]>(
    () => [
      {
        key: "key",
        label: t("plugins.defColKey"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_value, def) => (
          <code className="font-mono text-xs text-nx-ink-2" dir="ltr">
            {def.key}
          </code>
        ),
      },
      {
        key: "name",
        label: t("plugins.defColName"),
        sortable: true,
        priority: "core",
        render: (_value, def) => {
          const displayName = resolveBilingualLabel(def.name, def.nameAr, language);
          const hasBrandColor = def.colorHue != null;
          return (
            <CellIdentity
              leading={
                <div
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-nx-sm border border-nx-line",
                    hasBrandColor ? "text-nx-on-fill" : "bg-nx-raised text-nx-ink-3",
                  )}
                  style={
                    hasBrandColor
                      ? {
                          background: `oklch(0.7 ${def.colorChroma ?? 0.2} ${def.colorHue})`,
                        }
                      : undefined
                  }
                  aria-hidden="true"
                >
                  <Code2 className="h-4 w-4" />
                </div>
              }
              primary={displayName}
            />
          );
        },
      },
      {
        key: "tier",
        label: t("plugins.defColTier"),
        sortable: true,
        priority: "secondary",
        render: (_value, def) => (
          <Badge variant={def.isTier1 ? "default" : "secondary"} className="text-xs">
            {def.isTier1 ? t("plugins.tier1") : t("plugins.tier2")}
          </Badge>
        ),
      },
      {
        key: "status",
        label: t("plugins.defColStatus"),
        sortable: true,
        priority: "core",
        render: (_value, def) => {
          const status = resolveDefinitionStatus(def, t);
          return <CellStatusDot tone={status.tone} label={status.label} />;
        },
      },
      {
        key: "createdAt",
        label: t("plugins.defColCreated"),
        sortable: true,
        priority: "secondary",
        render: (_value, def) => (
          <CellDate
            value={def.createdAt ?? def.createdAtDisplay}
            format="medium"
            fallback={def.createdAtDisplay || "—"}
            muted
          />
        ),
      },
    ],
    [language, t],
  );

  if (isLoading) return <DefinitionsSkeleton />;

  if (isError) {
    return (
      <ErrorMessage
        message={t("plugins.definitionsError")}
        onRetry={() => refetch()}
        className="py-20"
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Code2}
        title={t("plugins.defTitle")}
        description={t("plugins.defSubtitle")}
        actions={
          <>
            <Button id="definitions-refresh" variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="me-2 h-4 w-4" aria-hidden="true" />
              {t("common.refresh")}
            </Button>
            <Button id="definitions-new" size="sm" onClick={openCreateForm}>
              <Plus className="me-2 h-4 w-4" aria-hidden="true" />
              {t("plugins.defNew")}
            </Button>
          </>
        }
      />

      {/* Stats — the shared StatCard anatomy */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          label={t("plugins.defStatTotal")}
          value={stats.total.toLocaleString()}
          icon={Code2}
          tone="info"
        />
        <StatCard
          label={t("plugins.defStatPublished")}
          value={stats.published.toLocaleString()}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label={t("plugins.defStatDraft")}
          value={stats.draft.toLocaleString()}
          icon={Clock}
          tone="warning"
        />
        <StatCard
          label={t("plugins.defStatDeprecated")}
          value={stats.deprecated.toLocaleString()}
          icon={AlertTriangle}
          tone="danger"
        />
      </div>

      <Separator />

      {/* Table */}
      <Card className="border-nx-line">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t("plugins.defTableTitle")}</CardTitle>
          <CardDescription>{t("plugins.defTableSubtitle")}</CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <TanStackCrudTable
            tableId="plugins.definitions"
            data={definitions}
            columns={columns}
            enableResponsiveColumns
            enableColumnVisibility
            enableDensityToggle
            sortColumn={sortBy}
            sortDirection={sortDirection}
            onSortChange={handleSortChange}
            onRefresh={() => void refetch()}
            hidePagination={definitions.length <= 20}
            stickyActions
            emptyState={
              <div className="flex flex-col items-center gap-3 py-6 text-center">
                <Globe className="h-8 w-8 text-nx-ink-3" aria-hidden="true" />
                <div>
                  <p className="text-sm font-medium text-nx-ink">{t("plugins.defEmpty")}</p>
                  <p className="mt-1 text-xs text-nx-ink-3">{t("plugins.defEmptyHint")}</p>
                </div>
                <Button size="sm" onClick={openCreateForm}>
                  <Plus className="me-2 h-4 w-4" aria-hidden="true" />
                  {t("plugins.defNew")}
                </Button>
              </div>
            }
            renderActions={(def) => (
              <div className="flex items-center justify-end gap-1">
                <Button
                  id={`def-edit-${def.id}`}
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => openEditForm(def)}
                  aria-label={t("plugins.defEdit")}
                  title={t("plugins.defEdit")}
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </Button>
                {!def.isPublished && !def.isDeprecated && (
                  <Button
                    id={`def-publish-${def.id}`}
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-success hover:text-success/80"
                    disabled={isPublishing}
                    onClick={() => publish(def.id)}
                    aria-label={t("plugins.defPublish")}
                    title={t("plugins.defPublish")}
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </Button>
                )}
                {def.isPublished && (
                  <Button
                    id={`def-deprecate-${def.id}`}
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-warning hover:text-warning/80"
                    disabled={isDeprecating}
                    onClick={() => deprecate(def.id)}
                    aria-label={t("plugins.defDeprecate")}
                    title={t("plugins.defDeprecate")}
                  >
                    <ArrowDownFromLine className="h-4 w-4" aria-hidden="true" />
                  </Button>
                )}
                <Button
                  id={`def-delete-${def.id}`}
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-destructive hover:text-destructive/80"
                  disabled={isDeleting}
                  onClick={() => openDeleteConfirm(def)}
                  aria-label={t("common.delete")}
                  title={t("common.delete")}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            )}
          />
        </CardContent>
      </Card>

      {/* Form Dialog */}
      <DefinitionFormDialog
        open={isFormOpen}
        onOpenChange={(open) => {
          if (!open) closeForm();
        }}
        onSubmit={handleFormSubmit}
        isSubmitting={isSubmitting}
        editingDefinition={editingDefinition}
        customFieldConfigs={customFieldConfigs}
        customFieldsLoading={customFieldsLoading}
        customFieldValues={customFieldValues}
        updateCustomFieldValue={updateCustomFieldValue}
        refetchCustomFields={refetchCustomFields}
      />

      {/* Delete Confirmation */}
      <DeleteDefinitionDialog
        open={!!deletingDefinition}
        onOpenChange={(open) => {
          if (!open) closeDeleteConfirm();
        }}
        definition={deletingDefinition}
        onConfirm={() => deletingDefinition && deleteDefinition(deletingDefinition.id)}
        isDeleting={isDeleting}
      />
    </div>
  );
}
