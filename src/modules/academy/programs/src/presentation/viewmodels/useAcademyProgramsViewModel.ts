"use client";

import { useState, useLayoutEffect, useEffect, useCallback, useMemo, useRef } from "react";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useConfirmedAction } from "@core/hooks/use-confirmed-action";
import { useI18n } from "@core/providers/i18n-provider";
import {
  ACADEMY_PERMISSIONS,
  useAcademyScope,
  type ProgramOfferingSummary,
} from "@modules/academy/shared";
import { useAcademyServiceLocator } from "@modules/academy/di";
import type { IAcademyProgramsRepository } from "../../domain/interfaces/IAcademyProgramsRepository";
import type {
  AcademyProgram,
  CreateProgramPayload,
  SportTaxonomyItem,
} from "../../domain/entities/AcademyProgram";

export interface AcademyProgramsViewModelState {
  stage: "loading" | "ready" | "error";
  programs: AcademyProgram[];
  sports: SportTaxonomyItem[];
  offerings: ProgramOfferingSummary[];
  loadingOfferings: boolean;
  sportsError: string | null;
  selectedSportId?: string;
  isCreateOpen: boolean;
  submitting: boolean;
  publishingId: string | null;
  errorMessage: string | null;
}

function initialProgramState(
  canView: boolean,
  loadingOfferings: boolean,
): AcademyProgramsViewModelState {
  return {
    stage: canView ? "loading" : "ready",
    programs: [],
    sports: [],
    offerings: [],
    loadingOfferings,
    sportsError: null,
    selectedSportId: undefined,
    isCreateOpen: false,
    submitting: false,
    publishingId: null,
    errorMessage: null,
  };
}

export function useAcademyProgramsViewModel(
  repositoryArg?: IAcademyProgramsRepository,
  fetchOfferingsOverride?: () => Promise<ProgramOfferingSummary[]>,
) {
  const locator = useAcademyServiceLocator();
  const repository = repositoryArg ?? locator.programsRepository;
  const [tenantId, userId] = useAcademyScope();
  const { t } = useI18n();
  const toast = useEnhancedToast();
  const tRef = useRef(t);
  const toastRef = useRef(toast);
  useEffect(() => {
    tRef.current = t;
    toastRef.current = toast;
  }, [t, toast]);
  const publishConfirmation = useConfirmedAction();

  const canView = usePermission(ACADEMY_PERMISSIONS.ACADEMY_PROGRAMS_VIEW);
  const canCreate = usePermission(ACADEMY_PERMISSIONS.ACADEMY_PROGRAMS_CREATE);
  const canPublish = usePermission(ACADEMY_PERMISSIONS.ACADEMY_PROGRAMS_UPDATE);

  const canViewOfferings = usePermission(ACADEMY_PERMISSIONS.ACADEMY_OFFERINGS_VIEW);
  const hasOfferingCreate = usePermission(ACADEMY_PERMISSIONS.ACADEMY_OFFERINGS_CREATE);
  const canCreateOffering = canView && canViewOfferings && hasOfferingCreate;
  const loadRelated =
    canView && canViewOfferings && (!repositoryArg || Boolean(fetchOfferingsOverride));
  const [state, setState] = useState(() => initialProgramState(canView, loadRelated));
  const [searchValue, setSearchValue] = useState("");
  const [selectedSportTab, setSelectedSportTab] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<string | undefined>(undefined);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc" | undefined>(undefined);

  // Each access change retires old callbacks, including a saved confirmation.
  const scope = useMemo(
    () => ({ tenantId, userId, canView, canCreate, canPublish, canViewOfferings }),
    [tenantId, userId, canView, canCreate, canPublish, canViewOfferings],
  );
  const active = useRef<typeof scope | null>(null);
  const programsRequest = useRef(0);
  const offeringsRequest = useRef(0);
  const [stateScope, setStateScope] = useState(scope);
  if (scope !== stateScope) {
    setStateScope(scope);
    setState(initialProgramState(canView, loadRelated));
    setSearchValue("");
    setSelectedSportTab("all");
    setStatusFilter("all");
    setSelectedItems([]);
    setSortBy(undefined);
    setSortDirection(undefined);
  }
  const cancelPublish = publishConfirmation.cancel;
  useLayoutEffect(() => {
    active.current = scope;
    cancelPublish();
    return () => {
      active.current = null;
    };
  }, [scope, cancelPublish]);

  const loadOfferings = useCallback(async () => {
    if (!loadRelated || active.current !== scope) return;

    const request = ++offeringsRequest.current;

    const fetch = async () =>
      fetchOfferingsOverride
        ? fetchOfferingsOverride()
        : locator.offeringsRepository.fetchOfferings();
    const offerings = await fetch().catch(() => []);
    if (active.current !== scope || request !== offeringsRequest.current) return;
    setState((prev) => ({ ...prev, offerings: offerings ?? [], loadingOfferings: false }));
  }, [scope, loadRelated, fetchOfferingsOverride, locator.offeringsRepository]);

  const loadData = useCallback(
    async (sportId?: string, targetSortBy = sortBy, targetSortDirection = sortDirection) => {
      if (active.current !== scope) return;
      const request = ++programsRequest.current;
      if (!canView) return;
      const fetchPrograms = async () =>
        targetSortBy
          ? repository.fetchPrograms(sportId, undefined, targetSortBy, targetSortDirection)
          : repository.fetchPrograms(sportId);
      const fetchSports = async () => repository.fetchSports();
      const [programsResult, sportsResult] = await Promise.allSettled([
        fetchPrograms(),
        fetchSports(),
      ]);
      if (active.current !== scope || request !== programsRequest.current) return;
      let programs: AcademyProgram[] = [];
      let sports: SportTaxonomyItem[] = [];
      let error: string | null = null;

      if (programsResult.status === "fulfilled") {
        programs = programsResult.value;
      } else {
        error =
          programsResult.reason instanceof Error
            ? programsResult.reason.message
            : tRef.current("academyPrograms.loadFailed");
      }

      let sportsError: string | null = null;
      if (sportsResult.status === "fulfilled") {
        sports = sportsResult.value;
      } else {
        sportsError =
          sportsResult.reason instanceof Error
            ? sportsResult.reason.message
            : tRef.current("academyPrograms.sportsLoadFailed");
      }

      setState((prev) => ({
        ...prev,
        stage: error ? "error" : "ready",
        programs,
        sports,
        sportsError,
        selectedSportId: sportId,
        errorMessage: error,
      }));

      if (error) {
        toastRef.current.error({
          title: tRef.current("academyPrograms.loadFailed"),
          description: error,
        });
      }
    },
    [scope, canView, repository, sortBy, sortDirection],
  );

  const handleSortChange = useCallback(
    (column: string, direction: "asc" | "desc") => {
      if (
        !canView ||
        scope !== active.current ||
        (column === sortBy && direction === sortDirection)
      )
        return;
      setState((prev) => ({
        ...prev,
        stage: "loading",
        loadingOfferings: loadRelated,
        errorMessage: null,
      }));
      setSortBy(column);
      setSortDirection(direction);
    },
    [scope, canView, sortBy, sortDirection, loadRelated],
  );

  useEffect(() => {
    void loadData();
    void loadOfferings();
  }, [loadData, loadOfferings, tenantId, userId]);

  const setFilterSport = useCallback(
    (sportId?: string) => {
      if (!canView || scope !== active.current) return;
      setState((prev) => ({ ...prev, stage: "loading", errorMessage: null }));
      void loadData(sportId);
    },
    [loadData, scope, canView],
  );

  const openCreateDialog = useCallback(() => {
    if (!canView || !canCreate || active.current !== scope) return;
    setState((prev) => ({ ...prev, isCreateOpen: true, errorMessage: null }));
  }, [scope, canView, canCreate]);

  const closeCreateDialog = useCallback(() => {
    setState((prev) => ({ ...prev, isCreateOpen: false, errorMessage: null }));
  }, []);

  const createProgram = useCallback(
    async (payload: CreateProgramPayload): Promise<boolean> => {
      if (!canView || !canCreate || active.current !== scope) return false;
      setState((prev) => ({ ...prev, submitting: true, errorMessage: null }));
      try {
        const newProgram = await repository.createProgram(payload);
        if (active.current !== scope) return false;
        setState((prev) => ({
          ...prev,
          submitting: false,
          isCreateOpen: false,
          programs: [newProgram, ...prev.programs],
        }));
        toast.success({
          title: t("academyPrograms.createSuccessTitle"),
          description: t("academyPrograms.createSuccessDesc"),
        });
        return true;
      } catch (err: unknown) {
        if (active.current !== scope) return false;
        const msg = err instanceof Error ? err.message : t("academyPrograms.createFailed");
        setState((prev) => ({ ...prev, submitting: false, errorMessage: msg }));
        toast.error({
          title: t("academyPrograms.createFailed"),
          description: msg,
        });
        return false;
      }
    },
    [scope, canView, canCreate, repository, t, toast],
  );

  const publishProgram = useCallback(
    async (id: string): Promise<boolean> => {
      if (!canView || !canPublish || active.current !== scope) return false;
      setState((prev) => ({
        ...prev,
        submitting: true,
        publishingId: id,
        errorMessage: null,
      }));
      try {
        const updated = await repository.publishProgram(id);
        if (active.current !== scope) return false;
        setState((prev) => ({
          ...prev,
          submitting: false,
          publishingId: null,
          programs: prev.programs.map((p) => (p.id === id ? updated : p)),
        }));
        toast.success({
          title: t("academyPrograms.publishSuccessTitle"),
          description: t("academyPrograms.publishSuccessDesc"),
        });
        return true;
      } catch (err: unknown) {
        if (active.current !== scope) return false;
        const msg = err instanceof Error ? err.message : t("academyPrograms.publishFailed");
        setState((prev) => ({
          ...prev,
          submitting: false,
          publishingId: null,
          errorMessage: msg,
        }));
        toast.error({
          title: t("academyPrograms.publishFailed"),
          description: msg,
        });
        return false;
      }
    },
    [scope, canView, canPublish, repository, t, toast],
  );

  const requestPublishProgram = useCallback(
    (program: AcademyProgram) => {
      if (!canView || !canPublish || active.current !== scope) return;
      publishConfirmation.requestConfirmation(
        async () => {
          await publishProgram(program.id);
        },
        {
          title: t("academyPrograms.publishConfirmTitle"),
          description: t("academyPrograms.publishConfirm"),
          confirmButtonText: t("academyPrograms.publish"),
          variant: "default",
        },
      );
    },
    [scope, canView, canPublish, publishConfirmation, publishProgram, t],
  );

  const filteredPrograms = useMemo(() => {
    const query = searchValue.trim().toLowerCase();
    return state.programs.filter((p) => {
      if (selectedSportTab !== "all" && p.sportId !== selectedSportTab) {
        return false;
      }
      if (statusFilter !== "all" && p.status !== statusFilter) {
        return false;
      }
      if (query) {
        const matches = [p.nameEn, p.nameAr, p.code, p.descriptionEn, p.descriptionAr].some((val) =>
          val?.toLowerCase().includes(query),
        );
        if (!matches) return false;
      }
      return true;
    });
  }, [searchValue, selectedSportTab, state.programs, statusFilter]);

  const pagination = useMemo(
    () => ({
      page: 1,
      currentPage: 1,
      pageSize: Math.max(10, filteredPrograms.length || 10),
      itemsCount: filteredPrograms.length,
      pagesCount: 1,
      totalCount: filteredPrograms.length,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
      onPageChange: () => {},
      onPageSizeChange: () => {},
      pageSizeOptions: [10, 25, 50],
    }),
    [filteredPrograms.length],
  );

  const reload = useCallback(async () => {
    if (!canView || scope !== active.current) return;
    setState((prev) => ({
      ...prev,
      stage: "loading",
      loadingOfferings: loadRelated,
      errorMessage: null,
    }));
    await Promise.all([loadData(state.selectedSportId), loadOfferings()]);
  }, [loadData, loadOfferings, state.selectedSportId, scope, canView, loadRelated]);

  return {
    tenantId,
    canViewOfferings,
    canCreateOffering,
    canView,
    canCreate,
    canPublish,
    state,
    setFilterSport,
    openCreateDialog,
    closeCreateDialog,
    createProgram,
    publishProgram,
    requestPublishProgram,
    publishConfirmation,
    selectedSportTab,
    setSelectedSportTab,
    statusFilter,
    setStatusFilter,
    reload,
    items: filteredPrograms,
    loading: state.stage === "loading",
    error: state.errorMessage,
    refresh: reload,
    refreshItems: reload,
    searchValue,
    handleSearchChange: setSearchValue,
    sortBy,
    sortDirection,
    handleSortChange,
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
