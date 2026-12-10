"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import { parseApiValidationError } from "@core/common/api-validation-error";
import { ACADEMY_PERMISSIONS, useAcademyScope } from "@modules/academy/shared";
import { useAcademyServiceLocator } from "@modules/academy/di";
import type { IExternalLocationsRepository } from "../../domain/interfaces/IExternalLocationsRepository";
import type {
  ExternalLocation,
  CreateLocationPayload,
} from "../../domain/entities/ExternalLocation";

export interface BranchOptionSummary {
  id: string;
  nameEn: string;
  nameAr: string;
}

export interface ExternalLocationsViewModelState {
  stage: "loading" | "ready" | "error";
  locations: ExternalLocation[];
  branches: BranchOptionSummary[];
  isCreateOpen: boolean;
  submitting: boolean;
  errorMessage: string | null;
}

function academyLocationCreateError(error: unknown, t: (key: string) => string): string {
  const raw = parseApiValidationError(error, ["nameEn", "nameAr", "branchId"]).summaryMessage || "";
  if (raw.includes("branches.scope-override")) {
    return t("academyLocations.tenantWidePermissionRequired");
  }
  if (raw.toLowerCase().includes("branch") && raw.toLowerCase().includes("not authorized")) {
    return t("academyLocations.branchNotAuthorized");
  }
  return raw || t("academyLocations.createFailed");
}

export function useExternalLocationsViewModel(
  repositoryArg?: IExternalLocationsRepository,
  fetchBranchesOverride?: () => Promise<BranchOptionSummary[]>,
) {
  const locator = useAcademyServiceLocator();
  const repository = repositoryArg ?? locator.locationsRepository;
  const [tenantId, userId] = useAcademyScope();
  const { t } = useI18n();
  const toast = useEnhancedToast();
  const tRef = useRef(t);
  const toastRef = useRef(toast);
  useEffect(() => {
    tRef.current = t;
    toastRef.current = toast;
  }, [t, toast]);

  const canView = usePermission(ACADEMY_PERMISSIONS.ACADEMY_LOCATIONS_VIEW);
  const canCreate = usePermission(ACADEMY_PERMISSIONS.ACADEMY_LOCATIONS_CREATE);

  const [state, setState] = useState<ExternalLocationsViewModelState>({
    stage: "loading",
    locations: [],
    branches: [],
    isCreateOpen: false,
    submitting: false,
    errorMessage: null,
  });

  const [searchValue, setSearchValue] = useState("");
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  const fetchBranches = useCallback(async () => {
    if (fetchBranchesOverride) return await fetchBranchesOverride();
    if (locator.offeringsRepository.fetchBranches) {
      return await locator.offeringsRepository.fetchBranches();
    }
    return [] as BranchOptionSummary[];
  }, [fetchBranchesOverride, locator.offeringsRepository]);

  const loadData = useCallback(async () => {
    if (!canView) {
      setState((prev) => ({ ...prev, stage: "ready", locations: [] }));
      return;
    }

    setState((prev) => ({ ...prev, stage: "loading", errorMessage: null }));
    try {
      const [locations, branches] = await Promise.all([
        repository.fetchLocations(),
        fetchBranches().catch(() => [] as BranchOptionSummary[]),
      ]);
      setState((prev) => ({
        ...prev,
        stage: "ready",
        locations,
        branches,
      }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tRef.current("academyLocations.loadFailed");
      setState((prev) => ({ ...prev, stage: "error", errorMessage: msg }));
      toastRef.current.error({
        title: tRef.current("academyLocations.errorTitle"),
        description: msg,
      });
    }
  }, [canView, fetchBranches, repository]);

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

  const createLocation = useCallback(
    async (payload: CreateLocationPayload): Promise<boolean> => {
      if (!canCreate) return false;
      setState((prev) => ({ ...prev, submitting: true, errorMessage: null }));
      try {
        const newLoc = await repository.createLocation(payload);
        setState((prev) => ({
          ...prev,
          submitting: false,
          isCreateOpen: false,
          locations: [newLoc, ...prev.locations],
        }));
        toast.success({
          title: t("academyLocations.createSuccessTitle"),
          description: t("academyLocations.createSuccessDesc"),
        });
        return true;
      } catch (err: unknown) {
        const msg = academyLocationCreateError(err, t);
        setState((prev) => ({ ...prev, submitting: false, errorMessage: msg }));
        toast.error({
          title: t("academyLocations.createFailed"),
          description: msg,
        });
        return false;
      }
    },
    [canCreate, repository, t, toast],
  );

  const filteredLocations = useMemo(() => {
    const query = searchValue.trim().toLowerCase();
    if (!query) return state.locations;
    return state.locations.filter((location) =>
      [location.nameEn, location.nameAr, location.address, location.contactName].some((val) =>
        val?.toLowerCase().includes(query),
      ),
    );
  }, [searchValue, state.locations]);

  const pagination = useMemo(
    () => ({
      page: 1,
      currentPage: 1,
      pageSize: Math.max(10, filteredLocations.length || 10),
      itemsCount: filteredLocations.length,
      pagesCount: 1,
      totalCount: filteredLocations.length,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
      onPageChange: () => {},
      onPageSizeChange: () => {},
      pageSizeOptions: [10, 25, 50],
    }),
    [filteredLocations.length],
  );

  return {
    tenantId,
    canView,
    canCreate,
    state,
    openCreateDialog,
    closeCreateDialog,
    createLocation,
    reload: loadData,
    items: filteredLocations,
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
