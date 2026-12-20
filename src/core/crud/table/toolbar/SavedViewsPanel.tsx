"use client";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { cn } from "@core/common/utils";
import { useCrudI18n } from "../../hooks/useCrudI18n";
import { Bookmark, Check, Plus, Trash2 } from "lucide-react";
import styles from "../datagrid.module.css";
import type { DataGridToolbarProps } from "../DataGridToolbar";
export function SavedViewsPanel<TItem>({
  savedViews = [],
  activeSavedViewId = null,
  onApplySavedView,
  onSaveNewView,
  onDeleteSavedView,
  closeOnSelect,
  newSavedViewName,
  setNewSavedViewName,
}: Pick<
  DataGridToolbarProps<TItem>,
  "savedViews" | "activeSavedViewId" | "onApplySavedView" | "onSaveNewView" | "onDeleteSavedView"
> & {
  closeOnSelect: () => void;
  newSavedViewName: string;
  setNewSavedViewName: (name: string) => void;
}) {
  const { t } = useCrudI18n();
  return (
    <div data-testid="datagrid-saved-views-panel" className="flex flex-col gap-2.5">
      {onSaveNewView && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = newSavedViewName.trim();
            if (!trimmed) return;
            onSaveNewView(trimmed);
            setNewSavedViewName("");
          }}
          className="flex items-center gap-1.5"
        >
          <Input
            data-testid="datagrid-save-view-input"
            value={newSavedViewName}
            onChange={(e) => setNewSavedViewName(e.target.value)}
            placeholder={t("crud.table.saveViewPlaceholder", { defaultValue: "View name..." })}
            aria-label={t("crud.table.saveViewPlaceholder", { defaultValue: "View name..." })}
            className="h-8 flex-1 text-xs"
          />
          <Button
            type="submit"
            size="sm"
            data-testid="datagrid-save-view-submit"
            disabled={!newSavedViewName.trim()}
            className={cn("h-8 gap-1 px-2.5 text-xs", styles.touchRowTarget)}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>{t("crud.table.saveViewButton", { defaultValue: "Save" })}</span>
          </Button>
        </form>
      )}

      <div className="custom-scrollbar max-h-[220px] space-y-1 overflow-y-auto">
        {savedViews.length === 0 ? (
          <p className="py-3 text-center text-xs text-nx-ink-3">
            {t("crud.table.noSavedViewsYet", { defaultValue: "No saved views yet." })}
          </p>
        ) : (
          savedViews.map((view) => {
            const isActive = activeSavedViewId === view.id;
            return (
              <div
                key={view.id}
                data-testid={`datagrid-saved-view-item-${view.id}`}
                className={cn(
                  "flex items-center justify-between gap-1 rounded-nx-sm px-1.5 py-1",
                  isActive ? "bg-nx-accent-wash text-nx-accent" : "hover:bg-nx-hover",
                )}
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    onApplySavedView?.(view);
                    closeOnSelect();
                  }}
                  className={cn(
                    "h-7 flex-1 justify-start gap-2 px-1.5 text-xs font-medium",
                    styles.touchRowTarget,
                    isActive ? "text-nx-accent" : "text-nx-ink",
                  )}
                >
                  <Bookmark className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{view.name}</span>
                  {isActive && <Check className="ms-auto size-3.5 shrink-0" aria-hidden="true" />}
                </Button>
                {onDeleteSavedView && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    data-testid={`datagrid-delete-saved-view-${view.id}`}
                    onClick={() => onDeleteSavedView(view.id)}
                    aria-label={t("crud.table.deleteSavedView", {
                      name: view.name,
                      defaultValue: `Delete view ${view.name}`,
                    })}
                    className={cn(
                      "h-6 w-6 shrink-0 p-0 text-nx-ink-3 hover:text-nx-danger",
                      styles.touchTarget,
                    )}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </Button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
