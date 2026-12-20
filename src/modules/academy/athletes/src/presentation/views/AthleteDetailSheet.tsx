import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { useIsFieldRestricted } from "@core/hooks/use-restricted-fields";
import { Button } from "@core/ui/button";
import {
  DetailSheet,
  DetailSheetBody,
  DetailSheetFooter,
  DetailSheetHeader,
} from "@core/ui/detail-sheet";
import { preferredName } from "@modules/academy/shared";
import type { AcademyAthlete, AthleteQr } from "../../domain/entities/AcademyAthlete";
import { AthleteCard } from "../components/AthleteCard";
import type { AthleteModel } from "./athleteViewTypes";

export function AthleteDetailSheet({
  vm,
  selectedId,
  closeDetail,
}: {
  vm: AthleteModel;
  selectedId: string | null;
  closeDetail: () => void;
}) {
  const { t, language } = useI18n();
  const isRestricted = useIsFieldRestricted("academy.athlete");
  const inspectedAthlete = useMemo(() => {
    if (!selectedId) return null;
    if (vm.selectedAthlete?.id === selectedId) return vm.selectedAthlete;
    return vm.athletes.find((a) => a.id === selectedId) ?? null;
  }, [selectedId, vm.athletes, vm.selectedAthlete]);
  return (
    <DetailSheet
      open={Boolean(inspectedAthlete)}
      onOpenChange={(open) => {
        if (!open) {
          closeDetail();
          vm.clearSelectedAthlete();
        }
      }}
      title={
        inspectedAthlete
          ? preferredName(
              `${inspectedAthlete.firstNameEn} ${inspectedAthlete.lastNameEn}`.trim(),
              `${inspectedAthlete.firstNameAr} ${inspectedAthlete.lastNameAr}`.trim(),
              language,
            )
          : t("academyAthletes.viewDetails")
      }
      side="end"
      width="lg"
    >
      <DetailSheetHeader>
        <h2 className="text-base font-bold text-nx-ink">
          {inspectedAthlete
            ? preferredName(
                `${inspectedAthlete.firstNameEn} ${inspectedAthlete.lastNameEn}`.trim(),
                `${inspectedAthlete.firstNameAr} ${inspectedAthlete.lastNameAr}`.trim(),
                language,
              )
            : ""}
        </h2>
      </DetailSheetHeader>
      <DetailSheetBody className="p-5 space-y-5">
        {inspectedAthlete && (
          <>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
                <dt className="text-nx-ink-3">{t("academyAthletes.dateOfBirth")}</dt>
                <dd className="font-semibold text-nx-ink mt-0.5">{inspectedAthlete.dateOfBirth}</dd>
              </div>
              <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
                <dt className="text-nx-ink-3">{t("academyAthletes.gender")}</dt>
                <dd className="font-semibold text-nx-ink mt-0.5">{inspectedAthlete.gender}</dd>
              </div>
              <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
                <dt className="text-nx-ink-3">{t("academyAthletes.guardian")}</dt>
                <dd className="font-semibold text-nx-ink mt-0.5">
                  {vm.canViewSafeguarding && !isRestricted("guardianName")
                    ? inspectedAthlete.guardianName || "—"
                    : t("academyAthletes.safeguardingRestricted")}
                </dd>
              </div>
              <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
                <dt className="text-nx-ink-3">{t("academyAthletes.nationalId")}</dt>
                <dd className="font-mono text-nx-ink mt-0.5">
                  {vm.canViewSafeguarding && !isRestricted("nationalId")
                    ? inspectedAthlete.nationalId || "—"
                    : t("academyAthletes.safeguardingRestricted")}
                </dd>
              </div>
            </dl>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-nx-ink-2">
                {t("academyAthletes.digitalPassHeading")}
              </h3>
              <AthletePass key={inspectedAthlete.id} vm={vm} athlete={inspectedAthlete} />{" "}
            </div>
          </>
        )}
      </DetailSheetBody>
      <DetailSheetFooter>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            closeDetail();
            vm.clearSelectedAthlete();
          }}
        >
          {t("academyAthletes.cancel")}
        </Button>
      </DetailSheetFooter>
    </DetailSheet>
  );
}
function AthletePass({ vm, athlete }: { vm: AthleteModel; athlete: AcademyAthlete }) {
  const { getAthleteQr } = vm;
  const id = athlete.id;
  const [selectedQr, setSelectedQr] = useState<AthleteQr | null>(null);
  useEffect(() => {
    let active = true;
    void getAthleteQr(id)
      .then((qr) => {
        if (active) setSelectedQr(qr);
      })
      .catch(() => {
        if (active) setSelectedQr(null);
      });
    return () => {
      active = false;
    };
  }, [getAthleteQr, id]);
  return (
    <AthleteCard
      athlete={athlete}
      qrData={selectedQr}
      onRotateQr={vm.canUpdate ? vm.rotateAthleteQr : undefined}
      showActions
    />
  );
}
