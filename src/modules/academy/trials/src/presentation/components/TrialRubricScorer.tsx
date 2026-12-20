"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Textarea } from "@core/ui/textarea";
import { LoadingRegion } from "@core/ui/loading-region";
import { FormSkeleton } from "@core/ui/skeleton-composites";
import { CheckCircle2, ClipboardCheck } from "lucide-react";
import { preferredName } from "@modules/academy/shared";
import type {
  AcademyTrial,
  RubricCriterionScorePayload,
  RubricEvaluationSnapshot,
  SubmitEvaluationPayload,
  TrialRubric,
} from "../../domain/entities/AcademyTrial";

const SCORE_STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export interface TrialRubricScorerProps {
  trial: AcademyTrial;
  rubric: TrialRubric | null;
  loadingRubric: boolean;
  canEvaluate: boolean;
  onLoadRubric: (sportId?: string | null, sportCode?: string | null) => Promise<TrialRubric | null>;
  onSubmitEvaluation: (trialId: string, payload: SubmitEvaluationPayload) => Promise<void>;
  onOpenDecision?: () => void;
  canDecide?: boolean;
}

/**
 * Parse a persisted server rubric snapshot safely without inventing fallback scores.
 */
export function parseRubricSnapshot(json?: string | null): RubricEvaluationSnapshot | null {
  if (!json) return null;
  try {
    const parsed = JSON.parse(json) as RubricEvaluationSnapshot;
    if (parsed && Array.isArray(parsed.criteria)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Compute weighted average score on a 0..10 scale from dynamic rubric criteria.
 */
export function computeWeightedRubricScore(scores: RubricCriterionScorePayload[]): number | null {
  if (!scores.length) return null;
  const totalWeight = scores.reduce((acc, item) => acc + item.weightPercent, 0);
  if (totalWeight <= 0) return null;
  const weightedSum = scores.reduce(
    (acc, item) => acc + (item.score * item.weightPercent) / totalWeight,
    0,
  );
  return Math.round(weightedSum * 100) / 100;
}

/**
 * Academy-local sport-aware technical rubric breakdown viewer & interactive scorer (`RP-04`).
 * Dynamically loads active criteria from `GET /api/v1/academy/trials/rubric` without hardcoded sports.
 */
export function TrialRubricScorer(props: TrialRubricScorerProps) {
  return (
    <TrialScoringDraft key={JSON.stringify([props.trial.id, props.trial.athleteId])} {...props} />
  );
}
function TrialScoringDraft({
  trial,
  rubric,
  loadingRubric,
  canEvaluate,
  onLoadRubric,
  onSubmitEvaluation,
  onOpenDecision,
  canDecide = false,
}: TrialRubricScorerProps) {
  const { t, language } = useI18n();
  const rubricBreakdownJson = trial.rubricBreakdownJson;
  const snapshot = useMemo(() => parseRubricSnapshot(rubricBreakdownJson), [rubricBreakdownJson]);

  const [isScoring, setIsScoring] = useState(false);
  const initialScores = useMemo(() => {
    const saved = new Map(snapshot?.criteria.map((c) => [c.key, c.score]));
    return Object.fromEntries((rubric?.criteria ?? []).map((c) => [c.key, saved.get(c.key) ?? 8]));
  }, [rubric, snapshot]);
  const [baseline, setBaseline] = useState(initialScores);
  const [scoresByKey, setScoresByKey] = useState(initialScores);
  if (baseline !== initialScores) {
    setBaseline(initialScores);
    setScoresByKey(initialScores);
  }
  const [recommendation, setRecommendation] = useState("Advance to Squad");
  const [recommendedLevel, setRecommendedLevel] = useState("Intermediate");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const sportId = trial.sportId ?? undefined;
  const sportCode = trial.sportCode ?? trial.athletePrimarySport ?? undefined;

  useEffect(() => {
    void onLoadRubric(sportId, sportCode);
  }, [sportId, sportCode, onLoadRubric]);

  const criteria = rubric?.criteria ?? [];
  const draftPayloadScores: RubricCriterionScorePayload[] = criteria.map((crit) => ({
    key: crit.key,
    labelEn: crit.labelEn,
    labelAr: crit.labelAr,
    weightPercent: crit.weightPercent,
    score: scoresByKey[crit.key] ?? 8,
  }));
  const liveOverall = computeWeightedRubricScore(draftPayloadScores);

  const isLegacy = trial.overallScore == null && trial.technicalScore != null;
  const isEvaluated = trial.overallScore != null;

  const handleSaveEvaluation = async () => {
    if (!canEvaluate || submitting || !recommendation.trim() || criteria.length === 0) return;
    setSubmitting(true);
    try {
      await onSubmitEvaluation(trial.id, {
        technicalRecommendation: recommendation.trim(),
        recommendedLevel,
        technicalScore: liveOverall ?? undefined,
        technicalNotes: notes.trim() || null,
        rubricScores: draftPayloadScores,
      });
      setIsScoring(false);
    } catch {
      /* The model displays the failure. Keep scores editable. */
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Criteria Breakdown Table / Live Scorer */}
      <Card className="border-nx-line bg-nx-surface p-0 overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-nx-line bg-nx-raised px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <ClipboardCheck className="h-4 w-4 text-primary shrink-0" />
            <span className="text-xs font-semibold text-nx-ink truncate">
              {t("academyTrials.rubricCriteriaHeading")}
            </span>
            {(rubric?.sportCode || trial.sportCode || trial.athletePrimarySport) && (
              <Badge variant="outline" className="text-[10px] font-mono">
                {rubric?.sportCode || trial.sportCode || trial.athletePrimarySport}
              </Badge>
            )}
          </div>
          {canEvaluate &&
            !isScoring &&
            (trial.status === "Scheduled" ||
              trial.status === "Attended" ||
              trial.status === "Requested") && (
              <Button type="button" size="sm" variant="outline" onClick={() => setIsScoring(true)}>
                {t("academyTrials.scoreTrial")}
              </Button>
            )}
        </div>

        {loadingRubric ? (
          <LoadingRegion loading={true} className="p-4">
            <FormSkeleton fields={3} columns={1} showActions={false} />
          </LoadingRegion>
        ) : isScoring ? (
          <div className="p-4 space-y-4">
            {criteria.length === 0 ? (
              <p className="text-xs text-nx-ink-3">{t("academyTrials.noRubricCriteria")}</p>
            ) : (
              <div className="space-y-3">
                {criteria.map((crit) => {
                  const currentScore = scoresByKey[crit.key] ?? 8;
                  return (
                    <div
                      key={crit.key}
                      className="rounded-lg border border-nx-line bg-nx-raised p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-nx-ink">
                          {preferredName(crit.labelEn, crit.labelAr, language)}
                        </span>
                        <Badge variant="outline" className="font-mono tabular-nums text-[11px]">
                          {crit.weightPercent}%
                        </Badge>
                      </div>
                      <fieldset
                        className="grid grid-cols-5 sm:grid-cols-10 gap-1.5"
                        aria-label={preferredName(crit.labelEn, crit.labelAr, language)}
                      >
                        {SCORE_STEPS.map((step) => {
                          const active = currentScore === step;
                          return (
                            <Button
                              key={step}
                              type="button"
                              size="sm"
                              variant={active ? "default" : "outline"}
                              aria-pressed={active}
                              onClick={() =>
                                setScoresByKey((prev) => ({ ...prev, [crit.key]: step }))
                              }
                              className={`min-h-[36px] px-0 font-mono tabular-nums text-xs ${
                                active
                                  ? "bg-nx-accent-fill text-nx-on-fill border-nx-accent-fill"
                                  : ""
                              }`}
                            >
                              {step}
                            </Button>
                          );
                        })}
                      </fieldset>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="trial-rec">{t("academyTrials.coachRecommendation")}</Label>
                <Select value={recommendation} onValueChange={setRecommendation}>
                  <SelectTrigger id="trial-rec">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Advance to Squad">
                      {t("academyTrials.recAdvance")}
                    </SelectItem>
                    <SelectItem value="Recommend Waitlist">
                      {t("academyTrials.recWaitlist")}
                    </SelectItem>
                    <SelectItem value="Needs Foundation">
                      {t("academyTrials.recFoundation")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="trial-level">{t("academyTrials.recommendedLevel")}</Label>
                <Select value={recommendedLevel} onValueChange={setRecommendedLevel}>
                  <SelectTrigger id="trial-level">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Beginner">{t("academyTrials.levelBeginner")}</SelectItem>
                    <SelectItem value="Intermediate">
                      {t("academyTrials.levelIntermediate")}
                    </SelectItem>
                    <SelectItem value="Advanced">{t("academyTrials.levelAdvanced")}</SelectItem>
                    <SelectItem value="Elite">{t("academyTrials.levelElite")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="trial-tech-notes">{t("academyTrials.technicalNotes")}</Label>
              <Textarea
                id="trial-tech-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t("academyTrials.technicalNotesPlaceholder")}
                rows={3}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-nx-line pt-3">
              <div className="flex items-baseline gap-2">
                <span className="text-xs text-nx-ink-3">{t("academyTrials.weightedPreview")}:</span>
                <span className="font-mono tabular-nums text-lg font-bold text-primary">
                  {liveOverall != null ? liveOverall.toFixed(2) : "—"}
                </span>
                <span className="text-xs text-nx-ink-3 font-mono">/ 10.0</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsScoring(false)}
                >
                  {t("academyTrials.cancel")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={submitting || criteria.length === 0}
                  onClick={() => void handleSaveEvaluation()}
                  className="bg-nx-accent-fill text-nx-on-fill hover:brightness-105"
                >
                  {submitting ? t("academyTrials.saving") : t("academyTrials.submitEvaluation")}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-nx-line text-xs">
            <div className="grid grid-cols-12 py-2 px-4 text-[10px] uppercase font-bold text-nx-ink-3 tracking-wider bg-nx-surface">
              <div className="col-span-6">{t("academyTrials.colCriteria")}</div>
              <div className="col-span-2 text-center">{t("academyTrials.colScore")}</div>
              <div className="col-span-2 text-center">{t("academyTrials.colWeight")}</div>
              <div className="col-span-2 text-end">{t("academyTrials.colWeighted")}</div>
            </div>

            {isEvaluated && snapshot?.criteria && snapshot.criteria.length > 0
              ? snapshot.criteria.map((crit) => (
                  <div
                    key={crit.key}
                    className="grid grid-cols-12 py-2.5 px-4 items-center"
                    data-testid={`rubric-row-${crit.key}`}
                  >
                    <div className="col-span-6 font-medium text-nx-ink">
                      {preferredName(
                        crit.labelEn || crit.label,
                        crit.labelAr || crit.label,
                        language,
                      )}
                    </div>
                    <div
                      className="col-span-2 text-center font-mono tabular-nums font-semibold text-primary"
                      data-testid={`rubric-score-${crit.key}`}
                    >
                      {crit.score} / 10
                    </div>
                    <div
                      className="col-span-2 text-center font-mono tabular-nums text-nx-ink-2"
                      data-testid={`rubric-weight-${crit.key}`}
                    >
                      {crit.weight}%
                    </div>
                    <div
                      className="col-span-2 text-end font-mono tabular-nums font-semibold text-nx-ink"
                      data-testid={`rubric-weighted-${crit.key}`}
                    >
                      {Number(crit.weightedScore).toFixed(2)}
                    </div>
                  </div>
                ))
              : criteria.map((crit) => (
                  <div
                    key={crit.key}
                    className="grid grid-cols-12 py-2.5 px-4 items-center text-nx-ink-2"
                    data-testid={`rubric-row-${crit.key}`}
                  >
                    <div className="col-span-6 font-medium text-nx-ink">
                      {preferredName(crit.labelEn, crit.labelAr, language)}
                    </div>
                    <div
                      className="col-span-2 text-center font-mono tabular-nums"
                      data-testid={`rubric-score-${crit.key}`}
                    >
                      —
                    </div>
                    <div
                      className="col-span-2 text-center font-mono tabular-nums"
                      data-testid={`rubric-weight-${crit.key}`}
                    >
                      {crit.weightPercent}%
                    </div>
                    <div
                      className="col-span-2 text-end font-mono tabular-nums"
                      data-testid={`rubric-weighted-${crit.key}`}
                    >
                      —
                    </div>
                  </div>
                ))}
          </div>
        )}
      </Card>

      {/* Overall Score & Decision Separation */}
      <Card className="border-nx-line bg-nx-accent-wash p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-nx-ink-2">{t("academyTrials.overallScoreLabel")}</span>
            {isLegacy && (
              <Badge variant="outline" data-testid="legacy-score-badge" className="text-[10px]">
                {t("academyTrials.legacyScore")}
              </Badge>
            )}
          </div>
          <div className="flex items-baseline gap-1.5 mt-1" dir="ltr">
            <span
              className="font-mono tabular-nums text-2xl font-bold text-nx-ink"
              data-testid="trial-overall-score"
            >
              {isEvaluated
                ? Number(trial.overallScore).toFixed(2)
                : isLegacy
                  ? Number(trial.technicalScore).toFixed(1)
                  : "—"}
            </span>
            <span className="text-xs text-nx-ink-3 font-mono">/ 10.0</span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {trial.technicalRecommendation && (
            <Badge className="bg-nx-accent-fill text-nx-on-fill border-nx-accent-fill gap-1">
              <CheckCircle2 className="h-3 w-3" />
              <span>{trial.technicalRecommendation}</span>
            </Badge>
          )}
          {canDecide &&
            onOpenDecision &&
            (trial.status === "Evaluated" || trial.status === "Attended") && (
              <Button type="button" size="sm" variant="outline" onClick={onOpenDecision}>
                {t("academyTrials.recordDecision")}
              </Button>
            )}
        </div>
      </Card>
    </div>
  );
}
