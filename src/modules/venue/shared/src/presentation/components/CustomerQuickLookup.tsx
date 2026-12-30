"use client";

import React from "react";
import { Search, User, UserPlus } from "lucide-react";
import { Input } from "@core/ui/input";
import { Button } from "@core/ui/button";
import { LoadingSpinner } from "@core/ui/loading-spinner";
import { cn } from "@core/common/utils";
import type { CustomerSummary } from "../../types/venueCustomerTypes";

interface CustomerQuickLookupProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  searching: boolean;
  results: CustomerSummary[];
  selectedCustomer: CustomerSummary | null;
  onSelectCustomer: (customer: CustomerSummary) => void;
  onOpenQuickAdd?: () => void;
  searchPlaceholder?: string;
  addNewLabel?: string;
  emptyLabel?: string;
  className?: string;
}

export function CustomerQuickLookup({
  searchQuery,
  onSearchChange,
  searching,
  results,
  selectedCustomer,
  onSelectCustomer,
  onOpenQuickAdd,
  searchPlaceholder = "Search customer by name, phone or email...",
  addNewLabel = "+ New Customer",
  emptyLabel = "No customers found.",
  className,
}: CustomerQuickLookupProps) {
  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-nx-ink-3" />
          <Input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="border-nx-line bg-nx-surface ps-9 text-sm text-nx-ink"
          />
          {searching && (
            <div className="absolute end-3 top-1/2 -translate-y-1/2">
              <LoadingSpinner size="inline" showText={false} />
            </div>
          )}
        </div>
        {onOpenQuickAdd && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenQuickAdd}
            className="shrink-0 gap-1.5 border-nx-line hover:bg-nx-raised"
          >
            <UserPlus className="size-3.5 text-nx-accent" />
            <span>{addNewLabel}</span>
          </Button>
        )}
      </div>

      {searchQuery.trim().length >= 2 && (
        <div className="divide-nx-line max-h-48 divide-y overflow-y-auto rounded-lg border border-nx-line bg-nx-surface">
          {results.length > 0 ? (
            results.map((c) => (
              <Button
                variant="ghost"
                key={c.id}
                type="button"
                onClick={() => onSelectCustomer(c)}
                className={cn(
                  "h-auto flex w-full items-center justify-between rounded-none p-2.5 text-start text-sm transition-colors",
                  selectedCustomer?.id === c.id
                    ? "bg-nx-accent-wash text-nx-accent-hi"
                    : "hover:bg-nx-raised text-nx-ink",
                )}
              >
                <div className="flex items-center gap-2.5">
                  <User className="size-4 shrink-0 text-nx-ink-3" />
                  <div>
                    <p className="font-medium">{c.displayName || c.name || "Customer"}</p>
                    <p className="text-xs text-nx-ink-3">
                      {[c.phone, c.email].filter(Boolean).join(" · ") || c.type || ""}
                    </p>
                  </div>
                </div>
                {selectedCustomer?.id === c.id && (
                  <span className="text-xs font-semibold text-nx-accent">Selected</span>
                )}
              </Button>
            ))
          ) : !searching ? (
            <div className="p-4 text-center text-xs text-nx-ink-3">{emptyLabel}</div>
          ) : null}
        </div>
      )}
    </div>
  );
}
