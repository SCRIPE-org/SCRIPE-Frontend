"use client";
import { Button } from "@core/ui/button";
import { cn } from "@core/common/utils";
import { useCrudI18n } from "../../hooks/useCrudI18n";
import { ArrowDown, ArrowUp, ArrowUpDown, Check } from "lucide-react";
import styles from "../datagrid.module.css";
import type { DataGridToolbarProps } from "../DataGridToolbar";
export function SortOptionsList<TItem>({
  sortableColumns,
  activeSortColumn,
  activeSortDirection,
  onSortSelect,
  closeAfterSelect,
}: Pick<
  DataGridToolbarProps<TItem>,
  "sortableColumns" | "activeSortColumn" | "activeSortDirection" | "onSortSelect"
> & { closeAfterSelect: () => void }) {
  const { t } = useCrudI18n();
  return (
    <div className="space-y-1">
      {sortableColumns.map((col) => {
        const isColActive = Boolean(
          activeSortColumn && activeSortColumn.toLowerCase() === col.key.toLowerCase(),
        );
        const currentDir: "asc" | "desc" = isColActive ? (activeSortDirection ?? "asc") : "asc";
        const nextToggleDir: "asc" | "desc" = isColActive && currentDir === "asc" ? "desc" : "asc";

        return (
          <div
            key={col.key}
            data-active={isColActive ? "true" : undefined}
            className={cn(
              "flex items-center gap-1 rounded-nx-sm px-1.5 py-1 transition-colors duration-nx-micro",
              isColActive ? "bg-nx-accent-wash text-nx-accent" : "hover:bg-nx-hover text-nx-ink",
            )}
          >
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onSortSelect?.(col.key, nextToggleDir);
                closeAfterSelect();
              }}
              className={cn(
                "h-7 flex-1 justify-start gap-2 px-1.5 text-xs font-medium",
                styles.touchRowTarget,
                isColActive
                  ? "text-nx-accent hover:bg-transparent hover:text-nx-accent"
                  : "text-nx-ink hover:bg-transparent",
              )}
            >
              <ArrowUpDown
                className={cn("size-3.5 shrink-0", isColActive && "text-nx-accent")}
                aria-hidden="true"
              />
              <span className="truncate">{col.label}</span>
              {isColActive && (
                <Check className="ms-auto size-3.5 shrink-0 text-nx-accent" aria-hidden="true" />
              )}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`${col.label} (${t("crud.table.sortAsc", { defaultValue: "Ascending" })})`}
              aria-pressed={isColActive && currentDir === "asc"}
              onClick={() => {
                onSortSelect?.(col.key, "asc");
                closeAfterSelect();
              }}
              className={cn(
                "h-6 w-6 p-0",
                isColActive && currentDir === "asc"
                  ? "bg-nx-accent-fill text-nx-on-fill hover:bg-nx-accent-fill"
                  : "text-nx-ink-3 hover:text-nx-ink",
              )}
            >
              <ArrowUp className="size-3" aria-hidden="true" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`${col.label} (${t("crud.table.sortDesc", { defaultValue: "Descending" })})`}
              aria-pressed={isColActive && currentDir === "desc"}
              onClick={() => {
                onSortSelect?.(col.key, "desc");
                closeAfterSelect();
              }}
              className={cn(
                "h-6 w-6 p-0",
                isColActive && currentDir === "desc"
                  ? "bg-nx-accent-fill text-nx-on-fill hover:bg-nx-accent-fill"
                  : "text-nx-ink-3 hover:text-nx-ink",
              )}
            >
              <ArrowDown className="size-3" aria-hidden="true" />
            </Button>
          </div>
        );
      })}
    </div>
  );
}
