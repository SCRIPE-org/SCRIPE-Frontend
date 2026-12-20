import { useRef } from "react";
import { usePermissions } from "@core/hooks/use-permission";
import { cn } from "@core/common/utils";
import { Button } from "@core/ui/button";
import { Skeleton } from "@core/ui/skeleton";
import { MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@core/ui/dropdown-menu";
import { isPresentationModeMenuAction } from "./dataGridFlsAndExport";
import type { CrudAction } from "../crud-columns-actions";
import type { TanStackCrudTableProps } from "./types";
import styles from "./datagrid.module.css";

type ActionOptions<T> = Pick<
  TanStackCrudTableProps<T>,
  "actions" | "renderActions" | "renderRowActionButtons" | "loading"
> & { filteredData: readonly T[]; label: string };

export function useDataGridRowActions<T>({
  actions,
  renderActions,
  renderRowActionButtons,
  loading,
  filteredData,
  label,
}: ActionOptions<T>) {
  const { has } = usePermissions();
  // Direct table callers and custom mobile cards need the same permission filtering as CRUD screens.
  const authorizedRowActions = actions?.filter(
    (action) =>
      (!action.requiredPermission || has(action.requiredPermission)) &&
      !isPresentationModeMenuAction(action),
  );
  const customActionRenderer = renderActions ?? renderRowActionButtons;
  const hasVisibleActions =
    Boolean(customActionRenderer) ||
    Boolean(
      authorizedRowActions &&
      authorizedRowActions.length > 0 &&
      (loading ||
        filteredData.length === 0 ||
        filteredData.some((item) =>
          authorizedRowActions.some((action) => !action.show || action.show(item)),
        )),
    );

  function renderRowActionControl(rowItem: T, visible?: CrudAction<T>[]) {
    if (customActionRenderer) return customActionRenderer(rowItem);
    const visibleRowActions =
      visible ?? authorizedRowActions?.filter((action) => !action.show || action.show(rowItem));
    if (!visibleRowActions?.length) return null;
    return (
      <DataGridRowActions rowItem={rowItem} visibleRowActions={visibleRowActions} label={label} />
    );
  }
  return { authorizedRowActions, customActionRenderer, hasVisibleActions, renderRowActionControl };
}

function DataGridRowActions<T>({
  rowItem,
  visibleRowActions,
  label,
}: {
  rowItem: T;
  visibleRowActions: CrudAction<T>[];
  label: string;
}) {
  const rowMenuActionPendingRef = useRef(false);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          className={cn("h-8 w-8 p-0", styles.touchTarget)}
          aria-label={label}
        >
          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="min-w-[160px]"
        onCloseAutoFocus={(e) => {
          const hasOpenOverlay = Boolean(
            document.querySelector('[role="dialog"], [role="alertdialog"]'),
          );
          const shouldPreserveOverlayFocus = rowMenuActionPendingRef.current && hasOpenOverlay;
          rowMenuActionPendingRef.current = false;
          if (shouldPreserveOverlayFocus) {
            e.preventDefault();
          }
        }}
      >
        {visibleRowActions.map((action, actionIndex) => (
          <DropdownMenuItem
            key={actionIndex}
            onClick={() => {
              if (action.loading || action.disabled?.(rowItem)) return;
              rowMenuActionPendingRef.current = true;
              action.onClick?.(rowItem);
            }}
            disabled={action.loading || action.disabled?.(rowItem)}
            title={action.tooltip}
            className={cn(
              action.variant === "destructive" && "text-nx-danger focus:text-nx-danger",
              action.className,
            )}
          >
            {action.loading ? (
              <Skeleton shape="circle" className="me-2 size-3.5 shrink-0" />
            ) : (
              action.icon && (
                <span className="me-2" aria-hidden="true">
                  {action.icon}
                </span>
              )
            )}
            <span className="font-medium">{action.label}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
