"use client";

import React, { memo } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@core/ui/card";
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
import {
  Calendar,
  Eye,
  Phone,
  Mail,
  ArrowRight,
  Edit3,
  Trash2,
  MoreHorizontal,
  ExternalLink,
} from "lucide-react";
import type { useContactsDirectoryViewModel } from "../viewmodels/useContactsDirectoryViewModel";
import { localizeContactRole } from "../utils/localizeContactRole";

type ContactsDirectoryItem = ReturnType<typeof useContactsDirectoryViewModel>["contacts"][number];

export interface ContactGridSectionProps {
  contacts: ContactsDirectoryItem[];
  formatDate: (isoString?: string) => string;
  onNavigateToProfile: (contactId: string) => void;
  onPreviewContact: (contact: ContactsDirectoryItem) => void;
  onEditContact: (contact: ContactsDirectoryItem) => void;
  onDeleteContact: (contact: ContactsDirectoryItem) => void;
  canEdit: boolean;
  canDelete: boolean;
}

/**
 * Responsive Card Grid presentation for Contact Directory with compact ⋯ actions.
 */
export const ContactGridSection = memo(function ContactGridSection({
  contacts,
  formatDate,
  onNavigateToProfile,
  onPreviewContact,
  onEditContact,
  onDeleteContact,
  canEdit,
  canDelete,
}: ContactGridSectionProps) {
  const { t, language } = useI18n();
  const isAr = language === "ar";

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {contacts.map((contact) => {
        const subtitle = contact.isPerson
          ? contact.fullName && contact.fullName !== contact.displayName
            ? contact.fullName
            : t("contact.types.Person")
          : contact.legalName && contact.legalName !== contact.displayName
            ? contact.legalName
            : t("contact.types.Organization");

        return (
          <Card
            key={contact.id}
            className="border-nx-line hover:border-nx-line-hi flex flex-col justify-between transition-colors"
          >
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="bg-nx-accent-wash flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-semibold text-nx-accent">
                    {contact.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <CardTitle className="truncate text-base">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => onNavigateToProfile(contact.id)}
                        className="h-auto max-w-full justify-start p-0 text-start text-base font-semibold text-nx-ink hover:bg-transparent hover:text-nx-accent"
                      >
                        <span className="truncate">{contact.displayName}</span>
                      </Button>
                    </CardTitle>
                    <div className="max-w-[180px] truncate text-xs text-nx-ink-3">{subtitle}</div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <Badge variant={contact.isPerson ? "info" : "success"}>
                    {contact.isPerson ? t("contact.types.Person") : t("contact.types.Organization")}
                  </Badge>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-nx-ink-2 hover:text-nx-ink hover:bg-nx-raised"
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
              </div>
            </CardHeader>

            <CardContent className="space-y-2 pb-3 pt-0 text-xs text-nx-ink-2">
              {(contact.primaryPhone || contact.primaryEmail) && (
                <div className="space-y-1 pb-1">
                  {contact.primaryPhone && (
                    <div className="flex items-center gap-1.5 text-nx-ink">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
                      <a
                        href={`tel:${contact.primaryPhone}`}
                        className="truncate font-mono hover:text-nx-accent"
                      >
                        {contact.primaryPhone}
                      </a>
                    </div>
                  )}
                  {contact.primaryEmail && (
                    <div className="flex items-center gap-1.5 text-nx-ink-2">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
                      <a
                        href={`mailto:${contact.primaryEmail}`}
                        className="truncate hover:text-nx-accent"
                      >
                        {contact.primaryEmail}
                      </a>
                    </div>
                  )}
                </div>
              )}

              {contact.roles.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {contact.roles.map((role) => (
                    <Badge key={role} variant="secondary" className="text-[10px]">
                      {localizeContactRole(role, t)}
                    </Badge>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-1.5 text-nx-ink-3">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {t("contact.columns.createdAt")}: {formatDate(contact.createdAt)}
                </span>
              </div>
            </CardContent>

            <div className="border-nx-line bg-nx-raised flex items-center justify-between border-t px-6 py-3">
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onPreviewContact(contact)}
                  className="gap-1 text-xs text-nx-ink-2 hover:text-nx-accent"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("contact.directory.quickPreview")}</span>
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onNavigateToProfile(contact.id)}
                  className="gap-1 text-xs text-nx-accent hover:text-nx-accent"
                >
                  <span>{t("contact.directory.viewProfile")}</span>
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                </Button>
              </div>

              <div className="flex items-center gap-1">
                {canEdit && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-nx-ink-3 hover:text-nx-ink"
                    onClick={() => onEditContact(contact)}
                    aria-label={`${t("contact.editTitle")}: ${contact.displayName}`}
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                )}
                {canDelete && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-nx-ink-3 hover:text-destructive"
                    onClick={() => onDeleteContact(contact)}
                    aria-label={`${t("contact.deleteTitle")}: ${contact.displayName}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                )}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
});
