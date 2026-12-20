import React, { useMemo } from "react";
import type { Row } from "@tanstack/react-table";
import { ChevronDown, ChevronRight, ChevronLeft } from "lucide-react";
import { TableRow, TableCell } from "@core/ui/table";
import { Button } from "@core/ui/button";
import { cn } from "@core/common/utils";
import { useCrudI18n } from "../hooks/useCrudI18n";
import styles from "./datagrid.module.css";
import { buildRowGroups } from "./dataGridUtils";

interface GroupedRowsProps<T extends Record<string, unknown>> {
  rows: Row<T>[];
  groupBy: string;
  groupLabel?: string;
  collapsedGroups: ReadonlySet<string>;
  toggleGroup: (key: string) => void;
  totalColSpan: number;
  renderDataRow: (row: Row<T>, displayIndex: number) => React.ReactNode;
}
export function DataGridGroupedRows<T extends Record<string, unknown>>({
  rows,
  groupBy,
  groupLabel,
  collapsedGroups,
  toggleGroup,
  totalColSpan,
  renderDataRow,
}: GroupedRowsProps<T>) {
  const { t, direction } = useCrudI18n();
  const emptyLabel = t("crud.table.ungrouped", { defaultValue: "Ungrouped" });
  const rowGroups = useMemo(
    () => buildRowGroups(rows, groupBy, emptyLabel),
    [rows, groupBy, emptyLabel],
  );
  let visibleCount = 0;
  const rendered: React.ReactNode[] = [];
  for (const group of rowGroups) {
    const isCollapsed = collapsedGroups.has(group.key);
    const groupStartIndex = visibleCount;
    if (!isCollapsed) visibleCount += group.rows.length;
    rendered.push(
      <React.Fragment key={`group-${group.key}`}>
        <TableRow
          data-testid={`group-divider-${group.key}`}
          className="border-b border-nx-line bg-nx-raised hover:bg-nx-raised"
        >
          <TableCell colSpan={totalColSpan} className="px-3 py-1.5">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-expanded={!isCollapsed}
                onClick={() => toggleGroup(group.key)}
                className={cn(
                  "h-7 min-h-0 gap-1.5 px-2 text-xs font-semibold text-nx-ink",
                  styles.touchRowTarget,
                )}
              >
                {isCollapsed ? (
                  direction === "rtl" ? (
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  )
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {groupLabel && <span className="font-normal text-nx-ink-3">{groupLabel}:</span>}
                <span>{group.label}</span>
              </Button>
              <span className="rounded-full border border-nx-line bg-nx-surface px-2 py-0.5 text-xs font-medium text-nx-ink-2 tabular-nums">
                <bdi dir="ltr">{group.rows.length}</bdi>
              </span>
            </div>
          </TableCell>
        </TableRow>
        {!isCollapsed &&
          group.rows.map((row, rowIdx) => renderDataRow(row, groupStartIndex + rowIdx))}
      </React.Fragment>,
    );
  }
  return rendered;
}
