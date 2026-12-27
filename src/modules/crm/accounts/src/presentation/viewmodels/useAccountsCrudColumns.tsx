"use client";

import { useMemo } from "react";
import { useRouter } from "@core/routing/navigation";
import { Building2, Calendar } from "lucide-react";
import { CellDate, CellIdentity, CellNumeric } from "@core/crud/cells";
import type { DataGridColumn } from "@core/crud/table/types";
import type { CrmAccount } from "../../domain/entities/AccountEntity";
import { AccountStatusBadge } from "../components/AccountStatusBadge";

/** Builds column definitions for the CRM Accounts `GenericCrudView` table. */
export function useAccountsCrudColumns(
  language: string,
  t: (key: string) => string,
): DataGridColumn<CrmAccount>[] {
  const router = useRouter();

  return useMemo<DataGridColumn<CrmAccount>[]>(
    () => [
      {
        key: "contactLegalNameEn",
        label: t("crmAccounts.table.account"),
        locked: true,
        sortable: true,
        priority: "core",
        minWidth: 220,
        render: (_val, account: CrmAccount) => {
          const displayName =
            language === "ar" && account.contactLegalNameAr
              ? account.contactLegalNameAr
              : account.contactLegalNameEn;
          const secondary =
            language !== "ar" && account.contactLegalNameAr
              ? account.contactLegalNameAr
              : account.commercialNotes || undefined;
          return (
            <CellIdentity
              leading={
                <div className="size-7 rounded-nx-md bg-nx-raised border border-nx-line flex items-center justify-center shrink-0">
                  <Building2 className="size-3.5 text-nx-accent" aria-hidden="true" />
                </div>
              }
              primary={
                <span data-testid={`account-row-link-${account.id}`} className="block truncate">
                  {displayName}
                </span>
              }
              secondary={secondary}
              onClick={() => router.push(`/crm/accounts/${account.id}`)}
            />
          );
        },
      },
      {
        key: "commercialTierCode",
        label: t("crmAccounts.table.tier"),
        sortable: true,
        priority: "core",
        groupable: true,
        minWidth: 120,
        render: (_val, account: CrmAccount) => (
          <AccountStatusBadge tierCode={account.commercialTierCode} />
        ),
      },
      {
        key: "preferredCurrencyCode",
        label: t("crmAccounts.table.currency"),
        sortable: true,
        priority: "secondary",
        groupable: true,
        minWidth: 96,
        render: (_val, account: CrmAccount) => (
          <span className="text-xs font-medium text-nx-ink-2 tabular-nums">
            {account.preferredCurrencyCode || "SAR"}
          </span>
        ),
      },
      {
        key: "linkedContactsCount",
        label: t("crmAccounts.table.contacts"),
        sortable: true,
        priority: "core",
        numeric: true,
        align: "end",
        minWidth: 105,
        render: (_val, account: CrmAccount) => (
          <CellNumeric value={account.linkedContactsCount} format="number" align="end" />
        ),
      },
      {
        key: "activeOpportunitiesCount",
        label: t("crmAccounts.table.opportunities"),
        sortable: true,
        priority: "core",
        numeric: true,
        align: "end",
        minWidth: 105,
        render: (_val, account: CrmAccount) => (
          <CellNumeric
            value={account.activeOpportunitiesCount}
            format="number"
            align="end"
            emphasize
          />
        ),
      },
      {
        key: "createdAt",
        label: t("crmAccounts.table.createdAt"),
        sortable: true,
        priority: "detail",
        minWidth: 120,
        render: (_val, account: CrmAccount) => (
          <CellDate
            value={account.createdAt}
            format="medium"
            muted
            leadingIcon={<Calendar className="size-3.5" />}
          />
        ),
      },
    ],
    [language, t, router],
  );
}
