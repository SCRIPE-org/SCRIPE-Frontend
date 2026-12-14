"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Banknote, BookOpen, CalendarRange, FileSpreadsheet, Landmark, LayoutDashboard, Receipt, ReceiptText, Scale, Tag, WalletCards } from "lucide-react";
import { cn } from "@core/common/utils";
import { usePermission } from "@core/hooks/use-permission";
import { useNavigationFeatureEnabled } from "@core/navigation";
import { useI18n } from "@core/providers/i18n-provider";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { FINANCE_PERMISSIONS } from "../../../permission-constants";

/**
 * Sovereign horizontal sub-navigation for `/finance/*`.
 * Links strictly to enabled capabilities and hides Venue links when `Venue.Enabled` is false.
 */
export function FinanceNav() {
  const pathname = usePathname() || "/finance";
  const { t } = useI18n();
  const canViewReceivables = usePermission(FINANCE_PERMISSIONS.RECEIVABLES_VIEW);
  const canViewPayments = usePermission(FINANCE_PERMISSIONS.PAYMENTS_VIEW);
  const canViewAccounts = usePermission(FINANCE_PERMISSIONS.ACCOUNTS_VIEW);
  const canViewPeriods = usePermission(FINANCE_PERMISSIONS.PERIODS_VIEW);
  const canViewJournals = usePermission(FINANCE_PERMISSIONS.JOURNALS_VIEW);
  const canViewLedger = usePermission(FINANCE_PERMISSIONS.LEDGER_VIEW);
  const canViewTrialBalance = usePermission(FINANCE_PERMISSIONS.TRIAL_BALANCE_VIEW);
  const canViewExpenses = usePermission(FINANCE_PERMISSIONS.EXPENSES_VIEW);
  const canViewPricing = usePermission(SYSTEM_PERMISSIONS.CATALOG_PRICING_VIEW_COMMERCIALS);

  const catalogPricingEnabled = useNavigationFeatureEnabled({
    workspaceKey: "catalog-pricing",
    featureFlag: "CatalogPricing.Enabled",
    routePrefixes: ["/catalog-pricing"],
    fallbackWhenUnloadedAndUnauthenticated: false,
  });

  const venueEnabled = useNavigationFeatureEnabled({
    workspaceKey: "venue",
    featureFlag: "Venue.Enabled",
    routePrefixes: ["/venue/resources"],
    fallbackWhenUnloadedAndUnauthenticated: false,
  });

  const items = [
    ...(canViewReceivables
      ? [
          {
            id: "overview",
            href: "/finance",
            label: t("finance.nav.overview"),
            icon: LayoutDashboard,
            active: pathname === "/finance",
          },
          {
            id: "receivables",
            href: "/finance/receivables",
            label: t("finance.nav.receivables"),
            icon: ReceiptText,
            active: pathname.startsWith("/finance/receivables"),
          },
        ]
      : []),
    ...(canViewPayments
      ? [
          {
            id: "payments",
            href: "/finance/payments",
            label: t("finance.nav.payments"),
            icon: Banknote,
            active: pathname.startsWith("/finance/payments"),
          },
        ]
      : []),
    ...(canViewAccounts
      ? [
          {
            id: "accounts",
            href: "/finance/accounts",
            label: t("finance.nav.accounts"),
            icon: Landmark,
            active: pathname.startsWith("/finance/accounts"),
          },
        ]
      : []),
    ...(canViewPeriods
      ? [
          {
            id: "periods",
            href: "/finance/periods",
            label: t("finance.nav.periods"),
            icon: CalendarRange,
            active: pathname.startsWith("/finance/periods"),
          },
        ]
      : []),
    ...(canViewJournals
      ? [
          {
            id: "journals",
            href: "/finance/journals",
            label: t("finance.nav.journals"),
            icon: FileSpreadsheet,
            active: pathname.startsWith("/finance/journals"),
          },
        ]
      : []),
    ...(canViewLedger
      ? [
          {
            id: "ledger",
            href: "/finance/ledger",
            label: t("finance.nav.ledger"),
            icon: BookOpen,
            active: pathname.startsWith("/finance/ledger"),
          },
        ]
      : []),
    ...(canViewTrialBalance
      ? [
          {
            id: "trial-balance",
            href: "/finance/trial-balance",
            label: t("finance.nav.trialBalance"),
            icon: Scale,
            active: pathname.startsWith("/finance/trial-balance"),
          },
        ]
      : []),
    ...(canViewExpenses
      ? [
          {
            id: "expenses",
            href: "/finance/expenses",
            label: t("finance.nav.expenses"),
            icon: Receipt,
            active: pathname.startsWith("/finance/expenses"),
          },
        ]
      : []),
    ...(catalogPricingEnabled && canViewPricing
      ? [
          {
            id: "catalog-pricing",
            href: "/catalog-pricing",
            label: t("finance.nav.catalogPricing"),
            icon: Tag,
            active: false,
          },
        ]
      : []),
    ...(venueEnabled && canViewReceivables
      ? [
          {
            id: "venue-money",
            href: "/venue/money",
            label: t("finance.nav.venueMoney"),
            icon: WalletCards,
            active: false,
          },
        ]
      : []),
  ];

  return (
    <nav
      aria-label={t("finance.workspaceTitle")}
      className="flex flex-wrap items-center gap-2 border-b border-nx-line pb-3"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.id}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              item.active
                ? "bg-nx-accent-fill text-nx-on-fill shadow-sm"
                : "border border-nx-line bg-nx-surface-subtle text-nx-ink-2 hover:bg-nx-raised hover:text-nx-ink",
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
