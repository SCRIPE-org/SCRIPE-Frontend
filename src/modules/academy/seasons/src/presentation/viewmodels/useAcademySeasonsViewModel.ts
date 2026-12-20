"use client";

import { useLayoutEffect, useState, useEffect, useCallback, useMemo, useRef } from "react";
import { fetchSeasonData } from "./fetchSeasonData";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import { parseApiValidationError } from "@core/common/api-validation-error";
import {
  ACADEMY_PERMISSIONS,
  useAcademyScope,
  type AcademyProgramSummary,
  type ProgramOfferingSummary,
  type AcademyEnrollmentSummary,
  type TrainingGroupSummary,
} from "@modules/academy/shared";
import { useAcademyServiceLocator } from "@modules/academy/di";
import type { IAcademySeasonsRepository } from "../../domain/interfaces/IAcademySeasonsRepository";
import type {
  AcademySeason,
  CreateSeasonPayload,
  UpdateSeasonPayload,
} from "../../domain/entities/AcademySeason";

export interface SeasonSessionSummary {
  id: string;
  offeringId?: string | null;
  groupId?: string | null;
  locationNameEn?: string | null;
  locationNameAr?: string | null;
  externalLocationId?: string | null;
  venueReservationId?: string | null;
}

export interface SeasonGroupSummary extends TrainingGroupSummary {
  maxCapacity?: number;
  coaches?: unknown[];
  headCoachId?: string | null;
  coachId?: string | null;
}

export interface AcademySeasonsRelatedRepos {
  fetchPrograms: () => Promise<AcademyProgramSummary[]>;
  fetchOfferings: () => Promise<ProgramOfferingSummary[]>;
  fetchGroups: () => Promise<SeasonGroupSummary[]>;
  fetchEnrollments: () => Promise<AcademyEnrollmentSummary[]>;
  fetchAllSessions: () => Promise<SeasonSessionSummary[]>;
}

export interface AcademySeasonsViewModelState {
  stage: "loading" | "ready" | "error";
  seasons: AcademySeason[];
  selectedSeasonId: string | null;
  isCreateOpen: boolean;
  submitting: boolean;
  errorMessage: string | null;
  programs: AcademyProgramSummary[];
  offerings: ProgramOfferingSummary[];
  groups: SeasonGroupSummary[];
  enrollments: AcademyEnrollmentSummary[];
  sessions: SeasonSessionSummary[];
  metricsLoading: boolean;
  metricsLoaded: boolean;
  metricsError: string | null;
}

export function deriveSeasonCode(season: AcademySeason): string {
  if (season.code) return season.code;
  const parsedStart = new Date(season.startDate);
  const year = Number.isFinite(parsedStart.valueOf()) ? parsedStart.getUTCFullYear() : "UNKN";
  const cleaned =
    season.nameEn
      .replace(/[^A-Za-z0-9]/g, "")
      .substring(0, 4)
      .toUpperCase() || "MAIN";
  return `ACAD-${year}-${cleaned}`;
}

async function fetchSeasonList(repository: IAcademySeasonsRepository) {
  return repository.fetchSeasons();
}

function initialState(
  canView: boolean,
  withMetrics: boolean,
  initialSeasonId?: string | null,
): AcademySeasonsViewModelState {
  return {
    stage: canView ? "loading" : "ready",
    seasons: [],
    selectedSeasonId: initialSeasonId || null,
    isCreateOpen: false,
    submitting: false,
    errorMessage: null,
    programs: [],
    offerings: [],
    groups: [],
    enrollments: [],
    sessions: [],
    metricsLoading: canView && withMetrics,
    metricsLoaded: false,
    metricsError: null,
  };
}

export function useAcademySeasonsViewModel(
  repositoryArg?: IAcademySeasonsRepository,
  initialSeasonId?: string | null,
  relatedReposArg?: Partial<AcademySeasonsRelatedRepos>,
) {
  const locator = useAcademyServiceLocator();
  const repository = repositoryArg ?? locator.seasonsRepository;
  const [tenantId, userId] = useAcademyScope();
  const { t } = useI18n();
  const toast = useEnhancedToast();
  const tRef = useRef(t);
  const toastRef = useRef(toast);
  useEffect(() => {
    tRef.current = t;
    toastRef.current = toast;
  }, [t, toast]);

  const canView = usePermission(ACADEMY_PERMISSIONS.ACADEMY_PROGRAMS_VIEW);
  const canCreate = usePermission(ACADEMY_PERMISSIONS.ACADEMY_PROGRAMS_CREATE);
  const canUpdate = usePermission(ACADEMY_PERMISSIONS.ACADEMY_PROGRAMS_UPDATE);

  const scope = useMemo(
    () => ({ tenantId, userId, canView, canCreate, canUpdate }),
    [tenantId, userId, canView, canCreate, canUpdate],
  );
  const active = useRef<typeof scope | null>(null);
  const lists = useRef(0);
  const metrics = useRef(0);
  useLayoutEffect(() => {
    active.current = scope;
    return () => {
      active.current = null;
    };
  }, [scope]);
  const withMetrics = Boolean(!repositoryArg || relatedReposArg);
  const [state, setState] = useState(() => initialState(canView, withMetrics, initialSeasonId));
  const [searchValue, setSearchValue] = useState("");
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [previous, setPrevious] = useState(scope);
  if (previous !== scope) {
    setPrevious(scope);
    setState(initialState(canView, withMetrics, initialSeasonId));
    setSearchValue("");
    setSelectedItems([]);
  }
  const loadData = useCallback(async () => {
    if (active.current !== scope) return;
    const request = ++lists.current;
    const current = () => active.current === scope && request === lists.current;
    if (!canView) return;
    return fetchSeasonList(repository)
      .then((seasons) => {
        if (!current()) return;
        setState((prev) => {
          let activeId = prev.selectedSeasonId;
          if (!activeId && seasons.length > 0) {
            const activeSeason = seasons.find((s) => s.status === "Active") || seasons[0];
            activeId = activeSeason.id;
          } else if (activeId && !seasons.some((s) => s.id === activeId) && seasons.length > 0) {
            activeId = seasons[0].id;
          }
          return {
            ...prev,
            stage: "ready",
            seasons,
            selectedSeasonId: activeId,
          };
        });
      })
      .catch((err: unknown) => {
        if (!current()) return;
        const msg = err instanceof Error ? err.message : tRef.current("academySeasons.loadFailed");
        setState((prev) => ({ ...prev, stage: "error", errorMessage: msg }));
        toastRef.current.error({
          title: tRef.current("academySeasons.loadFailed"),
          description: msg,
        });
      });
  }, [canView, repository, scope]);

  const loadRelatedData = useCallback(async () => {
    if (!canView || active.current !== scope) return;
    const request = ++metrics.current;
    const current = () => active.current === scope && request === metrics.current;
    // Skip cross-repo network lookups when unit tests pass an isolated mock repository
    if (repositoryArg && !relatedReposArg) return;

    return fetchSeasonData(locator, relatedReposArg, current)
      .then((data) => {
        if (!current()) return;

        setState((prev) => ({
          ...prev,
          ...data,
          metricsLoading: false,
          metricsLoaded: true,
        }));
      })
      .catch((error: unknown) => {
        if (!current()) return;
        const msg =
          error instanceof Error
            ? error.message
            : tRef.current("academySeasons.metricsUnavailableDesc");
        setState((prev) => ({
          ...prev,
          metricsLoading: false,
          metricsError: msg,
        }));
        toastRef.current.error({
          title: tRef.current("academySeasons.metricsUnavailableTitle"),
          description: msg,
        });
      });
  }, [canView, scope, locator, relatedReposArg, repositoryArg]);

  useEffect(() => {
    void loadData();
    void loadRelatedData();
  }, [loadData, loadRelatedData, tenantId, userId]);

  const selectSeason = useCallback((id: string | null) => {
    setState((prev) => (prev.selectedSeasonId === id ? prev : { ...prev, selectedSeasonId: id }));
  }, []);

  const openCreateDialog = useCallback(() => {
    if (!canView || !canCreate || active.current !== scope) return;
    setState((prev) => ({ ...prev, isCreateOpen: true, errorMessage: null }));
  }, [canView, canCreate, scope]);

  const closeCreateDialog = useCallback(() => {
    setState((prev) => ({ ...prev, isCreateOpen: false, errorMessage: null }));
  }, []);

  const createSeason = useCallback(
    async (payload: CreateSeasonPayload): Promise<boolean> => {
      if (!canView || !canCreate || active.current !== scope) return false;
      setState((prev) => ({ ...prev, submitting: true, errorMessage: null }));
      try {
        const newSeason = await repository.createSeason(payload);
        if (active.current !== scope) return false;
        setState((prev) => ({
          ...prev,
          submitting: false,
          isCreateOpen: false,
          seasons: [newSeason, ...prev.seasons],
          selectedSeasonId: newSeason.id,
        }));
        toast.success({
          title: t("academySeasons.createSuccessTitle"),
          description: t("academySeasons.createSuccessDesc"),
        });
        return true;
      } catch (err: unknown) {
        if (active.current !== scope) return false;
        const msg =
          parseApiValidationError(err, ["nameEn", "nameAr", "startDate", "endDate"])
            .summaryMessage || t("academySeasons.createFailed");
        setState((prev) => ({ ...prev, submitting: false, errorMessage: msg }));
        toast.error({
          title: t("academySeasons.createFailed"),
          description: msg,
        });
        return false;
      }
    },
    [canCreate, repository, t, toast, canView, scope],
  );

  const updateSeason = useCallback(
    async (id: string, payload: UpdateSeasonPayload): Promise<boolean> => {
      if (!canView || !canUpdate || active.current !== scope) return false;
      setState((prev) => ({ ...prev, submitting: true, errorMessage: null }));
      try {
        const updated = await repository.updateSeason(id, payload);
        if (active.current !== scope) return false;
        setState((prev) => ({
          ...prev,
          submitting: false,
          seasons: prev.seasons.map((s) => (s.id === id ? updated : s)),
        }));
        toast.success({
          title: t("academySeasons.updateSuccessTitle"),
          description: t("academySeasons.updateSuccessDesc"),
        });
        return true;
      } catch (err: unknown) {
        if (active.current !== scope) return false;
        const msg =
          parseApiValidationError(err, ["nameEn", "nameAr", "startDate", "endDate", "status"])
            .summaryMessage || t("academySeasons.updateFailed");
        setState((prev) => ({ ...prev, submitting: false, errorMessage: msg }));
        toast.error({
          title: t("academySeasons.updateFailed"),
          description: msg,
        });
        return false;
      }
    },
    [canUpdate, repository, t, toast, canView, scope],
  );

  const filteredSeasons = useMemo(() => {
    const query = searchValue.toLowerCase().trim();
    if (!query) return state.seasons;
    return state.seasons.filter((s) => {
      const code = deriveSeasonCode(s).toLowerCase();
      return (
        s.nameEn.toLowerCase().includes(query) ||
        Boolean(s.nameAr && s.nameAr.toLowerCase().includes(query)) ||
        code.includes(query)
      );
    });
  }, [searchValue, state.seasons]);

  const pagination = useMemo(
    () => ({
      page: 1,
      currentPage: 1,
      pageSize: Math.max(10, filteredSeasons.length || 10),
      itemsCount: filteredSeasons.length,
      pagesCount: 1,
      totalCount: filteredSeasons.length,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
      onPageChange: () => {},
      onPageSizeChange: () => {},
      pageSizeOptions: [10, 25, 50],
    }),
    [filteredSeasons.length],
  );

  const reload = useCallback(async () => {
    if (!canView || active.current !== scope) return;
    setState((prev) => ({ ...prev, stage: "loading", errorMessage: null }));
    await loadData();
  }, [canView, scope, loadData]);
  const reloadRelated = useCallback(async () => {
    if (!withMetrics || !canView || active.current !== scope) return;
    setState((prev) => ({
      ...prev,
      metricsLoading: true,
      metricsLoaded: false,
      metricsError: null,
    }));
    await loadRelatedData();
  }, [canView, scope, withMetrics, loadRelatedData]);
  const refreshAll = useCallback(async () => {
    await Promise.all([reload(), reloadRelated()]);
  }, [reload, reloadRelated]);

  return {
    tenantId,
    canView,
    canCreate,
    canUpdate,
    state,
    selectSeason,
    openCreateDialog,
    closeCreateDialog,
    createSeason,
    updateSeason,
    reload,
    reloadRelated,
    items: filteredSeasons,
    loading: state.stage === "loading",
    error: state.errorMessage,
    refresh: refreshAll,
    refreshItems: refreshAll,
    searchValue,
    handleSearchChange: setSearchValue,
    selectedItems,
    setSelectedItems,
    pagination,
    isCreateModalOpen: state.isCreateOpen,
    setIsCreateModalOpen: (open: boolean) => (open ? openCreateDialog() : closeCreateDialog()),
    isEditModalOpen: false,
    setIsEditModalOpen: () => {},
    viewModalOpen: false,
    setViewModalOpen: () => {},
    editingItem: null,
    viewItem: null,
    openEditModal: () => {},
    closeEditModal: () => {},
    openViewModal: () => {},
    closeViewModal: () => {},
  };
}
