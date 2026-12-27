"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogPortal,
  NonModalScrim,
} from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import { Users, Loader2, Check } from "lucide-react";
import { ContactPicker, type ContactSelectionResult } from "../ContactPicker";

interface AddRelationshipDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: {
    targetContactId: string;
    relationshipType: string;
    validFrom?: string;
    validTo?: string;
  }) => Promise<string>;
  defaultRelationshipType?: string;
  title?: string;
  currentContactId?: string;
  sourceContactType?: string;
}

/**
 * Modal dialog for establishing a typed relationship between contacts.
 */
export function AddRelationshipDialog({
  open,
  onOpenChange,
  onSubmit,
  defaultRelationshipType = "",
  title,
  currentContactId,
  sourceContactType,
}: AddRelationshipDialogProps) {
  const { t } = useI18n();
  const tr = (key: string, fallback: string) => {
    const val = t(key);
    return !val || val === key ? fallback : val;
  };

  const [targetContactId, setTargetContactId] = useState("");
  const [selectedContact, setSelectedContact] = useState<ContactSelectionResult | null>(null);
  const [isManualInput, setIsManualInput] = useState(false);
  const [relationshipType, setRelationshipType] = useState(defaultRelationshipType || "Guardian");
  const [validFrom, setValidFrom] = useState("");
  const [validTo, setValidTo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync defaultRelationshipType when opened
  useEffect(() => {
    if (open && defaultRelationshipType) {
      setRelationshipType(defaultRelationshipType);
    }
  }, [open, defaultRelationshipType]);

  const resetForm = () => {
    setSelectedContact(null);
    setTargetContactId("");
    setIsManualInput(false);
    setRelationshipType(defaultRelationshipType);
    setValidFrom("");
    setValidTo("");
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    onOpenChange(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetContactId.trim()) {
      setError(
        tr("contact.dialog.targetContactRequired", "Please select a target contact or enter an ID"),
      );
      return;
    }
    if (currentContactId && targetContactId.trim() === currentContactId.trim()) {
      setError("A contact cannot have a relationship with itself.");
      return;
    }
    if (!relationshipType.trim()) {
      setError("Relationship type is required");
      return;
    }
    if (
      relationshipType.trim().toLowerCase() === "guardian" &&
      (sourceContactType === "Organization" || selectedContact?.type === "Organization")
    ) {
      setError(
        tr(
          "contact.dialog.guardianOrgError",
          "Guardian relationships can only be established between Person contacts.",
        ),
      );
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await onSubmit({
        targetContactId: targetContactId.trim(),
        relationshipType: relationshipType.trim(),
        validFrom: validFrom || undefined,
        validTo: validTo || undefined,
      });
      handleClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to establish relationship";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} modal={false}>
      <DialogPortal>
        <NonModalScrim open={open} />
      </DialogPortal>
      <DialogContent className="sm:max-w-[480px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <div className="flex items-center gap-2">
              <div className="bg-nx-accent-wash flex h-9 w-9 items-center justify-center rounded-lg text-nx-accent">
                <Users className="h-5 w-5" />
              </div>
              <DialogTitle>
                {title || tr("contact.dialog.addRelTitle", "Establish Relationship")}
              </DialogTitle>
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

            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor={isManualInput ? "rel-target" : undefined}
                  className="font-medium text-nx-ink"
                >
                  {tr("contact.dialog.targetContactId", "Target Contact / Organization")}{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsManualInput(!isManualInput)}
                  className="h-6 px-2 text-[11px] font-normal text-nx-accent hover:text-nx-accent hover:opacity-80"
                >
                  {isManualInput
                    ? tr("contact.dialog.usePicker", "Search Directory")
                    : tr("contact.dialog.enterIdManually", "Enter ID Manually")}
                </Button>
              </div>

              {isManualInput ? (
                <div className="space-y-1">
                  <Input
                    id="rel-target"
                    value={targetContactId}
                    onChange={(e) => {
                      setTargetContactId(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="e.g. enc-org-1, enc-person-2"
                    disabled={isSubmitting}
                  />
                  <p className="text-[11px] text-nx-ink-3">
                    {tr(
                      "contact.dialog.enterEncryptedIdHint",
                      "Enter canonical encrypted Contact ID of the target person or organization.",
                    )}
                  </p>
                </div>
              ) : (
                <ContactPicker
                  value={selectedContact}
                  onSelect={(contact) => {
                    setSelectedContact(contact);
                    setTargetContactId(contact?.id ?? "");
                    if (error) setError(null);
                  }}
                  placeholder={tr(
                    "contact.dialog.selectTargetContactPlaceholder",
                    "Search contacts by name...",
                  )}
                  disabled={isSubmitting}
                  allowCreate={false}
                  excludeId={currentContactId}
                />
              )}

              {targetContactId && !isManualInput && selectedContact && (
                <div className="bg-nx-accent-wash border-[color:color-mix(in_srgb,var(--nx-accent)_25%,transparent)] flex items-center justify-between rounded-lg border px-3 py-1.5 text-xs">
                  <span className="text-nx-ink-2">
                    {selectedContact.type}:{" "}
                    <strong className="text-nx-ink">{selectedContact.displayName}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
                    <Check className="h-3 w-3" /> Selected
                  </span>
                </div>
              )}
            </div>

            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="rel-type" className="font-medium text-nx-ink">
                  {t("contact.dialog.relType")} <span className="text-destructive">*</span>
                </Label>
                <span className="rounded border border-warning/20 bg-warning/10 px-1.5 py-0.5 text-[10px] font-medium text-nx-warning-strong">
                  Supported Type
                </span>
              </div>
              {/* Standard Type Selection Dropdown */}
              <Select
                value={
                  relationshipType === "Guardian" || relationshipType === "EmergencyContact"
                    ? relationshipType
                    : "custom"
                }
                onValueChange={(val) => {
                  if (val === "custom") {
                    if (
                      relationshipType === "Guardian" ||
                      relationshipType === "EmergencyContact"
                    ) {
                      setRelationshipType("");
                    }
                  } else {
                    setRelationshipType(val);
                  }
                  if (error) setError(null);
                }}
                disabled={isSubmitting}
              >
                <SelectTrigger id="rel-type-select" className="h-9 text-xs">
                  <SelectValue
                    placeholder={tr("contact.dialog.chooseRelType", "Choose relationship type")}
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Guardian">
                    {tr("contact.dialog.relGuardian", "Guardian")}
                  </SelectItem>
                  <SelectItem value="EmergencyContact">
                    {tr("contact.dialog.relEmergencyContact", "Emergency Contact")}
                  </SelectItem>
                  <SelectItem value="custom">
                    {tr("contact.dialog.relCustomTyped", "Custom / Typed")}
                  </SelectItem>
                </SelectContent>
              </Select>

              {/* Quick Select Presets for Supported Types using @core/ui/button */}
              <div className="flex items-center gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant={relationshipType === "Guardian" ? "default" : "outline"}
                  onClick={() => {
                    setRelationshipType("Guardian");
                    if (error) setError(null);
                  }}
                  className="h-7 rounded-lg px-3 text-xs"
                >
                  {tr("contact.dialog.relGuardian", "Guardian")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={relationshipType === "EmergencyContact" ? "default" : "outline"}
                  onClick={() => {
                    setRelationshipType("EmergencyContact");
                    if (error) setError(null);
                  }}
                  className="h-7 rounded-lg px-3 text-xs"
                >
                  {tr("contact.dialog.relEmergencyContact", "Emergency Contact")}
                </Button>
              </div>

              {/* Synchronized Text Input for Direct Input / Verification */}
              <Input
                id="rel-type"
                value={relationshipType}
                onChange={(e) => {
                  setRelationshipType(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={t("contact.dialog.relPlaceholder") || "Guardian or EmergencyContact"}
                disabled={isSubmitting}
                required
              />
              <p className="text-[11px] text-nx-ink-3">
                Select a supported type above or type a custom relationship directly.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="rel-from" className="text-xs text-nx-ink">
                  {t("contact.dialog.validFrom")}
                </Label>
                <Input
                  id="rel-from"
                  type="date"
                  value={validFrom}
                  onChange={(e) => setValidFrom(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="rel-to" className="text-xs text-nx-ink">
                  {t("contact.dialog.validTo")}
                </Label>
                <Input
                  id="rel-to"
                  type="date"
                  value={validTo}
                  onChange={(e) => setValidTo(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={handleClose} disabled={isSubmitting}>
              {t("contact.dialog.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !targetContactId.trim() || !relationshipType.trim()}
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
      </DialogContent>
    </Dialog>
  );
}
