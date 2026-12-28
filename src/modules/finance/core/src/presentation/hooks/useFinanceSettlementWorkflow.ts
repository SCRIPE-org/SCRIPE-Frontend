"use client";

import { useCallback, useState } from "react";
import type {
  FinanceInvoiceListItem,
  FinanceLineAttributionInput,
  FinancePayment,
} from "../../domain/entities/Finance";
import { useFinanceLineSettlement } from "./useFinanceLineSettlement";

/**
 * Manages allocation & refund workflow modal/card state and line-level attribution queries
 * (`useFinanceLineSettlement`) for `useFinancePaymentsViewModel`, keeping the ViewModel under `FE-020`.
 */
export function useFinanceSettlementWorkflow({
  tenantScope,
  invoices,
  validation,
  setError,
  setNotice,
  executeAllocation,
  executeRefund,
}: {
  tenantScope: string | null;
  invoices: FinanceInvoiceListItem[];
  validation: string;
  setError: (val: string | null) => void;
  setNotice: (val: "saved" | "allocated" | "refunded" | null) => void;
  executeAllocation: (input: {
    payment: FinancePayment;
    invoiceId: string;
    numericAmount: number;
    lineAllocations?: FinanceLineAttributionInput[];
    onDone: () => void;
  }) => Promise<boolean>;
  executeRefund: (input: {
    payment: FinancePayment;
    invoiceId: string;
    numericAmount: number;
    refundReason: string;
    refundReference: string;
    lineRefunds?: FinanceLineAttributionInput[];
    onDone: () => void;
  }) => Promise<boolean>;
}) {
  const [allocatingPayment, setAllocatingPayment] = useState<FinancePayment | null>(null);
  const [allocationInvoiceId, setAllocationInvoiceId] = useState("");
  const [allocationAmount, setAllocationAmount] = useState("");
  const [allocating, setAllocating] = useState(false);

  const [refundPayment, setRefundPayment] = useState<FinancePayment | null>(null);
  const [refundInvoiceId, setRefundInvoiceId] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refundReference, setRefundReference] = useState("");
  const [refunding, setRefunding] = useState(false);

  const allocLineSettlement = useFinanceLineSettlement({
    tenantScope,
    invoiceId: allocationInvoiceId,
    mode: "allocate",
    enabled: Boolean(allocatingPayment && allocationInvoiceId),
  });
  const {
    resetLines: resetAllocLines,
    useLineAttribution: allocUseLines,
    parsedAttributions: allocParsedLines,
    lineTotalAmount: allocLineTotal,
  } = allocLineSettlement;

  const refundLineSettlement = useFinanceLineSettlement({
    tenantScope,
    invoiceId: refundInvoiceId,
    mode: "refund",
    enabled: Boolean(refundPayment && refundInvoiceId),
  });
  const {
    resetLines: resetRefundLines,
    useLineAttribution: refundUseLines,
    parsedAttributions: refundParsedLines,
    lineTotalAmount: refundLineTotal,
  } = refundLineSettlement;

  const beginAllocate = useCallback(
    (payment: FinancePayment) => {
      setAllocatingPayment(payment);
      resetAllocLines();
      const match = invoices.find(
        (inv) => inv.currencyCode === payment.currencyCode && inv.outstandingAmount > 0,
      );
      setAllocationInvoiceId(match?.id ?? "");
      const max = Math.min(
        payment.unallocatedAmount,
        match?.outstandingAmount ?? payment.unallocatedAmount,
      );
      setAllocationAmount(max > 0 ? String(max) : "");
      setError(null);
      setNotice(null);
    },
    [invoices, resetAllocLines, setError, setNotice],
  );

  const beginRefund = useCallback(
    (payment: FinancePayment, preferredInvoiceId?: string | null) => {
      setRefundPayment(payment);
      resetRefundLines();
      const match = invoices.find(
        (inv) =>
          (preferredInvoiceId && inv.id === preferredInvoiceId) ||
          inv.currencyCode === payment.currencyCode,
      );
      setRefundInvoiceId(preferredInvoiceId ?? match?.id ?? "");
      setRefundAmount(String(payment.amount));
      setRefundReason("");
      setRefundReference("");
      setError(null);
      setNotice(null);
    },
    [invoices, resetRefundLines, setError, setNotice],
  );

  const submitAllocation = useCallback(async () => {
    if (!allocatingPayment) return;
    if (allocUseLines && (allocParsedLines.length === 0 || allocLineTotal <= 0)) {
      setError(validation);
      return;
    }
    const effectiveAmount = allocUseLines ? allocLineTotal : Number(allocationAmount);
    setAllocating(true);
    try {
      await executeAllocation({
        payment: allocatingPayment,
        invoiceId: allocationInvoiceId,
        numericAmount: effectiveAmount,
        lineAllocations: allocUseLines ? allocParsedLines : undefined,
        onDone: () => {
          setAllocatingPayment(null);
          resetAllocLines();
        },
      });
    } finally {
      setAllocating(false);
    }
  }, [
    allocLineTotal,
    allocParsedLines,
    allocUseLines,
    allocatingPayment,
    allocationAmount,
    allocationInvoiceId,
    executeAllocation,
    resetAllocLines,
    setError,
    validation,
  ]);

  const submitRefund = useCallback(async () => {
    if (!refundPayment) return;
    if (refundUseLines && (refundParsedLines.length === 0 || refundLineTotal <= 0)) {
      setError(validation);
      return;
    }
    const effectiveAmount = refundUseLines ? refundLineTotal : Number(refundAmount);
    setRefunding(true);
    try {
      await executeRefund({
        payment: refundPayment,
        invoiceId: refundInvoiceId,
        numericAmount: effectiveAmount,
        refundReason,
        refundReference,
        lineRefunds: refundUseLines ? refundParsedLines : undefined,
        onDone: () => {
          setRefundPayment(null);
          resetRefundLines();
        },
      });
    } finally {
      setRefunding(false);
    }
  }, [
    executeRefund,
    refundAmount,
    refundInvoiceId,
    refundLineTotal,
    refundParsedLines,
    refundPayment,
    refundReason,
    refundReference,
    refundUseLines,
    resetRefundLines,
    setError,
    validation,
  ]);

  const handleAllocationInvoiceChange = useCallback(
    (nextId: string) => {
      setAllocationInvoiceId(nextId);
      resetAllocLines();
    },
    [resetAllocLines],
  );

  const handleRefundInvoiceChange = useCallback(
    (nextId: string) => {
      setRefundInvoiceId(nextId);
      resetRefundLines();
    },
    [resetRefundLines],
  );

  return {
    allocatingPayment,
    allocationInvoiceId,
    setAllocationInvoiceId: handleAllocationInvoiceChange,
    allocationAmount,
    setAllocationAmount,
    allocating,
    allocLineSettlement,
    beginAllocate,
    cancelAllocate: () => setAllocatingPayment(null),
    submitAllocation,
    refundPayment,
    refundInvoiceId,
    setRefundInvoiceId: handleRefundInvoiceChange,
    refundAmount,
    setRefundAmount,
    refundReason,
    setRefundReason,
    refundReference,
    setRefundReference,
    refunding,
    refundLineSettlement,
    beginRefund,
    cancelRefund: () => setRefundPayment(null),
    submitRefund,
  };
}
