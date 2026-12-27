"use client";

import { useRouter } from "@core/routing/navigation";
import { useI18n } from "@core/providers/i18n-provider";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@core/ui/button";
import { EmptyState } from "@core/ui/empty-state";
import { CellAvatar, CellIdentity, CellNumeric, CellStatusDot } from "@core/crud/cells";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import { cn } from "@core/common/utils";
import type { CrmRecentDeal } from "../../domain/entities/OverviewEntity";
import { CrmStatusBadge, useCrmCurrency } from "@modules/crm/shared";

/** Props for `CrmRecentDealsTable`. */
export interface CrmRecentDealsTableProps {
  deals: CrmRecentDeal[];
  className?: string;
}

/**
 * Displays active deals scoped to the selected pipeline/stage in a Nexus surface.
 */
export function CrmRecentDealsTable({ deals, className }: CrmRecentDealsTableProps) {
  const router = useRouter();
  const { t, language } = useI18n();
  const isRtl = language === "ar";
  const { baseCurrency, autoConvertToBase, showOriginalCurrencyOnConverted, convertAmount } =
    useCrmCurrency();

  if (deals.length === 0) {
    return (
      <div className="rounded-nx-lg border border-nx-line bg-nx-surface p-8 text-center">
        <EmptyState
          title={t("crm.recentDeals.emptyTitle")}
          description={t("crm.recentDeals.emptyDescription")}
        />
      </div>
    );
  }

  return (
    <div
      className={cn("rounded-nx-lg border border-nx-line bg-nx-surface overflow-hidden", className)}
      dir={isRtl ? "rtl" : "ltr"}
    >
      <div className="px-4 py-3 border-b border-nx-line flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-nx-ink font-heading">
            {t("crm.recentDeals.title")}
          </h3>
          <p className="text-xs text-nx-ink-2 mt-0.5">{t("crm.recentDeals.subtitle")}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => router.push("/crm/opportunities")}
          className="h-8 text-xs border-nx-line bg-nx-surface text-nx-ink hover:bg-nx-raised gap-1"
        >
          <span>{t("crm.tabs.deals")}</span>
          <ArrowUpRight className="size-3.5" />
        </Button>
      </div>

      <div className="w-full overflow-x-auto" dir={isRtl ? "rtl" : "ltr"}>
        <Table className="w-full text-start text-xs border-collapse">
          <TableHeader sticky>
            <TableRow className="bg-nx-raised text-nx-ink-2 font-semibold">
              <TableHead className="px-4 py-2.5 text-start">
                {t("crm.recentDeals.dealName")}
              </TableHead>
              <TableHead className="px-4 py-2.5 text-start">{t("crm.recentDeals.contact")}</TableHead>
              <TableHead className="px-4 py-2.5 text-start">{t("crm.recentDeals.stage")}</TableHead>
              <TableHead variant="numeric" className="px-4 py-2.5">
                {t("crm.recentDeals.value")} (
                {autoConvertToBase ? baseCurrency : t("crm.recentDeals.nativeCurrency")})
              </TableHead>
              <TableHead className="px-4 py-2.5 text-start">{t("crm.recentDeals.owner")}</TableHead>
              <TableHead className="px-4 py-2.5 text-end">{t("crm.recentDeals.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {deals.map((deal) => {
              const dealCurr = (deal.currency || "SAR").toUpperCase();
              const targetCurr = autoConvertToBase ? baseCurrency : dealCurr;
              const converted = convertAmount(deal.amount, dealCurr, targetCurr);
              const showDual =
                autoConvertToBase && showOriginalCurrencyOnConverted && dealCurr !== targetCurr;

              return (
                <TableRow
                  key={deal.id}
                  clickable
                  onClick={() => router.push(`/crm/opportunities/${deal.id}`)}
                  className="group"
                >
                  <TableCell className="px-4 py-2.5 max-w-[260px]">
                    <CellIdentity
                      className="max-w-[260px]"
                      primary={
                        <span dir="auto" className="block truncate">
                          {deal.title}
                        </span>
                      }
                      title={deal.title}
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(`/crm/opportunities/${deal.id}`);
                      }}
                    />
                  </TableCell>

                  <TableCell className="px-4 py-2.5">
                    <CellStatusDot
                      variant="inline"
                      tone={deal.contactVerified ? "success" : "warning"}
                      label={deal.contactName || t("crm.recentDeals.unlinkedContact")}
                    />
                  </TableCell>

                  <TableCell className="px-4 py-2.5">
                    <CrmStatusBadge stage={deal.stageKey} />
                  </TableCell>

                  <TableCell variant="numeric" className="px-4 py-2.5">
                    <div className="flex flex-col items-end w-full">
                      <CellNumeric
                        value={converted}
                        format="currency"
                        currency={targetCurr}
                        maximumFractionDigits={0}
                        align="end"
                        emphasize
                      />
                      {showDual && (
                        <span
                          dir="ltr"
                          className="text-[11px] font-normal text-nx-ink-3 tabular-nums"
                        >
                          ({dealCurr} {deal.amount.toLocaleString()})
                        </span>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="px-4 py-2.5">
                    <CellAvatar
                      name={deal.ownerName || t("crm.recentDeals.unassignedOwner")}
                      size="sm"
                    />
                  </TableCell>

                  <TableCell
                    className="px-4 py-2.5 text-end"
                    onClick={(e) => {
                      e.stopPropagation();
                      router.push(`/crm/opportunities/${deal.id}`);
                    }}
                  >
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => router.push(`/crm/opportunities/${deal.id}`)}
                      className="h-7 px-2 text-xs text-nx-ink-2 hover:text-nx-ink hover:bg-nx-raised gap-1"
                    >
                      <span>{t("crm.recentDeals.viewDeal")}</span>
                      <ArrowUpRight className="size-3" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
