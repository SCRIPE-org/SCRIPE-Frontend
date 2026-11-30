"use client";

import { useState, useEffect, useCallback } from "react";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { usePermission } from "@core/hooks/use-permission";
import { useAcademyServiceLocator } from "@modules/academy/di";
import {
  ACADEMY_PERMISSIONS,
  useAcademyScope,
  type AcademyOperationalMetricsSummary,
  type TrainingSession,
} from "@modules/academy/shared";
import type { AcademyOverviewState } from "../../domain/entities/AcademyOverview";
import type { IAcademyOverviewRepository } from "../../domain/interfaces/IAcademyOverviewRepository";

const INITIAL_STATE: AcademyOverviewState = {
  stage: "loading",
  isEnabled: false,
  tenantId: null,
  maxAthletes: 0,
  maxPrograms: 0,
  maxTrainingGroups: 0,
  activeProgramsCount: 0,
  activeOfferingsCount: 0,
  activeEnrollmentsCount: 0,
  pendingTrialsCount: 0,
  configuredFeatures: [],
  statusMessage: "",
  error: null,
};

function getTodayUtcRange() {
  const now = new Date();
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0)
  );
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { fromUtc: start.toISOString(), toUtc: end.toISOString() };
}

export function useAcademyOverviewViewModel(
  repositoryOverride?: IAcademyOverviewRepository
) {
  const locator = useAcademyServiceLocator();
  const repository = repositoryOverride ?? locator.overviewRepository;
  const analyticsRepository = repositoryOverride ? undefined : locator.analyticsRepository;
  const sessionsRepository = repositoryOverride ? undefined : locator.sessionsRepository;

  const [tenantId, userId] = useAcademyScope();
  const canView = usePermission(ACADEMY_PERMISSIONS.ACADEMY_OVERVIEW_VIEW);
  const canViewSessions = usePermission(ACADEMY_PERMISSIONS.ACADEMY_SESSIONS_VIEW);
  const toast = useEnhancedToast();

  const [state, setState] = useState<AcademyOverviewState>(INITIAL_STATE);
  const [metrics, setMetrics] = useState<AcademyOperationalMetricsSummary | null>(null);
  const [todaySessions, setTodaySessions] = useState<TrainingSession[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOverview = useCallback(async () => {
    try {
      const { fromUtc, toUtc } = getTodayUtcRange();
      const [overviewResult, metricsResult, sessionsResult] = await Promise.allSettled([
        repository.getOverview(),
        analyticsRepository
          ? analyticsRepository.getOperationalMetrics()
          : Promise.resolve(null),
        sessionsRepository && canViewSessions
          ? sessionsRepository.list({ page: 1, pageSize: 10, fromUtc, toUtc })
          : Promise.resolve(null),
      ]);

      if (overviewResult.status === "fulfilled") {
        setState(overviewResult.value);
      } else {
        const message =
          overviewResult.reason instanceof Error
            ? overviewResult.reason.message
            : "Failed to load Academy overview";
        setState({
          ...INITIAL_STATE,
          stage: "failed",
          error: message,
        });
      }

      if (metricsResult.status === "fulfilled") {
        setMetrics(metricsResult.value);
      }

      if (sessionsResult.status === "fulfilled" && sessionsResult.value) {
        setTodaySessions(sessionsResult.value.items);
      } else if (sessionsResult.status === "rejected") {
        setTodaySessions([]);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to load Academy overview";
      setState({
        ...INITIAL_STATE,
        stage: "failed",
        error: message,
      });
    }
  }, [repository, analyticsRepository, sessionsRepository, canViewSessions, tenantId, userId]);

  useEffect(() => {
    void fetchOverview();
  }, [fetchOverview]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchOverview();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load Academy overview"
      );
    } finally {
      setRefreshing(false);
    }
  }, [fetchOverview, toast]);

  return {
    canView,
    state,
    metrics,
    todaySessions,
    refreshing,
    refresh,
  };
}
