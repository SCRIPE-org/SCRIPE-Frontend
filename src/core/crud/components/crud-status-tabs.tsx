"use client";

import * as React from "react";
import { Bookmark, Check, ChevronDown, Plus, Settings2 } from "lucide-react";
import { cn, resolveIntlLocale } from "@core/common/utils";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Skeleton } from "@core/ui/skeleton";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@core/ui/sheet";
import { useCrudI18n } from "../hooks/useCrudI18n";

export type CrudStatusTabTone = "neutral" | "success" | "warning" | "danger" | "info";
export type CrudStatusTabVariant = "pills" | "underline";

export interface CrudStatusTabItem {
  key: string;
  label: React.ReactNode;
  count?: number;
  tone?: CrudStatusTabTone;
  disabled?: boolean;
}

export interface CrudStatusTabsProps {
  tabs: CrudStatusTabItem[];
  activeKey: string;
  onChange: (key: string) => void;
  /**
   * Visual presentation:
   * - `"pills"` (default — backwards-compatible flat-matte pill bar)
   * - `"underline"` (ref_02.webp full-width border-b bar with 2px Signal Lime active bottom rule)
   */
  variant?: CrudStatusTabVariant;
  /** Optional trailing slot inside tab strip (e.g., `Summary v` + `Saved views` trigger) */
  trailingAction?: React.ReactNode;
  /** Optional mobile trailing slot beside the `< md` `[All ... · N v]` trigger (e.g., compact view switcher). */
  mobileTrailingAction?: React.ReactNode;
  /** Optional heading inside the `< md` Saved Views / Status bottom sheet. */
  mobileSheetTitle?: React.ReactNode;
  /** Optional action to save current view inside the `< md` bottom sheet. */
  onCreateSavedView?: () => void;
  /** Optional action to manage saved views inside the `< md` bottom sheet. */
  onManageSavedViews?: () => void;
  /** When `true`, renders skeleton placeholders instead of count badges so initial load never fabricates `0`. */
  loading?: boolean;
  className?: string;
}

const TONE_DOT: Record<CrudStatusTabTone, string> = {
  neutral: "bg-nx-ink-3",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-destructive",
  info: "bg-info",
};

const TONE_BADGE: Record<CrudStatusTabTone, "neutral" | "success" | "warning" | "danger" | "info"> =
  {
    neutral: "neutral",
    success: "success",
    warning: "warning",
    danger: "danger",
    info: "info",
  };

function findNextEnabledTabIndex(
  tabs: CrudStatusTabItem[],
  startIndex: number,
  step: 1 | -1,
): number | null {
  for (let offset = 1; offset <= tabs.length; offset++) {
    const candidate = (startIndex + offset * step + tabs.length) % tabs.length;
    if (!tabs[candidate]?.disabled) {
      return candidate;
    }
  }
  return null;
}

/**
 * Counted status filter bar for CRUD workspaces.
 * Uses flat-matte Nexus tokens with WCAG AA contrast across Dark and Light themes.
 */
export function CrudStatusTabs({
  tabs,
  activeKey,
  onChange,
  variant = "pills",
  trailingAction,
  mobileTrailingAction,
  mobileSheetTitle,
  onCreateSavedView,
  onManageSavedViews,
  loading = false,
  className,
}: CrudStatusTabsProps) {
  const { t, direction, language } = useCrudI18n();
  const intlLocale = resolveIntlLocale(language ?? "en");
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false);

  if (!tabs || tabs.length === 0) {
    return null;
  }

  const isRtl = direction === "rtl";
  const hasEnabledActive = tabs.some((tab) => tab.key === activeKey && !tab.disabled);
  const firstEnabledIndex = tabs.findIndex((tab) => !tab.disabled);
  const activeTab = tabs.find((tab) => tab.key === activeKey) ?? tabs[0];

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (tabs.length <= 1) return;
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = findNextEnabledTabIndex(tabs, index, isRtl ? -1 : 1);
    } else if (event.key === "ArrowLeft") {
      nextIndex = findNextEnabledTabIndex(tabs, index, isRtl ? 1 : -1);
    } else if (event.key === "Home") {
      nextIndex = tabs.findIndex((t) => !t.disabled);
      if (nextIndex === -1) nextIndex = null;
    } else if (event.key === "End") {
      for (let i = tabs.length - 1; i >= 0; i--) {
        if (!tabs[i]?.disabled) {
          nextIndex = i;
          break;
        }
      }
    }
    if (nextIndex !== null) {
      event.preventDefault();
      const target = tabs[nextIndex];
      if (target && !target.disabled) {
        onChange(target.key);
        tabRefs.current[nextIndex]?.focus();
      }
    }
  };

  if (variant === "underline") {
    const resolvedSheetTitle =
      mobileSheetTitle ?? t("crud.savedViews.title", { defaultValue: "Saved views" });

    return (
      <>
        {/* Mobile (< md) compact view/status selector + Saved Views bottom sheet */}
        <div
          dir={direction}
          className={cn("flex items-center justify-between gap-2 md:hidden", className)}
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="crud-status-mobile-trigger"
            aria-expanded={mobileSheetOpen}
            aria-haspopup="dialog"
            onClick={() => setMobileSheetOpen(true)}
            className="h-9 max-w-full min-w-0 justify-between gap-2 border-nx-line bg-nx-surface px-3 text-xs font-medium text-nx-ink hover:bg-nx-hover"
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate">{activeTab?.label}</span>
              {loading && typeof activeTab?.count === "number" ? (
                <Skeleton shape="chip" className="h-4 w-7" />
              ) : (
                typeof activeTab?.count === "number" &&
                Number.isFinite(activeTab.count) && (
                  <span className="shrink-0 text-nx-ink-3 tabular-nums">
                    {`· ${activeTab.count.toLocaleString(intlLocale)}`}
                  </span>
                )
              )}
            </span>
            <ChevronDown className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
          </Button>
          {mobileTrailingAction && (
            <div className="flex shrink-0 items-center gap-1.5">{mobileTrailingAction}</div>
          )}
        </div>

        <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
          <SheetContent
            side="bottom"
            dir={direction}
            data-testid="crud-status-mobile-sheet"
            className="gap-0 p-0 pb-4"
          >
            <div className="border-b border-nx-line px-4 py-3.5 pe-12">
              <SheetTitle className="text-base font-semibold text-nx-ink">
                {resolvedSheetTitle}
              </SheetTitle>
              <SheetDescription className="sr-only">
                {t("crud.savedViews.selectPlaceholder", { defaultValue: "Select view" })}
              </SheetDescription>
            </div>

            <div className="max-h-[60dvh] space-y-1 overflow-y-auto p-2">
              {tabs.map((tab) => {
                const isActive = tab.key === activeKey;
                const isDisabled = Boolean(tab.disabled);
                const tone = tab.tone ?? "neutral";

                return (
                  <Button
                    key={tab.key}
                    type="button"
                    variant="ghost"
                    disabled={isDisabled}
                    data-testid={`crud-status-mobile-option-${tab.key}`}
                    onClick={() => {
                      if (!isDisabled) {
                        onChange(tab.key);
                        setMobileSheetOpen(false);
                      }
                    }}
                    className={cn(
                      "flex h-11 w-full items-center justify-between gap-2 rounded-nx-control px-3 text-start text-sm",
                      isActive
                        ? "bg-nx-accent-wash font-semibold text-nx-accent hover:bg-nx-accent-wash hover:text-nx-accent"
                        : "font-medium text-nx-ink hover:bg-nx-hover",
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      {tab.tone && tab.tone !== "neutral" ? (
                        <span
                          aria-hidden="true"
                          className={cn("h-2 w-2 shrink-0 rounded-full", TONE_DOT[tone])}
                        />
                      ) : (
                        <Bookmark
                          className={cn(
                            "size-4 shrink-0",
                            isActive ? "text-nx-accent" : "text-nx-ink-3",
                          )}
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">{tab.label}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      {loading && typeof tab.count === "number" ? (
                        <Skeleton shape="chip" className="h-4 w-7" />
                      ) : (
                        typeof tab.count === "number" &&
                        Number.isFinite(tab.count) && (
                          <span className="text-xs text-nx-ink-3 tabular-nums">
                            {tab.count.toLocaleString(intlLocale)}
                          </span>
                        )
                      )}
                      {isActive && (
                        <Check className="size-4 shrink-0 text-nx-accent" aria-hidden="true" />
                      )}
                    </span>
                  </Button>
                );
              })}

              {(onCreateSavedView || onManageSavedViews) && (
                <>
                  <div className="my-2 border-t border-nx-line" />
                  {onCreateSavedView && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setMobileSheetOpen(false);
                        onCreateSavedView();
                      }}
                      className="flex h-11 w-full items-center justify-start gap-2.5 rounded-nx-control px-3 text-sm font-medium text-nx-ink hover:bg-nx-hover"
                    >
                      <Plus className="size-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
                      <span>
                        {t("crud.savedViews.create", { defaultValue: "Save current view" })}
                      </span>
                    </Button>
                  )}
                  {onManageSavedViews && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setMobileSheetOpen(false);
                        onManageSavedViews();
                      }}
                      className="flex h-11 w-full items-center justify-start gap-2.5 rounded-nx-control px-3 text-sm font-medium text-nx-ink hover:bg-nx-hover"
                    >
                      <Settings2 className="size-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
                      <span>
                        {t("crud.savedViews.manage", { defaultValue: "Manage saved views" })}
                      </span>
                    </Button>
                  )}
                </>
              )}
            </div>
          </SheetContent>
        </Sheet>

        {/* Desktop & Tablet (>= md) underline status/view tab strip */}
        <div
          dir={direction}
          data-variant="underline"
          className={cn("hidden md:flex items-center gap-1 border-b border-nx-line", className)}
        >
          <div
            role="tablist"
            dir={direction}
            className="[scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mb-px flex min-w-0 flex-1 flex-nowrap items-center gap-0.5 overflow-x-auto pe-3 scroll-px-2 lg:gap-1 lg:pe-0"
          >
            {tabs.map((tab, index) => {
              const isActive = tab.key === activeKey;
              const isDisabled = Boolean(tab.disabled);
              const tone = tab.tone ?? "neutral";
              const isFocusable = isDisabled
                ? false
                : hasEnabledActive
                  ? isActive
                  : index === firstEnabledIndex;

              return (
                <Button
                  key={tab.key}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  type="button"
                  variant="ghost"
                  role="tab"
                  aria-selected={isActive}
                  aria-disabled={isDisabled || undefined}
                  disabled={isDisabled}
                  tabIndex={isFocusable ? 0 : -1}
                  onClick={() => {
                    if (!isDisabled) {
                      onChange(tab.key);
                    }
                  }}
                  onKeyDown={(event) => handleKeyDown(event, index)}
                  className={cn(
                    "relative inline-flex h-auto min-h-9 shrink-0 items-center gap-1.5 rounded-none rounded-t-nx-sm border-0 px-2 pb-2.5 pt-2 text-xs tabular-nums transition-colors duration-nx-micro ease-nx-enter hover:bg-transparent active:shadow-none focus-visible:outline-none focus-visible:shadow-nx-focus motion-reduce:transition-none lg:gap-2 lg:px-3",
                    "disabled:pointer-events-none disabled:border-0 disabled:bg-transparent disabled:text-nx-ink-3",
                    isActive
                      ? "font-semibold text-nx-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-nx-accent-fill"
                      : "font-medium text-nx-ink-2 hover:text-nx-ink",
                  )}
                >
                  {tab.tone && tab.tone !== "neutral" && !isActive && (
                    <span
                      aria-hidden="true"
                      className={cn("h-2 w-2 shrink-0 rounded-full", TONE_DOT[tone])}
                    />
                  )}
                  <span className="truncate">{tab.label}</span>
                  {loading && typeof tab.count === "number" ? (
                    <Skeleton shape="chip" className="h-4 w-7" />
                  ) : (
                    typeof tab.count === "number" &&
                    Number.isFinite(tab.count) && (
                      <Badge
                        variant="neutral"
                        className={cn(
                          "rounded-full border px-1.5 py-0 text-[11px] leading-tight tabular-nums",
                          isActive
                            ? "border-nx-line bg-nx-raised-2 text-nx-ink-2"
                            : "border-nx-line bg-nx-raised text-nx-ink-3",
                        )}
                      >
                        {tab.count.toLocaleString(intlLocale)}
                      </Badge>
                    )
                  )}
                </Button>
              );
            })}
          </div>
          {trailingAction && (
            <div className="flex shrink-0 items-center gap-1.5 pb-1">{trailingAction}</div>
          )}
        </div>
      </>
    );
  }

  const tablistNode = (
    <div
      role="tablist"
      dir={direction}
      className={cn("flex flex-wrap items-center gap-2", !trailingAction && className)}
    >
      {tabs.map((tab, index) => {
        const isActive = tab.key === activeKey;
        const isDisabled = Boolean(tab.disabled);
        const tone = tab.tone ?? "neutral";
        const isFocusable = isDisabled
          ? false
          : hasEnabledActive
            ? isActive
            : index === firstEnabledIndex;

        return (
          <Button
            key={tab.key}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            type="button"
            variant="ghost"
            role="tab"
            aria-selected={isActive}
            aria-disabled={isDisabled || undefined}
            disabled={isDisabled}
            tabIndex={isFocusable ? 0 : -1}
            onClick={() => {
              if (!isDisabled) {
                onChange(tab.key);
              }
            }}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              "relative inline-flex h-auto min-h-9 items-center gap-2 rounded-nx-control border px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors duration-nx-micro ease-nx-enter active:shadow-none focus-visible:outline-none focus-visible:shadow-nx-focus motion-reduce:transition-none",
              "disabled:pointer-events-none disabled:border-nx-line disabled:bg-nx-raised disabled:text-nx-ink-3",
              isActive
                ? "border-nx-line-hi bg-nx-raised text-nx-ink after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:rounded-nx-sm after:bg-nx-accent-fill"
                : "border-nx-line bg-nx-surface text-nx-ink-2 hover:border-nx-line-hi hover:bg-nx-hover hover:text-nx-ink",
            )}
          >
            {tab.tone && !isActive && (
              <span
                aria-hidden="true"
                className={cn("h-2 w-2 shrink-0 rounded-full", TONE_DOT[tone])}
              />
            )}
            <span className="truncate">{tab.label}</span>
            {loading && typeof tab.count === "number" ? (
              <Skeleton shape="chip" className="h-4 w-7" />
            ) : (
              typeof tab.count === "number" &&
              Number.isFinite(tab.count) && (
                <Badge
                  variant={isActive ? "neutral" : TONE_BADGE[tone]}
                  className={cn(
                    "rounded-full px-1.5 py-0 text-[11px] leading-tight tabular-nums",
                    isActive && "border-nx-line bg-nx-raised-2 text-nx-ink-2",
                  )}
                >
                  {tab.count.toLocaleString(intlLocale)}
                </Badge>
              )
            )}
          </Button>
        );
      })}
    </div>
  );

  if (!trailingAction) {
    return tablistNode;
  }

  return (
    <div
      dir={direction}
      className={cn("flex flex-wrap items-center justify-between gap-2", className)}
    >
      {tablistNode}
      <div className="shrink-0">{trailingAction}</div>
    </div>
  );
}
