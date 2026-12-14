"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, FolderTree, LayoutGrid, ListFilter, PlusCircle } from "lucide-react";
import { cn } from "@core/common/utils";
import { usePermission } from "@core/hooks/use-permission";
import { useI18n } from "@core/providers/i18n-provider";
import { FINANCE_PERMISSIONS } from "../../../../permission-constants";

/** Sub-navigation across Expenses Overview, Directory, Create, Categories, and Reports. */
export function ExpensesSubNav({ legalEntityId }: { legalEntityId?: string }) {
  const pathname = usePathname() || "/finance/expenses";
  const { t } = useI18n();
  const canCreate = usePermission(FINANCE_PERMISSIONS.EXPENSES_CREATE);
  const canManageCategories = usePermission(FINANCE_PERMISSIONS.EXPENSE_CATEGORIES_MANAGE);
  const canViewReports = usePermission(FINANCE_PERMISSIONS.EXPENSE_REPORTS_VIEW);
  const canViewExpenses = usePermission(FINANCE_PERMISSIONS.EXPENSES_VIEW);

  const suffix = legalEntityId ? `?legalEntityId=${encodeURIComponent(legalEntityId)}` : "";

  const links = [
    ...(canViewExpenses
      ? [
          {
            id: "overview",
            href: `/finance/expenses${suffix}`,
            label: t("financeExpenses.nav.overview"),
            icon: LayoutGrid,
            active: pathname === "/finance/expenses",
          },
          {
            id: "directory",
            href: `/finance/expenses/directory${suffix}`,
            label: t("financeExpenses.nav.directory"),
            icon: ListFilter,
            active:
              pathname === "/finance/expenses/directory" ||
              (/^\/finance\/expenses\/[^/]+(\/edit)?$/.test(pathname) &&
                !["new", "categories", "reports", "directory"].includes(
                  pathname.split("/")[3] ?? "",
                )),
          },
        ]
      : []),
    ...(canCreate
      ? [
          {
            id: "create",
            href: `/finance/expenses/new${suffix}`,
            label: t("financeExpenses.nav.create"),
            icon: PlusCircle,
            active: pathname === "/finance/expenses/new",
          },
        ]
      : []),
    ...(canViewExpenses || canManageCategories
      ? [
          {
            id: "categories",
            href: `/finance/expenses/categories${suffix}`,
            label: t("financeExpenses.nav.categories"),
            icon: FolderTree,
            active: pathname === "/finance/expenses/categories",
          },
        ]
      : []),
    ...(canViewReports || canViewExpenses
      ? [
          {
            id: "reports",
            href: `/finance/expenses/reports${suffix}`,
            label: t("financeExpenses.nav.reports"),
            icon: BarChart3,
            active: pathname === "/finance/expenses/reports",
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      {links.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.id}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
              item.active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "border border-nx-line bg-nx-surface text-nx-ink-2 hover:bg-nx-raised hover:text-nx-ink",
            )}
          >
            <Icon aria-hidden="true" className="size-3.5" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
