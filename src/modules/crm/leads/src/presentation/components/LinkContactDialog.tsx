"use client";

import { useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { CrmEntitySearchSelect, type CrmEntitySearchItem } from "@modules/crm/shared";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Label } from "@core/ui/label";
import { Switch } from "@core/ui/switch";
import { Alert, AlertDescription } from "@core/ui/alert";
import { AlertCircle, Building2, UserCheck } from "lucide-react";
import type { CrmLead, LinkContactToLeadInput } from "../../domain/entities/LeadEntity";
import { buildLeadQuickCreateDefaults } from "../utils/leadTransitionHelpers";

/** Candidate Contacts organization or person lookup projection for lead linking. */
export interface LeadCandidateContactOption {
  canonicalContactId: string;
  legalNameEn: string;
  legalNameAr?: string | null;
  canonicalContactKind: string;
  isVerified: boolean;
}

interface LinkContactDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lead: CrmLead | null;
  onSubmit: (input: LinkContactToLeadInput) => Promise<boolean>;
  onLookupContacts?: (
    search?: string,
    canonicalContactKind?: "Organization" | "Person",
  ) => Promise<LeadCandidateContactOption[]>;
  isSubmitting?: boolean;
  submitError?: string | null;
}

/** Modal dialog for linking a verified Contacts organization, person, or account to a Lead. */
export function LinkContactDialog({
  open,
  onOpenChange,
  lead,
  onSubmit,
  isSubmitting = false,
  submitError,
}: LinkContactDialogProps) {
  const { t, language } = useI18n();
  const isRtl = language === "ar";

  const [organizationContactId, setOrganizationContactId] = useState("");
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [personContactId, setPersonContactId] = useState("");
  const [createMissingContacts, setCreateMissingContacts] = useState(true);
  const [prevSyncKey, setPrevSyncKey] = useState("");

  const syncKey = open && lead ? `${lead.id}:${lead.rowVersion ?? ""}` : "";
  if (syncKey && syncKey !== prevSyncKey && lead) {
    setPrevSyncKey(syncKey);
    setOrganizationContactId(lead.organizationContactId ?? "");
    setSelectedAccountId(lead.accountId ?? "");
    setPersonContactId(lead.personContactId ?? "");
    setCreateMissingContacts(true);
  } else if (!open && prevSyncKey !== "") {
    setPrevSyncKey("");
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead) return;

    const success = await onSubmit({
      leadId: lead.id,
      organizationContactId: organizationContactId.trim() || undefined,
      personContactId: personContactId.trim() || undefined,
      accountId: selectedAccountId.trim() || undefined,
      createMissingContacts,
      expectedRowVersion: lead.rowVersion ?? "",
    });

    if (success) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-md bg-nx-surface border-nx-line"
        dir={isRtl ? "rtl" : "ltr"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-nx-ink font-heading">
              {t("crmLeads.contactLink.dialogTitle")}
            </DialogTitle>
            <DialogDescription className="text-xs text-nx-ink-2">
              {t("crmLeads.contactLink.dialogDescription")}
            </DialogDescription>
          </DialogHeader>

          {submitError && (
            <Alert variant="destructive" className="py-2 px-3">
              <AlertCircle className="size-4" />
              <AlertDescription className="text-xs">{submitError}</AlertDescription>
            </Alert>
          )}

          {/* Lead Summary Box */}
          <div className="p-3 rounded-nx-md bg-nx-raised border border-nx-line space-y-1.5 text-xs">
            <div className="flex items-center gap-2 text-nx-ink font-medium">
              <Building2 className="size-3.5 text-nx-ink-3 shrink-0" />
              <span>{lead?.companyName || t("crmLeads.contactLink.noCompany")}</span>
            </div>
            <div className="flex items-center gap-2 text-nx-ink-2">
              <UserCheck className="size-3.5 text-nx-ink-3 shrink-0" />
              <span>
                {lead?.fullName || t("crmLeads.contactLink.noContact")}
                {lead?.email ? ` (${lead.email})` : ""}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {/* Organization Select */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-nx-ink">
                {t("crmLeads.contactLink.organizationContactIdLabel")}
              </Label>
              <CrmEntitySearchSelect
                data-testid="link-contact-org-select"
                entityKind="account"
                valueMode="canonicalContactId"
                value={organizationContactId}
                initialLabel={
                  lead?.organizationDisplayName ||
                  lead?.accountDisplayName ||
                  lead?.companyName ||
                  undefined
                }
                onChange={(val: string, item?: CrmEntitySearchItem) => {
                  setOrganizationContactId(val);
                  setSelectedAccountId(item?.accountId || "");
                }}
                placeholder={
                  lead?.companyName
                    ? t("crmLeads.contactLink.autoCreateMatchLabel", { name: lead.companyName })
                    : t("crmLeads.contactLink.organizationContactIdHint")
                }
                enableQuickCreate
                quickCreateDefaultKind="account"
                quickCreateInitialValues={buildLeadQuickCreateDefaults(lead, "account")}
                allowClear
              />
            </div>

            {/* Contact Person Select */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-nx-ink">
                {t("crmLeads.contactLink.personContactIdLabel")}
              </Label>
              <CrmEntitySearchSelect
                data-testid="link-contact-person-select"
                entityKind="contact"
                valueMode="canonicalContactId"
                accountId={selectedAccountId || undefined}
                value={personContactId}
                initialLabel={lead?.personDisplayName || lead?.fullName || undefined}
                onChange={(val: string) => setPersonContactId(val)}
                placeholder={
                  lead?.fullName
                    ? t("crmLeads.contactLink.autoCreateMatchLabel", { name: lead.fullName })
                    : t("crmLeads.contactLink.personContactIdHint")
                }
                enableQuickCreate
                quickCreateDefaultKind="contact"
                quickCreateInitialValues={buildLeadQuickCreateDefaults(lead, "contact")}
                allowClear
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-nx-line">
              <Label
                htmlFor="auto-create-switch"
                className="text-xs font-medium text-nx-ink cursor-pointer"
              >
                {t("crmLeads.contactLink.autoCreateMissing")}
              </Label>
              <Switch
                id="auto-create-switch"
                checked={createMissingContacts}
                onCheckedChange={setCreateMissingContacts}
              />
            </div>
          </div>

          <DialogFooter className="pt-3 border-t border-nx-line gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="h-8 text-xs border-nx-line bg-nx-surface text-nx-ink"
            >
              {t("crmLeads.actions.cancel")}
            </Button>
            <Button
              type="submit"
              variant="default"
              size="sm"
              disabled={isSubmitting}
              className="h-8 text-xs font-bold"
            >
              {isSubmitting ? t("crmLeads.contactLink.saving") : t("crmLeads.contactLink.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
