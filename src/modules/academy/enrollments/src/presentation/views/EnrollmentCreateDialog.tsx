import { useMemo, useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { GenericSelect, type GenericSelectOption } from "@core/crud";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { computeExactAge } from "@core/utils/date";
import { preferredName } from "@modules/academy/shared";
import type { EnrollmentSettlementMode } from "../../domain/entities/AcademyEnrollment";
import { AcademyEnrollmentSettlementFields } from "../components/AcademyEnrollmentSettlementFields";
import { useAcademyEnrollmentsViewModel } from "../viewmodels/useAcademyEnrollmentsViewModel";

type EnrollmentModel = ReturnType<typeof useAcademyEnrollmentsViewModel>;
export function EnrollmentCreateDialog({
  vm,
  financeEnabled,
  showCreateModal,
  setShowCreateModal,
}: {
  vm: EnrollmentModel;
  financeEnabled: boolean;
  showCreateModal: boolean;
  setShowCreateModal: (open: boolean) => void;
}) {
  const { athletesList, offeringsList } = vm;
  const { t, language, direction } = useI18n();
  const [athleteId, setAthleteId] = useState("");
  const [offeringId, setOfferingId] = useState("");
  const [priceAmount, setPriceAmount] = useState("0");
  const [priceCurrency, setPriceCurrency] = useState("SAR");
  const [notes, setNotes] = useState("");
  const [ageOverrideJustification, setAgeOverrideJustification] = useState("");
  const [settlementMode, setSettlementMode] = useState<EnrollmentSettlementMode>("NativeFinance");
  const [externalSettlementReference, setExternalSettlementReference] = useState("");
  const effectiveSettlementMode: EnrollmentSettlementMode = (() => {
    if (!financeEnabled && settlementMode === "NativeFinance") {
      return Number(priceAmount) > 0 ? "ExternalSettlement" : "FreeNonCommercial";
    }
    if (financeEnabled && settlementMode === "ExternalSettlement") {
      return "NativeFinance";
    }
    return settlementMode;
  })();
  const athleteOptions: GenericSelectOption[] = useMemo(
    () =>
      athletesList.map((a) => {
        const en = `${a.firstNameEn} ${a.lastNameEn}`.trim();
        const ar = `${a.firstNameAr ?? ""} ${a.lastNameAr ?? ""}`.trim();
        return {
          value: a.id,
          label: preferredName(en, ar, language) || a.id,
          description: a.primarySportCode ?? undefined,
        };
      }),
    [athletesList, language],
  );

  const offeringOptions: GenericSelectOption[] = useMemo(
    () =>
      offeringsList.map((o) => ({
        value: o.id,
        label: preferredName(o.nameEn, o.nameAr, language) || o.id,
        description:
          o.priceAmount != null ? `${o.priceAmount} ${o.priceCurrency ?? "SAR"}` : undefined,
      })),
    [language, offeringsList],
  );

  const selectedAthlete = athletesList.find((a) => a.id === athleteId);
  const selectedOffering = offeringsList.find((o) => o.id === offeringId);
  const selectedAthleteDob = selectedAthlete?.dateOfBirth;
  const ageAssessment = useMemo(() => {
    if (!selectedAthleteDob || !selectedOffering) return { underAge: false, overAge: false };
    const age = computeExactAge(selectedAthleteDob);
    if (age === null) return { underAge: false, overAge: false };
    const minAge = selectedOffering.minAge ?? null;
    const maxAge = selectedOffering.maxAge ?? null;
    return {
      underAge: minAge !== null && age < minAge,
      overAge: maxAge !== null && age > maxAge,
    };
  }, [selectedAthleteDob, selectedOffering]);
  const handleCreateSubmit = async () => {
    if (!athleteId || !offeringId) return;
    if (ageAssessment.overAge) return;
    if (ageAssessment.underAge && (!vm.canOverrideAge || !ageOverrideJustification.trim())) return;

    try {
      await vm.createEnrollment({
        athleteId,
        offeringId,
        priceAmount: effectiveSettlementMode === "FreeNonCommercial" ? 0 : Number(priceAmount) || 0,
        priceCurrency: priceCurrency.trim() || "SAR",
        notes: notes.trim() || null,
        ageOverrideJustification: ageAssessment.underAge ? ageOverrideJustification.trim() : null,
        settlementMode: effectiveSettlementMode,
        externalSettlementReference:
          effectiveSettlementMode === "ExternalSettlement"
            ? externalSettlementReference.trim() || null
            : null,
      });
    } catch {
      /* ViewModel reports the error. Keep the draft open. */ return;
    }
    setShowCreateModal(false);
    setAthleteId("");
    setOfferingId("");
    setPriceAmount("0");
    setNotes("");
    setAgeOverrideJustification("");
    setExternalSettlementReference("");
  };

  return (
    <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
      <DialogContent dir={direction} className="max-w-lg bg-nx-surface border-nx-line">
        <DialogHeader>
          <DialogTitle>{t("academyEnrollments.createEnrollment")}</DialogTitle>
          <DialogDescription>{t("academyEnrollments.subtitle")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>{t("academyEnrollments.fieldAthlete")}</Label>
            <GenericSelect
              aria-label={t("academyEnrollments.fieldAthlete")}
              options={athleteOptions}
              value={athleteId}
              onValueChange={(value: string | string[]) => {
                if (typeof value === "string") setAthleteId(value);
              }}
              placeholder={t("academyEnrollments.selectAthlete")}
              disabled={vm.loadingSelectors}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("academyEnrollments.fieldOffering")}</Label>
            <GenericSelect
              aria-label={t("academyEnrollments.fieldOffering")}
              options={offeringOptions}
              value={offeringId}
              onValueChange={(nextId: string | string[]) => {
                if (typeof nextId !== "string") return;
                setOfferingId(nextId);
                const off = vm.offeringsList.find((o) => o.id === nextId);
                if (off?.priceAmount != null) setPriceAmount(String(off.priceAmount));
                if (off?.priceCurrency) setPriceCurrency(off.priceCurrency);
              }}
              placeholder={t("academyEnrollments.selectOffering")}
              disabled={vm.loadingSelectors}
            />
          </div>

          {ageAssessment.overAge && (
            <Alert variant="destructive">
              <AlertDescription>{t("academyEnrollments.overAgeBlocked")}</AlertDescription>
            </Alert>
          )}

          {ageAssessment.underAge && (
            <div className="space-y-1.5">
              <Alert>
                <AlertDescription>{t("academyEnrollments.ageOverrideRequired")}</AlertDescription>
              </Alert>
              <Label htmlFor="enrollment-age-override">
                {t("academyEnrollments.ageOverrideLabel")}
              </Label>
              <Input
                id="enrollment-age-override"
                value={ageOverrideJustification}
                onChange={(e) => setAgeOverrideJustification(e.target.value)}
                disabled={!vm.canOverrideAge}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="enrollment-price">{t("academyEnrollments.fieldPrice")}</Label>
              <Input
                id="enrollment-price"
                type="number"
                min="0"
                step="0.01"
                disabled={effectiveSettlementMode === "FreeNonCommercial"}
                value={effectiveSettlementMode === "FreeNonCommercial" ? "0" : priceAmount}
                onChange={(e) => setPriceAmount(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="enrollment-currency">{t("academyEnrollments.fieldCurrency")}</Label>
              <Input
                id="enrollment-currency"
                value={priceCurrency}
                onChange={(e) => setPriceCurrency(e.target.value)}
                maxLength={3}
              />
            </div>
          </div>

          <AcademyEnrollmentSettlementFields
            financeEnabled={financeEnabled}
            settlementMode={effectiveSettlementMode}
            externalSettlementReference={externalSettlementReference}
            onSettlementModeChange={(mode) => {
              setSettlementMode(mode);
              if (mode === "FreeNonCommercial") setPriceAmount("0");
            }}
            onExternalReferenceChange={setExternalSettlementReference}
            t={t}
          />

          <div className="space-y-1.5">
            <Label htmlFor="enrollment-notes">{t("academyEnrollments.fieldNotes")}</Label>
            <Textarea
              id="enrollment-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
            {t("academyEnrollments.cancel")}
          </Button>
          <Button
            type="button"
            loading={vm.loading}
            disabled={
              !athleteId ||
              !offeringId ||
              ageAssessment.overAge ||
              (ageAssessment.underAge && (!vm.canOverrideAge || !ageOverrideJustification.trim()))
            }
            onClick={() => void handleCreateSubmit()}
          >
            {t("academyEnrollments.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
