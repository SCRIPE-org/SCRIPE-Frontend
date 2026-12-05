"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useAcademyServiceLocator } from "@modules/academy/di";
import {
  ACADEMY_PERMISSIONS,
  useAcademyScope,
  type AcademyEnrollmentSummary,
} from "@modules/academy/shared";
import type { ITrainingGroupsRepository } from "../../domain/interfaces/ITrainingGroupsRepository";
import type {
  TrainingGroup,
  GroupRosterItem,
  AvailableCoach,
  AssignAthletePayload,
  TransferAthletePayload,
  AssignCoachPayload,
  UpdateTrainingGroupPayload,
} from "../../domain/entities/TrainingGroup";

/**
 * ViewModel managing single training group detail, squad roster, coach assignments,
 * PBAC permissions, tenant scoping, and Sileo notifications.
 */
export function useTrainingGroupDetailViewModel(repositoryOverride?: ITrainingGroupsRepository) {
  const locator = useAcademyServiceLocator();
  const repository = repositoryOverride ?? locator.groupsRepository;
  const { t, language } = useI18n();
  const toast = useEnhancedToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const [tenantId] = useAcademyScope();

  const canView = usePermission(ACADEMY_PERMISSIONS.ACADEMY_GROUPS_VIEW);
  const canManage = usePermission(ACADEMY_PERMISSIONS.ACADEMY_GROUPS_UPDATE);
  const canTransfer = usePermission(ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_TRANSFER);
  const canOverrideAge = usePermission(ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_OVERRIDE);

  const [group, setGroup] = useState<TrainingGroup | null>(null);
  const [roster, setRoster] = useState<GroupRosterItem[]>([]);
  const [availableEnrollments, setAvailableEnrollments] = useState<AcademyEnrollmentSummary[]>([]);
  const [otherGroups, setOtherGroups] = useState<TrainingGroup[]>([]);
  const [availableCoaches, setAvailableCoaches] = useState<AvailableCoach[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingSelectors, setLoadingSelectors] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const clearMessages = useCallback(() => {
    setError(null);
  }, []);

  const loadGroupDetails = useCallback(
    async (groupId: string, activeOnly = true) => {
      if (!canView || !tenantId || !groupId) return;
      setLoading(true);
      setError(null);
      try {
        const [groupData, rosterData] = await Promise.all([
          repository.getGroupById(groupId),
          repository.getRoster(groupId, activeOnly),
        ]);
        setGroup(groupData);
        setRoster(rosterData);
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyGroups.loadError");
        setError(msg);
        toastRef.current.error(t("academyGroups.loadError"), { description: msg });
      } finally {
        setLoading(false);
      }
    },
    [canView, tenantId, repository, t],
  );

  const loadEligibleEnrollments = useCallback(
    async (offeringId: string) => {
      if (!canView || !tenantId || !locator.enrollmentsRepository) return;
      setLoadingSelectors(true);
      try {
        const data = await locator.enrollmentsRepository.getEnrollments(offeringId);
        const activeRosterIds = new Set(
          roster.filter((r) => r.status === "Active").map((r) => r.enrollmentId),
        );
        setAvailableEnrollments(
          ((data ?? []) as unknown as AcademyEnrollmentSummary[]).filter(
            (e) => !activeRosterIds.has(e.id),
          ),
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyGroups.loadError");
        toastRef.current.error(t("academyGroups.loadError"), { description: msg });
      } finally {
        setLoadingSelectors(false);
      }
    },
    [canView, tenantId, locator.enrollmentsRepository, roster, t],
  );

  const loadTransferTargets = useCallback(
    async (offeringId: string, currentGroupId: string) => {
      if (!canView || !tenantId) return;
      setLoadingSelectors(true);
      try {
        const data = await repository.getGroups(offeringId);
        setOtherGroups(
          (data ?? []).filter((g) => g.id !== currentGroupId && g.status === "Active"),
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyGroups.loadError");
        toastRef.current.error(t("academyGroups.loadError"), { description: msg });
      } finally {
        setLoadingSelectors(false);
      }
    },
    [canView, tenantId, repository, t],
  );

  const loadAvailableCoaches = useCallback(
    async (sportId?: string, branchId?: string) => {
      if (!canView || !tenantId) return;
      setLoadingSelectors(true);
      try {
        const data = await repository.getAvailableCoaches(sportId, branchId);
        const assignedIds = new Set(
          (group?.coaches ?? []).filter((c) => c.isActive).map((c) => c.staffMemberId),
        );
        setAvailableCoaches((data ?? []).filter((c) => !assignedIds.has(c.staffMemberId)));
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyGroups.loadError");
        toastRef.current.error(t("academyGroups.loadError"), { description: msg });
      } finally {
        setLoadingSelectors(false);
      }
    },
    [canView, tenantId, repository, group?.coaches, t],
  );

  const updateGroup = useCallback(
    async (groupId: string, payload: UpdateTrainingGroupPayload) => {
      setLoading(true);
      setError(null);
      try {
        const updated = await repository.updateGroup(groupId, payload);
        setGroup(updated);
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
    [repository, t],
  );

  const assignAthlete = useCallback(
    async (groupId: string, payload: AssignAthletePayload) => {
      setLoading(true);
      setError(null);
      try {
        await repository.assignAthlete(groupId, payload);
        toastRef.current.success(t("academyGroups.athleteAssignedSuccess"));
        await loadGroupDetails(groupId);
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyGroups.assignAthleteError");
        setError(msg);
        toastRef.current.error(t("academyGroups.assignAthleteError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, loadGroupDetails, t],
  );

  const removeAthlete = useCallback(
    async (groupId: string, membershipId: string, reason?: string) => {
      setLoading(true);
      setError(null);
      try {
        await repository.removeAthlete(groupId, membershipId, reason);
        toastRef.current.success(t("academyGroups.athleteRemovedSuccess"));
        await loadGroupDetails(groupId);
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyGroups.removeAthleteError");
        setError(msg);
        toastRef.current.error(t("academyGroups.removeAthleteError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, loadGroupDetails, t],
  );

  const transferAthlete = useCallback(
    async (groupId: string, membershipId: string, payload: TransferAthletePayload) => {
      setLoading(true);
      setError(null);
      try {
        await repository.transferAthlete(groupId, membershipId, payload);
        toastRef.current.success(t("academyGroups.athleteTransferredSuccess"));
        await loadGroupDetails(groupId);
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyGroups.transferAthleteError");
        setError(msg);
        toastRef.current.error(t("academyGroups.transferAthleteError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, loadGroupDetails, t],
  );

  const assignCoach = useCallback(
    async (groupId: string, payload: AssignCoachPayload) => {
      setLoading(true);
      setError(null);
      try {
        await repository.assignCoach(groupId, payload);
        toastRef.current.success(t("academyGroups.coachAssignedSuccess"));
        await loadGroupDetails(groupId);
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyGroups.assignCoachError");
        setError(msg);
        toastRef.current.error(t("academyGroups.assignCoachError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, loadGroupDetails, t],
  );

  const removeCoach = useCallback(
    async (groupId: string, coachId: string) => {
      setLoading(true);
      setError(null);
      try {
        await repository.removeCoach(groupId, coachId);
        toastRef.current.success(t("academyGroups.coachRemovedSuccess"));
        await loadGroupDetails(groupId);
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyGroups.removeCoachError");
        setError(msg);
        toastRef.current.error(t("academyGroups.removeCoachError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, loadGroupDetails, t],
  );

  useEffect(() => {
    setGroup(null);
    setRoster([]);
    setAvailableEnrollments([]);
    setOtherGroups([]);
    setAvailableCoaches([]);
    setError(null);
  }, [tenantId]);

  return {
    canView,
    canManage,
    canTransfer,
    canOverrideAge,
    tenantId,
    language,
    group,
    roster,
    coaches: group?.coaches ?? [],
    availableEnrollments,
    otherGroups,
    availableCoaches,
    loading,
    loadingSelectors,
    error,
    clearMessages,
    loadGroupDetails,
    loadEligibleEnrollments,
    loadTransferTargets,
    loadAvailableCoaches,
    updateGroup,
    assignAthlete,
    removeAthlete,
    transferAthlete,
    assignCoach,
    removeCoach,
  };
}
