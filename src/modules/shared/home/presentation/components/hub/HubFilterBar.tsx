"use client";

/**
 * HubFilterBar — Always-Visible Search & Real Backend Category Facet (`SCRIPE-824` / `V05.1 S03`).
 *
 * Features:
 *  - Always-visible search `<Input type="search">` filtering workspace cards live AND surfacing
 *    up to 6 deep Quick Jump pages (`<bdi dir="ltr">` routes) with keyboard Arrow/Enter/Escape.
 *  - Real Category `<Select>` (`@core/ui/select`, RTL-safe chevron) bound strictly to backend
 *    `workspaceType` (`"all" | "Admin" | "Module"`), rendered ONLY when both types are present.
 *  - Reordered visually BEFORE Favorites on narrow screens (`<= 1180px`) via CSS Grid.
 */

import React, { useState } from "react";
import { ChevronRight, Search, X } from "lucide-react";
import type { SearchableItem } from "@core/navigation/search";
import { useI18n } from "@core/providers/i18n-provider";
import { Input } from "@core/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { DynamicIcon } from "@core/ui/layout/shared/dynamic-icon";
import { cn } from "@core/common/utils";
import styles from "./adaptive-hub.module.css";

export type HubCategoryFilter = "all" | "Admin" | "Module";

export interface HubFilterBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  category: HubCategoryFilter;
  onCategoryChange: (value: HubCategoryFilter) => void;
  showCategoryFilter: boolean;
  quickJumpItems: readonly SearchableItem[];
  onSelectQuickJump: (item: SearchableItem) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export function HubFilterBar({
  query,
  onQueryChange,
  category,
  onCategoryChange,
  showCategoryFilter,
  quickJumpItems,
  onSelectQuickJump,
  inputRef,
}: HubFilterBarProps) {
  const { t, direction } = useI18n();
  const [activeJumpIndex, setActiveJumpIndex] = useState(0);

  const hasQuery = query.trim().length > 0;
  const clampedIndex =
    quickJumpItems.length > 0 ? Math.min(activeJumpIndex, quickJumpItems.length - 1) : 0;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      if (hasQuery) {
        event.preventDefault();
        event.stopPropagation();
        onQueryChange("");
        setActiveJumpIndex(0);
      }
      return;
    }

    if (quickJumpItems.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveJumpIndex((prev) => (prev + 1) % quickJumpItems.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveJumpIndex((prev) => (prev - 1 + quickJumpItems.length) % quickJumpItems.length);
    } else if (event.key === "Enter") {
      const target = quickJumpItems[clampedIndex];
      if (target) {
        event.preventDefault();
        onSelectQuickJump(target);
      }
    }
  };

  return (
    <div className={styles.areaFilters} data-testid="hub-filter-bar">
      <div className={styles.searchFieldWrap}>
        <Search className={styles.searchLeadingIcon} aria-hidden="true" />
        <Input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => {
            onQueryChange(e.target.value);
            setActiveJumpIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder={t("workspaceHub.launchpad.typeaheadPlaceholder")}
          aria-label={t("workspaceHub.launchpad.searchTriggerAria")}
          data-testid="hub-typeahead-input"
          autoComplete="off"
          className={styles.searchInput}
        />
        {hasQuery && (
          <button
            type="button"
            aria-label={t("workspaceHub.search.clear")}
            data-testid="hub-search-clear"
            onClick={() => {
              onQueryChange("");
              setActiveJumpIndex(0);
              inputRef?.current?.focus();
            }}
            className={styles.searchClearBtn}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        {hasQuery && quickJumpItems.length > 0 && (
          <div
            data-testid="hub-quick-jump-list"
            dir={direction}
            className="absolute inset-x-0 top-full z-popover mt-2 overflow-hidden rounded-nx-md border border-nx-line-hi bg-nx-popover p-1.5 text-nx-ink shadow-nx-popover"
          >
            <div className="px-2.5 py-1.5 text-xs font-medium text-nx-ink-2">
              {t("workspaceHub.launchpad.quickJumpTitle")}
            </div>
            <div className="flex flex-col gap-0.5">
              {quickJumpItems.map((item, idx) => {
                const isSelected = idx === clampedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveJumpIndex(idx)}
                    onClick={() => onSelectQuickJump(item)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-nx-sm px-2.5 py-2 text-start text-sm transition-colors",
                      isSelected ? "bg-nx-hover text-nx-ink" : "text-nx-ink-2 hover:bg-nx-hover",
                    )}
                  >
                    <DynamicIcon name={item.iconName} className="h-4 w-4 shrink-0" />
                    <span className="min-w-0 flex-1 truncate">
                      {item.titleSegments.map((seg, segIdx) => (
                        <React.Fragment key={`${item.id}-${segIdx}`}>
                          {segIdx > 0 && (
                            <span className="mx-1 text-nx-ink-3" aria-hidden="true">
                              /
                            </span>
                          )}
                          <bdi>{seg}</bdi>
                        </React.Fragment>
                      ))}
                    </span>
                    <span className="hidden max-w-[160px] shrink-0 truncate font-mono text-[11px] text-nx-ink-3 sm:inline">
                      <bdi dir="ltr">{item.href}</bdi>
                    </span>
                    <ChevronRight
                      className="ms-auto h-3.5 w-3.5 shrink-0 text-nx-ink-3 rtl:rotate-180"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {showCategoryFilter && (
        <Select
          value={category}
          onValueChange={(value) => onCategoryChange(value as HubCategoryFilter)}
        >
          <SelectTrigger
            aria-label={t("workspaceHub.categories.label")}
            data-testid="hub-category-select"
            className={styles.categoryTrigger}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("workspaceHub.categories.all")}</SelectItem>
            <SelectItem value="Admin">{t("workspaceHub.categories.admin")}</SelectItem>
            <SelectItem value="Module">{t("workspaceHub.categories.module")}</SelectItem>
          </SelectContent>
        </Select>
      )}
    </div>
  );
}
