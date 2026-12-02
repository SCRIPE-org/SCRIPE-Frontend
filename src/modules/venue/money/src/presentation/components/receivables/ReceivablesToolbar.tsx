"use client";

import { Search, X } from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";

interface ReceivablesToolbarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

/**
 * Single-row search toolbar for Receivables rendered inside GenericCrudView's
 * integrated `toolbarContent` slot alongside view-mode and column controls.
 */
export function ReceivablesToolbar({
  searchQuery,
  onSearchChange,
  t,
}: ReceivablesToolbarProps) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      <div className="relative w-full min-w-[220px] sm:max-w-sm">
        <Search
          className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-nx-ink-3"
          aria-hidden="true"
        />
        <Input
          type="text"
          placeholder={t("money.receivables.searchPlaceholder")}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label={t("money.receivables.searchPlaceholder")}
          className="h-8 border-nx-line bg-nx-surface ps-8 pe-8 text-xs text-nx-ink"
        />
        {searchQuery.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onSearchChange("")}
            aria-label={t("money.receivables.clearSearch")}
            className="absolute end-1 top-1/2 h-6 w-6 -translate-y-1/2 p-0 text-nx-ink-3 hover:text-nx-ink"
          >
            <X className="size-3.5" aria-hidden="true" />
          </Button>
        )}
      </div>
    </div>
  );
}
