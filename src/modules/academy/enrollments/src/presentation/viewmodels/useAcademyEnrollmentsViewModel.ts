"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useAcademyServiceLocator } from "@modules/academy/di";
import {
  ACADEMY_PERMISSIONS,
  downloadSanitizedCsv,
  useAcademyScope,
  type ProgramOfferingSummary,
} from "@modules/academy/shared";
import type { IAcademyEnrollmentsRepository } from "../../domain/interfaces/IAcademyEnrollmentsRepository";
import type {
  AcademyEnrollment,
  ActivateEnrollmentPayload,
  ConfirmEnrollmentExternalSettlementPayload,
  CreateEnrollmentPayload,
  FinanceHandoffPayload,
  WithdrawEnrollmentPayload,
} from "../../domain/entities/AcademyEnrollment";

export interface EnrollmentAthleteSelectorItem {
  id: string;
  firstNameEn: string;
  lastNameEn: string;
  firstNameAr?: string | null;
  lastNameAr?: string | null;
  dateOfBirth?: string | null;
  primarySportCode?: string | null;
}

export interface EnrollmentProgramSelectorItem {
  id: string;
  minAge?: number | null;
  maxAge?: number | null;
}

export interface EnrollmentOfferingSelectorItem extends ProgramOfferingSummary {
  priceAmount?: number | null;
  priceCurrency?: string | null;
  startDate?: string | null;
  minAge?: number | null;
  maxAge?: number | null;
}

/**
 * ViewModel managing Academy enrollments lifecycle, selector loading,
 * PBAC gating, tenant context, Sileo toast notifications, and sanitized CSV export.
 */
export function useAcademyEnrollmentsViewModel(repositoryOverride?: IAcademyEnrollmentsRepository) {
  const locator = useAcademyServiceLocator();
  const repository = repositoryOverride ?? locator.enrollmentsRepository;
  const { t, language } = useI18n();
  const toast = useEnhancedToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const [tenantId] = useAcademyScope();

  const canView = usePermission(ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_VIEW);
  const canCreate = usePermission(ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_CREATE);
  const canUpdate = usePermission(ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_UPDATE);
  const canCancel = usePermission(ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_CANCEL);
  const canOverrideAge = usePermission(ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_OVERRIDE);
  const canCommercialOverride = usePermission(
    ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_COMMERCIAL_OVERRIDE,
  );

  const [enrollments, setEnrollments] = useState<AcademyEnrollment[]>([]);
  const [selectedEnrollment, setSelectedEnrollment] = useState<AcademyEnrollment | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [billingFilter, setBillingFilter] = useState<string>("");
  const [branchFilter, setBranchFilter] = useState<string>("");
  const [sortBy, setSortBy] = useState<string | undefined>(undefined);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc" | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingSelectors, setLoadingSelectors] = useState<boolean>(false);
  const [athletesList, setAthletesList] = useState<EnrollmentAthleteSelectorItem[]>([]);
  const [offeringsList, setOfferingsList] = useState<EnrollmentOfferingSelectorItem[]>([]);
  const [programsList, setProgramsList] = useState<EnrollmentProgramSelectorItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleSortChange = useCallback((column: string, direction: "asc" | "desc") => {
    setSortBy(column);
    setSortDirection(direction);
  }, []);

  const fetchEnrollments = useCallback(
    async (
      offeringId?: string,
      athleteId?: string,
      status?: string,
      billingStatus?: string,
      branchId?: string,
      targetSortBy = sortBy,
      targetSortDirection = sortDirection,
    ) => {
      if (!canView || !tenantId) {
        setEnrollments([]);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const data = targetSortBy
          ? await repository.getEnrollments(
              offeringId,
              athleteId,
              status || undefined,
              billingStatus || undefined,
              branchId || branchFilter || undefined,
              targetSortBy,
              targetSortDirection,
            )
          : await repository.getEnrollments(
              offeringId,
              athleteId,
              status || undefined,
              billingStatus || undefined,
              branchId || branchFilter || undefined,
            );
        setEnrollments(data);
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyEnrollments.loadError");
        setError(msg);
        toastRef.current.error(t("academyEnrollments.loadError"), { description: msg });
      } finally {
        setLoading(false);
      }
    },
    [canView, tenantId, repository, branchFilter, t, sortBy, sortDirection],
  );

  const loadSelectors = useCallback(async () => {
    if (!canView || !tenantId || repositoryOverride) return;
    setLoadingSelectors(true);
    try {
      const [athletes, offerings, programs] = await Promise.all([
        locator.athletesRepository.getAthletes(),
        locator.offeringsRepository.fetchOfferings(),
        locator.programsRepository.fetchPrograms(),
      ]);
      setAthletesList((athletes ?? []) as unknown as EnrollmentAthleteSelectorItem[]);
      setOfferingsList((offerings ?? []) as unknown as EnrollmentOfferingSelectorItem[]);
      setProgramsList((programs ?? []) as unknown as EnrollmentProgramSelectorItem[]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("academyEnrollments.selectorsLoadError");
      toastRef.current.error(t("academyEnrollments.selectorsLoadError"), { description: msg });
    } finally {
      setLoadingSelectors(false);
    }
  }, [canView, tenantId, repositoryOverride, locator, t]);

  const createEnrollment = useCallback(
    async (payload: CreateEnrollmentPayload) => {
      setLoading(true);
      setError(null);
      try {
        const created = await repository.createEnrollment(payload);
        setEnrollments((prev) => [created, ...prev]);
        toastRef.current.success(t("academyEnrollments.createSuccess"));
        return created;
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyEnrollments.createError");
        setError(msg);
        toastRef.current.error(t("academyEnrollments.createError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, t],
  );

  const handoffToFinance = useCallback(
    async (enrollmentId: string, payload?: FinanceHandoffPayload) => {
      setLoading(true);
      setError(null);
      try {
        const updated = await repository.handoffToFinance(enrollmentId, payload);
        setEnrollments((prev) => prev.map((e) => (e.id === enrollmentId ? updated : e)));
        if (selectedEnrollment?.id === enrollmentId) setSelectedEnrollment(updated);
        toastRef.current.success(t("academyEnrollments.handoffSuccess"));
        return updated;
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyEnrollments.handoffError");
        setError(msg);
        toastRef.current.error(t("academyEnrollments.handoffError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, selectedEnrollment, t],
  );

  const confirmExternalSettlement = useCallback(
    async (enrollmentId: string, payload: ConfirmEnrollmentExternalSettlementPayload) => {
      setLoading(true);
      setError(null);
      try {
        const updated = await repository.confirmExternalSettlement(enrollmentId, payload);
        setEnrollments((prev) => prev.map((e) => (e.id === enrollmentId ? updated : e)));
        if (selectedEnrollment?.id === enrollmentId) setSelectedEnrollment(updated);
        toastRef.current.success(t("academyEnrollments.confirmExternalSuccess"));
        return updated;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : t("academyEnrollments.confirmExternalError");
        setError(msg);
        toastRef.current.error(t("academyEnrollments.confirmExternalError"), {
          description: msg,
        });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, selectedEnrollment, t],
  );

  const activateEnrollment = useCallback(
    async (enrollmentId: string, payload?: ActivateEnrollmentPayload) => {
      setLoading(true);
      setError(null);
      try {
        const updated = await repository.activateEnrollment(enrollmentId, payload);
        setEnrollments((prev) => prev.map((e) => (e.id === enrollmentId ? updated : e)));
        if (selectedEnrollment?.id === enrollmentId) setSelectedEnrollment(updated);
        toastRef.current.success(t("academyEnrollments.activateSuccess"));
        return updated;
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyEnrollments.activateError");
        setError(msg);
        toastRef.current.error(t("academyEnrollments.activateError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, selectedEnrollment, t],
  );

  const withdrawEnrollment = useCallback(
    async (enrollmentId: string, payload?: WithdrawEnrollmentPayload) => {
      setLoading(true);
      setError(null);
      try {
        const updated = await repository.withdrawEnrollment(enrollmentId, payload);
        setEnrollments((prev) => prev.map((e) => (e.id === enrollmentId ? updated : e)));
        if (selectedEnrollment?.id === enrollmentId) setSelectedEnrollment(updated);
        toastRef.current.success(t("academyEnrollments.withdrawSuccess"));
        return updated;
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyEnrollments.withdrawError");
        setError(msg);
        toastRef.current.error(t("academyEnrollments.withdrawError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, selectedEnrollment, t],
  );

  const exportCsv = useCallback(
    (rows: AcademyEnrollment[]) => {
      downloadSanitizedCsv(
        ["ID", "Athlete", "Offering", "Date", "Status", "Billing", "Price", "Currency"],
        rows.map((e) => [
          e.id,
          e.athleteNameEn || e.athleteNameAr || "",
          e.offeringNameEn || e.offeringNameAr || "",
          e.enrollmentDate,
          e.status,
          e.billingStatus,
          e.priceAmount,
          e.priceCurrency,
        ]),
        `academy_enrollments_${new Date().toISOString().slice(0, 10)}.csv`,
      );
      toastRef.current.success(t("academyEnrollments.exportSuccess"));
    },
    [t],
  );

  useEffect(() => {
    setSelectedEnrollment(null);
    setEnrollments([]);
    setAthletesList([]);
    setOfferingsList([]);
    setProgramsList([]);
    setError(null);
  }, [tenantId]);

  useEffect(() => {
    void fetchEnrollments(
      undefined,
      undefined,
      statusFilter,
      billingFilter,
      branchFilter,
      sortBy,
      sortDirection,
    );
  }, [fetchEnrollments, statusFilter, billingFilter, branchFilter, sortBy, sortDirection]);

  useEffect(() => {
    void loadSelectors();
  }, [loadSelectors]);

  return {
    canView,
    canCreate,
    canUpdate,
    canCancel,
    canOverrideAge,
    canCommercialOverride,
    tenantId,
    language,
    enrollments,
    selectedEnrollment,
    statusFilter,
    billingFilter,
    branchFilter,
    sortBy,
    sortDirection,
    handleSortChange,
    loading,
    loadingSelectors,
    athletesList,
    offeringsList,
    programsList,
    error,
    setSelectedEnrollment,
    setStatusFilter,
    setBillingFilter,
    setBranchFilter,
    fetchEnrollments,
    createEnrollment,
    handoffToFinance,
    confirmExternalSettlement,
    activateEnrollment,
    withdrawEnrollment,
    exportCsv,
  };
}
