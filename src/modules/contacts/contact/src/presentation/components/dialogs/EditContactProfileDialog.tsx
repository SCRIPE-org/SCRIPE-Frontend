"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Badge } from "@core/ui/badge";
import { Checkbox } from "@core/ui/checkbox";
import { useI18n } from "@core/providers/i18n-provider";
import {
  Edit3,
  Lock,
  Loader2,
  Calendar,
  ShieldCheck,
  FileText,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type { Contact } from "../../../domain/entities/Contact";
import type { ContactProfile } from "../../../domain/entities/ContactProfile";

/**
 * Subtype attributes submitted when editing a Contact record.
 */
export interface EditContactSubmitOptions {
  type?: string;
  fullName?: string;
  givenName?: string;
  middleNames?: string;
  familyName?: string;
  dateOfBirth?: string | null;
  isMinor?: boolean;
  legalName?: string;
  taxId?: string | null;
  rowVersion?: string | null;
}

interface EditContactProfileDialogProps {
  contact: Contact | null;
  profile?: ContactProfile | null;
  initialFullName?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (id: string, displayName: string, options?: EditContactSubmitOptions) => Promise<void>;
}

function toDateInputValue(isoOrDate?: string | null): string {
  if (!isoOrDate) return "";
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(isoOrDate);
  if (match) return match[1];
  try {
    const d = new Date(isoOrDate);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString().slice(0, 10);
    }
  } catch {
    // ignore
  }
  return "";
}

function EditContactForm({
  contact,
  profile,
  initialFullName,
  onClose,
  onSubmit,
}: {
  contact: Contact;
  profile?: ContactProfile | null;
  initialFullName?: string | null;
  onClose: () => void;
  onSubmit: (id: string, displayName: string, options?: EditContactSubmitOptions) => Promise<void>;
}) {
  const { t } = useI18n();

  const resolvedInitialFullName =
    initialFullName || profile?.fullName || contact.fullName || contact.displayName;
  const resolvedInitialLegalName = profile?.legalName || contact.legalName || contact.displayName;

  const [fullName, setFullName] = useState(resolvedInitialFullName);
  const [displayName, setDisplayName] = useState(contact.displayName);
  const [givenName, setGivenName] = useState(
    profile?.person?.givenName || profile?.person?.firstName || "",
  );
  const [middleNames, setMiddleNames] = useState(profile?.person?.middleNames || "");
  const [familyName, setFamilyName] = useState(
    profile?.person?.familyName || profile?.person?.lastName || "",
  );
  const [showAdditionalNames, setShowAdditionalNames] = useState(false);
  const [dateOfBirth, setDateOfBirth] = useState(toDateInputValue(profile?.person?.dateOfBirth));
  const [isMinor, setIsMinor] = useState<boolean>(Boolean(profile?.person?.isMinor));

  const [legalName, setLegalName] = useState(resolvedInitialLegalName);
  const [taxId, setTaxId] = useState(profile?.organization?.taxId || profile?.taxId || "");

  const [hasEditedFullName, setHasEditedFullName] = useState(false);
  const [prevInitialFullName, setPrevInitialFullName] = useState(initialFullName);
  const [prevProfileId, setPrevProfileId] = useState(profile?.id);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (initialFullName !== prevInitialFullName) {
    setPrevInitialFullName(initialFullName);
    if (initialFullName && !hasEditedFullName && !error) {
      setFullName(initialFullName);
    }
  }

  if (profile?.id && profile.id !== prevProfileId) {
    setPrevProfileId(profile.id);
    if (contact.isPerson && profile.person) {
      if (!hasEditedFullName && profile.fullName) {
        setFullName(profile.fullName);
      }
      setGivenName(profile.person.givenName || profile.person.firstName || "");
      setMiddleNames(profile.person.middleNames || "");
      setFamilyName(profile.person.familyName || profile.person.lastName || "");
      setDateOfBirth(toDateInputValue(profile.person.dateOfBirth));
      setIsMinor(Boolean(profile.person.isMinor));
    } else if (contact.isOrganization) {
      if (profile.legalName) {
        setLegalName(profile.legalName);
      }
      setTaxId(profile.organization?.taxId || profile.taxId || "");
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedDisplayName = displayName.trim();
    const trimmedFullName = fullName.trim();
    const trimmedLegalName = legalName.trim();

    if (contact.isPerson && !trimmedFullName) {
      setError(t("contact.dialog.nameRequired") || "Full name is required");
      return;
    }
    if (contact.isOrganization && !trimmedLegalName && !trimmedDisplayName) {
      setError(t("contact.dialog.legalNameRequired") || "Legal Business Name is required");
      return;
    }
    if (!trimmedDisplayName && !trimmedFullName && !trimmedLegalName) {
      setError(t("contact.dialog.nameRequired") || "Display name is required");
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      if (contact.isPerson) {
        await onSubmit(contact.id, trimmedDisplayName || trimmedFullName, {
          type: contact.type,
          fullName: trimmedFullName,
          givenName: givenName.trim() || undefined,
          middleNames: middleNames.trim() || undefined,
          familyName: familyName.trim() || undefined,
          dateOfBirth: dateOfBirth ? dateOfBirth : null,
          isMinor,
        });
      } else {
        await onSubmit(contact.id, trimmedDisplayName || trimmedLegalName, {
          type: contact.type,
          legalName: trimmedLegalName || trimmedDisplayName,
          taxId: taxId.trim() || null,
        });
      }
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to update contact";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <DialogHeader>
        <div className="flex items-center gap-2">
          <div className="bg-nx-accent-wash flex h-9 w-9 items-center justify-center rounded-lg text-nx-accent">
            <Edit3 className="h-5 w-5" />
          </div>
          <div>
            <DialogTitle>
              {t("contact.dialog.editContactTitle") || t("contact.dialog.editNameTitle")}
            </DialogTitle>
            <DialogDescription>
              {t("contact.dialog.editContactDesc") || t("contact.dialog.editNameDesc")}
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <div className="grid gap-4 py-4">
        {error && (
          <div
            role="alert"
            className="rounded-md border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {error}
          </div>
        )}

        {/* Immutable Identity Attributes Info */}
        <div className="bg-nx-raised border-nx-line flex items-center justify-between rounded-lg border p-3 text-xs">
          <div className="space-y-1">
            <span className="block text-nx-ink-3">{t("contact.profile.immutableType")}</span>
            <Badge variant={contact.isPerson ? "info" : "success"}>{contact.type}</Badge>
          </div>
          <div className="flex items-center gap-1.5 text-nx-ink-3">
            <Lock className="h-3.5 w-3.5" />
            <span>{t("contact.profile.immutableType") || "Immutable contact type"}</span>
          </div>
        </div>

        {contact.isPerson ? (
          <>
            <div className="grid gap-2">
              <Label htmlFor="edit-contact-fullname" className="font-medium text-nx-ink">
                {t("contact.dialog.fullName") || "Full Name"}{" "}
                <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-contact-fullname"
                value={fullName}
                onChange={(e) => {
                  setHasEditedFullName(true);
                  setFullName(e.target.value);
                  if (error) setError(null);
                }}
                disabled={isSubmitting}
                required
              />
            </div>

            {/* Display Name Input */}
            <div className="grid gap-2">
              <Label htmlFor="edit-contact-name" className="font-medium text-nx-ink">
                {t("contact.dialog.displayName")} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-contact-name"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (error) setError(null);
                }}
                disabled={isSubmitting}
                required
              />
            </div>

            {/* Optional Additional Names Accordion */}
            <div className="border-nx-line bg-nx-raised rounded-lg border p-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowAdditionalNames(!showAdditionalNames)}
                className="flex h-auto w-full items-center justify-between p-0 text-xs font-medium text-nx-ink transition-colors hover:bg-transparent hover:text-nx-accent"
              >
                <span>{t("contact.dialog.additionalNames")}</span>
                {showAdditionalNames ? (
                  <ChevronUp className="h-3.5 w-3.5 text-nx-ink-3" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 text-nx-ink-3" />
                )}
              </Button>

              {showAdditionalNames && (
                <div className="border-nx-line mt-2 grid grid-cols-1 gap-2 border-t pt-3 sm:grid-cols-3">
                  <div className="grid gap-1.5">
                    <Label htmlFor="edit-person-given-name" className="text-xs text-nx-ink-2">
                      {t("contact.dialog.givenName")}
                    </Label>
                    <Input
                      id="edit-person-given-name"
                      value={givenName}
                      onChange={(e) => setGivenName(e.target.value)}
                      disabled={isSubmitting}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="edit-person-middle-names" className="text-xs text-nx-ink-2">
                      {t("contact.dialog.middleNames")}
                    </Label>
                    <Input
                      id="edit-person-middle-names"
                      value={middleNames}
                      onChange={(e) => setMiddleNames(e.target.value)}
                      disabled={isSubmitting}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="edit-person-family-name" className="text-xs text-nx-ink-2">
                      {t("contact.dialog.familyName")}
                    </Label>
                    <Input
                      id="edit-person-family-name"
                      value={familyName}
                      onChange={(e) => setFamilyName(e.target.value)}
                      disabled={isSubmitting}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Date of Birth & Minor Flag */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="edit-person-dob" className="flex items-center gap-1.5 text-nx-ink">
                  <Calendar className="h-3.5 w-3.5 text-nx-ink-3" />
                  {t("contact.dialog.dob")}
                </Label>
                <Input
                  id="edit-person-dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <div className="flex items-center gap-2 pt-6">
                <Checkbox
                  id="edit-person-is-minor"
                  checked={isMinor}
                  onCheckedChange={(checked) => setIsMinor(checked === true)}
                  disabled={isSubmitting}
                />
                <Label
                  htmlFor="edit-person-is-minor"
                  className="flex cursor-pointer items-center gap-1 text-xs text-nx-ink"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-nx-accent" />
                  {t("contact.dialog.isMinorLabel")}
                </Label>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Organization Legal Name */}
            <div className="grid gap-2">
              <Label htmlFor="edit-org-legal-name" className="font-medium text-nx-ink">
                {t("contact.dialog.legalName")} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-org-legal-name"
                value={legalName}
                onChange={(e) => {
                  setLegalName(e.target.value);
                  if (error) setError(null);
                }}
                disabled={isSubmitting}
                required
              />
            </div>

            {/* Display Name Input */}
            <div className="grid gap-2">
              <Label htmlFor="edit-contact-name" className="font-medium text-nx-ink">
                {t("contact.dialog.displayName")} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-contact-name"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (error) setError(null);
                }}
                disabled={isSubmitting}
                required
              />
            </div>

            {/* Organization Tax / CR Registration ID */}
            <div className="grid gap-2">
              <Label htmlFor="edit-org-tax-id" className="flex items-center gap-1.5 text-nx-ink">
                <FileText className="h-3.5 w-3.5 text-nx-ink-3" />
                {t("contact.dialog.taxId")}
              </Label>
              <Input
                id="edit-org-tax-id"
                value={taxId}
                onChange={(e) => setTaxId(e.target.value)}
                placeholder={t("contact.dialog.taxIdPlaceholder")}
                disabled={isSubmitting}
              />
            </div>
          </>
        )}
      </div>

      <DialogFooter className="gap-2 sm:gap-0">
        <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
          {t("contact.dialog.cancel")}
        </Button>
        <Button
          type="submit"
          disabled={
            isSubmitting ||
            !displayName.trim() ||
            (contact.isPerson && !fullName.trim()) ||
            (contact.isOrganization && !legalName.trim())
          }
        >
          {isSubmitting ? (
            <>
              <Loader2 className="me-2 h-4 w-4 animate-spin" />
              {t("contact.dialog.save")}...
            </>
          ) : (
            t("contact.dialog.save")
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

/**
 * Modal dialog for editing a contact's identity and subtype details.
 */
export function EditContactProfileDialog({
  contact,
  profile,
  initialFullName,
  open,
  onOpenChange,
  onSubmit,
}: EditContactProfileDialogProps) {
  if (!contact) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px]">
        <EditContactForm
          key={`${contact.id}-${open ? "open" : "closed"}`}
          contact={contact}
          profile={profile}
          initialFullName={initialFullName}
          onClose={() => onOpenChange(false)}
          onSubmit={onSubmit}
        />
      </DialogContent>
    </Dialog>
  );
}
