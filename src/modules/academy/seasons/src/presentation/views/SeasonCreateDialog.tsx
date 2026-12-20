import { useState, type FormEvent } from "react";
import { CalendarRange, AlertCircle } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Alert, AlertDescription } from "@core/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@core/ui/dialog";
import type { SeasonModel } from "./seasonTypes";

export interface CreateSeasonValidationInput {
  nameEn: string;
  nameAr: string;
  startDate: string;
  endDate: string;
}

export function validateCreateSeason(
  input: CreateSeasonValidationInput,
  translate: (key: string) => string,
): { nameEn?: string; nameAr?: string; startDate?: string; endDate?: string } {
  const errors = {
    ...(!input.nameEn.trim()
      ? { nameEn: translate("academySeasons.validation.nameEnRequired") }
      : {}),
    ...(!input.nameAr.trim()
      ? { nameAr: translate("academySeasons.validation.nameArRequired") }
      : {}),
    ...(!input.startDate
      ? { startDate: translate("academySeasons.validation.startDateRequired") }
      : {}),
    ...(!input.endDate ? { endDate: translate("academySeasons.validation.endDateRequired") } : {}),
  };
  if (input.startDate && input.endDate && input.endDate <= input.startDate) {
    errors.endDate = translate("academySeasons.validation.endAfterStart");
  }
  return errors;
}

export function SeasonCreateDialog({ vm }: { vm: SeasonModel }) {
  const { t } = useI18n();
  const { state, createSeason, openCreateDialog, closeCreateDialog } = vm;
  // Create form states
  const [createNameEn, setCreateNameEn] = useState("");
  const [createNameAr, setCreateNameAr] = useState("");
  const [createStartDate, setCreateStartDate] = useState("");
  const [createEndDate, setCreateEndDate] = useState("");
  const [createErrors, setCreateErrors] = useState<{
    nameEn?: string;
    nameAr?: string;
    startDate?: string;
    endDate?: string;
  }>({});

  if (!state.isCreateOpen && Object.keys(createErrors).length) setCreateErrors({});
  const handleCreateSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors = validateCreateSeason(
      {
        nameEn: createNameEn,
        nameAr: createNameAr,
        startDate: createStartDate,
        endDate: createEndDate,
      },
      t,
    );
    if (Object.keys(nextErrors).length > 0) {
      setCreateErrors(nextErrors);
      return;
    }
    setCreateErrors({});

    const ok = await createSeason({
      nameEn: createNameEn.trim(),
      nameAr: createNameAr.trim(),
      startDate: createStartDate,
      endDate: createEndDate,
    });

    if (ok) {
      setCreateNameEn("");
      setCreateNameAr("");
      setCreateStartDate("");
      setCreateEndDate("");
    }
  };

  return (
    <Dialog
      open={state.isCreateOpen}
      onOpenChange={(open) => (open ? openCreateDialog() : closeCreateDialog())}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarRange className="size-5 text-nx-accent" aria-hidden="true" />
            {t("academySeasons.dialog.title")}
          </DialogTitle>
          <DialogDescription>{t("academySeasons.dialog.description")}</DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={handleCreateSubmit} className="space-y-3 text-xs">
          <div className="space-y-1.5">
            <Label htmlFor="season-create-en">{t("academySeasons.settings.nameEnLabel")}</Label>
            <Input
              id="season-create-en"
              required
              value={createNameEn}
              onChange={(e) => {
                setCreateNameEn(e.target.value);
                if (createErrors.nameEn) {
                  setCreateErrors((current) => ({ ...current, nameEn: undefined }));
                }
              }}
              placeholder={t("academySeasons.dialog.nameEnPlaceholder")}
              aria-invalid={Boolean(createErrors.nameEn) || undefined}
              aria-describedby={createErrors.nameEn ? "season-create-en-error" : undefined}
            />
            {createErrors.nameEn && (
              <p id="season-create-en-error" className="text-xs text-destructive" role="alert">
                {createErrors.nameEn}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="season-create-ar">{t("academySeasons.settings.nameArLabel")}</Label>
            <Input
              id="season-create-ar"
              required
              dir="rtl"
              value={createNameAr}
              onChange={(e) => {
                setCreateNameAr(e.target.value);
                if (createErrors.nameAr) {
                  setCreateErrors((current) => ({ ...current, nameAr: undefined }));
                }
              }}
              placeholder={t("academySeasons.dialog.nameArPlaceholder")}
              aria-invalid={Boolean(createErrors.nameAr) || undefined}
              aria-describedby={createErrors.nameAr ? "season-create-ar-error" : undefined}
            />
            {createErrors.nameAr && (
              <p id="season-create-ar-error" className="text-xs text-destructive" role="alert">
                {createErrors.nameAr}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="season-create-start">
                {t("academySeasons.settings.startDateLabel")}
              </Label>
              <Input
                id="season-create-start"
                type="date"
                required
                value={createStartDate}
                onChange={(e) => {
                  setCreateStartDate(e.target.value);
                  if (createErrors.startDate || createErrors.endDate) {
                    setCreateErrors((current) => ({
                      ...current,
                      startDate: undefined,
                      endDate: undefined,
                    }));
                  }
                }}
                aria-invalid={Boolean(createErrors.startDate) || undefined}
                aria-describedby={createErrors.startDate ? "season-create-start-error" : undefined}
              />
              {createErrors.startDate && (
                <p id="season-create-start-error" className="text-xs text-destructive" role="alert">
                  {createErrors.startDate}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="season-create-end">{t("academySeasons.settings.endDateLabel")}</Label>
              <Input
                id="season-create-end"
                type="date"
                required
                value={createEndDate}
                onChange={(e) => {
                  setCreateEndDate(e.target.value);
                  if (createErrors.endDate) {
                    setCreateErrors((current) => ({ ...current, endDate: undefined }));
                  }
                }}
                aria-invalid={Boolean(createErrors.endDate) || undefined}
                aria-describedby={createErrors.endDate ? "season-create-end-error" : undefined}
              />
              {createErrors.endDate && (
                <p id="season-create-end-error" className="text-xs text-destructive" role="alert">
                  {createErrors.endDate}
                </p>
              )}
            </div>
          </div>

          {state.errorMessage && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertDescription>{state.errorMessage}</AlertDescription>
            </Alert>
          )}

          <DialogFooter className="pt-3">
            <Button type="button" variant="outline" onClick={closeCreateDialog}>
              {t("academySeasons.cancel")}
            </Button>
            <Button type="submit" disabled={state.submitting}>
              {state.submitting ? t("academySeasons.creating") : t("academySeasons.createSeason")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
