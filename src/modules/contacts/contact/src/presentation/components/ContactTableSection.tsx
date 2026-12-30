"use client";

import React, { memo, useMemo } from "react";
import { CellAvatar, CellStatusDot } from "@core/crud/cells";
import { TanStackCrudTable, type DataGridColumn } from "@core/crud/table";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@core/ui/dropdown-menu";
import { useI18n } from "@core/providers/i18n-provider";
import { MoreHorizontal, ExternalLink, Edit3, Trash2, Eye, Phone, Mail } from "lucide-react";
import type { useContactsDirectoryViewModel } from "../viewmodels/useContactsDirectoryViewModel";
import { localizeContactRole } from "../utils/localizeContactRole";

type ContactsDirectoryItem = ReturnType<typeof useContactsDirectoryViewModel>["contacts"][number];

export interface ContactTableSectionProps {
  contacts: ContactsDirectoryItem[];
  formatDate: (isoString?: string) => string;
  onNavigateToProfile: (contactId: string) => void;
  onPreviewContact: (contact: ContactsDirectoryItem) => void;
  onEditContact: (contact: ContactsDirectoryItem) => void;
  onDeleteContact: (contact: ContactsDirectoryItem) => void;
  canEdit: boolean;
  canDelete: boolean;
  sortColumn?: string;
  sortDirection?: "asc" | "desc";
  onSortChange?: (column: string, direction: "asc" | "desc") => void;
}

/**
 * Table presentation for Contact Directory with compact ⋯ actions matching /users.
 */
export const ContactTableSection = memo(function ContactTableSection({
  contacts,
  formatDate,
  onNavigateToProfile,
  onPreviewContact,
  onEditContact,
  onDeleteContact,
  canEdit,
  canDelete,
  sortColumn,
  sortDirection,
  onSortChange,
}: ContactTableSectionProps) {
  const { t, language } = useI18n();
  const isAr = language === "ar";

  const columns = useMemo<DataGridColumn<ContactsDirectoryItem>[]>(
    () => [
      {
        key: "displayName",
        label: t("contact.columns.displayName"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_value: string, contact: ContactsDirectoryItem) => {
          const subtitle = contact.isPerson
            ? contact.fullName && contact.fullName !== contact.displayName
              ? contact.fullName
              : t("contact.types.Person")
            : contact.legalName && contact.legalName !== contact.displayName
              ? contact.legalName
              : t("contact.types.Organization");

          return (
            <CellAvatar
              name={contact.displayName}
              subtitle={subtitle}
              initials={contact.initials}
              size="md"
            />
          );
        },
      },
      {
        key: "contactType",
        label: t("contact.columns.type"),
        priority: "core",
        render: (_value: unknown, contact: ContactsDirectoryItem) => (
          <div className="flex flex-wrap items-center gap-1">
            <CellStatusDot
              label={contact.isPerson ? t("contact.types.Person") : t("contact.types.Organization")}
              tone={contact.isPerson ? "info" : "success"}
            />
            {contact.roles.slice(0, 2).map((role) => (
              <Badge key={role} variant="secondary" className="text-[11px]">
                {localizeContactRole(role, t)}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        key: "primaryPhone",
        label: t("contact.directory.quickContact"),
        priority: "secondary",
        render: (_value: unknown, contact: ContactsDirectoryItem) => (
          <div className="text-xs text-nx-ink-2">
            {contact.primaryPhone || contact.primaryEmail ? (
              <div className="flex min-w-0 flex-col gap-0.5">
                {contact.primaryPhone && (
                  <a
                    href={`tel:${contact.primaryPhone}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 truncate font-mono text-nx-ink hover:text-nx-accent"
                  >
                    <Phone className="h-3 w-3 shrink-0 text-nx-ink-3" aria-hidden="true" />
                    <bdi dir="ltr" className="truncate">
                      {contact.primaryPhone}
                    </bdi>
                  </a>
                )}
                {contact.primaryEmail && (
                  <a
                    href={`mailto:${contact.primaryEmail}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex max-w-[200px] items-center gap-1 truncate text-nx-ink-2 hover:text-nx-accent"
                  >
                    <Mail className="h-3 w-3 shrink-0 text-nx-ink-3" aria-hidden="true" />
                    <bdi dir="ltr" className="truncate">
                      {contact.primaryEmail}
                    </bdi>
                  </a>
                )}
              </div>
            ) : (
              <span className="text-nx-ink-3">{t("contact.directory.noContactRegistered")}</span>
            )}
          </div>
        ),
      },
      {
        key: "createdAt",
        label: t("contact.columns.createdAt"),
        sortable: true,
        priority: "detail",
        render: (_value: unknown, contact: ContactsDirectoryItem) => (
          <span className="text-xs text-nx-ink-2 tabular-nums">{formatDate(contact.createdAt)}</span>
        ),
      },
    ],
    [formatDate, t],
  );

  return (
    <TanStackCrudTable<ContactsDirectoryItem>
      tableId="contacts.directory"
      data={contacts}
      columns={columns}
      sortColumn={sortColumn}
      sortDirection={sortDirection}
      onSortChange={onSortChange}
      onRowClick={(contact) => onNavigateToProfile(contact.id)}
      getRowHref={(contact) => `/contacts/directory/${encodeURIComponent(contact.id)}`}
      hideToolbar
      hidePagination
      enableColumnVisibility={false}
      enableResponsiveColumns
      overrideTableStyle="minimal"
      stickyActions
      renderRowActionButtons={(contact) => (
        <div className="flex items-center justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={(e) => e.stopPropagation()}
                className="h-8 w-8 text-nx-ink-2 hover:bg-nx-raised hover:text-nx-ink"
                aria-label={t("contact.columns.actions")}
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align={isAr ? "start" : "end"} className="w-48">
              <DropdownMenuItem
                onClick={() => onPreviewContact(contact)}
                className="cursor-pointer gap-2"
              >
                <Eye className="h-4 w-4 text-nx-info" aria-hidden="true" />
                <span>{t("contact.directory.quickPreview")}</span>
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() => onNavigateToProfile(contact.id)}
                className="cursor-pointer gap-2"
              >
                <ExternalLink
                  className="h-4 w-4 text-nx-accent rtl:scale-x-[-1]"
                  aria-hidden="true"
                />
                <span>{t("contact.directory.viewProfile")}</span>
              </DropdownMenuItem>

              {canEdit && (
                <DropdownMenuItem
                  onClick={() => onEditContact(contact)}
                  className="cursor-pointer gap-2"
                >
                  <Edit3 className="h-4 w-4 text-nx-ink-2" aria-hidden="true" />
                  <span>{t("contact.editTitle")}</span>
                </DropdownMenuItem>
              )}

              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => onDeleteContact(contact)}
                    className="cursor-pointer gap-2 text-destructive focus:text-destructive"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                    <span>{t("contact.deleteTitle")}</span>
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    />
  );
});
