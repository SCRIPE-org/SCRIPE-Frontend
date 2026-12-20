import { useRouter } from "@core/routing/navigation";
import Image from "@core/routing/image";
import { Layers, Activity, Check } from "lucide-react";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import {
  DetailSheet,
  DetailSheetHeader,
  DetailSheetBody,
  DetailSheetFooter,
} from "@core/ui/detail-sheet";
import { preferredName } from "@modules/academy/shared";
import type { ProgramViewModel, ProgramDetails } from "./programViewTypes";
import { useProgramLabels, programStatusVariant, getProgramImage } from "./programLabels";
import { ProgramOfferings } from "./ProgramOfferings";
export function ProgramDetailSheet({
  vm,
  detailSheet,
}: {
  vm: Pick<
    ProgramViewModel,
    "state" | "canCreateOffering" | "canViewOfferings" | "canPublish" | "requestPublishProgram"
  >;
  detailSheet: ProgramDetails;
}) {
  const { state, requestPublishProgram } = vm;
  const router = useRouter();
  const { t, lang, levelLabel, genderLabel, statusLabel } = useProgramLabels();
  const selectedProgram = detailSheet.selectedId
    ? (state.programs.find((p) => p.id === detailSheet.selectedId) ?? null)
    : null;
  return (
    <DetailSheet
      open={detailSheet.isOpen && Boolean(selectedProgram)}
      onOpenChange={detailSheet.onOpenChange}
      title={
        selectedProgram
          ? preferredName(selectedProgram.nameEn, selectedProgram.nameAr, lang)
          : t("academyPrograms.drawer.subtitle")
      }
      description={t("academyPrograms.drawer.subtitle")}
      width="lg"
    >
      {selectedProgram && (
        <>
          <DetailSheetHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="font-mono text-[11px] text-nx-accent">
                {selectedProgram.code}
              </Badge>
              <Badge variant={programStatusVariant(selectedProgram.status)}>
                {statusLabel(selectedProgram.status)}
              </Badge>
              <span className="font-mono text-[10px] text-nx-ink-2">
                v{selectedProgram.version || 1}
              </span>
            </div>
            <h2 className="mt-1.5 truncate text-lg font-semibold text-nx-ink">
              {preferredName(selectedProgram.nameEn, selectedProgram.nameAr, lang)}
            </h2>
          </DetailSheetHeader>

          <DetailSheetBody className="space-y-5 p-5 text-xs">
            {(() => {
              const selSport = state.sports.find((s) => s.id === selectedProgram.sportId);
              const drawerImage = getProgramImage(
                selSport?.code,
                selSport?.nameEn,
                selectedProgram.nameEn || selectedProgram.code,
              );
              return (
                <div className="flex items-center gap-4 rounded-xl border border-nx-line bg-nx-raised p-4">
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-xl border border-nx-line bg-nx-surface">
                    {drawerImage ? (
                      <Image
                        src={drawerImage}
                        alt={preferredName(selectedProgram.nameEn, selectedProgram.nameAr, lang)}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="relative flex size-full flex-col items-center justify-center bg-nx-surface p-2">
                        <Activity className="size-6 text-nx-accent" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-nx-ink">
                        {selSport
                          ? preferredName(selSport.nameEn, selSport.nameAr, lang)
                          : t("academyPrograms.multiSportFallback")}
                      </span>
                      <span className="text-nx-ink-2" aria-hidden="true">
                        •
                      </span>
                      <span className="font-semibold text-nx-accent">
                        {levelLabel(selectedProgram.level)}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-[11px] leading-relaxed text-nx-ink-2">
                      {preferredName(
                        selectedProgram.descriptionEn,
                        selectedProgram.descriptionAr,
                        lang,
                      ) || t("academyPrograms.defaultTrackDescription")}
                    </p>
                  </div>
                </div>
              );
            })()}

            <div>
              <h4 className="mb-2.5 text-xs font-semibold text-nx-ink-2">
                {t("academyPrograms.drawer.parametersTitle")}
              </h4>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="space-y-1 rounded-xl border border-nx-line bg-nx-surface p-3">
                  <div className="text-[11px] font-medium text-nx-ink-2">
                    {t("academyPrograms.ageRange")}
                  </div>
                  <div className="text-base font-semibold text-nx-ink tabular-nums">
                    {selectedProgram.minAge}–{selectedProgram.maxAge}{" "}
                    <span className="text-[11px] font-normal text-nx-ink-2">
                      {t("academyPrograms.ageUnit")}
                    </span>
                  </div>
                </div>
                <div className="space-y-1 rounded-xl border border-nx-line bg-nx-surface p-3">
                  <div className="text-[11px] font-medium text-nx-ink-2">
                    {t("academyPrograms.drawer.skillLevel")}
                  </div>
                  <div className="text-base font-semibold text-nx-ink">
                    {levelLabel(selectedProgram.level)}
                  </div>
                </div>
                <div className="space-y-1 rounded-xl border border-nx-line bg-nx-surface p-3">
                  <div className="text-[11px] font-medium text-nx-ink-2">
                    {t("academyPrograms.genderCriteria")}
                  </div>
                  <div className="text-base font-semibold text-nx-ink">
                    {genderLabel(selectedProgram.genderCriteria)}
                  </div>
                </div>
                <div className="space-y-1 rounded-xl border border-nx-line bg-nx-surface p-3">
                  <div className="text-[11px] font-medium text-nx-ink-2">
                    {t("academyPrograms.drawer.activeGroups")}
                  </div>
                  <div className="text-base font-semibold text-nx-accent tabular-nums">
                    {selectedProgram.groupsCount ?? 0}
                  </div>
                </div>
              </div>
            </div>

            {vm.canViewOfferings && (
              <ProgramOfferings
                selectedProgram={selectedProgram}
                offerings={state.offerings}
                loading={state.loadingOfferings}
                canCreate={vm.canCreateOffering}
              />
            )}
            <div className="space-y-2 rounded-xl border border-nx-line bg-nx-raised p-3.5 text-[11px] text-nx-ink-2">
              <div className="flex items-center justify-between">
                <span>{t("academyPrograms.drawer.programIdLabel")}</span>
                <span className="font-mono text-[10px] text-nx-ink">{selectedProgram.id}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>{t("academyPrograms.drawer.sportIdLabel")}</span>
                <span className="font-mono text-[10px] text-nx-ink">{selectedProgram.sportId}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>{t("academyPrograms.drawer.lifecycleStatusLabel")}</span>
                <span className="font-semibold text-nx-ink">
                  {statusLabel(selectedProgram.status)} (v{selectedProgram.version || 1})
                </span>
              </div>
            </div>
          </DetailSheetBody>

          <DetailSheetFooter>
            <Button type="button" variant="outline" onClick={detailSheet.close} className="me-auto">
              {t("academyPrograms.close")}
            </Button>

            {selectedProgram.status === "Draft" && vm.canPublish && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => requestPublishProgram(selectedProgram)}
                disabled={state.publishingId === selectedProgram.id}
                className="gap-1.5"
              >
                <Check className="size-3.5" aria-hidden="true" />
                <span>
                  {state.publishingId === selectedProgram.id
                    ? t("academyPrograms.publishing")
                    : t("academyPrograms.publishProgram")}
                </span>
              </Button>
            )}

            {vm.canViewOfferings && (
              <Button
                type="button"
                onClick={() =>
                  router.push(
                    `/academy/offerings?programId=${encodeURIComponent(selectedProgram.id)}`,
                  )
                }
                className="gap-1.5"
              >
                <Layers className="size-3.5" aria-hidden="true" />
                <span>{t("academyPrograms.drawer.manageOfferings")}</span>
              </Button>
            )}
          </DetailSheetFooter>
        </>
      )}
    </DetailSheet>
  );
}
