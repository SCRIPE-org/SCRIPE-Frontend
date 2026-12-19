/* eslint-disable react-hooks/exhaustive-deps */
/**
 * Editions View
 *
 * CRUD view for managing subscription editions (plans).
 */
"use client";

import { useMemo } from "react";
import { useRouter } from "@core/routing/navigation";
import { GenericCrudView } from "@core/crud/components/generic-crud-view";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import { CellIdentity, CellStatusDot, CellNumeric, CellDate } from "@core/crud";
import { useEditionsViewModel } from "../viewmodels/useEditionsViewModel";
import { useI18n } from "@core/providers/i18n-provider";
import type { Edition } from "../../domain/entities/Edition";
import { Badge } from "@core/ui/badge";
import { Pencil, Trash2, Eye, Settings2, Columns, AlertCircle } from "lucide-react";
import { useModuleLocales } from "@core/hooks/use-module-locales";

/**
 * Presentation UI component rendering the editions view.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*). Coordinates text fields, submit indicators, and validation warning messages.
 */
export function EditionsView() {
  useModuleLocales(() => import("../../../locales"), "editions");
  const { t, language } = useI18n();
  const vm = useEditionsViewModel();
  const router = useRouter();

  const config: CrudConfig<Edition> = useMemo(
    () => ({
      titleKey: "entitlements.editions.title",
      subtitleKey: "entitlements.editions.description",
      resource: "editions",
      integratedToolbar: true,
      enableColumnResizing: true,
      enableDensityToggle: true,
      stickyActions: true,
      customActions: [
        {
          label: t("entitlements.editions.comparison.heroTitle"),
          onClick: async () => {
            router.push("/entitlements/editions/compare");
          },
          variant: "outline" as const,
          icon: <Columns className="h-4 w-4" />,
        },
      ],
      onCreateClick: () => router.push("/entitlements/editions/create"),
      columns: [
        {
          key: "name",
          label: t("entitlements.editions.editionName"),
          priority: "core",
          sortable: true,
          render: (_val: unknown, edition: Edition) => (
            <CellIdentity primary={edition.name} secondary={edition.getDisplayName(language)} />
          ),
        },
        {
          key: "displayName",
          label: t("entitlements.editions.displayName"),
          priority: "secondary",
          render: (_val: unknown, edition: Edition) => edition.getDisplayName(language),
        },
        {
          key: "features",
          label: t("entitlements.editions.featureCount"),
          priority: "secondary",
          numeric: true,
          align: "end",
          render: (_val: unknown, edition: Edition) => <CellNumeric value={edition.featureCount} />,
        },
        {
          key: "category",
          label: t("entitlements.features.category"),
          priority: "secondary",
          groupable: true,
          render: (_val: unknown, edition: Edition) =>
            edition.category ? (
              <Badge variant="secondary">{edition.category}</Badge>
            ) : (
              <span className="text-nx-ink-3">—</span>
            ),
        },
        {
          key: "baseMonthlyPriceUsd",
          label: t("entitlements.pricing.price"),
          priority: "core",
          numeric: true,
          align: "end",
          render: (_val: unknown, edition: Edition) => {
            const price = edition.baseMonthlyPriceUsd;
            if (price == null || price === 0) {
              return <CellNumeric value={null} />;
            }
            return (
              <CellNumeric
                value={price}
                format="currency"
                currency="USD"
                minimumFractionDigits={0}
                maximumFractionDigits={0}
                tone="positive"
                suffix="/mo"
                emphasize
              />
            );
          },
        },
        {
          key: "isRetired",
          label: t("entitlements.editions.status"),
          priority: "core",
          render: (_val: unknown, edition: Edition) => (
            <div className="flex flex-wrap items-center gap-1.5">
              <CellStatusDot
                tone={edition.isRetired ? "danger" : "success"}
                label={edition.isRetired ? t("entitlements.editions.retired") : t("common.active")}
              />
              {edition.isInternal && (
                <Badge variant="info">{t("entitlements.editions.internalBadge")}</Badge>
              )}
            </div>
          ),
        },
        {
          key: "createdAt",
          label: t("common.createdAt"),
          priority: "detail",
          render: (value: string) => <CellDate value={value} format="medium" muted />,
        },
      ],
      getItemDisplayName: (edition: Edition) => edition.getDisplayName(language),
      deleteService: (id: string) => vm.deleteItem(id),
      getActions: (
        vmInstance: ReturnType<typeof useEditionsViewModel>,
        tFn: (key: string) => string,
        handleDeleteFn: ((item: Edition) => void) | undefined,
      ): CrudAction<Edition>[] => [
        {
          label: tFn("common.view"),
          onClick: (item: Edition) => router.push(`/entitlements/editions/${item.id}/overview`),
          variant: "ghost" as const,
          icon: <Eye className="h-4 w-4" />,
        },
        {
          label: tFn("common.edit"),
          onClick: (item: Edition) => router.push(`/entitlements/editions/${item.id}/edit`),
          variant: "ghost" as const,
          icon: <Pencil className="h-4 w-4" />,
          show: (item: Edition) => !item.isInternal,
        },
        {
          label: tFn("entitlements.editions.manageFeatures"),
          onClick: (item: Edition) => vmInstance.navigateToFeatures(item.id),
          variant: "ghost" as const,
          icon: <Settings2 className="h-4 w-4" />,
        },
        {
          label: tFn("common.delete"),
          onClick: (item: Edition) => handleDeleteFn?.(item),
          variant: "ghost" as const,
          className: "text-destructive hover:text-destructive/80",
          icon: <Trash2 className="h-4 w-4" />,
          show: (item: Edition) => !item.isSystem && !item.isInternal,
        },
      ],
    }),
    [t, vm, language],
  );

  return (
    <>
      {vm.allEditionsError && (
        <div className="mb-4 flex items-center gap-2 rounded-nx-md border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-nx-warning-strong">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{t("entitlements.editions.allEditionsLoadError")}</span>
        </div>
      )}
      <GenericCrudView viewModel={vm} config={config} />
    </>
  );
}
