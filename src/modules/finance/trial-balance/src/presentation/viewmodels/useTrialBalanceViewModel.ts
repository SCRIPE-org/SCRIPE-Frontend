"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useActiveTenantIdSafe } from "@core/hooks/use-active-tenant-scope";
import { usePermission } from "@core/hooks/use-permission";
import { getFinanceContainer } from "../../../../di";
import { FINANCE_PERMISSIONS } from "../../../../permission-constants";

/** Coordinates legal-entity scoped six-column trial balance filters and reconciliation state. */
export function useTrialBalanceViewModel() {
  const tenant = useActiveTenantIdSafe();
  const canView = usePermission(FINANCE_PERMISSIONS.TRIAL_BALANCE_VIEW);
  const canViewLedger = usePermission(FINANCE_PERMISSIONS.LEDGER_VIEW);
  const canViewLegalEntities = usePermission("legal-entities.view");
  const canViewBranches = usePermission("branches.view");
  const canViewDepartments = usePermission("departments.view");
  const {
    trialBalanceRepository: repository,
    accountingPeriodRepository: periodRepository,
    journalEntryRepository: journalRepository,
  } = getFinanceContainer();

  const [selection, setSelection] = useState<{ tenant: string; id: string } | null>(null);
  const [entitySearch, setEntitySearch] = useState("");
  const [entityPage, setEntityPage] = useState(1);
  const [fiscalYear, setFiscalYear] = useState<string>("");
  const [accountingPeriodId, setAccountingPeriodId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [branchId, setBranchId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [includeZeroBalances, setIncludeZeroBalances] = useState(false);
  const [includeHierarchy, setIncludeHierarchy] = useState(true);

  const legalEntityId = tenant && selection?.tenant === tenant ? selection.id : "";
  const parsedYear = fiscalYear.trim() ? Number(fiscalYear.trim()) : undefined;
  const validYear = parsedYear && Number.isInteger(parsedYear) && parsedYear >= 1900 && parsedYear <= 3000 ? parsedYear : undefined;

  const legalEntities = useQuery({
    queryKey: ["finance", "trial-balance", "legal-entities", tenant, entityPage, entitySearch],
    queryFn: () => journalRepository.listLegalEntities(entityPage, entitySearch),
    enabled: Boolean(tenant) && canView && canViewLegalEntities,
  });

  const periods = useQuery({
    queryKey: ["finance", "trial-balance", "periods", tenant, legalEntityId],
    queryFn: () => periodRepository.list(legalEntityId, 1, 100),
    enabled: Boolean(tenant && legalEntityId) && canView,
  });

  const branches = useQuery({
    queryKey: ["finance", "trial-balance", "branches", tenant],
    queryFn: () => journalRepository.listBranches(1),
    enabled: Boolean(tenant) && canView && canViewBranches,
  });

  const departments = useQuery({
    queryKey: ["finance", "trial-balance", "departments", tenant],
    queryFn: () => journalRepository.listDepartments(1),
    enabled: Boolean(tenant) && canView && canViewDepartments,
  });

  const trialBalance = useQuery({
    queryKey: [
      "finance",
      "trial-balance",
      "report",
      tenant,
      legalEntityId,
      validYear,
      accountingPeriodId,
      fromDate,
      toDate,
      branchId,
      departmentId,
      includeZeroBalances,
      includeHierarchy,
    ],
    queryFn: () =>
      repository.getTrialBalance({
        legalEntityId,
        fiscalYear: validYear,
        accountingPeriodId: accountingPeriodId || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        branchId: branchId || undefined,
        departmentId: departmentId || undefined,
        includeZeroBalances,
        includeHierarchy,
      }),
    enabled: Boolean(tenant && legalEntityId) && canView,
  });

  return {
    tenant,
    canView,
    canViewLedger,
    canViewLegalEntities,
    legalEntityId,
    fiscalYear,
    accountingPeriodId,
    fromDate,
    toDate,
    branchId,
    departmentId,
    includeZeroBalances,
    includeHierarchy,
    entityPage,
    entitySearch,
    legalEntities,
    periods,
    branches,
    departments,
    trialBalance,
    selectLegalEntity: (id: string) => {
      setSelection(tenant ? { tenant, id } : null);
      setFiscalYear("");
      setAccountingPeriodId("");
      setFromDate("");
      setToDate("");
      setBranchId("");
      setDepartmentId("");
    },
    changeEntitySearch: (v: string) => { setEntitySearch(v); setEntityPage(1); },
    changeEntityPage: setEntityPage,
    changeFiscalYear: setFiscalYear,
    changePeriod: (v: string) => setAccountingPeriodId(v === "all" ? "" : v),
    changeFromDate: (v: string) => setFromDate(v.trim().slice(0, 10)),
    changeToDate: (v: string) => setToDate(v.trim().slice(0, 10)),
    changeBranch: (v: string) => setBranchId(v === "all" ? "" : v),
    changeDepartment: (v: string) => setDepartmentId(v === "all" ? "" : v),
    toggleIncludeZero: () => setIncludeZeroBalances((x) => !x),
    toggleIncludeHierarchy: () => setIncludeHierarchy((x) => !x),
  };
}
