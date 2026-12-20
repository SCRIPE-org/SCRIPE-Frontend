import { useState, useMemo, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { GenericSelect, type GenericSelectOption } from "@core/crud/components/generic-select";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { Alert, AlertDescription } from "@core/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@core/ui/dialog";
import { preferredName } from "@modules/academy/shared";
import type { ProgramLevel, GenderCriteria } from "../../domain/entities/AcademyProgram";
import type { ProgramViewModel } from "./programViewTypes";
export function ProgramCreateDialog({
  vm,
}: {
  vm: Pick<ProgramViewModel, "state" | "createProgram" | "openCreateDialog" | "closeCreateDialog">;
}) {
  const { state, createProgram, openCreateDialog, closeCreateDialog } = vm;
  const { t, language } = useI18n();
  const lang = language === "ar" ? "ar" : "en";
  const sports = state.sports;
  // Form state
  const [sportId, setSportId] = useState("");
  const [code, setCode] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [descriptionAr, setDescriptionAr] = useState("");
  const [minAge, setMinAge] = useState(6);
  const [maxAge, setMaxAge] = useState(16);
  const [level, setLevel] = useState<ProgramLevel>("Beginner");
  const [genderCriteria, setGenderCriteria] = useState<GenderCriteria>("Mixed");

  const isFormValid = Boolean(sportId && code.trim() && nameEn.trim() && nameAr.trim());

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isFormValid) return;

    const ok = await createProgram({
      sportId,
      code: code.trim(),
      nameEn: nameEn.trim(),
      nameAr: nameAr.trim(),
      descriptionEn: descriptionEn.trim() || null,
      descriptionAr: descriptionAr.trim() || null,
      minAge: Number(minAge),
      maxAge: Number(maxAge),
      level,
      genderCriteria,
    });

    if (ok) {
      setCode("");
      setNameEn("");
      setNameAr("");
      setDescriptionEn("");
      setDescriptionAr("");
    }
  };
  const sportOptions: GenericSelectOption[] = useMemo(
    () =>
      sports.map((s) => ({
        value: s.id,
        label: preferredName(s.nameEn, s.nameAr, lang),
      })),
    [lang, sports],
  );

  const levelOptions: GenericSelectOption[] = useMemo(
    () => [
      { value: "Beginner", label: t("academyPrograms.levelBeginner") },
      { value: "Intermediate", label: t("academyPrograms.levelIntermediate") },
      { value: "Advanced", label: t("academyPrograms.levelAdvanced") },
      { value: "Elite", label: t("academyPrograms.levelElite") },
    ],
    [t],
  );

  const genderOptions: GenericSelectOption[] = useMemo(
    () => [
      { value: "Mixed", label: t("academyPrograms.genderMixed") },
      { value: "BoysOnly", label: t("academyPrograms.genderBoysOnly") },
      { value: "GirlsOnly", label: t("academyPrograms.genderGirlsOnly") },
    ],
    [t],
  );

  return (
    <Dialog
      open={state.isCreateOpen}
      onOpenChange={(open) => (open ? openCreateDialog() : closeCreateDialog())}
    >
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="size-5 text-nx-accent" aria-hidden="true" />
            {t("academyPrograms.createTitle")}
          </DialogTitle>
          <DialogDescription>{t("academyPrograms.createDescription")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label id="prog-sport-label" htmlFor="prog-sport">
                {t("academyPrograms.sport")}
              </Label>
              <GenericSelect
                id="prog-sport"
                aria-labelledby="prog-sport-label"
                searchable
                options={sportOptions}
                value={sportId}
                onValueChange={(val: string | string[]) => setSportId(val as string)}
                placeholder={t("academyPrograms.selectSport")}
                loading={state.stage === "loading"}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prog-code">{t("academyPrograms.code")}</Label>
              <Input
                id="prog-code"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder={t("academyPrograms.codePlaceholder")}
                className="font-mono uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prog-name-en">{t("academyPrograms.nameEn")}</Label>
              <Input
                id="prog-name-en"
                required
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder={t("academyPrograms.nameEnPlaceholder")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prog-name-ar">{t("academyPrograms.nameAr")}</Label>
              <Input
                id="prog-name-ar"
                required
                dir="rtl"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder={t("academyPrograms.nameArPlaceholder")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label id="prog-level-label" htmlFor="prog-level">
                {t("academyPrograms.level")}
              </Label>
              <GenericSelect
                id="prog-level"
                aria-labelledby="prog-level-label"
                options={levelOptions}
                value={level}
                onValueChange={(val: string | string[]) => setLevel(val as ProgramLevel)}
              />
            </div>
            <div className="space-y-1.5">
              <Label id="prog-gender-label" htmlFor="prog-gender">
                {t("academyPrograms.genderCriteria")}
              </Label>
              <GenericSelect
                id="prog-gender"
                aria-labelledby="prog-gender-label"
                options={genderOptions}
                value={genderCriteria}
                onValueChange={(val: string | string[]) => setGenderCriteria(val as GenderCriteria)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="prog-min-age">{t("academyPrograms.minAge")}</Label>
              <Input
                id="prog-min-age"
                type="number"
                min={4}
                max={25}
                value={minAge}
                onChange={(e) => setMinAge(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prog-max-age">{t("academyPrograms.maxAge")}</Label>
              <Input
                id="prog-max-age"
                type="number"
                min={4}
                max={25}
                value={maxAge}
                onChange={(e) => setMaxAge(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prog-desc-en">{t("academyPrograms.descriptionEn")}</Label>
            <Textarea
              id="prog-desc-en"
              rows={2}
              value={descriptionEn}
              onChange={(e) => setDescriptionEn(e.target.value)}
              placeholder={t("academyPrograms.descriptionPlaceholder")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prog-desc-ar">{t("academyPrograms.descriptionAr")}</Label>
            <Textarea
              id="prog-desc-ar"
              rows={2}
              dir="rtl"
              value={descriptionAr}
              onChange={(e) => setDescriptionAr(e.target.value)}
              placeholder={t("academyPrograms.descriptionPlaceholder")}
            />
          </div>

          {state.errorMessage && (
            <Alert variant="destructive">
              <AlertDescription>{state.errorMessage}</AlertDescription>
            </Alert>
          )}

          <DialogFooter className="pt-3">
            <Button type="button" variant="outline" onClick={closeCreateDialog}>
              {t("academyPrograms.cancel")}
            </Button>
            <Button type="submit" disabled={!isFormValid || state.submitting}>
              {state.submitting ? t("academyPrograms.saving") : t("academyPrograms.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
