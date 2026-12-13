"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useActiveTenantIdSafe } from "@core/hooks/use-active-tenant-scope";
import { usePermission } from "@core/hooks/use-permission";
import { getFinanceContainer } from "../../../../di";
import { FINANCE_PERMISSIONS } from "../../../../permission-constants";

export interface GeneralLedgerInitialScope {
  legalEntityId?: string;
  accountingAccountId?: string;
  accountingPeriodId?: string;
  fromDate?: string;
  toDate?: string;
}

/** Coordinates legal-entity scoped general ledger queries, filters, and posted entry drill-downs. */
export function useGeneralLedgerViewModel(initial?: GeneralLedgerInitialScope, selectedEntryId?: string | null) {
  const tenant = useActiveTenantIdSafe();
  const canView = usePermission(FINANCE_PERMISSIONS.LEDGER_VIEW);
  const canViewLegalEntities = usePermission("legal-entities.view");
  const canViewBranches = usePermission("branches.view");
  const canViewDepartments = usePermission("departments.view");
  const {
    generalLedgerRepository: repository,
    accountingAccountRepository: accountRepository,
    accountingPeriodRepository: periodRepository,
    journalEntryRepository: journalRepository,
  } = getFinanceContainer();

  const [selection, setSelection] = useState<{ tenant: string; legalEntityId: string; accountingAccountId: string } | null>(() =>
    tenant && initial?.legalEntityId
      ? { tenant, legalEntityId: initial.legalEntityId, accountingAccountId: initial.accountingAccountId ?? "" }
      : null,
  );
  const [entitySearch, setEntitySearch] = useState("");
  const [entityPage, setEntityPage] = useState(1);
  const [accountingPeriodId, setAccountingPeriodId] = useState(initial?.accountingPeriodId ?? "");
  const [fromDate, setFromDate] = useState(initial?.fromDate ?? "");
  const [toDate, setToDate] = useState(initial?.toDate ?? "");
  const [branchId, setBranchId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const activeSelection = tenant && selection?.tenant === tenant
    ? selection
    : tenant && initial?.legalEntityId
      ? { tenant, legalEntityId: initial.legalEntityId, accountingAccountId: initial.accountingAccountId ?? "" }
      : { tenant: tenant ?? "", legalEntityId: "", accountingAccountId: "" };

  const legalEntityId = activeSelection.legalEntityId;
  const accountingAccountId = activeSelection.accountingAccountId;

  const legalEntities = useQuery({
    queryKey: ["finance", "ledger", "legal-entities", tenant, entityPage, entitySearch],
    queryFn: () => journalRepository.listLegalEntities(entityPage, entitySearch),
    enabled: Boolean(tenant) && canView && canViewLegalEntities,
  });

  const accounts = useQuery({
    queryKey: ["finance", "ledger", "accounts", tenant, legalEntityId],
    queryFn: () => accountRepository.list(legalEntityId, 1, 200, undefined, { isPostable: true }),
    enabled: Boolean(tenant && legalEntityId) && canView,
  });

  const periods = useQuery({
    queryKey: ["finance", "ledger", "periods", tenant, legalEntityId],
    queryFn: () => periodRepository.list(legalEntityId, 1, 100),
    enabled: Boolean(tenant && legalEntityId) && canView,
  });

  const branches = useQuery({
    queryKey: ["finance", "ledger", "branches", tenant],
    queryFn: () => journalRepository.listBranches(1),
    enabled: Boolean(tenant) && canView && canViewBranches,
  });

  const departments = useQuery({
    queryKey: ["finance", "ledger", "departments", tenant],
    queryFn: () => journalRepository.listDepartments(1),
    enabled: Boolean(tenant) && canView && canViewDepartments,
  });

  const ledger = useQuery({
    queryKey: [
      "finance",
      "ledger",
      "report",
      tenant,
      legalEntityId,
      accountingAccountId,
      accountingPeriodId,
      fromDate,
      toDate,
      branchId,
      departmentId,
      search,
      page,
    ],
    queryFn: () =>
      repository.getLedger({
        legalEntityId,
        accountingAccountId,
        accountingPeriodId: accountingPeriodId || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        branchId: branchId || undefined,
        departmentId: departmentId || undefined,
        search: search.trim() || undefined,
        page,
        pageSize: 50,
      }),
    enabled: Boolean(tenant && legalEntityId && accountingAccountId) && canView,
  });

  const entryDetail = useQuery({
    queryKey: ["finance", "ledger", "entry", tenant, legalEntityId, selectedEntryId],
    queryFn: () => repository.getPostedEntryDetail(legalEntityId, selectedEntryId!),
    enabled: Boolean(tenant && legalEntityId && selectedEntryId) && canView,
  });

  return {
    tenant,
    canView,
    canViewLegalEntities,
    legalEntityId,
    accountingAccountId,
    accountingPeriodId,
    fromDate,
    toDate,
    branchId,
    departmentId,
    search,
    page,
    entityPage,
    entitySearch,
    legalEntities,
    accounts,
    periods,
    branches,
    departments,
    ledger,
    entryDetail,
    selectLegalEntity: (id: string) => {
      setSelection(tenant ? { tenant, legalEntityId: id, accountingAccountId: "" } : null);
      setAccountingPeriodId("");
      setFromDate("");
      setToDate("");
      setBranchId("");
      setDepartmentId("");
      setSearch("");
      setPage(1);
    },
    selectAccount: (accountId: string) => {
      if (!tenant) return;
      setSelection({ tenant, legalEntityId, accountingAccountId: accountId });
      setPage(1);
    },
    changeEntitySearch: (v: string) => { setEntitySearch(v); setEntityPage(1); },
    changeEntityPage: setEntityPage,
    changePeriod: (v: string) => { setAccountingPeriodId(v === "all" ? "" : v); setPage(1); },
    changeFromDate: (v: string) => { setFromDate(v.trim().slice(0, 10)); setPage(1); },
    changeToDate: (v: string) => { setToDate(v.trim().slice(0, 10)); setPage(1); },
    changeBranch: (v: string) => { setBranchId(v === "all" ? "" : v); setPage(1); },
    changeDepartment: (v: string) => { setDepartmentId(v === "all" ? "" : v); setPage(1); },
    changeSearch: (v: string) => { setSearch(v); setPage(1); },
    changePage: setPage,
  };
}
