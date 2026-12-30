"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { usePermission } from "@core/hooks/use-permission";
import { useNavigationFeatureEnabled } from "@core/navigation";
import { getFinanceContainer } from "../../../di";
import { FINANCE_PERMISSIONS } from "../../../permission-constants";
import { useFinancePaymentOperations } from "../hooks/useFinancePaymentOperations";
import { useFinanceScopeOptions } from "../hooks/useFinanceScopeOptions";
import { useFinanceSettlementWorkflow } from "../hooks/useFinanceSettlementWorkflow";
import { financeKeys } from "../utils/financeKeys";

/** Options for {@link useFinancePaymentsViewModel}. */
export interface FinancePaymentsViewModelOptions {
  initialInvoiceId?: string | null;
  initialPaymentId?: string | null;
  initialAction?: "record" | "refund" | "allocate" | null;
  messages: {
    fallbackError: string;
    validation: string;
    allocationPending: (paymentNumber: string) => string;
    receiptPending: (paymentNumber: string) => string;
  };
}

/**
 * ViewModel for `/finance/payments`.
 * Coordinates tenant-scoped invoice & payment queries, Branch/Site/Department filters,
 * standalone or invoice-linked payment recording, line-level allocation & refund plans,
 * and append-only payment timelines.
 */
export function useFinancePaymentsViewModel({
  initialInvoiceId,
  initialPaymentId,
  initialAction,
  messages,
}: FinancePaymentsViewModelOptions) {
  const { financeRepository, scopeLookupRepository } = getFinanceContainer();
  const canView = usePermission(FINANCE_PERMISSIONS.PAYMENTS_VIEW);
  const canViewInvoices = usePermission(FINANCE_PERMISSIONS.RECEIVABLES_VIEW);
  const canCreatePayment = usePermission(FINANCE_PERMISSIONS.PAYMENTS_CREATE);
  const canUpdateAllocations = usePermission(FINANCE_PERMISSIONS.PAYMENT_ALLOCATIONS_UPDATE);
  const canRecord = canCreatePayment && canUpdateAllocations;
  const canIssueReceipt = usePermission(FINANCE_PERMISSIONS.RECEIPTS_CREATE);
  const canRefund = usePermission(FINANCE_PERMISSIONS.REFUNDS_APPROVE);
  const canSearchContacts = usePermission(SYSTEM_PERMISSIONS.CONTACT_VIEW);
  const { validation } = messages;

  const venueEnabled = useNavigationFeatureEnabled({
    workspaceKey: "venue",
    featureFlag: "Venue.Enabled",
    routePrefixes: ["/venue/resources"],
    fallbackWhenUnloadedAndUnauthenticated: false,
  });

  const [branchFilter, setBranchFilter] = useState("");
  const [siteFilter, setSiteFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [timelinePaymentId, setTimelinePaymentId] = useState<string | null>(null);
  const autoAppliedRef = useRef(false);

  const scopeOptions = useFinanceScopeOptions(branchFilter);
  const tenantScope = scopeOptions.tenantScope;

  const listFilter = useMemo(
    () => ({
      page: 1,
      pageSize: 50,
      branchId: branchFilter || undefined,
      siteId: siteFilter || undefined,
      departmentId: departmentFilter || undefined,
    }),
    [branchFilter, departmentFilter, siteFilter],
  );

  const paymentsQuery = useQuery({
    queryKey: financeKeys.payments(tenantScope ?? "none", listFilter),
    queryFn: () => financeRepository.getPayments(listFilter),
    enabled: Boolean(tenantScope) && canView,
  });

  const invoicesQuery = useQuery({
    queryKey: financeKeys.invoices(tenantScope ?? "none", listFilter),
    queryFn: () => financeRepository.getInvoices(listFilter),
    enabled: Boolean(tenantScope) && canView && canViewInvoices,
  });

  const timelineQuery = useQuery({
    queryKey: financeKeys.paymentTimeline(tenantScope ?? "none", timelinePaymentId ?? ""),
    queryFn: () => financeRepository.getPaymentTimeline(timelinePaymentId!),
    enabled: Boolean(tenantScope) && canView && Boolean(timelinePaymentId),
  });

  const invoiceItems = invoicesQuery.data?.items;
  const paymentItems = paymentsQuery.data?.items;
  const invoices = useMemo(() => invoiceItems ?? [], [invoiceItems]);
  const payments = useMemo(() => paymentItems ?? [], [paymentItems]);

  const ops = useFinancePaymentOperations({
    tenantScope,
    canCreatePayment,
    canAllocate: canUpdateAllocations,
    canIssueReceipt,
    canRefund,
    invoices,
    messages,
  });
  const {
    setError,
    setNotice,
    selectInvoice,
    executeAllocation,
    executeRefund,
    contactSearch,
    standaloneMode,
  } = ops;

  const contactsQuery = useQuery({
    queryKey: financeKeys.contacts(tenantScope ?? "none", contactSearch.trim()),
    queryFn: () => scopeLookupRepository.searchContacts(contactSearch),
    enabled: Boolean(tenantScope) && canSearchContacts && (standaloneMode || !canUpdateAllocations),
  });

  const workflow = useFinanceSettlementWorkflow({
    tenantScope,
    invoices,
    validation,
    setError,
    setNotice,
    executeAllocation,
    executeRefund,
  });
  const { beginRefund } = workflow;

  useEffect(() => {
    if (autoAppliedRef.current || invoices.length === 0) return;
    if (initialAction === "refund" && initialPaymentId && payments.length > 0) {
      const target = payments.find((p) => p.id === initialPaymentId);
      if (target) {
        autoAppliedRef.current = true;
        const timer = setTimeout(() => beginRefund(target, initialInvoiceId), 0);
        return () => clearTimeout(timer);
      }
    }
    if (initialInvoiceId && invoices.some((inv) => inv.id === initialInvoiceId)) {
      autoAppliedRef.current = true;
      const timer = setTimeout(() => selectInvoice(initialInvoiceId), 0);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [
    beginRefund,
    initialAction,
    initialInvoiceId,
    initialPaymentId,
    invoices,
    payments,
    selectInvoice,
  ]);

  return {
    canView,
    canCreatePayment,
    canAllocate: canUpdateAllocations,
    canRecord,
    canIssueReceipt,
    canRefund,
    canSearchContacts,
    venueEnabled,
    scopeOptions,
    branchFilter,
    setBranchFilter: (val: string) => {
      setBranchFilter(val);
      setDepartmentFilter("");
    },
    siteFilter,
    setSiteFilter,
    departmentFilter,
    setDepartmentFilter,
    resetScope: () => {
      setBranchFilter("");
      setSiteFilter("");
      setDepartmentFilter("");
    },
    loading: paymentsQuery.isLoading,
    refetch: paymentsQuery.refetch,
    invoices,
    payments,
    contacts: contactsQuery.data ?? [],
    contactsLoading: contactsQuery.isFetching,
    timeline: timelineQuery.data ?? null,
    timelineLoading: timelineQuery.isLoading,
    openTimeline: setTimelinePaymentId,
    closeTimeline: () => setTimelinePaymentId(null),
    ...ops,
    ...workflow,
  };
}
