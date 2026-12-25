"use client";

import { useState, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { qk } from "@core/common/query-keys";
import { getContactsContainer } from "../../../../di";
import { CONTACTS_PERMISSIONS } from "../../../../permission-constants";
import { usePermission } from "@core/hooks/use-permission";
import type {
  CreatePersonParams,
  CreateOrganizationParams,
} from "../../domain/interfaces/IPartyRepository";
import type { Party } from "../../domain/entities/Party";
import type { MergeCandidate } from "@modules/contacts/merge-candidate/src/domain/entities/MergeCandidate";

/**
 * Aggregated statistics and recent contacts for the Contacts Overview page.
 */
export interface ContactsOverviewStats {
  totalContacts: number;
  peopleCount: number;
  organizationsCount: number;
  duplicateAlertsCount: number;
  recentContacts: Party[];
  mergeCandidates: MergeCandidate[];
}

/**
 * ViewModel for the Contacts Overview page (/contacts).
 * Adheres strictly to MVVM: View -> ViewModel -> Repository -> Service -> IApiService.
 */
export function useContactsOverviewViewModel() {
  const { partyRepository, mergeCandidateRepository } = getContactsContainer();
  const queryClient = useQueryClient();
  const { tenantScope, isScopeReady } = useModuleQueryScope();

  const canPartiesCreate = usePermission(CONTACTS_PERMISSIONS.CONTACT_CREATE);
  const canPersonCreate = usePermission(CONTACTS_PERMISSIONS.PERSON_PROFILE_CREATE);
  const canOrgCreate = usePermission(CONTACTS_PERMISSIONS.ORGANIZATION_PROFILE_CREATE);
  const canViewMergeCandidates = usePermission(CONTACTS_PERMISSIONS.MERGE_CANDIDATE_VIEW);

  const permissions = {
    canCreatePerson: canPartiesCreate && canPersonCreate,
    canCreateOrganization: canPartiesCreate && canOrgCreate,
    canViewMergeCandidates,
  };

  const [isCreatePersonOpen, setIsCreatePersonOpen] = useState(false);
  const [isCreateOrgOpen, setIsCreateOrgOpen] = useState(false);

  const overviewQuery = useQuery<ContactsOverviewStats>({
    queryKey: qk.contacts.overviewStats(tenantScope, canViewMergeCandidates),
    enabled: isScopeReady,
    queryFn: async () => {
      const [recentRes, peopleRes, orgsRes, duplicatesRes] = await Promise.all([
        partyRepository.getAll({
          page: 1,
          pageSize: 6,
          sortBy: "newest",
        }),
        partyRepository.getAll({
          page: 1,
          pageSize: 1,
          type: "Person",
        }),
        partyRepository.getAll({
          page: 1,
          pageSize: 1,
          type: "Organization",
        }),
        canViewMergeCandidates
          ? mergeCandidateRepository
              .getAll({ page: 1, pageSize: 5 })
              .catch(() => ({ items: [], totalCount: 0 }))
          : Promise.resolve({ items: [] as MergeCandidate[], totalCount: 0 }),
      ]);

      return {
        totalContacts: recentRes.totalCount,
        peopleCount: peopleRes.totalCount,
        organizationsCount: orgsRes.totalCount,
        duplicateAlertsCount: duplicatesRes.totalCount,
        recentContacts: recentRes.items,
        mergeCandidates: duplicatesRes.items,
      };
    },
    staleTime: 15_000,
  });

  const invalidateAll = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: qk.contacts.overviewStats(tenantScope) }),
      queryClient.invalidateQueries({ queryKey: qk.contacts.directoryRoot }),
      queryClient.invalidateQueries({ queryKey: qk.contacts.statsSummaryRoot }),
    ]);
  }, [queryClient, tenantScope]);

  const handleCreatePerson = useCallback(
    async (input: CreatePersonParams) => {
      const id = await partyRepository.createPerson(input);
      await invalidateAll();
      setIsCreatePersonOpen(false);
      return id;
    },
    [partyRepository, invalidateAll],
  );

  const handleCreateOrganization = useCallback(
    async (input: CreateOrganizationParams) => {
      const id = await partyRepository.createOrganization(input);
      await invalidateAll();
      setIsCreateOrgOpen(false);
      return id;
    },
    [partyRepository, invalidateAll],
  );

  const data = overviewQuery.data;

  return {
    totalContacts: data?.totalContacts ?? 0,
    peopleCount: data?.peopleCount ?? 0,
    organizationsCount: data?.organizationsCount ?? 0,
    duplicateAlertsCount: data?.duplicateAlertsCount ?? 0,
    recentContacts: data?.recentContacts ?? [],
    mergeCandidates: data?.mergeCandidates ?? [],
    isLoading: overviewQuery.isLoading,
    isFetching: overviewQuery.isFetching,
    isError: overviewQuery.isError,
    refetch: overviewQuery.refetch,
    permissions,
    isCreatePersonOpen,
    setIsCreatePersonOpen,
    isCreateOrgOpen,
    setIsCreateOrgOpen,
    handleCreatePerson,
    handleCreateOrganization,
  };
}
