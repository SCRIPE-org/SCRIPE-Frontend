"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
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

export function useAcademyProgramsViewModel(
  repositoryArg?: IAcademyProgramsRepository,
  fetchOfferingsOverride?: () => Promise<ProgramOfferingSummary[]>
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

  const [state, setState] = useState<AcademyProgramsViewModelState>({
    stage: "loading",
    programs: [],
    sports: [],
    offerings: [],
    loadingOfferings: false,
    sportsError: null,
    selectedSportId: undefined,
    isCreateOpen: false,
    submitting: false,
    publishingId: null,
    errorMessage: null,
  });

  const [searchValue, setSearchValue] = useState("");
  const [selectedSportTab, setSelectedSportTab] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<string | undefined>(undefined);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc" | undefined>(undefined);

  const loadOfferings = useCallback(async () => {
    if (!canView) return;
    if (repositoryArg && !fetchOfferingsOverride) return;

    setState((prev) => ({ ...prev, loadingOfferings: true }));
    try {
      const offerings = fetchOfferingsOverride
        ? await fetchOfferingsOverride()
        : await locator.offeringsRepository.fetchOfferings();
      setState((prev) => ({
        ...prev,
        offerings: offerings ?? [],
        loadingOfferings: false,
      }));
    } catch {
      setState((prev) => ({
        ...prev,
        offerings: [],
        loadingOfferings: false,
      }));
    }
  }, [canView, fetchOfferingsOverride, locator.offeringsRepository, repositoryArg]);

  const loadData = useCallback(
    async (
      sportId?: string,
      targetSortBy = sortBy,
      targetSortDirection = sortDirection
    ) => {
      if (!canView) {
        setState((prev) => ({ ...prev, stage: "ready", programs: [], sports: [] }));
        return;
      }

      setState((prev) => ({ ...prev, stage: "loading", errorMessage: null }));
      try {
        const [programsResult, sportsResult] = await Promise.allSettled([
          targetSortBy
            ? repository.fetchPrograms(sportId, undefined, targetSortBy, targetSortDirection)
            : repository.fetchPrograms(sportId),
          repository.fetchSports(),
        ]);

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
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : tRef.current("academyPrograms.loadFailed");
        setState((prev) => ({ ...prev, stage: "error", errorMessage: msg }));
        toastRef.current.error({
          title: tRef.current("academyPrograms.loadFailed"),
          description: msg,
        });
      }
    },
    [canView, repository, sortBy, sortDirection]
  );

  const handleSortChange = useCallback((column: string, direction: "asc" | "desc") => {
    setSortBy(column);
    setSortDirection(direction);
  }, []);

  useEffect(() => {
    void loadData();
    void loadOfferings();
  }, [loadData, loadOfferings, tenantId, userId]);

  const setFilterSport = useCallback(
    (sportId?: string) => {
      void loadData(sportId);
    },
    [loadData]
  );

  const openCreateDialog = useCallback(() => {
    if (!canCreate) return;
    setState((prev) => ({ ...prev, isCreateOpen: true, errorMessage: null }));
  }, [canCreate]);

  const closeCreateDialog = useCallback(() => {
    setState((prev) => ({ ...prev, isCreateOpen: false, errorMessage: null }));
  }, []);

  const createProgram = useCallback(
    async (payload: CreateProgramPayload): Promise<boolean> => {
      if (!canCreate) return false;
      setState((prev) => ({ ...prev, submitting: true, errorMessage: null }));
      try {
        const newProgram = await repository.createProgram(payload);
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
        const msg =
          err instanceof Error ? err.message : t("academyPrograms.createFailed");
        setState((prev) => ({ ...prev, submitting: false, errorMessage: msg }));
        toast.error({
          title: t("academyPrograms.createFailed"),
          description: msg,
        });
        return false;
      }
    },
    [canCreate, repository, t, toast]
  );

  const publishProgram = useCallback(
    async (id: string): Promise<boolean> => {
      if (!canPublish) return false;
      setState((prev) => ({
        ...prev,
        submitting: true,
        publishingId: id,
        errorMessage: null,
      }));
      try {
        const updated = await repository.publishProgram(id);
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
        const msg =
          err instanceof Error ? err.message : t("academyPrograms.publishFailed");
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
    [canPublish, repository, t, toast]
  );

  const requestPublishProgram = useCallback(
    (program: AcademyProgram) => {
      if (!canPublish) return;
      publishConfirmation.requestConfirmation(
        async () => {
          await publishProgram(program.id);
        },
        {
          title: t("academyPrograms.publishConfirmTitle"),
          description: t("academyPrograms.publishConfirm"),
          confirmButtonText: t("academyPrograms.publish"),
          variant: "default",
        }
      );
    },
    [canPublish, publishConfirmation, publishProgram, t]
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
        const matches = [
          p.nameEn,
          p.nameAr,
          p.code,
          p.descriptionEn,
          p.descriptionAr,
        ].some((val) => val?.toLowerCase().includes(query));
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
    [filteredPrograms.length]
  );

  const reload = useCallback(async () => {
    await Promise.all([loadData(state.selectedSportId), loadOfferings()]);
  }, [loadData, loadOfferings, state.selectedSportId]);

  return {
    tenantId,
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
    setIsCreateModalOpen: (open: boolean) =>
      open ? openCreateDialog() : closeCreateDialog(),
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
