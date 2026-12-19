"use client";

import { useMemo } from "react";
import { useRouter } from "@core/routing/navigation";
import { Building2, Calendar } from "lucide-react";
import { CellAvatar, CellDate, CellIdentity, CellStatusDot } from "@core/crud/cells";
import type { DataGridColumn } from "@core/crud/table/types";
import type { CrmContact } from "../../domain/entities/ContactEntity";

/** Builds column definitions for the CRM Contacts `GenericCrudView` table. */
export function useContactsCrudColumns(
  language: string,
  t: (key: string) => string,
): DataGridColumn<CrmContact>[] {
  const router = useRouter();

  return useMemo<DataGridColumn<CrmContact>[]>(
    () => [
      {
        key: "personLegalNameEn",
        label: t("crmContacts.table.contact"),
        locked: true,
        sortable: true,
        priority: "core",
        minWidth: 210,
        render: (_val, contact: CrmContact) => {
          const displayName =
            language === "ar" && contact.personLegalNameAr
              ? contact.personLegalNameAr
              : contact.personLegalNameEn;
          const secondary =
            language !== "ar" && contact.personLegalNameAr
              ? contact.personLegalNameAr
              : contact.commercialNotes || undefined;
          return (
            <CellIdentity
              leading={
                <CellAvatar
                  name={displayName}
                  size="sm"
                  className="w-auto [&>div:last-child]:hidden"
                />
              }
              primary={
                <span data-testid={`contact-row-link-${contact.id}`} className="block truncate">
                  {displayName}
                </span>
              }
              secondary={secondary}
              onClick={() => router.push(`/crm/contacts/${contact.id}`)}
            />
          );
        },
      },
      {
        key: "primaryAccountId",
        label: t("crmContacts.table.account"),
        sortable: true,
        priority: "core",
        groupable: true,
        minWidth: 160,
        render: (_val, contact: CrmContact) => {
          const accountName =
            language === "ar" && contact.primaryAccountNameAr
              ? contact.primaryAccountNameAr
              : contact.primaryAccountNameEn;

          if (!contact.primaryAccountId || !accountName) {
            return (
              <span className="text-nx-ink-3 text-xs">{t("crmContacts.table.noAccount")}</span>
            );
          }

          return (
            <CellIdentity
              leading={
                <Building2 className="size-3.5 text-nx-accent shrink-0" aria-hidden="true" />
              }
              primary={accountName}
              onClick={() => router.push(`/crm/accounts/${contact.primaryAccountId}`)}
            />
          );
        },
      },
      {
        key: "jobTitleSnapshot",
        label: t("crmContacts.table.role"),
        sortable: true,
        priority: "secondary",
        minWidth: 150,
        render: (_val, contact: CrmContact) => {
          if (!contact.jobTitleSnapshot && !contact.departmentName) {
            return <span className="text-nx-ink-3 text-xs">—</span>;
          }
          return (
            <CellStatusDot
              variant="pill"
              tone="neutral"
              label={
                <>
                  {contact.jobTitleSnapshot && <span>{contact.jobTitleSnapshot}</span>}
                  {contact.jobTitleSnapshot && contact.departmentName && <span> · </span>}
                  {contact.departmentName && <span>{contact.departmentName}</span>}
                </>
              }
            />
          );
        },
      },
      {
        key: "email",
        label: t("crmContacts.table.contactInfo"),
        priority: "secondary",
        minWidth: 170,
        render: (_val, contact: CrmContact) => (
          <CellIdentity
            primary={contact.email || "—"}
            secondary={
              contact.phone ? (
                <span dir="ltr" className="tabular-nums">
                  {contact.phone}
                </span>
              ) : undefined
            }
          />
        ),
      },
      {
        key: "createdAt",
        label: t("crmContacts.table.createdAt"),
        sortable: true,
        priority: "detail",
        minWidth: 120,
        render: (_val, contact: CrmContact) => (
          <CellDate
            value={contact.createdAt}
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
