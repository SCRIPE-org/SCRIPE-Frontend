"use client";

import { useLayoutEffect, useMemo, useState, useCallback, useEffect, useRef } from "react";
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
  useLayoutEffect(() => {
    toastRef.current = toast;
  }, [toast]);
  const [tenantId, userId] = useAcademyScope();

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

  const [pendingWrites, setPendingWrites] = useState(0);
  const access = useMemo(
    () => ({
      tenantId,
      userId,
      canView,
      canCreate,
      canUpdate,
      canCancel,
      canOverrideAge,
      canCommercialOverride,
      repository,
    }),
    [
      tenantId,
      userId,
      canView,
      canCreate,
      canUpdate,
      canCancel,
      canOverrideAge,
      canCommercialOverride,
      repository,
    ],
  );
  const current = useRef<typeof access | null>(null);
  const writeVersion = useRef(0);
  const listRequest = useRef(0);
  const selectorRequest = useRef(0);
  useLayoutEffect(() => {
    current.current = access;
    return () => {
      current.current = null;
    };
  }, [access]);
  const [previous, setPrevious] = useState(access);
  if (previous !== access) {
    setPrevious(access);
    setLoading(false);
    setPendingWrites(0);
    setLoadingSelectors(false);
    setSelectedEnrollment(null);
    setEnrollments([]);
    setAthletesList([]);
    setOfferingsList([]);
    setProgramsList([]);
    setError(null);
  }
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
      if (current.current !== access || !access.canView || !access.tenantId) return;
      const request = ++listRequest.current;
      const isCurrent = () => current.current === access && request === listRequest.current;

      setLoading(true);
      setError(null);
      try {
        // A write that finishes mid-read invalidates that snapshot. Repeat only the latest query.
        while (isCurrent()) {
          const version = writeVersion.current;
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
          if (version !== writeVersion.current) continue;
          if (isCurrent()) setEnrollments(data);
          break;
        }
      } catch (err) {
        if (!isCurrent()) return;
        const msg = err instanceof Error ? err.message : t("academyEnrollments.loadError");
        setError(msg);
        toastRef.current.error(t("academyEnrollments.loadError"), { description: msg });
      } finally {
        if (isCurrent()) setLoading(false);
      }
    },
    [access, repository, branchFilter, t, sortBy, sortDirection],
  );

  const loadSelectors = useCallback(async () => {
    if (current.current !== access || !access.canView || !access.tenantId || repositoryOverride)
      return;
    const request = ++selectorRequest.current;
    const isCurrent = () => current.current === access && request === selectorRequest.current;
    setLoadingSelectors(true);
    try {
      const [athletes, offerings, programs] = await Promise.all([
        locator.athletesRepository.getAthletes(),
        locator.offeringsRepository.fetchOfferings(),
        locator.programsRepository.fetchPrograms(),
      ]);
      if (!isCurrent()) return;
      setAthletesList((athletes ?? []) as unknown as EnrollmentAthleteSelectorItem[]);
      setOfferingsList((offerings ?? []) as unknown as EnrollmentOfferingSelectorItem[]);
      setProgramsList((programs ?? []) as unknown as EnrollmentProgramSelectorItem[]);
    } catch (err) {
      if (!isCurrent()) return;
      const msg = err instanceof Error ? err.message : t("academyEnrollments.selectorsLoadError");
      toastRef.current.error(t("academyEnrollments.selectorsLoadError"), { description: msg });
    } finally {
      if (isCurrent()) setLoadingSelectors(false);
    }
  }, [access, repositoryOverride, locator, t]);

  const mutate = useCallback(
    async (
      allowed: boolean,
      execute: () => Promise<AcademyEnrollment>,
      success: string,
      failure: string,
      id?: string,
    ) => {
      if (current.current !== access || !access.tenantId || !access.canView || !allowed)
        throw new DOMException("Enrollment action unavailable", "AbortError");
      setPendingWrites((n) => n + 1);
      setError(null);
      try {
        const row = await execute();
        if (current.current !== access)
          throw new DOMException("Enrollment context changed", "AbortError");

        writeVersion.current++;
        setEnrollments((prev) =>
          id === undefined
            ? [row, ...prev.filter((e) => e.id !== row.id)]
            : prev.map((e) => (e.id === id ? row : e)),
        );
        if (id !== undefined) setSelectedEnrollment((prev) => (prev?.id === id ? row : prev));
        toastRef.current.success(t(success));
        return row;
      } catch (err) {
        if (current.current !== access)
          throw new DOMException("Enrollment context changed", "AbortError");
        const msg = err instanceof Error ? err.message : t(failure);
        setError(msg);
        toastRef.current.error(t(failure), { description: msg });
        throw err;
      } finally {
        if (current.current === access) setPendingWrites((n) => n - 1);
      }
    },
    [access, t],
  );
  const createEnrollment = useCallback(
    async (payload: CreateEnrollmentPayload) =>
      mutate(
        access.canCreate && (!payload.ageOverrideJustification || access.canOverrideAge),
        () => repository.createEnrollment(payload),
        "academyEnrollments.createSuccess",
        "academyEnrollments.createError",
      ),
    [mutate, access, repository],
  );
  const handoffToFinance = useCallback(
    async (enrollmentId: string, payload?: FinanceHandoffPayload) =>
      mutate(
        access.canUpdate,
        () => repository.handoffToFinance(enrollmentId, payload),
        "academyEnrollments.handoffSuccess",
        "academyEnrollments.handoffError",
        enrollmentId,
      ),
    [mutate, access, repository],
  );
  const confirmExternalSettlement = useCallback(
    async (enrollmentId: string, payload: ConfirmEnrollmentExternalSettlementPayload) =>
      mutate(
        access.canUpdate,
        () => repository.confirmExternalSettlement(enrollmentId, payload),
        "academyEnrollments.confirmExternalSuccess",
        "academyEnrollments.confirmExternalError",
        enrollmentId,
      ),
    [mutate, access, repository],
  );
  const activateEnrollment = useCallback(
    async (enrollmentId: string, payload?: ActivateEnrollmentPayload) =>
      mutate(
        access.canUpdate &&
          (!(payload?.commercialExceptionReason || payload?.commercialExceptionJustification) ||
            access.canCommercialOverride),
        () => repository.activateEnrollment(enrollmentId, payload),
        "academyEnrollments.activateSuccess",
        "academyEnrollments.activateError",
        enrollmentId,
      ),
    [mutate, access, repository],
  );
  const withdrawEnrollment = useCallback(
    async (enrollmentId: string, payload?: WithdrawEnrollmentPayload) =>
      mutate(
        access.canCancel,
        () => repository.withdrawEnrollment(enrollmentId, payload),
        "academyEnrollments.withdrawSuccess",
        "academyEnrollments.withdrawError",
        enrollmentId,
      ),
    [mutate, access, repository],
  );
  const exportCsv = useCallback(
    (rows: AcademyEnrollment[]) => {
      if (current.current !== access || !access.canView || !access.tenantId) return;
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
    [access, t],
  );

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      void fetchEnrollments(
        undefined,
        undefined,
        statusFilter,
        billingFilter,
        branchFilter,
        sortBy,
        sortDirection,
      );
    });
    return () => {
      cancelled = true;
    };
  }, [fetchEnrollments, statusFilter, billingFilter, branchFilter, sortBy, sortDirection]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void loadSelectors();
    });
    return () => {
      cancelled = true;
    };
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
    loading: loading || pendingWrites > 0,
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
