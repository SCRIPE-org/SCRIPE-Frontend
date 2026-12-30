"use client";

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
import {
  Building2,
  Phone,
  Mail,
  FileText,
  Loader2,
  Info,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import type { CreateOrganizationParams } from "../../../domain/interfaces/IContactRepository";
import { useCreateOrganizationDialogViewModel } from "../../viewmodels/useCreateOrganizationDialogViewModel";

interface CreateOrganizationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (params: CreateOrganizationParams) => Promise<string>;
  onSuccessNavigate?: (contactId: string) => void;
}

/**
 * Modal dialog for creating a new Organization contact with primary contact details.
 */
export function CreateOrganizationDialog({
  open,
  onOpenChange,
  onSubmit,
  onSuccessNavigate,
}: CreateOrganizationDialogProps) {
  const {
    t,
    legalName,
    setLegalName,
    displayName,
    setDisplayName,
    taxId,
    setTaxId,
    phone,
    setPhone,
    email,
    setEmail,
    error,
    setError,
    isSubmitting,
    partialSaveState,
    isRetrying,
    retryError,
    handleClose,
    handleRetryAttach,
    handleSubmit,
  } = useCreateOrganizationDialogViewModel({ onOpenChange, onSubmit, onSuccessNavigate });

  if (partialSaveState) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-[540px]">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-warning/10 text-nx-warning-strong">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle>
                  {t("contact.dialog.partialSaveTitle") || "Contact Identity Created"}
                </DialogTitle>
                <DialogDescription>
                  {t("contact.dialog.partialSaveDesc") ||
                    "The contact record was created with canonical ID, but secondary contact points failed to attach."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="border-nx-line bg-nx-raised space-y-2.5 rounded-lg border p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-nx-ink-3">Canonical Contact ID</span>
                <span className="font-mono font-semibold text-nx-ink">
                  {partialSaveState.contactId}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-nx-ink-3">Legal Business Name</span>
                <span className="font-medium text-nx-ink">{partialSaveState.legalName}</span>
              </div>
              {partialSaveState.failedPhone && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-nx-ink-3">Pending Phone</span>
                  <span className="font-mono text-nx-warning-strong">
                    {partialSaveState.failedPhone}
                  </span>
                </div>
              )}
              {partialSaveState.failedEmail && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-nx-ink-3">Pending Email</span>
                  <span className="font-mono text-nx-warning-strong">
                    {partialSaveState.failedEmail}
                  </span>
                </div>
              )}
            </div>

            {retryError && (
              <div className="rounded-md border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                {retryError}
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const contactId = partialSaveState.contactId;
                handleClose();
                if (onSuccessNavigate && contactId) {
                  onSuccessNavigate(contactId);
                }
              }}
              disabled={isRetrying}
            >
              {t("contact.dialog.continueToProfile") || "Continue to Profile"}
            </Button>
            <Button type="button" onClick={handleRetryAttach} disabled={isRetrying}>
              {isRetrying ? (
                <>
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                  {t("contact.dialog.retryAttachContact") || "Retrying..."}
                </>
              ) : (
                <>
                  <RefreshCw className="me-2 h-4 w-4" />
                  {t("contact.dialog.retryAttachContact") || "Retry Attach Contact Details"}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-success/10 text-success">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle>{t("contact.dialog.createOrgTitle")}</DialogTitle>
                <DialogDescription>{t("contact.dialog.createOrgDesc")}</DialogDescription>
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

            {/* Legal Name */}
            <div className="grid gap-2">
              <Label htmlFor="org-legal-name" className="font-medium text-nx-ink">
                {t("contact.dialog.legalName")} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="org-legal-name"
                value={legalName}
                onChange={(e) => {
                  setLegalName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={t("contact.dialog.legalNamePlaceholder")}
                disabled={isSubmitting}
                required
              />
            </div>

            {/* Display / Commercial Name */}
            <div className="grid gap-2">
              <Label htmlFor="org-display-name" className="font-medium text-nx-ink">
                {t("contact.dialog.displayName")}
              </Label>
              <Input
                id="org-display-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t("contact.dialog.displayNamePlaceholder")}
                disabled={isSubmitting}
              />
            </div>

            {/* Tax / CR Registration ID */}
            <div className="grid gap-2">
              <Label htmlFor="org-tax-id" className="flex items-center gap-1.5 text-nx-ink">
                <FileText className="h-3.5 w-3.5 text-nx-ink-3" />
                {t("contact.dialog.taxId")}
              </Label>
              <Input
                id="org-tax-id"
                value={taxId}
                onChange={(e) => setTaxId(e.target.value)}
                placeholder={t("contact.dialog.taxIdPlaceholder")}
                disabled={isSubmitting}
              />
              <div className="flex items-start gap-1.5 text-xs text-nx-ink-3">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-nx-ink-3" />
                <span>{t("contact.dialog.taxIdHelp")}</span>
              </div>
            </div>

            {/* Contact Methods */}
            <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="org-phone" className="flex items-center gap-1.5 text-nx-ink">
                  <Phone className="h-3.5 w-3.5 text-nx-ink-3" />
                  {t("contact.dialog.phone")}
                </Label>
                <Input
                  id="org-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t("contact.dialog.phonePlaceholder")}
                  disabled={isSubmitting}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="org-email" className="flex items-center gap-1.5 text-nx-ink">
                  <Mail className="h-3.5 w-3.5 text-nx-ink-3" />
                  {t("contact.dialog.email")}
                </Label>
                <Input
                  id="org-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("contact.dialog.emailPlaceholder")}
                  disabled={isSubmitting}
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={handleClose} disabled={isSubmitting}>
              {t("contact.dialog.cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting || !legalName.trim()}>
              {isSubmitting ? (
                <>
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                  {t("contact.dialog.create")}...
                </>
              ) : (
                t("contact.dialog.create")
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
