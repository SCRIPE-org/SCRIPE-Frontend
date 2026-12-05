"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import {
  ACADEMY_PERMISSIONS,
  useAcademyScope,
  type AcademyProgramSummary,
  type AcademySeasonSummary,
  type ExternalLocationSummary,
} from "@modules/academy/shared";
import { useAcademyServiceLocator } from "@modules/academy/di";
import type { IProgramOfferingsRepository } from "../../domain/interfaces/IProgramOfferingsRepository";
import type {
  ProgramOffering,
  CreateOfferingPayload,
  BranchSummary,
} from "../../domain/entities/ProgramOffering";

export interface ProgramOfferingsRelatedRepos {
  fetchPrograms: () => Promise<AcademyProgramSummary[]>;
  fetchSeasons: () => Promise<AcademySeasonSummary[]>;
  fetchLocations: () => Promise<ExternalLocationSummary[]>;
}

export interface ProgramOfferingsViewModelState {
  stage: "loading" | "ready" | "error";
  offerings: ProgramOffering[];
  programs: AcademyProgramSummary[];
  seasons: AcademySeasonSummary[];
  locations: ExternalLocationSummary[];
  branches: BranchSummary[];
  loadingSelectors: boolean;
  branchesError: string | null;
  isCreateOpen: boolean;
  submitting: boolean;
  errorMessage: string | null;
}

export function useProgramOfferingsViewModel(
  repositoryArg?: IProgramOfferingsRepository,
  relatedReposArg?: Partial<ProgramOfferingsRelatedRepos>,
  seasonFilter?: string | null,
  programFilter?: string | null,
) {
  const locator = useAcademyServiceLocator();
  const repository = repositoryArg ?? locator.offeringsRepository;
  const [tenantId, userId] = useAcademyScope();
  const { t } = useI18n();
  const toast = useEnhancedToast();
  const tRef = useRef(t);
  const toastRef = useRef(toast);
  useEffect(() => {
    tRef.current = t;
    toastRef.current = toast;
  }, [t, toast]);

  const canView = usePermission(ACADEMY_PERMISSIONS.ACADEMY_OFFERINGS_VIEW);
  const canCreate = usePermission(ACADEMY_PERMISSIONS.ACADEMY_OFFERINGS_CREATE);

  const [state, setState] = useState<ProgramOfferingsViewModelState>({
    stage: "loading",
    offerings: [],
    programs: [],
    seasons: [],
    locations: [],
    branches: [],
    loadingSelectors: false,
    branchesError: null,
    isCreateOpen: false,
    submitting: false,
    errorMessage: null,
  });

  const [searchValue, setSearchValue] = useState("");
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  const fetchPrograms = useCallback(
    () =>
      relatedReposArg?.fetchPrograms
        ? relatedReposArg.fetchPrograms()
        : locator.programsRepository.fetchPrograms(),
    [locator.programsRepository, relatedReposArg],
  );

  const fetchSeasons = useCallback(
    () =>
      relatedReposArg?.fetchSeasons
        ? relatedReposArg.fetchSeasons()
        : locator.seasonsRepository.fetchSeasons(),
    [locator.seasonsRepository, relatedReposArg],
  );

  const fetchLocations = useCallback(
    () =>
      relatedReposArg?.fetchLocations
        ? relatedReposArg.fetchLocations()
        : locator.locationsRepository.fetchLocations(),
    [locator.locationsRepository, relatedReposArg],
  );

  const loadData = useCallback(async () => {
    if (!canView) {
      setState((prev) => ({ ...prev, stage: "ready", offerings: [] }));
      return;
    }

    setState((prev) => ({
      ...prev,
      stage: "loading",
      loadingSelectors: true,
      errorMessage: null,
      branchesError: null,
    }));

    try {
      const [offerings, programsResult, seasonsResult, locationsResult, branchesResult] =
        await Promise.all([
          repository.fetchOfferings(),
          fetchPrograms().catch(() => [] as AcademyProgramSummary[]),
          fetchSeasons().catch(() => [] as AcademySeasonSummary[]),
          fetchLocations().catch(() => [] as ExternalLocationSummary[]),
          (repository.fetchBranches ? repository.fetchBranches() : Promise.resolve([]))
            .then((branches) => ({ ok: true as const, branches }))
            .catch((err: unknown) => ({
              ok: false as const,
              error:
                err instanceof Error
                  ? err.message
                  : tRef.current("academyOfferings.branchesLoadFailed"),
            })),
        ]);

      const branchesError = branchesResult.ok
        ? branchesResult.branches.length === 0
          ? tRef.current("academyOfferings.branchesUnavailable")
          : null
        : branchesResult.error;

      setState((prev) => ({
        ...prev,
        stage: "ready",
        loadingSelectors: false,
        offerings,
        programs: programsResult,
        seasons: seasonsResult,
        locations: locationsResult,
        branches: branchesResult.ok ? branchesResult.branches : [],
        branchesError,
      }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tRef.current("academyOfferings.loadFailed");
      setState((prev) => ({
        ...prev,
        stage: "error",
        loadingSelectors: false,
        errorMessage: msg,
      }));
      toastRef.current.error({
        title: tRef.current("academyOfferings.errorTitle"),
        description: msg,
      });
    }
  }, [canView, fetchLocations, fetchPrograms, fetchSeasons, repository]);

  useEffect(() => {
    void loadData();
  }, [loadData, tenantId, userId]);

  const openCreateDialog = useCallback(() => {
    if (!canCreate) return;
    setState((prev) => ({ ...prev, isCreateOpen: true, errorMessage: null }));
  }, [canCreate]);

  const closeCreateDialog = useCallback(() => {
    setState((prev) => ({ ...prev, isCreateOpen: false, errorMessage: null }));
  }, []);

  const createOffering = useCallback(
    async (payload: CreateOfferingPayload): Promise<boolean> => {
      if (!canCreate) return false;
      setState((prev) => ({ ...prev, submitting: true, errorMessage: null }));
      try {
        const newOffering = await repository.createOffering(payload);
        setState((prev) => ({
          ...prev,
          submitting: false,
          isCreateOpen: false,
          offerings: [newOffering, ...prev.offerings],
        }));
        toast.success({
          title: t("academyOfferings.createSuccessTitle"),
          description: t("academyOfferings.createSuccessDesc"),
        });
        return true;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : t("academyOfferings.createFailed");
        setState((prev) => ({ ...prev, submitting: false, errorMessage: msg }));
        toast.error({
          title: t("academyOfferings.createFailed"),
          description: msg,
        });
        return false;
      }
    },
    [canCreate, repository, t, toast],
  );

  const filteredOfferings = useMemo(() => {
    const query = searchValue.trim().toLowerCase();
    return state.offerings.filter((offering) => {
      if (seasonFilter && offering.seasonId !== seasonFilter) return false;
      if (programFilter && offering.programId !== programFilter) return false;
      if (!query) return true;
      return [offering.nameEn, offering.nameAr, offering.status, offering.branchId].some((val) =>
        val?.toLowerCase().includes(query),
      );
    });
  }, [programFilter, searchValue, seasonFilter, state.offerings]);

  const pagination = useMemo(
    () => ({
      page: 1,
      currentPage: 1,
      pageSize: Math.max(10, filteredOfferings.length || 10),
      itemsCount: filteredOfferings.length,
      pagesCount: 1,
      totalCount: filteredOfferings.length,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
      onPageChange: () => {},
      onPageSizeChange: () => {},
      pageSizeOptions: [10, 25, 50],
    }),
    [filteredOfferings.length],
  );

  return {
    tenantId,
    canView,
    canCreate,
    state,
    openCreateDialog,
    closeCreateDialog,
    createOffering,
    reload: loadData,
    items: filteredOfferings,
    loading: state.stage === "loading",
    error: state.errorMessage,
    refresh: loadData,
    refreshItems: loadData,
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
