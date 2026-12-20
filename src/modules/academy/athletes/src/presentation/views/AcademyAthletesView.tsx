import { useCallback, useState } from "react";
import { Plus, RefreshCw, ShieldAlert, Users } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useDetailSheetUrlState } from "@core/hooks/use-detail-sheet-url-state";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { PageHeader } from "@core/ui/page-header";
import { AcademyWorkspaceGate, useAcademyScope } from "@modules/academy/shared";
import type { AcademyAthlete } from "../../domain/entities/AcademyAthlete";
import { useAcademyAthletesViewModel } from "../viewmodels/useAcademyAthletesViewModel";
import type { AthleteModel } from "./athleteViewTypes";
import { AthleteCatalog } from "./AthleteCatalog";
import { AthleteDetailSheet } from "./AthleteDetailSheet";
import { AthleteIntakeWizard } from "./AthleteIntakeWizard";
import { AthleteRegistrationPass } from "./AthleteRegistrationPass";
import { AthleteSportDialog } from "./AthleteSportDialog";

export function AcademyAthletesView() {
  useModuleLocales(() => import("../../../locales"), "academyAthletes");

  const [tenant, user] = useAcademyScope();
  return (
    <AcademyWorkspaceGate>
      <AthletesWorkspace key={JSON.stringify([tenant, user])} />
    </AcademyWorkspaceGate>
  );
}
function AthletesWorkspace() {
  const { t, direction } = useI18n();
  const vm = useAcademyAthletesViewModel();
  if (!vm.canView) {
    return (
      <div dir={direction} className="p-6">
        <Alert variant="destructive">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>{t("academyAthletes.unauthorizedTitle")}</AlertTitle>
          <AlertDescription>{t("academyAthletes.unauthorizedDesc")}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return <AthletesPage vm={vm} />;
}
function AthletesPage({ vm }: { vm: AthleteModel }) {
  const { t, direction } = useI18n();
  const { selectedId, open: openDetail, close: closeDetail } = useDetailSheetUrlState();
  const [showIntakeWizard, setShowIntakeWizard] = useState(false);
  const [registeredAthletePass, setRegisteredAthletePass] = useState<AcademyAthlete | null>(null);
  const [addSportTargetAthlete, setAddSportTargetAthlete] = useState<AcademyAthlete | null>(null);
  const [newSportLevel, setNewSportLevel] = useState("Beginner");

  if (!vm.canCreate && showIntakeWizard) setShowIntakeWizard(false);
  if (!vm.canUpdate && addSportTargetAthlete) setAddSportTargetAthlete(null);
  const openIntake = useCallback(() => setShowIntakeWizard(true), []);
  return (
    <div dir={direction} className="space-y-4 p-4 md:p-6">
      <PageHeader
        compact
        icon={Users}
        title={t("academyAthletes.title")}
        description={t("academyAthletes.subtitle")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void vm.fetchAthletes(undefined, vm.selectedSportId, vm.searchQuery)}
              className="h-8 gap-1.5 text-xs"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>{t("academyAthletes.refresh")}</span>
            </Button>
            {vm.canCreate && (
              <Button
                type="button"
                size="sm"
                onClick={openIntake}
                className="h-8 gap-1.5 text-xs font-semibold"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                <span>{t("academyAthletes.intakeAthlete")}</span>
              </Button>
            )}
          </div>
        }
      />

      <AthleteCatalog
        vm={vm}
        openDetail={openDetail}
        onIntake={openIntake}
        onAddSport={setAddSportTargetAthlete}
      />
      <AthleteDetailSheet vm={vm} selectedId={selectedId} closeDetail={closeDetail} />
      {vm.canCreate && showIntakeWizard && (
        <AthleteIntakeWizard
          vm={vm}
          onClose={() => setShowIntakeWizard(false)}
          onCreated={(athlete) => {
            setShowIntakeWizard(false);
            setRegisteredAthletePass(athlete);
          }}
        />
      )}
      {registeredAthletePass && (
        <AthleteRegistrationPass
          vm={vm}
          registeredAthletePass={registeredAthletePass}
          onClose={() => setRegisteredAthletePass(null)}
        />
      )}
      {vm.canUpdate && addSportTargetAthlete && (
        <AthleteSportDialog
          key={addSportTargetAthlete.id}
          vm={vm}
          addSportTargetAthlete={addSportTargetAthlete}
          newSportLevel={newSportLevel}
          setNewSportLevel={setNewSportLevel}
          onClose={() => setAddSportTargetAthlete(null)}
        />
      )}
    </div>
  );
}
