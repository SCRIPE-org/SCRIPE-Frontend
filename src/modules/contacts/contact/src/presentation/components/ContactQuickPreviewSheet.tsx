"use client";

import React, { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@core/ui/sheet";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";
import type { Contact } from "../../domain/entities/Contact";
import type { ContactProfile } from "../../domain/entities/ContactProfile";
import { localizeContactRole } from "../utils/localizeContactRole";
import {
  User,
  Building,
  Calendar,
  Lock,
  ExternalLink,
  Edit3,
  Copy,
  Check,
  ShieldCheck,
  Phone,
  Mail,
  Briefcase,
} from "lucide-react";

interface ContactQuickPreviewSheetProps {
  contact: Contact | null;
  profile?: ContactProfile | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigateToProfile: (contactId: string) => void;
  onEditContact?: (contact: Contact) => void;
}

/**
 * Slide-over sheet for inspecting quick summary details of a contact.
 */
export function ContactQuickPreviewSheet({
  contact,
  profile,
  open,
  onOpenChange,
  onNavigateToProfile,
  onEditContact,
}: ContactQuickPreviewSheetProps) {
  const { t, language } = useI18n();
  const intlLocale = resolveIntlLocale(language);
  const [copiedId, setCopiedId] = useState(false);

  if (!contact) return null;

  const handleCopyId = () => {
    navigator.clipboard.writeText(contact.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const formatDate = (isoString?: string | null) => {
    if (!isoString) return "—";
    try {
      return new Intl.DateTimeFormat(intlLocale, {
        year: "numeric",
        month: "short",
        day: "numeric",
      }).format(new Date(isoString));
    } catch {
      return isoString;
    }
  };

  const primaryPhone = profile?.primaryPhone || contact.primaryPhone || null;
  const primaryEmail = profile?.primaryEmail || contact.primaryEmail || null;
  const activeRoles =
    profile?.roles && profile.roles.length > 0 ? profile.roles.map((r) => r.roleType) : contact.roles;
  const secondarySubtitle = contact.isPerson
    ? profile?.fullName || contact.fullName
    : profile?.legalName || contact.legalName;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="end"
        className="flex w-full flex-col justify-between overflow-y-auto sm:max-w-md"
      >
        <div className="space-y-6">
          <SheetHeader className="border-nx-line border-b pb-4">
            <div className="flex items-center gap-2">
              <Badge variant={contact.isPerson ? "info" : "success"}>
                {contact.isPerson ? t("contact.types.Person") : t("contact.types.Organization")}
              </Badge>
              <span className="font-mono text-xs text-nx-ink-3">
                {contact.isPerson ? "INDIVIDUAL" : "CORPORATE"}
              </span>
            </div>
            <div className="flex items-start gap-3 pt-2">
              <div className="bg-nx-accent-wash flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-base font-bold text-nx-accent">
                {contact.initials}
              </div>
              <div className="min-w-0">
                <SheetTitle className="truncate text-xl font-bold">{contact.displayName}</SheetTitle>
                <SheetDescription className="truncate text-xs text-nx-ink-2">
                  {secondarySubtitle && secondarySubtitle !== contact.displayName
                    ? secondarySubtitle
                    : contact.isPerson
                      ? t("contact.profile.personDetails")
                      : t("contact.profile.orgDetails")}
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          {/* Canonical ID & Type Protection Banner */}
          <div className="space-y-3">
            <div className="bg-nx-raised border-nx-line space-y-2 rounded-lg border p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-nx-ink-3">
                  {t("contact.quickPreview.canonicalId")}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyId}
                  className="flex h-6 items-center gap-1 px-1.5 py-0 font-mono text-[11px] text-nx-ink transition-colors hover:text-nx-accent"
                  title="Copy ID"
                >
                  {copiedId ? (
                    <>
                      <Check className="h-3 w-3 text-success" />
                      <span className="text-success">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </>
                  )}
                </Button>
              </div>
              <div className="border-nx-line select-all truncate rounded border bg-nx-surface px-2 py-1 font-mono text-xs text-nx-ink">
                {contact.id}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-nx-line bg-nx-raised px-3 py-2 text-xs">
              <div className="flex items-center gap-1.5 font-medium text-nx-ink">
                <Lock className="h-3.5 w-3.5 text-nx-ink-3" />
                <span>{t("contact.profile.immutableType") || "Immutable contact type"}</span>
              </div>
              <Badge variant="outline" className="border-nx-line text-[10px] text-nx-ink-2">
                {t("contact.profile.immutableBadge") || "Protected"}
              </Badge>
            </div>
          </div>

          {/* Contact Channels */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
              {t("contact.quickPreview.contacts")}
            </h4>
            <div className="border-nx-line space-y-2 rounded-xl border bg-nx-surface p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-nx-ink-2">
                  <Phone className="h-3.5 w-3.5 text-nx-accent" />
                  <span>{t("contact.profile.primaryTelephone") || "Phone"}</span>
                </span>
                {primaryPhone ? (
                  <a
                    href={`tel:${primaryPhone}`}
                    className="truncate font-mono font-medium text-nx-ink hover:text-nx-accent"
                  >
                    {primaryPhone}
                  </a>
                ) : (
                  <span className="text-nx-ink-3">{t("contact.directory.noContactRegistered")}</span>
                )}
              </div>
              <div className="border-nx-line flex items-center justify-between gap-2 border-t pt-1.5">
                <span className="flex items-center gap-1.5 text-nx-ink-2">
                  <Mail className="h-3.5 w-3.5 text-nx-accent" />
                  <span>{t("contact.profile.primaryEmail") || "Email"}</span>
                </span>
                {primaryEmail ? (
                  <a
                    href={`mailto:${primaryEmail}`}
                    className="max-w-[200px] truncate font-medium text-nx-ink hover:text-nx-accent"
                  >
                    {primaryEmail}
                  </a>
                ) : (
                  <span className="text-nx-ink-3">{t("contact.directory.noContactRegistered")}</span>
                )}
              </div>
            </div>
          </div>

          {/* Active Roles */}
          {activeRoles.length > 0 && (
            <div className="space-y-2">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
                <Briefcase className="h-3.5 w-3.5" />
                <span>{t("contact.profile.activeRoles")}</span>
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {activeRoles.map((role) => (
                  <Badge key={role} variant="secondary" className="text-xs">
                    {localizeContactRole(role, t)}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Summary Details */}
          <div className="space-y-3 pt-1">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
              {t("contact.quickPreview.completeness")}
            </h4>

            <div className="border-nx-line space-y-2 rounded-xl border bg-nx-surface p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-nx-ink-2">{t("contact.columns.type")}</span>
                <div className="flex items-center gap-1 font-medium text-nx-ink">
                  {contact.isPerson ? (
                    <User className="h-3.5 w-3.5 text-info" />
                  ) : (
                    <Building className="h-3.5 w-3.5 text-success" />
                  )}
                  <span>
                    {contact.isPerson
                      ? t("contact.types.Person")
                      : contact.isOrganization
                        ? t("contact.types.Organization")
                        : contact.type}
                  </span>
                </div>
              </div>

              {contact.isPerson && profile?.person?.dateOfBirth && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-nx-ink-2">{t("contact.profile.dob")}</span>
                  <span className="text-xs font-medium text-nx-ink">
                    {formatDate(profile.person.dateOfBirth)}
                  </span>
                </div>
              )}

              {contact.isOrganization && (profile?.taxId || profile?.organization?.taxId) && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-nx-ink-2">{t("contact.profile.taxId")}</span>
                  <span className="font-mono text-xs text-nx-ink">
                    {profile.taxId || profile.organization?.taxId}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-sm">
                <span className="text-nx-ink-2">{t("contact.quickPreview.created")}</span>
                <div className="flex items-center gap-1.5 font-mono text-xs text-nx-ink-2">
                  <Calendar className="h-3.5 w-3.5 text-nx-ink-3" />
                  <span>{formatDate(contact.createdAt || profile?.createdAt)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-nx-ink-2">{t("contact.profile.recordStatus")}</span>
                <Badge variant="success" className="gap-1 text-[11px]">
                  <ShieldCheck className="h-3 w-3" />
                  <span>{t("contact.quickPreview.active")}</span>
                </Badge>
              </div>
            </div>
          </div>
        </div>

        <SheetFooter className="border-nx-line flex-col gap-2 border-t pt-6 sm:flex-col">
          <Button
            onClick={() => {
              onOpenChange(false);
              onNavigateToProfile(contact.id);
            }}
            className="w-full gap-2"
          >
            <ExternalLink className="h-4 w-4 rtl:scale-x-[-1]" aria-hidden="true" />
            <span>{t("contact.quickPreview.viewProfile")}</span>
          </Button>

          {onEditContact && (
            <Button
              variant="outline"
              onClick={() => {
                onOpenChange(false);
                onEditContact(contact);
              }}
              className="w-full gap-2"
            >
              <Edit3 className="h-4 w-4" />
              <span>{t("contact.quickPreview.edit")}</span>
            </Button>
          )}

          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="w-full text-xs text-nx-ink-3 hover:text-nx-ink"
          >
            {t("contact.quickPreview.close")}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
