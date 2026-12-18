/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Feature Overrides View
 *
 * Tenant-scoped view showing:
 * 1. Resolved features table with set-override action
 * 2. Current overrides table with edit/remove/cost actions
 * 3. Set-override and cost dialogs
 *
 * SOLID: Zero useState, zero business logic.
 * All state and pagination managed by ViewModel.
 */
"use client";

import { useMemo } from "react";
import { useOverridesViewModel } from "../viewmodels/useOverridesViewModel";
import { useI18n } from "@core/providers/i18n-provider";
import {
  TanStackCrudTable,
  CellIdentity,
  CellStatusDot,
  CellNumeric,
  CellDate,
  type DataGridColumn,
  type CellStatusDotTone,
  type CrudAction,
} from "@core/crud";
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
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Switch } from "@core/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { Trash2, Pencil, Shield, Layers, DollarSign } from "lucide-react";
import { Textarea } from "@core/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import { resolveBilingualLabel } from "@core/common/utils";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { LoadingRegion } from "@core/ui/loading-region";
import { TableSkeleton } from "@core/ui/skeleton-composites";
import { ErrorMessage } from "@core/ui/error-message";

/* ============================================
 * CONSTANTS
 * ============================================ */

const PAGE_SIZE = 10;

const SOURCE_TONE: Record<string, CellStatusDotTone> = {
  Default: "neutral",
  Edition: "info",
  Override: "accent",
};

type VM = ReturnType<typeof useOverridesViewModel>;
type TFn = (key: string, params?: Record<string, any>) => string;
interface ResolvedFeatureRow {
  id: string;
  featureId: string;
  key: string;
  nameEn: string;
  nameAr: string;
  valueType: string;
  effectiveValue: string;
  source: "Default" | "Edition" | "Override";
}
type OverrideRow = VM["paginatedOverrides"][number];

/**
 * Presentation UI component rendering the overrides view.
 */
export function OverridesView({ tenantId }: { tenantId: string }) {
  useModuleLocales(() => import("../../../../core/locales"), "entitlements-shared");
  const { t } = useI18n();
  const vm = useOverridesViewModel(tenantId);

  if (vm.isLoading) {
    return (
      <LoadingRegion loading={true}>
        <TableSkeleton rows={6} columns={4} />
      </LoadingRegion>
    );
  }

  if (vm.error) {
    return <ErrorMessage message={t("common.error")} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-nx-ink">
          {t("entitlements.overrides.title")}
        </h2>
        <p className="text-nx-ink-2">{t("entitlements.overrides.description")}</p>
      </div>

      <Tabs defaultValue="resolved" className="space-y-4">
        <TabsList>
          <TabsTrigger value="resolved" className="gap-2">
            <Layers className="h-4 w-4" aria-hidden="true" />
            {t("entitlements.overrides.resolvedFeatures")}
          </TabsTrigger>
          <TabsTrigger value="overrides" className="gap-2">
            <Shield className="h-4 w-4" aria-hidden="true" />
            {t("entitlements.overrides.title")}
            {vm.overrides.length > 0 && (
              <Badge variant="secondary" className="ms-1 tabular-nums">
                {vm.overrides.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="resolved">
          <ResolvedFeaturesCard vm={vm} t={t} />
        </TabsContent>

        <TabsContent value="overrides">
          <CurrentOverridesCard vm={vm} t={t} />
        </TabsContent>
      </Tabs>

      <SetOverrideDialog vm={vm} t={t} />
      <CostDialog vm={vm} t={t} />
    </div>
  );
}

/* ============================================
 * RESOLVED FEATURES CARD
 * ============================================ */

function ResolvedFeaturesCard({ vm, t }: { vm: VM; t: TFn }) {
  const { language } = useI18n();

  const resolvedRows = useMemo<ResolvedFeatureRow[]>(
    () =>
      vm.paginatedResolved.map((item) => ({
        id: `resolved-${item.featureId}`,
        featureId: item.featureId,
        key: item.key,
        nameEn: item.nameEn,
        nameAr: item.nameAr,
        valueType: item.valueType,
        effectiveValue: item.effectiveValue,
        source: item.source,
      })),
    [vm.paginatedResolved],
  );

  const columns = useMemo<DataGridColumn<ResolvedFeatureRow>[]>(
    () => [
      {
        key: "featureName",
        label: t("entitlements.features.featureName"),
        priority: "core",
        locked: true,
        minWidth: 200,
        render: (_value, f) => (
          <CellIdentity
            primary={resolveBilingualLabel(f.nameEn, f.nameAr, language)}
            secondary={f.key}
          />
        ),
      },
      {
        key: "valueType",
        label: t("entitlements.features.valueType"),
        priority: "secondary",
        groupable: true,
        minWidth: 110,
        render: (_value, f) => <Badge variant="outline">{f.valueType}</Badge>,
      },
      {
        key: "effectiveValue",
        label: t("entitlements.features.defaultValue"),
        priority: "core",
        minWidth: 120,
        render: (_value, f) =>
          f.valueType === "Boolean" ? (
            <CellStatusDot
              tone={f.effectiveValue === "true" ? "success" : "neutral"}
              label={f.effectiveValue === "true" ? t("tenant.enabled") : t("tenant.disabled")}
            />
          ) : (
            <span className="font-semibold tabular-nums text-nx-ink">{f.effectiveValue}</span>
          ),
      },
      {
        key: "source",
        label: t("entitlements.overrides.source"),
        priority: "core",
        groupable: true,
        minWidth: 120,
        render: (_value, f) => (
          <CellStatusDot
            tone={SOURCE_TONE[f.source] ?? "neutral"}
            label={t(`entitlements.overrides.source${f.source}`)}
          />
        ),
      },
    ],
    [language, t],
  );

  const actions = useMemo<CrudAction<ResolvedFeatureRow>[]>(
    () => [
      {
        label: t("entitlements.overrides.set"),
        icon: <Pencil className="h-4 w-4" aria-hidden="true" />,
        onClick: (f) => vm.openSetOverride(f.featureId, f.key, f.valueType, f.effectiveValue),
      },
    ],
    [t, vm],
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("entitlements.overrides.resolvedFeatures")}</CardTitle>
        <CardDescription>{t("entitlements.overrides.resolvedDesc")}</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <TanStackCrudTable
          key="resolved-features-table"
          tableId="billing.overrides.resolved"
          data={resolvedRows}
          columns={columns}
          actions={actions}
          overrideTableStyle="minimal"
          enableResponsiveColumns
          enableDensityToggle
          searchValue={vm.resolvedSearch}
          onSearch={vm.setResolvedSearch}
          searchPlaceholder={t("common.search")}
          hasActiveFilters={Boolean(vm.resolvedSearch)}
          onClearFilters={() => vm.setResolvedSearch("")}
          emptyLabel={
            vm.resolvedFeatures.length === 0
              ? t("common.noResults")
              : t("common.noResultsForSearch")
          }
          pagination={{
            page: vm.resolvedPage,
            pageSize: PAGE_SIZE,
            totalCount: vm.filteredResolvedCount,
            pagesCount: vm.resolvedTotalPages,
            onPageChange: vm.setResolvedPage,
          }}
        />
      </CardContent>
    </Card>
  );
}

/* ============================================
 * CURRENT OVERRIDES CARD
 * ============================================ */

function CurrentOverridesCard({ vm, t }: { vm: VM; t: TFn }) {
  const totalCostUsd = vm.overrides.reduce((sum, o) => sum + (o.costAmountUsd ?? 0), 0);

  const columns = useMemo<DataGridColumn<OverrideRow>[]>(
    () => [
      {
        key: "featureName",
        label: t("entitlements.features.featureName"),
        priority: "core",
        locked: true,
        minWidth: 180,
        render: (_value, o) => <CellIdentity primary={o.featureName} secondary={o.valueType} />,
      },
      {
        key: "value",
        label: t("entitlements.features.defaultValue"),
        priority: "core",
        minWidth: 120,
        render: (_value, o) =>
          o.valueType === "Boolean" ? (
            <CellStatusDot
              tone={o.value === "true" ? "success" : "neutral"}
              label={o.value === "true" ? t("tenant.enabled") : t("tenant.disabled")}
            />
          ) : (
            <span className="font-semibold tabular-nums text-nx-ink">{o.value}</span>
          ),
      },
      {
        key: "reason",
        label: t("entitlements.overrides.reason"),
        priority: "secondary",
        minWidth: 160,
        render: (_value, o) => <span className="text-sm text-nx-ink-2">{o.reason || "—"}</span>,
      },
      {
        key: "createdAt",
        label: t("common.createdAt"),
        priority: "detail",
        minWidth: 120,
        render: (_value, o) => <CellDate value={o.createdAt} format="medium" muted />,
      },
      {
        key: "costAmountUsd",
        label: t("entitlements.overrides.costAmount"),
        priority: "secondary",
        numeric: true,
        align: "end",
        minWidth: 130,
        render: (_value, o) =>
          o.costAmountUsd != null && o.costAmountUsd > 0 ? (
            <div className="flex flex-col items-end">
              <CellNumeric
                value={o.costAmountUsd}
                format="currency"
                currency="USD"
                tone="positive"
                emphasize
              />
              {o.costReason && (
                <span
                  className="mt-0.5 max-w-[140px] truncate text-xs text-nx-ink-3"
                  title={o.costReason}
                >
                  {o.costReason}
                </span>
              )}
            </div>
          ) : (
            <CellNumeric value={null} />
          ),
      },
    ],
    [t],
  );

  const actions = useMemo<CrudAction<OverrideRow>[]>(
    () => [
      {
        label: t("common.edit"),
        icon: <Pencil className="h-4 w-4" aria-hidden="true" />,
        onClick: (o) => vm.openSetOverride(o.featureId, o.featureName, o.valueType, o.value),
      },
      {
        label: t("entitlements.overrides.setCost"),
        icon: <DollarSign className="h-4 w-4" aria-hidden="true" />,
        onClick: (o) => vm.openCostDialog(o.id),
      },
      {
        label: t("common.delete"),
        variant: "destructive",
        icon: <Trash2 className="h-4 w-4" aria-hidden="true" />,
        disabled: (o) => vm.isRemoving(o.featureId),
        onClick: (o) => vm.removeOverride(o.featureId),
      },
    ],
    [t, vm],
  );

  return (
    <Card>
      <CardHeader className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <CardTitle>{t("entitlements.overrides.title")}</CardTitle>
          <CardDescription>{t("entitlements.overrides.description")}</CardDescription>
        </div>
        {totalCostUsd > 0 && (
          <div className="flex items-center gap-2 rounded-nx-md border border-success/30 bg-success/10 px-3 py-2">
            <DollarSign className="h-4 w-4 text-success" aria-hidden="true" />
            <div className="flex items-baseline gap-1.5 text-sm">
              <span className="text-nx-ink-2">{t("entitlements.overrides.totalCost")}:</span>
              <CellNumeric
                value={totalCostUsd}
                format="currency"
                currency="USD"
                tone="positive"
                emphasize
                className="w-auto"
              />
            </div>
          </div>
        )}
      </CardHeader>
      <CardContent className="p-0">
        <TanStackCrudTable
          key="current-overrides-table"
          tableId="billing.overrides.current"
          data={vm.paginatedOverrides}
          columns={columns}
          actions={actions}
          overrideTableStyle="minimal"
          enableResponsiveColumns
          enableDensityToggle
          emptyLabel={t("entitlements.overrides.noOverrides")}
          pagination={{
            page: vm.overridesPage,
            pageSize: PAGE_SIZE,
            totalCount: vm.overridesCount,
            pagesCount: vm.overridesTotalPages,
            onPageChange: vm.setOverridesPage,
          }}
        />
      </CardContent>
    </Card>
  );
}

/* ============================================
 * SET OVERRIDE DIALOG
 * ============================================ */

function SetOverrideDialog({ vm, t }: { vm: VM; t: TFn }) {
  return (
    <Dialog open={!!vm.editingFeature} onOpenChange={() => vm.closeSetOverride()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("entitlements.overrides.set")}</DialogTitle>
          <DialogDescription>{t("entitlements.overrides.setDesc")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <Label className="text-xs text-nx-ink-3">
              {t("entitlements.features.featureName")}
            </Label>
            <p className="mt-1 text-sm font-medium text-nx-ink">{vm.editingFeature?.featureName}</p>
          </div>

          <div className="space-y-2">
            <Label>{t("entitlements.features.defaultValue")}</Label>
            {vm.editingFeature?.valueType === "Boolean" ? (
              <div className="flex items-center gap-2">
                <Switch
                  checked={vm.overrideValue === "true"}
                  onCheckedChange={(checked) => vm.setOverrideValue(checked ? "true" : "false")}
                />
                <span className="text-sm">
                  {vm.overrideValue === "true" ? t("tenant.enabled") : t("tenant.disabled")}
                </span>
              </div>
            ) : (
              <Input
                type={vm.editingFeature?.valueType === "Numeric" ? "number" : "text"}
                value={vm.overrideValue}
                onChange={(e) => vm.setOverrideValue(e.target.value)}
              />
            )}
          </div>

          <div className="space-y-2">
            <Label>{t("entitlements.overrides.reason")}</Label>
            <Input
              value={vm.overrideReason}
              onChange={(e) => vm.setOverrideReason(e.target.value)}
              placeholder={t("entitlements.overrides.reasonPlaceholder")}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => vm.closeSetOverride()}>
            {t("common.cancel")}
          </Button>
          <Button onClick={vm.submitOverride} loading={vm.isSaving}>
            {t("common.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ============================================
 * COST ADJUSTMENT DIALOG
 * ============================================ */

function CostDialog({ vm, t }: { vm: VM; t: TFn }) {
  return (
    <Dialog
      open={!!vm.costOverrideId}
      onOpenChange={(open) => {
        if (!open) vm.closeCostDialog();
      }}
    >
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("entitlements.overrides.setCost")}</DialogTitle>
          <DialogDescription>{t("entitlements.overrides.setCostDesc")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>{t("entitlements.overrides.costAmount")}</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={vm.costAmount}
              onChange={(e) => vm.setCostAmount(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <div className="space-y-2">
            <Label>{t("entitlements.overrides.costReason")}</Label>
            <Textarea
              value={vm.costReason}
              onChange={(e) => vm.setCostReason(e.target.value)}
              placeholder={t("entitlements.overrides.costReasonPlaceholder")}
              rows={2}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => vm.closeCostDialog()} disabled={vm.isSavingCost}>
            {t("common.cancel")}
          </Button>
          <Button
            onClick={() => vm.submitCost()}
            disabled={!vm.costAmount}
            loading={vm.isSavingCost}
          >
            {vm.isSavingCost ? t("common.saving") : t("common.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
