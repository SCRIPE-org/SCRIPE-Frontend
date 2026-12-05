"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useAcademyServiceLocator } from "@modules/academy/di";
import {
  ACADEMY_PERMISSIONS,
  downloadSanitizedCsv,
  useAcademyScope,
  type ProgramOfferingSummary,
} from "@modules/academy/shared";
import type { IAcademyTrialsRepository } from "../../domain/interfaces/IAcademyTrialsRepository";
import type {
  AcademyTrial,
  TrialRubric,
  RequestTrialPayload,
  SubmitEvaluationPayload,
  DecideTrialPayload,
} from "../../domain/entities/AcademyTrial";

export interface TrialAthleteSelectorItem {
  id: string;
  firstNameEn: string;
  lastNameEn: string;
  firstNameAr?: string | null;
  lastNameAr?: string | null;
  dateOfBirth?: string | null;
  primarySportCode?: string | null;
}

export interface TrialOfferingSelectorItem extends ProgramOfferingSummary {
  sportId?: string | null;
}

/**
 * ViewModel managing Academy skill trials, active sport rubric fetching,
 * coach evaluations, admin decisions, PBAC permissions, and tenant scoping.
 */
export function useAcademyTrialsViewModel(repositoryOverride?: IAcademyTrialsRepository) {
  const locator = useAcademyServiceLocator();
  const repository = repositoryOverride ?? locator.trialsRepository;
  const { t, language } = useI18n();
  const toast = useEnhancedToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const [tenantId] = useAcademyScope();

  const canView = usePermission(ACADEMY_PERMISSIONS.ACADEMY_TRIALS_VIEW);
  const canCreate = usePermission(ACADEMY_PERMISSIONS.ACADEMY_TRIALS_CREATE);
  const canReview = usePermission(ACADEMY_PERMISSIONS.ACADEMY_TRIALS_REVIEW);
  const canDecide = usePermission(ACADEMY_PERMISSIONS.ACADEMY_TRIALS_UPDATE);

  const [trials, setTrials] = useState<AcademyTrial[]>([]);
  const [selectedTrial, setSelectedTrial] = useState<AcademyTrial | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [branchFilter, setBranchFilter] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingSelectors, setLoadingSelectors] = useState<boolean>(false);
  const [loadingRubric, setLoadingRubric] = useState<boolean>(false);
  const [activeRubric, setActiveRubric] = useState<TrialRubric | null>(null);
  const [athletesList, setAthletesList] = useState<TrialAthleteSelectorItem[]>([]);
  const [offeringsList, setOfferingsList] = useState<TrialOfferingSelectorItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const fetchTrials = useCallback(
    async (offeringId?: string, athleteId?: string, status?: string, branchId?: string) => {
      if (!canView || !tenantId) {
        setTrials([]);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const data = await repository.getTrials(
          offeringId,
          athleteId,
          status || undefined,
          branchId || branchFilter || undefined,
        );
        setTrials(data);
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyTrials.loadError");
        setError(msg);
        toastRef.current.error(t("academyTrials.loadError"), { description: msg });
      } finally {
        setLoading(false);
      }
    },
    [canView, tenantId, repository, branchFilter, t],
  );

  const loadSelectors = useCallback(async () => {
    if (!canView || !tenantId || repositoryOverride) return;
    setLoadingSelectors(true);
    try {
      const [athletes, offerings] = await Promise.all([
        locator.athletesRepository.getAthletes(),
        locator.offeringsRepository.fetchOfferings(),
      ]);
      setAthletesList((athletes ?? []) as unknown as TrialAthleteSelectorItem[]);
      setOfferingsList((offerings ?? []) as unknown as TrialOfferingSelectorItem[]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("academyTrials.selectorsLoadError");
      toastRef.current.error(t("academyTrials.selectorsLoadError"), { description: msg });
    } finally {
      setLoadingSelectors(false);
    }
  }, [canView, tenantId, repositoryOverride, locator, t]);

  const fetchActiveRubric = useCallback(
    async (sportId?: string | null, sportCode?: string | null): Promise<TrialRubric | null> => {
      if (!canView || !tenantId) return null;
      setLoadingRubric(true);
      try {
        const rubric = await repository.getActiveRubric(
          sportId ?? undefined,
          sportCode ?? undefined,
        );
        setActiveRubric(rubric);
        return rubric;
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyTrials.rubricLoadError");
        toastRef.current.error(t("academyTrials.rubricLoadError"), { description: msg });
        return null;
      } finally {
        setLoadingRubric(false);
      }
    },
    [canView, tenantId, repository, t],
  );

  const requestTrial = useCallback(
    async (payload: RequestTrialPayload) => {
      setLoading(true);
      setError(null);
      try {
        const created = await repository.requestTrial(payload);
        setTrials((prev) => [created, ...prev]);
        toastRef.current.success(t("academyTrials.requestSuccess"));
        return created;
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyTrials.requestError");
        setError(msg);
        toastRef.current.error(t("academyTrials.requestError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, t],
  );

  const submitEvaluation = useCallback(
    async (trialId: string, payload: SubmitEvaluationPayload) => {
      setLoading(true);
      setError(null);
      try {
        const updated = await repository.submitEvaluation(trialId, payload);
        setTrials((prev) => prev.map((tr) => (tr.id === trialId ? updated : tr)));
        if (selectedTrial?.id === trialId) setSelectedTrial(updated);
        toastRef.current.success(t("academyTrials.evalSuccess"));
        return updated;
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyTrials.evalError");
        setError(msg);
        toastRef.current.error(t("academyTrials.evalError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, selectedTrial, t],
  );

  const decideTrial = useCallback(
    async (trialId: string, payload: DecideTrialPayload) => {
      setLoading(true);
      setError(null);
      try {
        const updated = await repository.decideTrial(trialId, payload);
        setTrials((prev) => prev.map((tr) => (tr.id === trialId ? updated : tr)));
        if (selectedTrial?.id === trialId) setSelectedTrial(updated);
        toastRef.current.success(t("academyTrials.decideSuccess"));
        return updated;
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyTrials.decideError");
        setError(msg);
        toastRef.current.error(t("academyTrials.decideError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, selectedTrial, t],
  );

  const exportCsv = useCallback(
    (rows: AcademyTrial[]) => {
      downloadSanitizedCsv(
        ["ID", "Athlete", "Offering", "ScheduledDate", "ScheduledTime", "Status", "OverallScore"],
        rows.map((tr) => [
          tr.id,
          tr.athleteNameEn || tr.athleteNameAr || "",
          tr.offeringNameEn || tr.offeringNameAr || "",
          tr.scheduledDate,
          tr.scheduledTime ?? "",
          tr.status,
          tr.overallScore ?? tr.technicalScore ?? "",
        ]),
        `academy_trials_${new Date().toISOString().slice(0, 10)}.csv`,
      );
      toastRef.current.success(t("academyTrials.exportSuccess"));
    },
    [t],
  );

  useEffect(() => {
    setSelectedTrial(null);
    setActiveRubric(null);
    setTrials([]);
    setAthletesList([]);
    setOfferingsList([]);
    setError(null);
  }, [tenantId]);

  useEffect(() => {
    void fetchTrials(undefined, undefined, statusFilter, branchFilter);
  }, [fetchTrials, statusFilter, branchFilter]);

  useEffect(() => {
    void loadSelectors();
  }, [loadSelectors]);

  return {
    canView,
    canCreate,
    canReview,
    canDecide,
    tenantId,
    language,
    trials,
    selectedTrial,
    statusFilter,
    branchFilter,
    loading,
    loadingSelectors,
    loadingRubric,
    activeRubric,
    athletesList,
    offeringsList,
    error,
    setSelectedTrial,
    setStatusFilter,
    setBranchFilter,
    fetchTrials,
    fetchActiveRubric,
    requestTrial,
    submitEvaluation,
    decideTrial,
    exportCsv,
  };
}
