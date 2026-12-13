"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useActiveTenantIdSafe } from "@core/hooks/use-active-tenant-scope";
import { usePermission } from "@core/hooks/use-permission";
import { getFinanceContainer } from "../../../../di";
import { FINANCE_PERMISSIONS } from "../../../../permission-constants";
import type { JournalEntryFilters, JournalEntryInput } from "../../domain/entities/JournalEntry";

/** Coordinates tenant and legal-entity scoped journal entry operations. */
export function useJournalEntriesViewModel(selectedEntryId?: string | null) {
  const tenant = useActiveTenantIdSafe();
  const canView = usePermission(FINANCE_PERMISSIONS.JOURNALS_VIEW);
  const canCreate = usePermission(FINANCE_PERMISSIONS.JOURNALS_CREATE);
  const canUpdate = usePermission(FINANCE_PERMISSIONS.JOURNALS_UPDATE);
  const canDelete = usePermission(FINANCE_PERMISSIONS.JOURNALS_DELETE);
  const canViewLegalEntities = usePermission("legal-entities.view");
  const {
    journalEntryRepository: repository,
    accountingPeriodRepository: periodRepository,
    accountingAccountRepository: accountRepository,
  } = getFinanceContainer();
  const queryClient = useQueryClient();

  const [selection, setSelection] = useState<{ tenant: string; id: string } | null>(null);
  const [entitySearch, setEntitySearch] = useState("");
  const [entityPage, setEntityPage] = useState(1);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<JournalEntryFilters>({});
  const legalEntityId = tenant && selection?.tenant === tenant ? selection.id : "";

  const legalEntities = useQuery({
    queryKey: ["finance", "journals", "legal-entities", tenant, entityPage, entitySearch],
    queryFn: () => repository.listLegalEntities(entityPage, entitySearch),
    enabled: Boolean(tenant) && canView && canViewLegalEntities,
  });

  const journals = useQuery({
    queryKey: ["finance", "journals", "list", tenant, legalEntityId, page, search, filters],
    queryFn: () => repository.list(legalEntityId, page, 20, search, filters),
    enabled: Boolean(tenant && legalEntityId) && canView,
  });

  const periods = useQuery({
    queryKey: ["finance", "journals", "periods", tenant, legalEntityId],
    queryFn: () => periodRepository.list(legalEntityId, 1, 100),
    enabled: Boolean(tenant && legalEntityId) && canView,
  });

  const postableAccounts = useQuery({
    queryKey: ["finance", "journals", "accounts", tenant, legalEntityId],
    queryFn: () => accountRepository.list(legalEntityId, 1, 100, undefined, { isActive: true, isPostable: true }),
    enabled: Boolean(tenant && legalEntityId) && canView,
  });

  const detail = useQuery({
    queryKey: ["finance", "journals", "detail", tenant, legalEntityId, selectedEntryId],
    queryFn: () => repository.get(selectedEntryId!),
    enabled: Boolean(tenant && legalEntityId && selectedEntryId) && canView,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["finance", "journals"] });

  const create = useMutation({
    mutationFn: (input: JournalEntryInput) => {
      if (!tenant || !legalEntityId || !canCreate || input.legalEntityId !== legalEntityId) {
        return Promise.reject(new Error("Journal creation is not permitted in the active scope."));
      }
      return repository.create(input);
    },
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: JournalEntryInput }) => {
      if (!tenant || !legalEntityId || !canUpdate || input.legalEntityId !== legalEntityId) {
        return Promise.reject(new Error("Journal editing is not permitted in the active scope."));
      }
      return repository.update(id, input);
    },
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) => {
      if (!tenant || !legalEntityId || !canDelete) {
        return Promise.reject(new Error("Deleting draft journal entries is not permitted."));
      }
      return repository.remove(id);
    },
    onSuccess: invalidate,
  });

  return {
    tenant,
    canView,
    canCreate,
    canUpdate,
    canDelete,
    canViewLegalEntities,
    legalEntityId,
    legalEntities,
    journals,
    periods,
    postableAccounts,
    detail,
    create,
    update,
    remove,
    entityPage,
    entitySearch,
    page,
    search,
    filters,
    selectLegalEntity: (id: string) => { setSelection(tenant ? { tenant, id } : null); setPage(1); setFilters({}); },
    changeEntitySearch: (value: string) => { setEntitySearch(value); setEntityPage(1); },
    changeEntityPage: setEntityPage,
    changeSearch: (value: string) => { setSearch(value); setPage(1); },
    changeFilters: (value: JournalEntryFilters) => { setFilters(value); setPage(1); },
    changePage: setPage,
  };
}
