import { Button } from "@core/ui/button";
import { cn } from "@core/common/utils";
import type { useCrudI18n } from "../hooks/useCrudI18n";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@core/ui/dropdown-menu";
import { Badge } from "@core/ui/badge";
import { Skeleton } from "@core/ui/skeleton";
import { Bookmark, Check, Plus, Settings2, ChevronDown } from "lucide-react";
import type { CrudSavedView } from "../types";

interface Props {
  placement: "tabs" | "toolbar";
  views?: readonly CrudSavedView[];
  activeSavedView?: CrudSavedView;
  handleSelectSavedView: (view: CrudSavedView) => void;
  onCreate?: () => void;
  onManage?: () => void;
  t: ReturnType<typeof useCrudI18n>["t"];
  isInitialLoading: boolean;
  intlLocale: string;
}

export function CrudSavedViewsMenu({
  placement,
  views,
  activeSavedView,
  handleSelectSavedView,
  onCreate,
  onManage,
  t,
  isInitialLoading,
  intlLocale,
}: Props) {
  const savedViewMenuContent = (
    <DropdownMenuContent align="end" className="min-w-[220px]">
      <DropdownMenuLabel className="text-xs text-nx-ink-3">
        {t("crud.savedViews.title", { defaultValue: "Saved views" })}
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      {views?.map((view) => {
        const isSelected = activeSavedView?.id === view.id;
        return (
          <DropdownMenuItem
            key={view.id}
            onClick={() => handleSelectSavedView(view)}
            className={cn(
              "flex items-center justify-between gap-2 text-xs",
              isSelected && "bg-nx-accent-wash font-semibold text-nx-accent",
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              <Bookmark
                className={cn("size-3.5 shrink-0", isSelected ? "text-nx-accent" : "text-nx-ink-3")}
                aria-hidden="true"
              />
              <span className="truncate">{view.label}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              {isInitialLoading && typeof view.count === "number" ? (
                <Skeleton shape="chip" className="h-4 w-7" />
              ) : (
                typeof view.count === "number" &&
                Number.isFinite(view.count) && (
                  <Badge
                    variant="neutral"
                    className="rounded-full px-1.5 py-0 text-[11px] tabular-nums"
                  >
                    {view.count.toLocaleString(intlLocale)}
                  </Badge>
                )
              )}
              {isSelected && (
                <Check className="size-3.5 shrink-0 text-nx-accent" aria-hidden="true" />
              )}
            </span>
          </DropdownMenuItem>
        );
      })}
      {(onCreate || onManage) && (
        <>
          <DropdownMenuSeparator />
          {onCreate && (
            <DropdownMenuItem onClick={onCreate} className="gap-2 text-xs">
              <Plus className="size-3.5 text-nx-ink-3" aria-hidden="true" />
              <span>{t("crud.savedViews.create", { defaultValue: "Save current view" })}</span>
            </DropdownMenuItem>
          )}
          {onManage && (
            <DropdownMenuItem onClick={onManage} className="gap-2 text-xs">
              <Settings2 className="size-3.5 text-nx-ink-3" aria-hidden="true" />
              <span>{t("crud.savedViews.manage", { defaultValue: "Manage saved views" })}</span>
            </DropdownMenuItem>
          )}
        </>
      )}
    </DropdownMenuContent>
  );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {placement === "tabs" ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-testid="crud-saved-views-trigger"
            className="h-7 gap-1.5 px-2 text-xs font-medium text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink"
          >
            <Bookmark className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
            <span>{t("crud.savedViews.title", { defaultValue: "Saved views" })}</span>
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="crud-saved-views-trigger"
            className="h-8 gap-1.5 border-nx-line bg-nx-ground px-2.5 text-xs text-nx-ink hover:bg-nx-hover"
          >
            <Bookmark className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
            <span className="hidden text-nx-ink-3 sm:inline">
              {t("crud.savedViews.label", { defaultValue: "Saved view" })}
            </span>
            <span className="max-w-[140px] truncate font-semibold text-nx-ink">
              {activeSavedView?.label ??
                t("crud.savedViews.selectPlaceholder", { defaultValue: "Select view" })}
            </span>
            <ChevronDown className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
          </Button>
        )}
      </DropdownMenuTrigger>
      {savedViewMenuContent}
    </DropdownMenu>
  );
}
