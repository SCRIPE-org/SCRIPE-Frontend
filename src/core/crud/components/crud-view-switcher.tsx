import { Button } from "@core/ui/button";
import { cn } from "@core/common/utils";
import type { useCrudI18n } from "../hooks/useCrudI18n";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@core/ui/dropdown-menu";
import {
  Columns3,
  LayoutGrid,
  Calendar as CalendarIcon,
  PanelLeft,
  Table2,
  ChevronDown,
  Check,
} from "lucide-react";
import type { CrudViewMode } from "../crud-columns-actions";

interface Props {
  availableViewModes: readonly CrudViewMode[];
  activeViewMode: CrudViewMode;
  setActiveViewMode: (mode: CrudViewMode) => void;
  hasUnderlineTabsRow: boolean;
  isIntegratedToolbar: boolean;
  t: ReturnType<typeof useCrudI18n>["t"];
  className?: string;
  mobile?: boolean;
}

const renderViewModeIcon = (mode: CrudViewMode, className: string): React.ReactNode => {
  switch (mode) {
    case "Kanban":
      return <Columns3 className={className} aria-hidden="true" />;
    case "CardGrid":
      return <LayoutGrid className={className} aria-hidden="true" />;
    case "Calendar":
      return <CalendarIcon className={className} aria-hidden="true" />;
    case "SplitPane":
      return <PanelLeft className={className} aria-hidden="true" />;
    default:
      return <Table2 className={className} aria-hidden="true" />;
  }
};

export function CrudViewSwitcher({
  availableViewModes,
  activeViewMode,
  setActiveViewMode,
  hasUnderlineTabsRow,
  isIntegratedToolbar,
  t,
  className,
  mobile,
}: Props) {
  if (availableViewModes.length <= 1) return null;
  function getViewModeLabel(mode: CrudViewMode): string {
    switch (mode) {
      case "Table":
        return t("crud.views.table", { defaultValue: "Table" });
      case "Kanban":
        return t("crud.views.kanban", { defaultValue: "Kanban" });
      case "CardGrid":
        return t("crud.views.cardGrid", { defaultValue: "Card Grid" });
      case "Calendar":
        return t("crud.views.calendar", { defaultValue: "Calendar" });
      case "SplitPane":
        return t("crud.views.splitPane", { defaultValue: "Split Pane" });
      default:
        return mode;
    }
  }
  if (mobile)
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="crud-mobile-view-trigger"
            className="h-9 gap-1.5 border-nx-line bg-nx-surface px-2.5 text-xs font-medium text-nx-ink hover:bg-nx-hover"
          >
            {renderViewModeIcon(activeViewMode, "size-3.5 shrink-0 text-nx-ink-2")}
            <span>{getViewModeLabel(activeViewMode)}</span>
            <ChevronDown className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-[160px]">
          {availableViewModes.map((mode) => {
            const active = activeViewMode === mode;
            return (
              <DropdownMenuItem
                key={mode}
                onClick={() => setActiveViewMode(mode)}
                className={cn(
                  "flex items-center justify-between gap-2 text-xs",
                  active && "bg-nx-accent-wash font-semibold text-nx-accent",
                )}
              >
                <span className="flex items-center gap-2">
                  {renderViewModeIcon(mode, "size-3.5 shrink-0")}
                  <span>{getViewModeLabel(mode)}</span>
                </span>
                {active && (
                  <Check className="size-3.5 shrink-0 text-nx-accent" aria-hidden="true" />
                )}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    );

  return (
    <fieldset
      className={cn(
        "m-0 max-w-full min-w-0 flex-wrap items-center rounded-nx-md border border-nx-line bg-nx-ground p-0.5",
        hasUnderlineTabsRow ? "hidden md:inline-flex" : "inline-flex",
        className,
      )}
      aria-label={t("crud.views.switcherLabel", { defaultValue: "View mode switcher" })}
    >
      {availableViewModes.map((mode) => {
        const active = activeViewMode === mode;
        const modeLabel = getViewModeLabel(mode);
        return (
          <Button
            key={mode}
            type="button"
            variant="ghost"
            size="sm"
            aria-label={modeLabel}
            title={modeLabel}
            aria-pressed={active}
            onClick={() => setActiveViewMode(mode)}
            data-testid={`toggle-${mode.toLowerCase()}-view`}
            className={cn(
              isIntegratedToolbar
                ? "min-h-8 h-8 px-2 xl:px-2.5 text-xs"
                : "min-h-[36px] h-9 px-3 text-xs",
              "border",
              active
                ? "border-[color:color-mix(in_srgb,var(--nx-accent)_40%,transparent)] bg-nx-accent-wash font-semibold text-nx-accent hover:bg-nx-accent-wash hover:text-nx-accent"
                : "border-transparent text-nx-ink-2 hover:text-nx-ink",
            )}
          >
            {renderViewModeIcon(
              mode,
              cn("h-3.5 w-3.5", isIntegratedToolbar ? "xl:me-1.5" : "me-1.5"),
            )}
            <span className={cn(isIntegratedToolbar ? "hidden xl:inline" : "inline")}>
              {modeLabel}
            </span>
          </Button>
        );
      })}
    </fieldset>
  );
}
