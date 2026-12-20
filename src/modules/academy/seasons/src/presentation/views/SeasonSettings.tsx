import { useState, useMemo, type FormEvent } from "react";
import { AlertCircle, ArrowRight, ArrowLeft, Settings as SettingsIcon } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { GenericSelect, type GenericSelectOption } from "@core/crud/components/generic-select";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Alert, AlertDescription } from "@core/ui/alert";
import type { AcademySeason, SeasonStatus } from "../../domain/entities/AcademySeason";
import { deriveSeasonCode } from "../viewmodels/useAcademySeasonsViewModel";
import type { SeasonModel, SeasonDetails } from "./seasonTypes";

function seasonDraft(source: AcademySeason | null) {
  return {
    source,
    editNameEn: source?.nameEn ?? "",
    editNameAr: source?.nameAr ?? "",
    editStartDate: source?.startDate.slice(0, 10) ?? "",
    editEndDate: source?.endDate.slice(0, 10) ?? "",
    editStatus: source?.status ?? "Draft",
  };
}
export function useSeasonEditor(vm: SeasonModel, selectedSeason: AcademySeason | null) {
  const { updateSeason, refresh: refreshAll } = vm;
  const [draft, setDraft] = useState(() => seasonDraft(selectedSeason));
  if (draft.source !== selectedSeason) setDraft(seasonDraft(selectedSeason));
  const { editNameEn, editNameAr, editStartDate, editEndDate, editStatus } = draft;

  const invalidRange = Boolean(editStartDate && editEndDate && editEndDate <= editStartDate);
  const handleEditSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (
      !selectedSeason ||
      invalidRange ||
      !vm.canUpdate ||
      vm.state.submitting ||
      !editNameEn.trim() ||
      !editNameAr.trim() ||
      !editStartDate ||
      !editEndDate
    )
      return;

    const ok = await updateSeason(selectedSeason.id, {
      nameEn: editNameEn.trim(),
      nameAr: editNameAr.trim(),
      startDate: editStartDate,
      endDate: editEndDate,
      status: editStatus,
    });

    if (ok) {
      await refreshAll();
    }
  };

  return { editorDraft: draft, setDraft, handleEditSubmit, invalidRange };
}
export function SeasonSettings({
  vm,
  target,
  seasonMetrics,
  handleTabChange,
  editor,
}: SeasonDetails & { editor: ReturnType<typeof useSeasonEditor> }) {
  const { state } = vm;
  const { t, direction } = useI18n();
  const isRtl = direction === "rtl";
  const targetCode = deriveSeasonCode(target);
  const { editorDraft, setDraft, handleEditSubmit, invalidRange } = editor;
  const { editNameEn, editNameAr, editStartDate, editEndDate, editStatus } = editorDraft;
  const statusOptions: GenericSelectOption[] = useMemo(
    () => [
      { value: "Draft", label: t("academySeasons.statuses.Draft") },
      { value: "Active", label: t("academySeasons.statuses.Active") },
      { value: "Closed", label: t("academySeasons.statuses.Closed") },
    ],
    [t],
  );

  return (
    <div className="space-y-4 pt-1">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-nx-line pb-2">
        <div>
          <h4 className="flex items-center gap-2 text-sm font-bold text-nx-ink">
            <SettingsIcon className="size-4 text-nx-accent" aria-hidden="true" />
            <span>{t("academySeasons.settings.title")}</span>
          </h4>
          <p className="mt-0.5 text-[11px] text-nx-ink-2">
            {t("academySeasons.settings.subtitle")}
          </p>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => handleTabChange("overview")}
          className="gap-1 text-xs text-nx-accent"
        >
          {isRtl ? (
            <ArrowRight className="size-3" aria-hidden="true" />
          ) : (
            <ArrowLeft className="size-3" aria-hidden="true" />
          )}
          <span>{t("academySeasons.settings.backToOverview")}</span>
        </Button>
      </div>

      {state.errorMessage && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertDescription className="text-xs">{state.errorMessage}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleEditSubmit} className="space-y-3.5 text-xs">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="season-edit-en">{t("academySeasons.settings.nameEnLabel")}</Label>
            <Input
              id="season-edit-en"
              required
              value={editNameEn}
              onChange={(e) => setDraft({ ...editorDraft, editNameEn: e.target.value })}
              disabled={!vm.canUpdate || state.submitting}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="season-edit-ar">{t("academySeasons.settings.nameArLabel")}</Label>
            <Input
              id="season-edit-ar"
              required
              dir="rtl"
              value={editNameAr}
              onChange={(e) => setDraft({ ...editorDraft, editNameAr: e.target.value })}
              disabled={!vm.canUpdate || state.submitting}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="season-edit-start">{t("academySeasons.settings.startDateLabel")}</Label>
            <Input
              id="season-edit-start"
              type="date"
              required
              value={editStartDate}
              onChange={(e) => setDraft({ ...editorDraft, editStartDate: e.target.value })}
              disabled={!vm.canUpdate || state.submitting}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="season-edit-end">{t("academySeasons.settings.endDateLabel")}</Label>
            <Input
              id="season-edit-end"
              aria-invalid={invalidRange}
              aria-describedby={invalidRange ? "season-edit-range-error" : undefined}
              type="date"
              required
              value={editEndDate}
              onChange={(e) => setDraft({ ...editorDraft, editEndDate: e.target.value })}
              disabled={!vm.canUpdate || state.submitting}
            />
            {invalidRange && (
              <p role="alert" id="season-edit-range-error" className="text-xs text-destructive">
                {t("academySeasons.validation.endAfterStart")}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>{t("academySeasons.settings.statusLabel")}</Label>
          <GenericSelect
            aria-label={t("academySeasons.settings.statusLabel")}
            options={statusOptions}
            value={editStatus}
            onValueChange={(val: string | string[]) =>
              setDraft({ ...editorDraft, editStatus: val as SeasonStatus })
            }
            disabled={!vm.canUpdate || state.submitting}
          />
        </div>

        <div className="space-y-1 rounded-xl border border-nx-line bg-nx-raised p-3 text-[11px] text-nx-ink-2">
          <span className="block font-semibold text-nx-ink">
            {t("academySeasons.settings.scopeSummaryTitle")}
          </span>
          <p>
            {state.metricsLoaded
              ? `${t("academySeasons.settings.seasonCodeLabel")}: ${targetCode} • ${t("academySeasons.settings.linkedOfferingsLabel")}: ${seasonMetrics.seasonOfferings.length} • ${t("academySeasons.settings.groupsLabel")}: ${seasonMetrics.seasonGroups.length}`
              : `${t("academySeasons.settings.seasonCodeLabel")}: ${targetCode} • ${t("academySeasons.settings.metricsUnavailableShort")}`}
          </p>
        </div>

        {vm.canUpdate && (
          <div className="flex justify-end gap-2.5 border-t border-nx-line pt-3">
            <Button type="button" variant="outline" onClick={() => handleTabChange("overview")}>
              {t("academySeasons.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={
                invalidRange || state.submitting || !editNameEn.trim() || !editNameAr.trim()
              }
            >
              {state.submitting ? t("academySeasons.saving") : t("academySeasons.saveChanges")}
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
