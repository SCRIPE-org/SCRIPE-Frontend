import { useState } from "react";
import { UserCheck, Users } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { Checkbox } from "@core/ui/checkbox";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Textarea } from "@core/ui/textarea";
import { computeExactAge } from "@core/utils/date";
import { preferredName } from "@modules/academy/shared";
import type { AcademyAthlete } from "../../domain/entities/AcademyAthlete";
import type { AthleteModel } from "./athleteViewTypes";
import { useAthleteDialogLifetime } from "./useAthleteDialogLifetime";

export function AthleteIntakeWizard({
  vm,
  onClose,
  onCreated,
}: {
  vm: AthleteModel;
  onClose: () => void;
  onCreated: (athlete: AcademyAthlete) => void;
}) {
  const { t, language, direction } = useI18n();
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [isAdult, setIsAdult] = useState<boolean>(false);
  const [selectedGuardianContactId, setSelectedGuardianContactId] = useState<string | null>(null);

  const [firstNameEn, setFirstNameEn] = useState("");
  const [lastNameEn, setLastNameEn] = useState("");
  const [firstNameAr, setFirstNameAr] = useState("");
  const [lastNameAr, setLastNameAr] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("Male");
  const [nationalId, setNationalId] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [guardianRelationship, setGuardianRelationship] = useState("Father");
  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [medicalClearanceSigned, setMedicalClearanceSigned] = useState(false);
  const [medicalNotes, setMedicalNotes] = useState("");
  const [guardianConsentSigned, setGuardianConsentSigned] = useState(false);
  const [initialSportId, setInitialSportId] = useState("");
  const [skillLevel, setSkillLevel] = useState("Beginner");
  const [guardianSearchQuery, setGuardianSearchQuery] = useState("");
  const calculatedAge = computeExactAge(dateOfBirth);
  const isAgeConsistent =
    calculatedAge === null ? true : isAdult ? calculatedAge >= 18 : calculatedAge < 18;

  const mounted = useAthleteDialogLifetime();
  async function handleIntakeSubmit() {
    if (!isAgeConsistent || !vm.canCreate || vm.loading) return;
    const common = {
      firstNameEn: firstNameEn.trim(),
      lastNameEn: lastNameEn.trim(),
      firstNameAr: firstNameAr.trim(),
      lastNameAr: lastNameAr.trim(),
      dateOfBirth,
      gender,
      nationalId: nationalId.trim() || null,
      emergencyContactName: emergencyContactName.trim() || null,
      emergencyContactPhone: emergencyContactPhone.trim() || null,
      medicalClearanceSigned,
      medicalNotes: medicalNotes.trim() || null,
      initialSportId: initialSportId || null,
      initialSkillLevel: skillLevel,
    };
    try {
      let created: AcademyAthlete | null;
      if (isAdult) created = await vm.registerAdult({ ...common, phoneNumber: phoneNumber.trim() });
      else {
        const child = {
          ...common,
          guardianName: guardianName.trim(),
          guardianPhone: guardianPhone.trim(),
          guardianRelationship,
          guardianConsentSigned,
        };
        created = selectedGuardianContactId
          ? await vm.linkSibling({ ...child, guardianContactId: selectedGuardianContactId })
          : await vm.registerChild(child);
      }
      if (mounted.current && created) onCreated(created);
    } catch {
      // The view model owns the localized error. Leave the wizard open for retry.
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent
        dir={direction}
        className="max-w-2xl max-h-[90vh] overflow-y-auto bg-nx-surface border-nx-line"
      >
        <DialogHeader>
          <DialogTitle>{t("academyAthletes.wizardTitle")}</DialogTitle>
          <DialogDescription>{t("academyAthletes.wizardSubtitle")}</DialogDescription>
        </DialogHeader>

        {wizardStep === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAdult(false)}
                className={`h-auto flex-col items-start p-4 rounded-xl border text-start transition-colors ${
                  !isAdult ? "border-nx-accent bg-nx-accent-wash" : "border-nx-line bg-nx-raised"
                }`}
              >
                <Users className="h-5 w-5 text-nx-accent mb-2" aria-hidden="true" />
                <p className="font-bold text-sm text-nx-ink">{t("academyAthletes.minorPlayer")}</p>
                <p className="text-xs text-nx-ink-2 mt-1 whitespace-normal">
                  {t("academyAthletes.minorCategoryDesc")}
                </p>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsAdult(true);
                  setSelectedGuardianContactId(null);
                }}
                className={`h-auto flex-col items-start p-4 rounded-xl border text-start transition-colors ${
                  isAdult ? "border-nx-accent bg-nx-accent-wash" : "border-nx-line bg-nx-raised"
                }`}
              >
                <UserCheck className="h-5 w-5 text-nx-accent mb-2" aria-hidden="true" />
                <p className="font-bold text-sm text-nx-ink">{t("academyAthletes.adultPlayer")}</p>
                <p className="text-xs text-nx-ink-2 mt-1 whitespace-normal">
                  {t("academyAthletes.adultCategoryDesc")}
                </p>
              </Button>
            </div>

            {!isAdult && (
              <div className="space-y-2 rounded-xl border border-nx-line bg-nx-raised p-4">
                <Label htmlFor="guardian-search-input">{t("academyAthletes.guardianLookup")}</Label>
                <div className="flex gap-2">
                  <Input
                    id="guardian-search-input"
                    value={guardianSearchQuery}
                    onChange={(e) => setGuardianSearchQuery(e.target.value)}
                    placeholder={t("academyAthletes.guardianLookupPlaceholder")}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void vm.searchGuardians(guardianSearchQuery)}
                  >
                    {t("academyAthletes.search")}
                  </Button>
                </div>
                {vm.guardians.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    {vm.guardians.map((g) => (
                      <Button
                        key={g.guardianContactId}
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setSelectedGuardianContactId(g.guardianContactId);
                          setGuardianName(g.guardianName);
                          setGuardianPhone(g.guardianPhone);
                          setGuardianRelationship(g.guardianRelationship);
                        }}
                        className={`w-full h-auto flex items-center justify-between p-2.5 rounded-lg border text-xs ${
                          selectedGuardianContactId === g.guardianContactId
                            ? "border-nx-accent bg-nx-accent-wash"
                            : "border-nx-line bg-nx-surface"
                        }`}
                      >
                        <span className="font-semibold text-nx-ink">{g.guardianName}</span>
                        <span className="text-nx-ink-2">{g.guardianPhone}</span>
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {wizardStep === 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="intake-fn-en">{t("academyAthletes.firstNameEn")}</Label>
                <Input
                  id="intake-fn-en"
                  value={firstNameEn}
                  onChange={(e) => setFirstNameEn(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="intake-ln-en">{t("academyAthletes.lastNameEn")}</Label>
                <Input
                  id="intake-ln-en"
                  value={lastNameEn}
                  onChange={(e) => setLastNameEn(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="intake-fn-ar">{t("academyAthletes.firstNameAr")}</Label>
                <Input
                  id="intake-fn-ar"
                  value={firstNameAr}
                  onChange={(e) => setFirstNameAr(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="intake-ln-ar">{t("academyAthletes.lastNameAr")}</Label>
                <Input
                  id="intake-ln-ar"
                  value={lastNameAr}
                  onChange={(e) => setLastNameAr(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="intake-dob">{t("academyAthletes.dateOfBirth")}</Label>
                <Input
                  id="intake-dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="intake-gender">{t("academyAthletes.gender")}</Label>
                <Select value={gender} onValueChange={setGender}>
                  <SelectTrigger id="intake-gender">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">{t("academyAthletes.genderMale")}</SelectItem>
                    <SelectItem value="Female">{t("academyAthletes.genderFemale")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="intake-nid">{t("academyAthletes.nationalId")}</Label>
                <Input
                  id="intake-nid"
                  value={nationalId}
                  onChange={(e) => setNationalId(e.target.value)}
                />
              </div>
            </div>

            {!isAgeConsistent && (
              <Alert variant="destructive">
                <AlertDescription>{t("academyAthletes.ageInconsistentError")}</AlertDescription>
              </Alert>
            )}
          </div>
        )}

        {wizardStep === 3 && (
          <div className="space-y-4">
            {isAdult ? (
              <div className="space-y-1.5">
                <Label htmlFor="intake-phone">{t("academyAthletes.phoneNumber")}</Label>
                <Input
                  id="intake-phone"
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  required
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="intake-guardian-name">{t("academyAthletes.guardianName")}</Label>
                  <Input
                    id="intake-guardian-name"
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="intake-guardian-phone">
                    {t("academyAthletes.guardianPhone")}
                  </Label>
                  <Input
                    id="intake-guardian-phone"
                    type="tel"
                    value={guardianPhone}
                    onChange={(e) => setGuardianPhone(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="intake-guardian-rel">{t("academyAthletes.relationship")}</Label>
                  <Select value={guardianRelationship} onValueChange={setGuardianRelationship}>
                    <SelectTrigger id="intake-guardian-rel">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Father">{t("academyAthletes.relFather")}</SelectItem>
                      <SelectItem value="Mother">{t("academyAthletes.relMother")}</SelectItem>
                      <SelectItem value="LegalGuardian">
                        {t("academyAthletes.relLegalGuardian")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="intake-em-name">{t("academyAthletes.emergencyContact")}</Label>
                <Input
                  id="intake-em-name"
                  value={emergencyContactName}
                  onChange={(e) => setEmergencyContactName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="intake-em-phone">{t("academyAthletes.phoneNumber")}</Label>
                <Input
                  id="intake-em-phone"
                  type="tel"
                  value={emergencyContactPhone}
                  onChange={(e) => setEmergencyContactPhone(e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {wizardStep === 4 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="intake-sport">{t("academyAthletes.initialSportLabel")}</Label>
                <Select value={initialSportId} onValueChange={setInitialSportId}>
                  <SelectTrigger id="intake-sport">
                    <SelectValue placeholder={t("academyAthletes.selectSportPlaceholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    {vm.sports.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {preferredName(s.nameEn, s.nameAr, language)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="intake-skill">{t("academyAthletes.skillLevelLabel")}</Label>
                <Select value={skillLevel} onValueChange={setSkillLevel}>
                  <SelectTrigger id="intake-skill">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Beginner">{t("academyAthletes.levelBeginner")}</SelectItem>
                    <SelectItem value="Intermediate">
                      {t("academyAthletes.levelIntermediate")}
                    </SelectItem>
                    <SelectItem value="Advanced">{t("academyAthletes.levelAdvanced")}</SelectItem>
                    <SelectItem value="Elite">{t("academyAthletes.levelElite")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="intake-medical-clearance"
                checked={medicalClearanceSigned}
                onCheckedChange={(c) => setMedicalClearanceSigned(c === true)}
              />
              <Label htmlFor="intake-medical-clearance">
                {t("academyAthletes.medicalClearanceLabel")}
              </Label>
            </div>

            {!isAdult && (
              <div className="flex items-center gap-2">
                <Checkbox
                  id="intake-guardian-consent"
                  checked={guardianConsentSigned}
                  onCheckedChange={(c) => setGuardianConsentSigned(c === true)}
                />
                <Label htmlFor="intake-guardian-consent">
                  {t("academyAthletes.guardianConsentLabel")}
                </Label>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="intake-med-notes">{t("academyAthletes.medicalNotesLabel")}</Label>
              <Textarea
                id="intake-med-notes"
                value={medicalNotes}
                onChange={(e) => setMedicalNotes(e.target.value)}
                rows={2}
              />
            </div>
          </div>
        )}

        <DialogFooter>
          {wizardStep > 1 ? (
            <Button type="button" variant="outline" onClick={() => setWizardStep((s) => s - 1)}>
              {t("academyAthletes.back")}
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onClose();
              }}
            >
              {t("academyAthletes.cancel")}
            </Button>
          )}

          {wizardStep < 4 ? (
            <Button
              type="button"
              disabled={
                wizardStep === 2 &&
                (!firstNameEn.trim() || !lastNameEn.trim() || !dateOfBirth || !isAgeConsistent)
              }
              onClick={() => setWizardStep((s) => s + 1)}
            >
              {t("academyAthletes.next")}
            </Button>
          ) : (
            <Button type="button" loading={vm.loading} onClick={() => void handleIntakeSubmit()}>
              {t("academyAthletes.saveAthlete")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
