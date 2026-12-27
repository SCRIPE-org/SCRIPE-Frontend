"use client";

import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@core/ui/popover";
import { cn } from "@core/common/utils";
import type { CrmAccount } from "@modules/crm/types";
import { Filter, Search } from "lucide-react";

/** Props for `ContactsToolbarContent`. */
export interface ContactsToolbarContentProps {
  t: (key: string) => string;
  isRtl: boolean;
  search?: string;
  onSearchChange?: (value: string) => void;
  accountId: string | undefined;
  onAccountFilterChange: (id?: string) => void;
  accountsList: CrmAccount[];
}

/** Quick account filter chips for the CRM Contacts directory toolbar. */
export function ContactsToolbarContent({
  t,
  isRtl,
  search = "",
  onSearchChange,
  accountId,
  onAccountFilterChange,
  accountsList,
}: ContactsToolbarContentProps) {
  const accountChips = (
    <div className="flex items-center gap-1.5 flex-wrap xl:flex-nowrap overflow-x-auto no-scrollbar">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onAccountFilterChange(undefined)}
        className={cn(
          "h-7 px-2.5 text-xs rounded-nx-md shrink-0 transition-all",
          !accountId
            ? "border-primary/40 bg-nx-accent-wash text-nx-accent font-semibold"
            : "border-nx-line bg-nx-surface text-nx-ink-2 hover:bg-nx-raised hover:text-nx-ink",
        )}
      >
        {t("crmContacts.filters.allAccounts")}
      </Button>
      {accountsList.slice(0, 5).map((acc) => {
        const isSelected = accountId === acc.id;
        const name = isRtl && acc.contactLegalNameAr ? acc.contactLegalNameAr : acc.contactLegalNameEn;
        return (
          <Button
            key={acc.id}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onAccountFilterChange(isSelected ? undefined : acc.id)}
            className={cn(
              "h-7 px-2.5 text-xs rounded-nx-md shrink-0 transition-all",
              isSelected
                ? "border-primary/40 bg-nx-accent-wash text-nx-accent font-semibold"
                : "border-nx-line bg-nx-surface text-nx-ink-2 hover:bg-nx-raised hover:text-nx-ink",
            )}
          >
            {name}
          </Button>
        );
      })}
    </div>
  );

  return (
    <div className="flex flex-nowrap items-center gap-1.5 min-w-0" dir={isRtl ? "rtl" : "ltr"}>
      {onSearchChange && (
        <div className="relative w-full sm:w-56">
          <Search className="absolute start-2.5 top-1/2 -translate-y-1/2 size-3.5 text-nx-ink-3 pointer-events-none" />
          <Input
            type="text"
            placeholder={t("crmContacts.searchPlaceholder")}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-8 ps-8 pe-3 text-xs bg-nx-surface border-nx-line text-nx-ink"
          />
        </div>
      )}

      <div className="2xl:hidden shrink-0">
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 px-2.5 text-xs border-nx-line"
            >
              <Filter className="size-3.5" aria-hidden="true" />
              <span>{t("crm.actions.filters")}</span>
              {accountId && (
                <Badge
                  variant="neutral"
                  className="h-4 min-w-4 px-1 text-[10px] font-bold tabular-nums"
                >
                  1
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-72 p-3">
            {accountChips}
          </PopoverContent>
        </Popover>
      </div>

      <div className="hidden 2xl:flex items-center min-w-0">{accountChips}</div>
    </div>
  );
}
