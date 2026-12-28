"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { hrmsContainer } from "../../../../di";
import { toLocalDateInputValue } from "../../../../shared/utils/hrmsDateFormat";
import {
  HrmsOverview,
  WorkforceCensusItem,
  ExpiringContractItem,
  type HrmsPagedResult,
} from "../../domain/entities/HrmsOverview";

export function useHrmsOverviewViewModel() {
  const tenantId = useCurrentTenantId();
  const queryClient = useQueryClient();
  const repo = hrmsContainer.hrmsOverviewRepository;
  const staffRepo = hrmsContainer.staffMemberRepository;

  const todayStr = toLocalDateInputValue();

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

  // Load Overview Data via TanStack Query so cross-screen invalidations refresh dashboard live
  const overviewQuery = useQuery<HrmsOverview>({
    queryKey: ["hrms-overview", tenantId ?? "global", asOfDate, selectedBranchId || "all"],
    queryFn: async () => {
      const data = await repo.getOverview(asOfDate, selectedBranchId || undefined);
      setLastUpdated(new Date());
      return data;
    },
  });
  const overview = overviewQuery.data ?? null;
  const isLoading = overviewQuery.isLoading || overviewQuery.isFetching;
  const error = overviewQuery.error
    ? overviewQuery.error instanceof Error
      ? overviewQuery.error.message
      : "Failed to load HR Overview"
    : null;

  const loadOverview = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["hrms-overview", tenantId ?? "global"] });
  }, [queryClient, tenantId]);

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
