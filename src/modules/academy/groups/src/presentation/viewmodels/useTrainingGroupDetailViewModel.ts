import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { usePermission } from "@core/hooks/use-permission";
import { useI18n } from "@core/providers/i18n-provider";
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

export function useTrainingGroupAccess() {
  const [tenantId, actorId] = useAcademyScope();
  const canView = usePermission(ACADEMY_PERMISSIONS.ACADEMY_GROUPS_VIEW);
  const manage = usePermission(ACADEMY_PERMISSIONS.ACADEMY_GROUPS_UPDATE);
  const transfer = usePermission(ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_TRANSFER);
  const override = usePermission(ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_OVERRIDE);
  const enrollments = usePermission(ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_VIEW);
  const canManage = canView && manage;
  const key = JSON.stringify([tenantId, actorId, canView, manage, transfer, override, enrollments]);
  return {
    key,
    tenantId,
    canView,
    canManage,
    canTransfer: canManage && transfer,
    canOverrideAge: canManage && override,
    canAssign: canManage && enrollments,
  };
}

function emptyGroup(key: string) {
  return {
    key,
    group: null as TrainingGroup | null,
    roster: [] as GroupRosterItem[],
    availableEnrollments: [] as AcademyEnrollmentSummary[],
    otherGroups: [] as TrainingGroup[],
    availableCoaches: [] as AvailableCoach[],
    loading: false,
    loadingSelectors: false,
    error: null as string | null,
  };
}

export function useTrainingGroupDetailViewModel(repositoryOverride?: ITrainingGroupsRepository) {
  return useGroupWorkspace(useTrainingGroupAccess(), repositoryOverride);
}
export function useGroupWorkspace(
  access: ReturnType<typeof useTrainingGroupAccess>,
  repositoryOverride?: ITrainingGroupsRepository,
) {
  const { groupsRepository, enrollmentsRepository } = useAcademyServiceLocator();
  const repository = repositoryOverride ?? groupsRepository;
  const { key, tenantId, canView, canManage, canTransfer, canOverrideAge, canAssign } = access;
  const { language, t } = useI18n();
  const toast = useEnhancedToast();
  const feedback = useRef({ toast, t });
  useLayoutEffect(() => {
    feedback.current = { toast, t };
  }, [toast, t]);
  const [state, setState] = useState(() => emptyGroup(key));
  if (state.key !== key) setState(emptyGroup(key));
  const live = useRef<string | null>(null);
  const requests = useRef({ group: 0, picker: 0 });
  const currentGroup = useRef("");
  const writing = useRef(false);
  useLayoutEffect(() => {
    const counters = requests.current;
    live.current = key;
    currentGroup.current = "";
    writing.current = false;
    return () => {
      live.current = null;
      counters.group++;
      counters.picker++;
    };
  }, [key]);
  const patch = useCallback(
    (changes: Partial<typeof state>) => {
      if (live.current === key)
        setState((previous) => (previous.key === key ? { ...previous, ...changes } : previous));
    },
    [key],
  );
  const clearMessages = useCallback(() => patch({ error: null }), [patch]);

  const loadGroupDetails = useCallback(
    async (groupId: string, activeOnly = true) => {
      if (!tenantId || !canView || !groupId || live.current !== key) return;
      const request = ++requests.current.group;
      if (currentGroup.current !== groupId) {
        requests.current.picker++;
        currentGroup.current = groupId;
        patch(emptyGroup(key));
      }
      patch({ loading: true, error: null });
      try {
        const [group, roster] = await Promise.all([
          repository.getGroupById(groupId),
          repository.getRoster(groupId, activeOnly),
        ]);
        if (request === requests.current.group) patch({ group, roster, loading: false });
      } catch (err) {
        if (request !== requests.current.group) return;
        const { t, toast } = feedback.current;
        const msg = err instanceof Error ? err.message : t("academyGroups.loadError");
        patch({ error: msg, loading: false });
        toast.error(t("academyGroups.loadError"), { description: msg });
      }
    },
    [tenantId, canView, key, patch, repository],
  );

  // One picker is open at a time. Ignore a delayed response from an earlier dialog.
  const select = useCallback(
    async (fetchOptions: () => Promise<Partial<typeof state>>) => {
      if (!tenantId || !canManage || live.current !== key) return;
      const request = ++requests.current.picker;
      patch({
        loadingSelectors: true,
        availableEnrollments: [],
        otherGroups: [],
        availableCoaches: [],
      });
      try {
        const result = await fetchOptions();
        if (request === requests.current.picker) patch({ ...result, loadingSelectors: false });
      } catch (err) {
        if (request !== requests.current.picker) return;
        const { t, toast } = feedback.current;
        const msg = err instanceof Error ? err.message : t("academyGroups.loadError");
        patch({ loadingSelectors: false });
        toast.error(t("academyGroups.loadError"), { description: msg });
      }
    },
    [tenantId, canManage, key, patch],
  );
  const { group, roster } = state;
  const loadEligibleEnrollments = useCallback(
    async (offeringId: string) => {
      if (!canAssign || !enrollmentsRepository) return;
      await select(async () => {
        const options = await enrollmentsRepository.getEnrollments(offeringId);
        const active = new Set(
          roster.filter((row) => row.status === "Active").map((row) => row.enrollmentId),
        );
        return { availableEnrollments: options.filter((item) => !active.has(item.id)) };
      });
    },
    [canAssign, enrollmentsRepository, roster, select],
  );
  const loadTransferTargets = useCallback(
    async (offeringId: string, currentGroupId: string) => {
      if (!canTransfer) return;
      await select(async () => ({
        otherGroups: (await repository.getGroups(offeringId)).filter(
          (g) => g.id !== currentGroupId && g.status === "Active",
        ),
      }));
    },
    [canTransfer, repository, select],
  );
  const loadAvailableCoaches = useCallback(
    async (sportId?: string, branchId?: string) => {
      await select(async () => {
        const assigned = new Set(
          group?.coaches?.filter((c) => c.isActive).map((c) => c.staffMemberId),
        );
        return {
          availableCoaches: (await repository.getAvailableCoaches(sportId, branchId)).filter(
            (c) => !assigned.has(c.staffMemberId),
          ),
        };
      });
    },
    [group, repository, select],
  );

  async function write<T>(
    id: string,
    allowed: boolean,
    action: () => Promise<T>,
    success: string,
    failure: string,
    commit?: (result: T) => void,
  ) {
    if (
      !allowed ||
      !tenantId ||
      live.current !== key ||
      currentGroup.current !== id ||
      group?.id !== id ||
      writing.current
    )
      throw new DOMException("Group action unavailable", "AbortError");
    writing.current = true;
    const current = () => live.current === key && currentGroup.current === id;
    patch({ loading: true, error: null });
    try {
      const value = await action();
      if (current()) {
        const { t, toast } = feedback.current;
        toast.success(t(success));
        if (commit) commit(value);
        else await loadGroupDetails(id);
      }
      return value;
    } catch (err) {
      if (current()) {
        const { t, toast } = feedback.current;
        const msg = err instanceof Error ? err.message : t(failure);
        patch({ error: msg });
        toast.error(t(failure), { description: msg });
      }
      throw err;
    } finally {
      if (live.current === key) writing.current = false;
      if (current()) patch({ loading: false });
    }
  }
  return {
    ...access,
    ...state,
    language,
    coaches: group?.coaches ?? [],
    clearMessages,
    loadGroupDetails,
    loadEligibleEnrollments,
    loadTransferTargets,
    loadAvailableCoaches,
    updateGroup: (id: string, payload: UpdateTrainingGroupPayload) =>
      write(
        id,
        canManage,
        () => repository.updateGroup(id, payload),
        "academyGroups.groupUpdatedSuccess",
        "academyGroups.updateError",
        (updated) => patch({ group: updated }),
      ),
    assignAthlete: async (id: string, payload: AssignAthletePayload) => {
      await write(
        id,
        canAssign && (!payload.ageOverrideJustification || canOverrideAge),
        () => repository.assignAthlete(id, payload),
        "academyGroups.athleteAssignedSuccess",
        "academyGroups.assignAthleteError",
      );
    },
    removeAthlete: (id: string, membership: string, reason?: string) =>
      write(
        id,
        canManage,
        () => repository.removeAthlete(id, membership, reason),
        "academyGroups.athleteRemovedSuccess",
        "academyGroups.removeAthleteError",
      ),
    transferAthlete: async (id: string, membership: string, payload: TransferAthletePayload) => {
      await write(
        id,
        canTransfer && (!payload.ageOverrideJustification || canOverrideAge),
        () => repository.transferAthlete(id, membership, payload),
        "academyGroups.athleteTransferredSuccess",
        "academyGroups.transferAthleteError",
      );
    },
    assignCoach: async (id: string, payload: AssignCoachPayload) => {
      await write(
        id,
        canManage,
        () => repository.assignCoach(id, payload),
        "academyGroups.coachAssignedSuccess",
        "academyGroups.assignCoachError",
      );
    },
    removeCoach: (id: string, coachId: string) =>
      write(
        id,
        canManage,
        () => repository.removeCoach(id, coachId),
        "academyGroups.coachRemovedSuccess",
        "academyGroups.removeCoachError",
      ),
  };
}
export type TrainingGroupWorkspace = ReturnType<typeof useGroupWorkspace>;
