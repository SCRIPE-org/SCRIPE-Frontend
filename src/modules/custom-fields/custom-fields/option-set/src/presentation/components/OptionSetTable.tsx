"use client";

import { useMemo } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { TanStackCrudTable, CellStatusDot, type DataGridColumn } from "@core/crud";
import type { OptionSet } from "../../domain/entities/OptionSet";

/**
 * Props for {@link OptionSetTable}.
 */
export interface OptionSetTableProps {
  sets: readonly OptionSet[];
  selectedSetId: string | null;
  onSelectSet: (id: string) => void;
  canUpdateSet: (set: OptionSet) => boolean;
  canDeleteSet: (set: OptionSet) => boolean;
  onEditSet: (id: string) => void;
  onDeleteSet: (set: OptionSet) => void;
  language: string;
  sortColumn?: string;
  sortDirection?: "asc" | "desc";
  onSortChange?: (column: string, direction: "asc" | "desc") => void;
  onRefresh?: () => void;
}

/**
 * Option sets catalog table backed by `TanStackCrudTable`, preserving
 * `selectedRowId`, row-qualified edit/delete buttons, and accessibility contracts.
 */
export function OptionSetTable({
  sets,
  selectedSetId,
  onSelectSet,
  canUpdateSet,
  canDeleteSet,
  onEditSet,
  onDeleteSet,
  language,
  sortColumn,
  sortDirection,
  onSortChange,
  onRefresh,
}: OptionSetTableProps) {
  const { t } = useI18n();

  const columns = useMemo<DataGridColumn<OptionSet>[]>(
    () => [
      {
        key: "label",
        label: t("optionSet.columns.label"),
        priority: "core",
        sortable: true,
        locked: true,
        render: (_value, set) => {
          const label = set.displayLabel(language);
          const secondaryLabel =
            language === "ar"
              ? set.labelEn !== label
                ? set.labelEn
                : null
              : set.labelAr && set.labelAr !== label
                ? set.labelAr
                : null;
          const isSelected = selectedSetId === set.id;

          return (
            <div className="min-w-0">
              <Button
                type="button"
                variant="link"
                size="sm"
                className="h-auto p-0 text-start font-medium"
                onClick={() => onSelectSet(set.id)}
                aria-pressed={isSelected}
              >
                {label}
              </Button>
              {secondaryLabel ? (
                <p className="text-xs text-nx-ink-3">{secondaryLabel}</p>
              ) : null}
            </div>
          );
        },
      },
      {
        key: "stableKey",
        label: t("optionSet.columns.stableKey"),
        priority: "core",
        sortable: true,
        render: (_value, set) => (
          <code className="font-mono text-xs text-nx-ink-2" dir="ltr">
            {set.stableKey}
          </code>
        ),
      },
      {
        key: "description",
        label: t("optionSet.columns.description"),
        priority: "secondary",
        render: (_value, set) =>
          set.description ? (
            <span className="text-sm text-nx-ink-2">{set.description}</span>
          ) : (
            <span className="text-sm text-nx-ink-3">{t("common.none")}</span>
          ),
      },
      {
        key: "scope",
        label: t("optionSet.columns.scope"),
        priority: "secondary",
        render: (_value, set) => (
          <div className="flex flex-wrap gap-1">
            {set.isSystemManaged ? (
              <Badge variant="warning">{t("optionSet.badge.systemManaged")}</Badge>
            ) : null}
            {set.isPlatformOwned ? (
              <Badge variant="info">{t("optionSet.badge.platformOwned")}</Badge>
            ) : null}
          </div>
        ),
      },
      {
        key: "versions",
        label: t("optionSet.columns.versions"),
        priority: "secondary",
        sortable: true,
        numeric: true,
        align: "start",
        render: (_value, set) => (
          <span className="text-sm tabular-nums text-nx-ink-2">
            {t("optionSet.values.versionCount", { count: set.versionCount })}
          </span>
        ),
      },
      {
        key: "publishedVersion",
        label: t("optionSet.columns.publishedVersion"),
        priority: "core",
        sortable: true,
        render: (_value, set) =>
          set.publishedVersionNumber !== null ? (
            <CellStatusDot
              tone="success"
              label={t("optionSet.values.publishedVersionNumber", {
                number: set.publishedVersionNumber,
              })}
            />
          ) : (
            <span className="text-sm text-nx-ink-3">
              {t("optionSet.values.noPublishedVersion")}
            </span>
          ),
      },
      {
        key: "actions",
        label: t("common.actions"),
        priority: "core",
        align: "end",
        render: (_value, set) => {
          const label = set.displayLabel(language);
          const canUpdate = canUpdateSet(set);
          const canDelete = canDeleteSet(set);

          return (
            <div className="flex items-center justify-end gap-1">
              {canUpdate ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onEditSet(set.id)}
                  aria-label={`${t("common.edit")} ${label}`}
                >
                  {t("common.edit")}
                </Button>
              ) : null}
              {canDelete ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive/80"
                  onClick={() => onDeleteSet(set)}
                  aria-label={`${t("common.delete")} ${label}`}
                >
                  {t("common.delete")}
                </Button>
              ) : null}
            </div>
          );
        },
      },
    ],
    [canDeleteSet, canUpdateSet, language, onDeleteSet, onEditSet, onSelectSet, selectedSetId, t]
  );

  return (
    <TanStackCrudTable
      tableId="custom-fields.option-sets"
      data={[...sets]}
      columns={columns}
      selectedRowId={selectedSetId}
      hidePagination
      enableColumnVisibility
      enableDensityToggle
      enableResponsiveColumns
      sortColumn={sortColumn}
      sortDirection={sortDirection}
      onSortChange={onSortChange}
      onRefresh={onRefresh}
    />
  );
}
