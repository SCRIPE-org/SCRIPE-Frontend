import { useMemo } from "react";
import Link from "@core/routing/link";
import { Layers, Plus, ShieldAlert, ArrowLeft, Download, AlertCircle } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useDetailSheetUrlState } from "@core/hooks/use-detail-sheet-url-state";
import { PageHeader } from "@core/ui/page-header";
import { Button } from "@core/ui/button";
import { Alert, AlertTitle, AlertDescription } from "@core/ui/alert";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import {
  useAcademyScope,
  AcademyWorkspaceGate,
  downloadSanitizedCsv,
  preferredName,
} from "@modules/academy/shared";
import { useAcademyProgramsViewModel } from "../viewmodels/useAcademyProgramsViewModel";

import { ProgramCatalog } from "./ProgramCatalog";
import { ProgramDetailSheet } from "./ProgramDetailSheet";
import { ProgramCreateDialog } from "./ProgramCreateDialog";
export { getProgramImage } from "./programLabels";
export function AcademyProgramsView() {
  useModuleLocales(() => import("../../../locales"), "academy.programs");
  const [tenantId, userId] = useAcademyScope();
  return (
    <AcademyWorkspaceGate routePattern="/academy/programs">
      <ProgramsWorkspace key={JSON.stringify([tenantId, userId])} />
    </AcademyWorkspaceGate>
  );
}
function ProgramsWorkspace() {
  const { t, language, direction } = useI18n();
  const lang = language === "ar" ? "ar" : "en";
  const toast = useEnhancedToast();

  const vm = useAcademyProgramsViewModel();
  const { state, openCreateDialog, publishConfirmation, selectedSportTab, setSelectedSportTab } =
    vm;
  const detailSheet = useDetailSheetUrlState({ paramName: "programId" });
  const handleExportCsv = () => {
    downloadSanitizedCsv(
      [
        t("academyPrograms.csv.id"),
        t("academyPrograms.csv.code"),
        t("academyPrograms.csv.nameEn"),
        t("academyPrograms.csv.nameAr"),
        t("academyPrograms.csv.level"),
        t("academyPrograms.csv.minAge"),
        t("academyPrograms.csv.maxAge"),
        t("academyPrograms.csv.status"),
      ],
      vm.items.map((p) => [
        p.id,
        p.code,
        p.nameEn,
        p.nameAr,
        p.level,
        p.minAge,
        p.maxAge,
        p.status,
      ]),
      `academy_programs_${new Date().toISOString().slice(0, 10)}.csv`,
    );
    toast.success({ title: t("academyPrograms.exportSuccess") });
  };

  const sports = state.sports;
  const sportTabs = useMemo(
    () => [
      { id: "all", label: t("academyPrograms.allSports") },
      ...sports.map((s) => ({
        id: s.id,
        label: preferredName(s.nameEn, s.nameAr, lang),
      })),
    ],
    [lang, sports, t],
  );

  return (
    <>
      {" "}
      {!vm.canView ? (
        <div className="mx-auto max-w-xl p-8" dir={direction}>
          <Alert variant="destructive">
            <ShieldAlert className="size-5" aria-hidden="true" />
            <AlertTitle>{t("academyPrograms.accessRestrictedTitle")}</AlertTitle>
            <AlertDescription className="mt-1 text-xs">
              {t("academyPrograms.accessRestrictedDesc")}
            </AlertDescription>
          </Alert>
        </div>
      ) : (
        <div className="min-h-screen space-y-4 p-5 text-nx-ink sm:p-7" dir={direction}>
          <div className="flex items-center gap-2 text-xs font-medium text-nx-ink-2">
            <Link
              href="/academy"
              className="flex items-center gap-1 transition-colors hover:text-nx-ink"
            >
              <ArrowLeft className="size-3 rtl:rotate-180" aria-hidden="true" />
              <span>{t("academyPrograms.overviewBreadcrumb")}</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-nx-ink">{t("academyPrograms.title")}</span>
          </div>
          <PageHeader
            icon={Layers}
            title={t("academyPrograms.title")}
            description={t("academyPrograms.subtitle")}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleExportCsv}
                  disabled={vm.items.length === 0}
                  className="gap-1.5 text-xs"
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  <span>{t("academyPrograms.exportCsv")}</span>
                </Button>

                {vm.canCreate && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={openCreateDialog}
                    className="gap-1.5 text-xs"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    <span>{t("academyPrograms.createProgram")}</span>
                  </Button>
                )}
              </div>
            }
          />
          {state.sportsError && (
            <Alert variant="default">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertDescription className="text-xs">
                {t("academyPrograms.taxonomyUnavailable")}
              </AlertDescription>
            </Alert>
          )}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {sportTabs.map((tab) => {
              const isActive = selectedSportTab === tab.id;
              return (
                <Button
                  key={tab.id}
                  type="button"
                  size="sm"
                  variant={isActive ? "default" : "outline"}
                  onClick={() => setSelectedSportTab(tab.id)}
                  className="shrink-0 text-xs"
                >
                  {tab.label}
                </Button>
              );
            })}
          </div>
          <ProgramCatalog vm={vm} detailSheet={detailSheet} />{" "}
          <ConfirmationDialog
            open={publishConfirmation.isOpen}
            onOpenChange={(open) => {
              if (!open) publishConfirmation.cancel();
            }}
            onConfirm={() => void publishConfirmation.execute()}
            title={publishConfirmation.options?.title || t("academyPrograms.publishConfirmTitle")}
            description={
              publishConfirmation.options?.description || t("academyPrograms.publishConfirm")
            }
            confirmText={
              publishConfirmation.options?.confirmButtonText || t("academyPrograms.publish")
            }
            cancelText={t("academyPrograms.cancel")}
            variant={publishConfirmation.options?.variant || "default"}
            isLoading={publishConfirmation.isPending}
            preventAutoClose
          />
          {vm.canCreate && <ProgramCreateDialog vm={vm} />}
          <ProgramDetailSheet vm={vm} detailSheet={detailSheet} />{" "}
        </div>
      )}
    </>
  );
}
