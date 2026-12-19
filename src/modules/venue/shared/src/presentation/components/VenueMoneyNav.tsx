"use client";

import Link from "@core/routing/link";
import { usePathname } from "@core/routing/navigation";
import { ReceiptText, Banknote } from "lucide-react";
import { cn } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { VENUE_PERMISSIONS } from "@modules/venue/permission-constants";

/**
 * Documentation for module export
 */
export function VenueMoneyNav() {
  const pathname = usePathname();
  const { t } = useI18n();

  const canViewReceivables = usePermission(VENUE_PERMISSIONS.FINANCE_RECEIVABLES_VIEW);
  const canViewPayments = usePermission(VENUE_PERMISSIONS.FINANCE_PAYMENTS_VIEW);

  const showOverview = canViewReceivables && canViewPayments;
  const showReceivables = canViewReceivables || (!canViewReceivables && !canViewPayments);
  const showPayments = canViewPayments || (!canViewReceivables && !canViewPayments);

  const links = [
    ...(showOverview
      ? [
          {
            href: "/venue/money",
            label: t("money.nav.overview") || "Overview",
            icon: ReceiptText,
            active: pathname === "/venue/money",
          },
        ]
      : []),
    ...(showReceivables
      ? [
          {
            href: "/venue/money/receivables",
            label: t("money.receivables.title") || "Receivables",
            icon: ReceiptText,
            active: pathname === "/venue/money/receivables",
          },
        ]
      : []),
    ...(showPayments
      ? [
          {
            href: "/venue/money/payments",
            label: t("money.payments.title") || "Payments",
            icon: Banknote,
            active: pathname === "/venue/money/payments",
          },
        ]
      : []),
  ];

  return (
    <nav
      aria-label={t("money.nav.ariaLabel") || "Money operations"}
      className="mb-6 flex items-center gap-1 border-b border-nx-line pb-3"
    >
      {links.map((link) => {
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={link.active ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-2 rounded-nx-sm px-3 py-1.5 text-xs font-medium transition-colors",
              link.active
                ? "bg-nx-surface text-nx-ink shadow-[inset_0_0_0_1px_var(--nx-line-hi)]"
                : "hover:bg-nx-surface text-nx-ink-2 hover:text-nx-ink",
            )}
          >
            <Icon className="size-3.5" aria-hidden="true" />
            <span>{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
