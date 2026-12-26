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

type ContactsDirectoryItem = ReturnType<typeof useContactsDirectoryViewModel>["parties"][number];

export interface ContactTableSectionProps {
  parties: ContactsDirectoryItem[];
  formatDate: (isoString?: string) => string;
  onNavigateToProfile: (partyId: string) => void;
  onPreviewParty: (party: ContactsDirectoryItem) => void;
  onEditParty: (party: ContactsDirectoryItem) => void;
  onDeleteParty: (party: ContactsDirectoryItem) => void;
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
  parties,
  formatDate,
  onNavigateToProfile,
  onPreviewParty,
  onEditParty,
  onDeleteParty,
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
        label: t("party.columns.displayName"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_value: string, party: ContactsDirectoryItem) => {
          const subtitle = party.isPerson
            ? party.fullName && party.fullName !== party.displayName
              ? party.fullName
              : t("party.types.Person")
            : party.legalName && party.legalName !== party.displayName
              ? party.legalName
              : t("party.types.Organization");

          return (
            <CellAvatar
              name={party.displayName}
              subtitle={subtitle}
              initials={party.initials}
              size="md"
            />
          );
        },
      },
      {
        key: "partyType",
        label: t("party.columns.type"),
        priority: "core",
        render: (_value: unknown, party: ContactsDirectoryItem) => (
          <div className="flex flex-wrap items-center gap-1">
            <CellStatusDot
              label={party.isPerson ? t("party.types.Person") : t("party.types.Organization")}
              tone={party.isPerson ? "info" : "success"}
            />
            {party.roles.slice(0, 2).map((role) => (
              <Badge key={role} variant="secondary" className="text-[11px]">
                {localizeContactRole(role, t)}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        key: "primaryPhone",
        label: t("party.directory.quickContact"),
        priority: "secondary",
        render: (_value: unknown, party: ContactsDirectoryItem) => (
          <div className="text-xs text-nx-ink-2">
            {party.primaryPhone || party.primaryEmail ? (
              <div className="flex min-w-0 flex-col gap-0.5">
                {party.primaryPhone && (
                  <a
                    href={`tel:${party.primaryPhone}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 truncate font-mono text-nx-ink hover:text-nx-accent"
                  >
                    <Phone className="h-3 w-3 shrink-0 text-nx-ink-3" aria-hidden="true" />
                    <bdi dir="ltr" className="truncate">
                      {party.primaryPhone}
                    </bdi>
                  </a>
                )}
                {party.primaryEmail && (
                  <a
                    href={`mailto:${party.primaryEmail}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex max-w-[200px] items-center gap-1 truncate text-nx-ink-2 hover:text-nx-accent"
                  >
                    <Mail className="h-3 w-3 shrink-0 text-nx-ink-3" aria-hidden="true" />
                    <bdi dir="ltr" className="truncate">
                      {party.primaryEmail}
                    </bdi>
                  </a>
                )}
              </div>
            ) : (
              <span className="text-nx-ink-3">{t("party.directory.noContactRegistered")}</span>
            )}
          </div>
        ),
      },
      {
        key: "createdAt",
        label: t("party.columns.createdAt"),
        sortable: true,
        priority: "detail",
        render: (_value: unknown, party: ContactsDirectoryItem) => (
          <span className="text-xs text-nx-ink-2 tabular-nums">{formatDate(party.createdAt)}</span>
        ),
      },
    ],
    [formatDate, t],
  );

  return (
    <TanStackCrudTable<ContactsDirectoryItem>
      tableId="contacts.directory"
      data={parties}
      columns={columns}
      sortColumn={sortColumn}
      sortDirection={sortDirection}
      onSortChange={onSortChange}
      onRowClick={(party) => onNavigateToProfile(party.id)}
      getRowHref={(party) => `/contacts/directory/${encodeURIComponent(party.id)}`}
      hideToolbar
      hidePagination
      enableColumnVisibility={false}
      enableResponsiveColumns
      overrideTableStyle="minimal"
      stickyActions
      renderRowActionButtons={(party) => (
        <div className="flex items-center justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={(e) => e.stopPropagation()}
                className="h-8 w-8 text-nx-ink-2 hover:bg-nx-raised hover:text-nx-ink"
                aria-label={t("party.columns.actions")}
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align={isAr ? "start" : "end"} className="w-48">
              <DropdownMenuItem
                onClick={() => onPreviewParty(party)}
                className="cursor-pointer gap-2"
              >
                <Eye className="h-4 w-4 text-nx-info" aria-hidden="true" />
                <span>{t("party.directory.quickPreview")}</span>
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() => onNavigateToProfile(party.id)}
                className="cursor-pointer gap-2"
              >
                <ExternalLink
                  className="h-4 w-4 text-nx-accent rtl:scale-x-[-1]"
                  aria-hidden="true"
                />
                <span>{t("party.directory.viewProfile")}</span>
              </DropdownMenuItem>

              {canEdit && (
                <DropdownMenuItem
                  onClick={() => onEditParty(party)}
                  className="cursor-pointer gap-2"
                >
                  <Edit3 className="h-4 w-4 text-nx-ink-2" aria-hidden="true" />
                  <span>{t("party.editTitle")}</span>
                </DropdownMenuItem>
              )}

              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => onDeleteParty(party)}
                    className="cursor-pointer gap-2 text-destructive focus:text-destructive"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                    <span>{t("party.deleteTitle")}</span>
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
