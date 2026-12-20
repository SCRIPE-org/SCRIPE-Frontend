"use client";

import * as React from "react";
import { MoreHorizontal, Pencil } from "lucide-react";
import { cn } from "@core/common/utils";
import { Button } from "@core/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@core/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@core/ui/sheet";
import { useCrudI18n } from "../hooks/useCrudI18n";

export interface CrudDetailDrawerAction<TItem = unknown> {
  label: string;
  onClick?: (item: TItem) => void | Promise<void>;
  variant?: "default" | "ghost" | "destructive" | "outline" | "secondary";
  className?: string;
  icon?: React.ReactNode;
  show?: (item: TItem) => boolean;
  disabled?: (item: TItem) => boolean;
  loading?: boolean;
  tooltip?: string;
}

export interface CrudDetailDrawerProps<TItem = unknown> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: TItem | null;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: CrudDetailDrawerAction<TItem>[];
  onEdit?: () => void;
  editLabel?: string;
  children?: React.ReactNode;
}

/**
 * Right-side detail inspector drawer on desktop (`sm:max-w-lg`) and full-height
 * mobile detail sheet on `< md`, matching the SCRIPE Data Workbench pattern with
 * sticky `More` and Signal-Lime `Edit` footer controls.
 */
export function CrudDetailDrawer<TItem = unknown>({
  open,
  onOpenChange,
  item,
  title,
  subtitle,
  actions,
  onEdit,
  editLabel,
  children,
}: CrudDetailDrawerProps<TItem>) {
  const { t, direction } = useCrudI18n();

  const visibleActions = React.useMemo(() => {
    if (!item || !actions || actions.length === 0) return [];
    return actions.filter((action) => !action.show || action.show(item));
  }, [actions, item]);

  const showFooter = Boolean(onEdit) || visibleActions.length > 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="end"
        dir={direction}
        data-testid="crud-detail-drawer"
        className="flex h-full max-h-[100dvh] w-full flex-col gap-0 overflow-hidden rounded-none p-0 sm:max-w-lg md:rounded-s-nx-lg"
      >
        <div className="shrink-0 border-b border-nx-line px-6 py-4 pe-12">
          <SheetTitle className="truncate text-lg font-bold tracking-tight text-nx-ink">
            {title}
          </SheetTitle>
          {subtitle ? (
            <SheetDescription className="mt-0.5 truncate text-xs text-nx-ink-3">
              {subtitle}
            </SheetDescription>
          ) : (
            <SheetDescription className="sr-only">
              {t("common.details", { defaultValue: "Details" })}
            </SheetDescription>
          )}
        </div>

        <div className="custom-scrollbar flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-6 py-5">
          {children}
        </div>

        {showFooter && item && (
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-nx-line bg-nx-popover px-6 py-4">
            <CrudRecordActions
              item={item}
              visibleActions={visibleActions}
              onEdit={onEdit}
              editLabel={editLabel}
            />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
export function CrudRecordActions<T>({
  item,
  visibleActions,
  onEdit,
  editLabel,
}: {
  item: T;
  visibleActions: readonly CrudDetailDrawerAction<T>[];
  onEdit?: () => void;
  editLabel?: string;
}) {
  const { t } = useCrudI18n();
  return (
    <>
      {visibleActions.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="crud-detail-drawer-more"
              className="h-10 gap-2 border-nx-line-hi bg-nx-surface px-4 text-sm font-medium text-nx-ink hover:bg-nx-hover"
            >
              <MoreHorizontal className="size-4 text-nx-ink-2" aria-hidden="true" />
              <span>{t("common.more", { defaultValue: "More" })}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-[180px]">
            {visibleActions.map((action, index) => (
              <DropdownMenuItem
                key={`${action.label}-${index}`}
                disabled={action.loading || action.disabled?.(item)}
                title={action.tooltip}
                onClick={() => void action.onClick?.(item)}
                className={cn(
                  "gap-2 text-xs",
                  action.variant === "destructive" && "text-nx-danger focus:text-nx-danger",
                  action.className,
                )}
              >
                {action.icon && (
                  <span className="shrink-0" aria-hidden="true">
                    {action.icon}
                  </span>
                )}
                <span>{action.label}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {onEdit && (
        <Button
          type="button"
          variant="default"
          size="sm"
          data-testid="crud-detail-drawer-edit"
          onClick={onEdit}
          className="ms-auto h-10 gap-2 px-5 text-sm font-semibold"
        >
          <Pencil className="size-4" aria-hidden="true" />
          <span>{editLabel ?? t("common.edit", { defaultValue: "Edit" })}</span>
        </Button>
      )}
    </>
  );
}
