"use client";

import { useLayoutEffect, useMemo, useState, useCallback, useEffect, useRef } from "react";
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
  useLayoutEffect(() => {
    toastRef.current = toast;
  }, [toast]);
  const [tenantId, userId] = useAcademyScope();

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

  const [pendingWrites, setPendingWrites] = useState(0);
  const access = useMemo(
    () => ({
      tenantId,
      userId,
      canView,
      canCreate,
      canReview,
      canDecide,
      repository,
    }),
    [tenantId, userId, canView, canCreate, canReview, canDecide, repository],
  );
  const current = useRef<typeof access | null>(null);
  const writeVersion = useRef(0);
  const listRequest = useRef(0);
  const selectorRequest = useRef(0);
  useLayoutEffect(() => {
    current.current = access;
    return () => {
      current.current = null;
    };
  }, [access]);
  const [previous, setPrevious] = useState(access);
  if (previous !== access) {
    setPrevious(access);
    setLoading(false);
    setPendingWrites(0);
    setLoadingSelectors(false);
    setSelectedTrial(null);
    setTrials([]);
    setAthletesList([]);
    setOfferingsList([]);
    setActiveRubric(null);
    setLoadingRubric(false);
    setError(null);
  }
  const fetchTrials = useCallback(
    async (offeringId?: string, athleteId?: string, status?: string, branchId?: string) => {
      if (current.current !== access || !access.canView || !access.tenantId) return;
      const request = ++listRequest.current;
      const isCurrent = () => current.current === access && request === listRequest.current;
      setLoading(true);
      setError(null);
      try {
        while (isCurrent()) {
          const version = writeVersion.current;
          const data = await repository.getTrials(
            offeringId,
            athleteId,
            status || undefined,
            branchId || branchFilter || undefined,
          );
          if (version !== writeVersion.current) continue;
          if (isCurrent()) setTrials(data);
          break;
        }
      } catch (err) {
        if (!isCurrent()) return;
        const msg = err instanceof Error ? err.message : t("academyTrials.loadError");
        setError(msg);
        toastRef.current.error(t("academyTrials.loadError"), { description: msg });
      } finally {
        if (isCurrent()) setLoading(false);
      }
    },
    [access, repository, branchFilter, t],
  );

  const loadSelectors = useCallback(async () => {
    if (current.current !== access || !access.canView || !access.tenantId || repositoryOverride)
      return;
    const request = ++selectorRequest.current;
    const isCurrent = () => current.current === access && request === selectorRequest.current;
    setLoadingSelectors(true);
    try {
      const [athletes, offerings] = await Promise.all([
        locator.athletesRepository.getAthletes(),
        locator.offeringsRepository.fetchOfferings(),
      ]);
      if (!isCurrent()) return;
      setAthletesList((athletes ?? []) as unknown as TrialAthleteSelectorItem[]);
      setOfferingsList((offerings ?? []) as unknown as TrialOfferingSelectorItem[]);
    } catch (err) {
      if (!isCurrent()) return;
      const msg = err instanceof Error ? err.message : t("academyTrials.selectorsLoadError");
      toastRef.current.error(t("academyTrials.selectorsLoadError"), { description: msg });
    } finally {
      if (isCurrent()) setLoadingSelectors(false);
    }
  }, [access, repositoryOverride, locator, t]);

  const rubricRequest = useRef(0);
  const fetchActiveRubric = useCallback(
    async (sportId?: string | null, sportCode?: string | null): Promise<TrialRubric | null> => {
      if (current.current !== access || !access.canView || !access.tenantId) return null;
      const request = ++rubricRequest.current;
      const isCurrent = () => current.current === access && request === rubricRequest.current;
      setActiveRubric(null);
      setLoadingRubric(true);
      try {
        const rubric = await repository.getActiveRubric(
          sportId ?? undefined,
          sportCode ?? undefined,
        );
        if (!isCurrent()) return null;
        setActiveRubric(rubric);
        return rubric;
      } catch (err) {
        if (!isCurrent()) return null;
        const msg = err instanceof Error ? err.message : t("academyTrials.rubricLoadError");
        toastRef.current.error(t("academyTrials.rubricLoadError"), { description: msg });
        return null;
      } finally {
        if (isCurrent()) setLoadingRubric(false);
      }
    },
    [access, repository, t],
  );

  const mutate = useCallback(
    async (
      allowed: boolean,
      execute: () => Promise<AcademyTrial>,
      success: string,
      failure: string,
      id?: string,
    ) => {
      if (current.current !== access || !access.tenantId || !access.canView || !allowed)
        throw new DOMException("Trial action unavailable", "AbortError");
      setPendingWrites((n) => n + 1);
      setError(null);
      try {
        const row = await execute();
        if (current.current !== access)
          throw new DOMException("Trial context changed", "AbortError");

        writeVersion.current++;
        setTrials((prev) =>
          id === undefined
            ? [row, ...prev.filter((e) => e.id !== row.id)]
            : prev.map((e) => (e.id === id ? row : e)),
        );
        if (id !== undefined) setSelectedTrial((prev) => (prev?.id === id ? row : prev));
        toastRef.current.success(t(success));
        return row;
      } catch (err) {
        if (current.current !== access)
          throw new DOMException("Trial context changed", "AbortError");
        const msg = err instanceof Error ? err.message : t(failure);
        setError(msg);
        toastRef.current.error(t(failure), { description: msg });
        throw err;
      } finally {
        if (current.current === access) setPendingWrites((n) => n - 1);
      }
    },
    [access, t],
  );
  const requestTrial = useCallback(
    (payload: RequestTrialPayload) =>
      mutate(
        access.canCreate,
        () => repository.requestTrial(payload),
        "academyTrials.requestSuccess",
        "academyTrials.requestError",
      ),
    [access, mutate, repository],
  );
  const submitEvaluation = useCallback(
    (trialId: string, payload: SubmitEvaluationPayload) =>
      mutate(
        access.canReview,
        () => repository.submitEvaluation(trialId, payload),
        "academyTrials.evalSuccess",
        "academyTrials.evalError",
        trialId,
      ),
    [access, mutate, repository],
  );
  const decideTrial = useCallback(
    (trialId: string, payload: DecideTrialPayload) =>
      mutate(
        access.canDecide,
        () => repository.decideTrial(trialId, payload),
        "academyTrials.decideSuccess",
        "academyTrials.decideError",
        trialId,
      ),
    [access, mutate, repository],
  );
  const exportCsv = useCallback(
    (rows: AcademyTrial[]) => {
      if (current.current !== access || !access.canView || !access.tenantId) return;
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
    [access, t],
  );

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void fetchTrials(undefined, undefined, statusFilter, branchFilter);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchTrials, statusFilter, branchFilter]);
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void loadSelectors();
    });
    return () => {
      cancelled = true;
    };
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
    loading: loading || pendingWrites > 0,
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
