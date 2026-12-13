"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useActiveTenantIdSafe } from "@core/hooks/use-active-tenant-scope";
import { usePermission } from "@core/hooks/use-permission";
import { getFinanceContainer } from "../../../../di";
import { FINANCE_PERMISSIONS } from "../../../../permission-constants";
import type {
  AccountingPeriodFilters,
  AccountingPeriodInput,
} from "../../domain/entities/AccountingPeriod";

/** Coordinates tenant and legal-entity scoped accounting period operations. */
export function useAccountingPeriodsViewModel() {
  const tenant = useActiveTenantIdSafe();
  const canView = usePermission(FINANCE_PERMISSIONS.PERIODS_VIEW);
  const canCreate = usePermission(FINANCE_PERMISSIONS.PERIODS_CREATE);
  const canUpdate = usePermission(FINANCE_PERMISSIONS.PERIODS_UPDATE);
  const canClose = usePermission(FINANCE_PERMISSIONS.PERIODS_CLOSE);
  const canReopen = usePermission(FINANCE_PERMISSIONS.PERIODS_REOPEN);
  const canLock = usePermission(FINANCE_PERMISSIONS.PERIODS_LOCK);
  const canViewLegalEntities = usePermission("legal-entities.view");
  const { accountingPeriodRepository: repository } = getFinanceContainer();
  const queryClient = useQueryClient();

  const [selection, setSelection] = useState<{ tenant: string; id: string } | null>(null);
  const [entitySearch, setEntitySearch] = useState("");
  const [entityPage, setEntityPage] = useState(1);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<AccountingPeriodFilters>({});
  const legalEntityId = tenant && selection?.tenant === tenant ? selection.id : "";

  const legalEntities = useQuery({
    queryKey: ["finance", "periods", "legal-entities", tenant, entityPage, entitySearch],
    queryFn: () => repository.listLegalEntities(entityPage, entitySearch),
    enabled: Boolean(tenant) && canView && canViewLegalEntities,
  });

  const periods = useQuery({
    queryKey: ["finance", "periods", "list", tenant, legalEntityId, page, search, filters],
    queryFn: () => repository.list(legalEntityId, page, 20, search, filters),
    enabled: Boolean(tenant && legalEntityId) && canView,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["finance", "periods"] });

  const create = useMutation({
    mutationFn: (input: AccountingPeriodInput) => {
      if (!tenant || !legalEntityId || !canCreate || input.legalEntityId !== legalEntityId) {
        return Promise.reject(new Error("Period creation is not permitted in the active scope."));
      }
      return repository.create(input);
    },
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: AccountingPeriodInput }) => {
      if (!tenant || !legalEntityId || !canUpdate || input.legalEntityId !== legalEntityId) {
        return Promise.reject(new Error("Period editing is not permitted in the active scope."));
      }
      return repository.update(id, input);
    },
    onSuccess: invalidate,
  });

  const close = useMutation({
    mutationFn: ({ id, rowVersion }: { id: string; rowVersion?: number }) => {
      if (!tenant || !legalEntityId || !canClose) {
        return Promise.reject(new Error("Closing accounting periods is not permitted."));
      }
      return repository.close(id, rowVersion);
    },
    onSuccess: invalidate,
  });

  const reopen = useMutation({
    mutationFn: ({ id, rowVersion }: { id: string; rowVersion?: number }) => {
      if (!tenant || !legalEntityId || !canReopen) {
        return Promise.reject(new Error("Reopening accounting periods is not permitted."));
      }
      return repository.reopen(id, rowVersion);
    },
    onSuccess: invalidate,
  });

  const lock = useMutation({
    mutationFn: ({ id, rowVersion }: { id: string; rowVersion?: number }) => {
      if (!tenant || !legalEntityId || !canLock) {
        return Promise.reject(new Error("Locking accounting periods is not permitted."));
      }
      return repository.lock(id, rowVersion);
    },
    onSuccess: invalidate,
  });

  return {
    tenant,
    canView,
    canCreate,
    canUpdate,
    canClose,
    canReopen,
    canLock,
    canViewLegalEntities,
    legalEntityId,
    legalEntities,
    periods,
    create,
    update,
    close,
    reopen,
    lock,
    entityPage,
    entitySearch,
    page,
    search,
    filters,
    selectLegalEntity: (id: string) => {
      setSelection(tenant ? { tenant, id } : null);
      setPage(1);
    },
    changeEntitySearch: (value: string) => {
      setEntitySearch(value);
      setEntityPage(1);
    },
    changeEntityPage: setEntityPage,
    changeSearch: (value: string) => {
      setSearch(value);
      setPage(1);
    },
    changeFilters: (value: AccountingPeriodFilters) => {
      setFilters(value);
      setPage(1);
    },
    changePage: setPage,
  };
}
