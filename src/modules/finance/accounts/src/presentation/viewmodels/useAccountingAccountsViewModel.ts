"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useActiveTenantIdSafe } from "@core/hooks/use-active-tenant-scope";
import { usePermission } from "@core/hooks/use-permission";
import { getFinanceContainer } from "../../../../di";
import { FINANCE_PERMISSIONS } from "../../../../permission-constants";
import type { AccountType, AccountingAccountFilters, AccountingAccountInput } from "../../domain/entities/AccountingAccount";

/** Coordinates scoped account and legal entity requests for the chart of accounts. */
export function useAccountingAccountsViewModel(parentAccountId?: string | null) {
  const tenant = useActiveTenantIdSafe();
  const canView = usePermission(FINANCE_PERMISSIONS.ACCOUNTS_VIEW);
  const canCreate = usePermission(FINANCE_PERMISSIONS.ACCOUNTS_CREATE);
  const canUpdate = usePermission(FINANCE_PERMISSIONS.ACCOUNTS_UPDATE);
  const canViewLegalEntities = usePermission("legal-entities.view");
  const { accountingAccountRepository: repository } = getFinanceContainer();
  const queryClient = useQueryClient();
  const [selection, setSelection] = useState<{ tenant: string; id: string } | null>(null);
  const [entitySearch, setEntitySearch] = useState("");
  const [entityPage, setEntityPage] = useState(1);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<AccountingAccountFilters>({ rootsOnly: true });
  const legalEntityId = tenant && selection?.tenant === tenant ? selection.id : "";

  const legalEntities = useQuery({
    queryKey: ["finance", "accounts", "legal-entities", tenant, entityPage, entitySearch],
    queryFn: () => repository.listLegalEntities(entityPage, entitySearch),
    enabled: Boolean(tenant) && canView && canViewLegalEntities,
  });
  const accounts = useQuery({
    queryKey: ["finance", "accounts", "list", tenant, legalEntityId, page, search, filters],
    queryFn: () => repository.list(legalEntityId, page, 20, search, filters),
    enabled: Boolean(tenant && legalEntityId) && canView,
  });
  const selectedParent = useQuery({
    queryKey: ["finance", "accounts", "parent", tenant, legalEntityId, parentAccountId],
    queryFn: () => repository.get(parentAccountId!),
    enabled: Boolean(tenant && legalEntityId && parentAccountId) && canView,
  });

  const create = useMutation({
    mutationFn: (input: AccountingAccountInput) => {
      if (!tenant || !legalEntityId || !canCreate || input.legalEntityId !== legalEntityId)
        return Promise.reject(new Error("Account creation is not permitted in the active scope."));
      return repository.create(input);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["finance", "accounts"] }),
  });
  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: AccountingAccountInput }) => {
      if (!tenant || !legalEntityId || !canUpdate || input.legalEntityId !== legalEntityId)
        return Promise.reject(new Error("Account editing is not permitted in the active scope."));
      return repository.update(id, input);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["finance", "accounts"] }),
  });

  return {
    tenant, canView, canCreate, canUpdate, canViewLegalEntities, legalEntityId,
    legalEntities, accounts, selectedParent, create, update, entityPage, entitySearch, page, search, filters,
    selectLegalEntity: (id: string) => { setSelection(tenant ? { tenant, id } : null); setPage(1); setFilters({ rootsOnly: true }); },
    changeEntitySearch: (value: string) => { setEntitySearch(value); setEntityPage(1); },
    changeEntityPage: setEntityPage,
    changeSearch: (value: string) => { setSearch(value); setPage(1); },
    changeFilters: (value: AccountingAccountFilters) => { setFilters(value); setPage(1); },
    changePage: setPage,
    searchParents: async (term: string, accountType?: AccountType) => {
      if (!tenant || !legalEntityId || !canView) return [];
      const result = await repository.list(legalEntityId, 1, 100, term, {
        isActive: true,
        isPostable: false,
        ...(accountType ? { accountType } : {}),
      });
      return result.items;
    },
  };
}
