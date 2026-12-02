"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useAcademyServiceLocator } from "@modules/academy/di";
import {
  ACADEMY_PERMISSIONS,
  useAcademyScope,
  type ProgramOfferingSummary,
} from "@modules/academy/shared";
import type { ITrainingGroupsRepository } from "../../domain/interfaces/ITrainingGroupsRepository";
import type {
  TrainingGroup,
  CreateTrainingGroupPayload,
  UpdateTrainingGroupPayload
} from "../../domain/entities/TrainingGroup";

/**
 * ViewModel managing Academy training groups list, offering selectors,
 * PBAC gating, tenant scoping, and Sileo feedback.
 */
export function useTrainingGroupsViewModel(repositoryOverride?: ITrainingGroupsRepository) {
  const locator = useAcademyServiceLocator();
  const repository = repositoryOverride ?? locator.groupsRepository;
  const { t, language } = useI18n();
  const toast = useEnhancedToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const [tenantId] = useAcademyScope();

  const canView = usePermission(ACADEMY_PERMISSIONS.ACADEMY_GROUPS_VIEW);
  const canCreate = usePermission(ACADEMY_PERMISSIONS.ACADEMY_GROUPS_CREATE);
  const canManage = usePermission(ACADEMY_PERMISSIONS.ACADEMY_GROUPS_UPDATE);
  const canDelete = usePermission(ACADEMY_PERMISSIONS.ACADEMY_GROUPS_DELETE);

  const [groups, setGroups] = useState<TrainingGroup[]>([]);
  const [offerings, setOfferings] = useState<ProgramOfferingSummary[]>([]);
  const [loadingOfferings, setLoadingOfferings] = useState<boolean>(false);
  const [offeringsError, setOfferingsError] = useState<string | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<TrainingGroup | null>(null);
  const [selectedOfferingId, setSelectedOfferingId] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [sortBy, setSortBy] = useState<string | undefined>(undefined);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc" | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleSortChange = useCallback((column: string, direction: "asc" | "desc") => {
    setSortBy(column);
    setSortDirection(direction);
  }, []);

  const clearMessages = useCallback(() => {
    setError(null);
  }, []);

  const fetchGroups = useCallback(
    async (
      offeringId?: string,
      branchId?: string,
      status?: string,
      targetSortBy = sortBy,
      targetSortDirection = sortDirection
    ) => {
      if (!canView || !tenantId) {
        setGroups([]);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const data = targetSortBy
          ? await repository.getGroups(
              offeringId || undefined,
              branchId,
              status || undefined,
              targetSortBy,
              targetSortDirection
            )
          : await repository.getGroups(
              offeringId || undefined,
              branchId,
              status || undefined
            );
        setGroups(data);
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyGroups.loadError");
        setError(msg);
        toastRef.current.error(t("academyGroups.loadError"), { description: msg });
      } finally {
        setLoading(false);
      }
    },
    [canView, tenantId, repository, t, sortBy, sortDirection]
  );

  const loadOfferings = useCallback(async () => {
    if (!canView || !tenantId || !locator.offeringsRepository) {
      return;
    }

    setLoadingOfferings(true);
    setOfferingsError(null);
    try {
      const data = await locator.offeringsRepository.fetchOfferings();
      setOfferings((data ?? []) as unknown as ProgramOfferingSummary[]);
    } catch {
      setOfferings([]);
      setOfferingsError(t("academyGroups.unableToLoadOfferings"));
    } finally {
      setLoadingOfferings(false);
    }
  }, [canView, tenantId, locator.offeringsRepository, t]);

  const getGroupsForOffering = useCallback(
    async (offeringId: string): Promise<TrainingGroup[]> => {
      if (!canView || !tenantId) return [];
      try {
        return await repository.getGroups(offeringId);
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyGroups.loadError");
        toastRef.current.error(t("academyGroups.loadError"), { description: msg });
        return [];
      }
    },
    [canView, tenantId, repository, t]
  );

  const createGroup = useCallback(
    async (payload: CreateTrainingGroupPayload) => {
      setLoading(true);
      setError(null);
      try {
        const created = await repository.createGroup(payload);
        setGroups((prev) => [created, ...prev]);
        toastRef.current.success(t("academyGroups.groupCreatedSuccess"));
        return created;
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyGroups.createError");
        setError(msg);
        toastRef.current.error(t("academyGroups.createError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, t]
  );

  const updateGroup = useCallback(
    async (id: string, payload: UpdateTrainingGroupPayload) => {
      setLoading(true);
      setError(null);
      try {
        const updated = await repository.updateGroup(id, payload);
        setGroups((prev) => prev.map((g) => (g.id === id ? updated : g)));
        if (selectedGroup?.id === id) setSelectedGroup(updated);
        toastRef.current.success(t("academyGroups.groupUpdatedSuccess"));
        return updated;
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyGroups.updateError");
        setError(msg);
        toastRef.current.error(t("academyGroups.updateError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, selectedGroup, t]
  );

  const archiveGroup = useCallback(
    async (id: string) => {
      setLoading(true);
      setError(null);
      try {
        await repository.archiveGroup(id);
        setGroups((prev) => prev.map((g) => (g.id === id ? { ...g, status: "Archived" } : g)));
        toastRef.current.success(t("academyGroups.groupArchivedSuccess"));
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyGroups.archiveError");
        setError(msg);
        toastRef.current.error(t("academyGroups.archiveError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, t]
  );

  useEffect(() => {
    setSelectedGroup(null);
    setGroups([]);
    setOfferings([]);
    setOfferingsError(null);
    setError(null);
  }, [tenantId]);

  return {
    canView,
    canCreate,
    canManage,
    canDelete,
    tenantId,
    language,
    groups,
    offerings,
    loadingOfferings,
    offeringsError,
    selectedGroup,
    setSelectedGroup,
    selectedOfferingId,
    setSelectedOfferingId,
    statusFilter,
    setStatusFilter,
    sortBy,
    sortDirection,
    handleSortChange,
    loading,
    error,
    clearMessages,
    fetchGroups,
    loadOfferings,
    getGroupsForOffering,
    createGroup,
    updateGroup,
    archiveGroup
  };
}
