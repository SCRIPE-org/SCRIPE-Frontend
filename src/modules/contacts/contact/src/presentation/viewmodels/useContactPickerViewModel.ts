"use client";

import { useQuery } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { qk } from "@core/common/query-keys";
import { getContactsContainer } from "../../../../di";
import type {
  CreatePersonParams,
  CreateOrganizationParams,
} from "../../domain/interfaces/IContactRepository";

/**
 * Parameters for initializing the ContactPicker viewmodel hook.
 */
export interface UseContactPickerViewModelParams {
  debouncedSearch: string;
  typeFilter: "all" | "Person" | "Organization";
  isOpen: boolean;
}

/**
 * ViewModel hook for the ContactPicker lookup combobox.
 * Encapsulates repository lookup queries and quick-creation mutations.
 */
export function useContactPickerViewModel({
  debouncedSearch,
  typeFilter,
  isOpen,
}: UseContactPickerViewModelParams) {
  const { contactRepository } = getContactsContainer();
  const { tenantScope, isScopeReady } = useModuleQueryScope();

  const lookupQuery = useQuery({
    queryKey: qk.contacts.pickerLookup(tenantScope, debouncedSearch, typeFilter),
    queryFn: () =>
      contactRepository.lookupContacts({
        search: debouncedSearch.trim() || undefined,
        type: typeFilter,
        page: 1,
        pageSize: 20,
      }),
    enabled: isScopeReady && isOpen,
    staleTime: 10_000,
  });

  const createPerson = async (params: CreatePersonParams): Promise<string> => {
    return contactRepository.createPerson(params);
  };

  const createOrganization = async (params: CreateOrganizationParams): Promise<string> => {
    return contactRepository.createOrganization(params);
  };

  return {
    data: lookupQuery.data,
    isLoading: lookupQuery.isLoading,
    queryError: lookupQuery.error,
    refetch: lookupQuery.refetch,
    createPerson,
    createOrganization,
  };
}
