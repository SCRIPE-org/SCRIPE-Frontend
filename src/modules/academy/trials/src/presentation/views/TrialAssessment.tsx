import { useState } from "react";
import Link from "@core/routing/link";
import { ClipboardCheck, UserCheck } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { computeExactAge } from "@core/utils/date";
import { preferredName } from "@modules/academy/shared";
import type { AcademyTrial } from "../../domain/entities/AcademyTrial";
import { TrialRubricScorer } from "../components/TrialRubricScorer";
import { useAcademyTrialsViewModel } from "../viewmodels/useAcademyTrialsViewModel";
import { TrialStatusBadge, getAthleteInitials } from "./TrialStatusBadge";
type Model = ReturnType<typeof useAcademyTrialsViewModel>;
type TrialTab = "evaluation" | "history" | "profile";
export function TrialAssessment({
  vm,
  selectedTrial,
  openDecision,
}: {
  vm: Model;
  selectedTrial: AcademyTrial | null;
  openDecision: (trial: AcademyTrial) => void;
}) {
  const { t, language } = useI18n();
  const [activeTab, setActiveTab] = useState<TrialTab>("evaluation");
  return (
    <Card className="lg:col-span-5 border-nx-line bg-nx-raised p-4 flex flex-col justify-between min-h-[600px]">
      {!selectedTrial ? (
        <div className="my-auto text-center text-nx-ink-2 space-y-3 py-16">
          <ClipboardCheck className="h-10 w-10 text-nx-ink-3 mx-auto" aria-hidden="true" />
          <h2 className="text-sm font-bold text-nx-ink">{t("academyTrials.noTrialSelected")}</h2>
          <p className="text-xs max-w-xs mx-auto">{t("academyTrials.selectTrialHint")}</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-nx-line gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-11 w-11 rounded-xl flex items-center justify-center text-sm font-bold border border-nx-accent bg-nx-accent-wash text-nx-accent shrink-0">
                {getAthleteInitials(selectedTrial.athleteNameEn, selectedTrial.athleteNameAr)}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm font-bold text-nx-ink truncate">
                    <bdi>
                      {preferredName(
                        selectedTrial.athleteNameEn,
                        selectedTrial.athleteNameAr,
                        language,
                      ) || t("academyTrials.athleteFallback")}
                    </bdi>
                  </h2>
                  <TrialStatusBadge status={selectedTrial.status} t={t} />
                </div>
                <p className="text-xs text-nx-ink-2 truncate mt-0.5">
                  <bdi>
                    {preferredName(
                      selectedTrial.offeringNameEn,
                      selectedTrial.offeringNameAr,
                      language,
                    ) || "—"}
                  </bdi>{" "}
                  · {selectedTrial.scheduledDate}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {(selectedTrial.status === "Evaluated" || selectedTrial.status === "Attended") &&
                vm.canDecide && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      openDecision(selectedTrial);
                    }}
                    className="gap-1"
                  >
                    <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t("academyTrials.recordDecision")}</span>
                  </Button>
                )}
            </div>
          </div>

          <div className="flex items-center gap-2 border-b border-nx-line pb-2 text-xs font-semibold">
            {(["evaluation", "history", "profile"] as const).map((tabKey) => {
              const labelKey =
                tabKey === "evaluation"
                  ? "academyTrials.tabEvaluation"
                  : tabKey === "history"
                    ? "academyTrials.tabHistory"
                    : "academyTrials.tabProfile";
              return (
                <Button
                  key={tabKey}
                  type="button"
                  size="sm"
                  variant={activeTab === tabKey ? "default" : "ghost"}
                  onClick={() => setActiveTab(tabKey)}
                >
                  {t(labelKey)}
                </Button>
              );
            })}
          </div>

          {activeTab === "evaluation" && (
            <div className="space-y-4">
              <TrialRubricScorer
                trial={selectedTrial}
                rubric={vm.activeRubric}
                loadingRubric={vm.loadingRubric}
                canEvaluate={vm.canReview}
                onLoadRubric={vm.fetchActiveRubric}
                onSubmitEvaluation={async (trialId, payload) => {
                  await vm.submitEvaluation(trialId, payload);
                }}
                canDecide={vm.canDecide}
                onOpenDecision={() => {
                  openDecision(selectedTrial);
                }}
              />

              {selectedTrial.status === "Accepted" && (
                <Button asChild className="w-full">
                  <Link href="/academy/enrollments">{t("academyTrials.proceedToEnrollment")}</Link>
                </Button>
              )}
            </div>
          )}

          {activeTab === "history" && (
            <div className="p-4 rounded-xl border border-nx-line bg-nx-surface text-xs space-y-3">
              <div className="flex items-start gap-3">
                <div className="size-2 rounded-full bg-nx-accent-fill mt-1.5" />
                <div>
                  <p className="font-semibold text-nx-ink">
                    {selectedTrial.status === "Evaluated" || selectedTrial.status === "Accepted"
                      ? t("academyTrials.evalCompletedHistory")
                      : t("academyTrials.sessionScheduledHistory")}
                  </p>
                  <p className="text-xs text-nx-ink-2 mt-0.5">
                    {selectedTrial.scheduledDate} {selectedTrial.scheduledTime || ""}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="size-2 rounded-full bg-nx-ink-3 mt-1.5" />
                <div>
                  <p className="font-semibold text-nx-ink">
                    {t("academyTrials.trialIntakeRegistered")}
                  </p>
                  <p className="text-xs text-nx-ink-2 mt-0.5">{selectedTrial.scheduledDate}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "profile" && (
            <div className="p-4 rounded-xl border border-nx-line bg-nx-surface text-xs space-y-2.5">
              <div className="flex justify-between border-b border-nx-line pb-1.5">
                <span className="text-nx-ink-2">{t("academyTrials.entityIdLabel")}</span>
                <span className="font-mono text-nx-ink">{selectedTrial.id}</span>
              </div>
              <div className="flex justify-between border-b border-nx-line pb-1.5">
                <span className="text-nx-ink-2">{t("academyTrials.athleteIdLabel")}</span>
                <span className="font-mono text-nx-ink">{selectedTrial.athleteId}</span>
              </div>
              <div className="flex justify-between border-b border-nx-line pb-1.5">
                <span className="text-nx-ink-2">{t("academyTrials.dateOfBirthLabel")}</span>
                <span className="text-nx-ink">{selectedTrial.athleteDateOfBirth || "—"}</span>
              </div>
              <div className="flex justify-between border-b border-nx-line pb-1.5">
                <span className="text-nx-ink-2">{t("academyTrials.ageLabel")}</span>
                <span className="text-nx-ink font-semibold">
                  {(() => {
                    const age =
                      selectedTrial.athleteCalculatedAge ??
                      computeExactAge(selectedTrial.athleteDateOfBirth);
                    return age !== null ? `${age} ${t("academyTrials.yearsSuffix")}` : "—";
                  })()}
                </span>
              </div>
              <div className="flex justify-between border-b border-nx-line pb-1.5">
                <span className="text-nx-ink-2">{t("academyTrials.genderLabel")}</span>
                <span className="text-nx-ink">{selectedTrial.athleteGender || "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-nx-ink-2">{t("academyTrials.scheduleDateLabel")}</span>
                <span className="text-nx-ink">
                  {selectedTrial.evaluatedAt
                    ? new Date(selectedTrial.evaluatedAt).toLocaleDateString(
                        language === "ar" ? "ar-EG" : "en-US",
                      )
                    : selectedTrial.scheduledDate}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
