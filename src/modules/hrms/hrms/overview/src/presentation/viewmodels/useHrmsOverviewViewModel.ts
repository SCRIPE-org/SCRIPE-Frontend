"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { hrmsContainer } from "../../../../di";
import {
  HrmsOverview,
  WorkforceCensusItem,
  ExpiringContractItem,
  type HrmsPagedResult,
} from "../../domain/entities/HrmsOverview";

export function useHrmsOverviewViewModel() {
  const tenantId = useCurrentTenantId();
  const repo = hrmsContainer.hrmsOverviewRepository;
  const staffRepo = hrmsContainer.staffMemberRepository;

  const todayStr = new Date().toISOString().split("T")[0];

  const [overview, setOverview] = useState<HrmsOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const [asOfDate, setAsOfDate] = useState<string>(todayStr);
  const [selectedBranchId, setSelectedBranchId] = useState<string>("");
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([]);

  // Operational Reports State
  const [isReportsModalOpen, setIsReportsModalOpen] = useState(false);
  const [activeReportTab, setActiveReportTab] = useState<"workforce" | "contracts">("workforce");

  // Workforce Census Report
  const [workforceCensus, setWorkforceCensus] =
    useState<HrmsPagedResult<WorkforceCensusItem> | null>(null);
  const [isLoadingCensus, setIsLoadingCensus] = useState(false);
  const [censusPage, setCensusPage] = useState(1);
  const [censusSearch, setCensusSearch] = useState("");
  const [censusStatus, setCensusStatus] = useState<string>("");

  // Expiring Contracts Report
  const [expiringContracts, setExpiringContracts] =
    useState<HrmsPagedResult<ExpiringContractItem> | null>(null);
  const [isLoadingContracts, setIsLoadingContracts] = useState(false);
  const [contractsPage, setContractsPage] = useState(1);
  const [contractsDaysAhead, setContractsDaysAhead] = useState(60);

  const prevTenantRef = useRef<string | null>(tenantId);
  useEffect(() => {
    if (prevTenantRef.current === tenantId) return;
    prevTenantRef.current = tenantId;
    setOverview(null);
    setWorkforceCensus(null);
    setExpiringContracts(null);
    setBranches([]);
    setSelectedBranchId("");
  }, [tenantId]);

  // Load branch lookup options
  useEffect(() => {
    const loadBranches = async () => {
      try {
        const branchList = await staffRepo.getBranchOptions();
        setBranches(branchList.map((b) => ({ id: b.id, name: b.name })));
      } catch (err) {
        console.error("Failed to load branch options for overview:", err);
      }
    };
    loadBranches();
  }, [staffRepo, tenantId]);

  // Load Overview Data
  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await repo.getOverview(asOfDate, selectedBranchId || undefined);
      setOverview(data);
      setLastUpdated(new Date());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load HR Overview");
    } finally {
      setIsLoading(false);
    }
  }, [repo, asOfDate, selectedBranchId, tenantId]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  // Load Workforce Census Report
  const loadWorkforceCensus = useCallback(
    async (page = 1, search = censusSearch, status = censusStatus) => {
      setIsLoadingCensus(true);
      try {
        const data = await repo.getWorkforceCensus(
          page,
          15,
          search || undefined,
          selectedBranchId || undefined,
          undefined,
          status || undefined,
        );
        setWorkforceCensus(data);
        setCensusPage(page);
      } catch (err) {
        console.error("Failed to load workforce census report:", err);
      } finally {
        setIsLoadingCensus(false);
      }
    },
    [repo, selectedBranchId, censusSearch, censusStatus],
  );

  // Load Expiring Contracts Report
  const loadExpiringContracts = useCallback(
    async (page = 1, daysAhead = contractsDaysAhead) => {
      setIsLoadingContracts(true);
      try {
        const data = await repo.getExpiringContracts(
          page,
          15,
          daysAhead,
          selectedBranchId || undefined,
        );
        setExpiringContracts(data);
        setContractsPage(page);
      } catch (err) {
        console.error("Failed to load expiring contracts report:", err);
      } finally {
        setIsLoadingContracts(false);
      }
    },
    [repo, selectedBranchId, contractsDaysAhead],
  );

  useEffect(() => {
    if (isReportsModalOpen) {
      if (activeReportTab === "workforce") {
        loadWorkforceCensus(censusPage);
      } else {
        loadExpiringContracts(contractsPage);
      }
    }
  }, [
    isReportsModalOpen,
    activeReportTab,
    loadWorkforceCensus,
    loadExpiringContracts,
    censusPage,
    contractsPage,
  ]);

  return {
    overview,
    isLoading,
    error,
    asOfDate,
    setAsOfDate,
    selectedBranchId,
    setSelectedBranchId,
    branches,
    lastUpdated,
    refreshOverview: loadOverview,

    // Reports Modal
    isReportsModalOpen,
    setIsReportsModalOpen,
    activeReportTab,
    setActiveReportTab,

    // Census Report
    workforceCensus,
    isLoadingCensus,
    censusPage,
    censusSearch,
    setCensusSearch,
    censusStatus,
    setCensusStatus,
    loadWorkforceCensus,

    // Expiring Contracts Report
    expiringContracts,
    isLoadingContracts,
    contractsPage,
    contractsDaysAhead,
    setContractsDaysAhead,
    loadExpiringContracts,
  };
}
