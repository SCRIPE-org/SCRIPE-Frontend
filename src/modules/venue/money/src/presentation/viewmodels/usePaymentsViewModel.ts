// FILE-EXCEPTION: rule bypass for existing large file
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getVenueContainer } from "@modules/venue/di";
import type { MoneyInvoice, MoneyPayment, MoneyPaymentTimeline } from "../../domain/entities/Money";

/**
 * Documentation for const
 */
export const MANUAL_PAYMENT_METHODS = ["Cash", "Card", "POS", "BankTransfer", "Other"] as const;
type ManualPaymentMethod = (typeof MANUAL_PAYMENT_METHODS)[number];

/**
 * Documentation for module export
 */
export interface PaymentsViewModelMessages {
  fallbackError: string;
  validation: string;
  allocationPending: (paymentNumber: string) => string;
  receiptPending: (paymentNumber: string) => string;
}

/**
 * Returns the same idempotency key while a business intent is retried, and rotates it when the
 * request fingerprint changes.
 */
function getIntentKey(
  keyRef: { current: { fingerprint: string; key: string } | null },
  fingerprint: string,
): string {
  if (keyRef.current?.fingerprint !== fingerprint) {
    keyRef.current = { fingerprint, key: crypto.randomUUID() };
  }
  return keyRef.current.key;
}

/**
 * Documentation for module export
 */
export interface PaymentsViewModelOptions {
  canView: boolean;
  canRecord: boolean;
  canIssueReceipt: boolean;
  canRefund: boolean;
  initialInvoiceId?: string | null;
  initialPaymentId?: string | null;
  initialReservationId?: string | null;
  initialAction?: "record" | "refund" | "allocate" | null;
  messages: PaymentsViewModelMessages;
}

/**
 * Documentation for usePaymentsViewModel
 */
export function usePaymentsViewModel({
  canView,
  canRecord,
  canIssueReceipt,
  canRefund,
  initialInvoiceId,
  initialPaymentId,
  initialReservationId,
  initialAction,
  messages,
}: PaymentsViewModelOptions) {
  const { moneyRepository } = getVenueContainer();
  const [invoices, setInvoices] = useState<MoneyInvoice[] | null>(null);
  const [payments, setPayments] = useState<MoneyPayment[] | null>(null);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<ManualPaymentMethod>("Cash");
  const [reference, setReference] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [refundPayment, setRefundPayment] = useState<MoneyPayment | null>(null);
  const [refundInvoiceId, setRefundInvoiceId] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refundReference, setRefundReference] = useState("");
  const [refunding, setRefunding] = useState(false);
  const [allocatingPayment, setAllocatingPayment] = useState<MoneyPayment | null>(null);
  const [allocationInvoiceId, setAllocationInvoiceId] = useState("");
  const [allocationAmount, setAllocationAmount] = useState("");
  const [allocating, setAllocating] = useState(false);
  const [timeline, setTimeline] = useState<MoneyPaymentTimeline | null>(null);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [paymentDateFilter, setPaymentDateFilter] = useState<"all" | "today" | "days7">("all");
  const recordIntentKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const allocationIntentKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const receiptIntentKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const refundIntentKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const autoTriggeredRef = useRef(false);

  const load = useCallback(
    async (preserveError = false) => {
      if (!preserveError) setError(null);
      try {
        const [invoicePage, paymentPage] = await Promise.all([
          moneyRepository.getInvoices(),
          moneyRepository.getPayments(),
        ]);
        setInvoices(invoicePage.items);
        setPayments(paymentPage.items);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : messages.fallbackError);
      }
    },
    [messages.fallbackError, moneyRepository],
  );

  useEffect(() => {
    if (canView) {
      void Promise.resolve().then(() => {
        void load();
      });
    }
  }, [canView, load]);

  useEffect(() => {
    if (!initialInvoiceId || !invoices?.some((invoice) => invoice.id === initialInvoiceId)) return;
    void Promise.resolve().then(() => {
      setSelectedInvoiceId(initialInvoiceId);
      const invoice = invoices.find((item) => item.id === initialInvoiceId);
      setAmount(invoice ? String(invoice.outstandingAmount) : "");
    });
  }, [initialInvoiceId, invoices]);

  const selectedInvoice = invoices?.find((invoice) => invoice.id === selectedInvoiceId) ?? null;
  const invoiceOptions = useMemo(
    () =>
      (invoices ?? [])
        .filter((invoice) => invoice.outstandingAmount > 0)
        .map((invoice) => ({
          value: invoice.id,
          label: `${invoice.invoiceNumber} — ${invoice.currencyCode} ${invoice.outstandingAmount}`,
        })),
    [invoices],
  );

  const selectInvoice = useCallback(
    (invoiceId: string) => {
      setSelectedInvoiceId(invoiceId);
      const invoice = invoices?.find((item) => item.id === invoiceId);
      setAmount(invoice ? String(invoice.outstandingAmount) : "");
    },
    [invoices],
  );

  const submit = useCallback(async () => {
    const numericAmount = Number(amount);
    if (
      !canRecord ||
      !selectedInvoice ||
      !reason.trim() ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0 ||
      numericAmount > selectedInvoice.outstandingAmount
    ) {
      setError(messages.validation);
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const externalReference = reference.trim() || null;
      const paymentFingerprint = JSON.stringify([
        selectedInvoice.id,
        selectedInvoice.payerContactId,
        selectedInvoice.reservationId,
        selectedInvoice.schedulableResourceId,
        selectedInvoice.currencyCode,
        method,
        numericAmount,
        externalReference,
        reason.trim(),
      ]);
      const payment = await moneyRepository.recordPayment({
        payerContactId: selectedInvoice.payerContactId,
        reservationId: selectedInvoice.reservationId,
        schedulableResourceId: selectedInvoice.schedulableResourceId,
        facilityResourceProfileId: null,
        method,
        currencyCode: selectedInvoice.currencyCode,
        amount: numericAmount,
        idempotencyKey: getIntentKey(recordIntentKeyRef, paymentFingerprint),
        externalReference,
        reason: reason.trim(),
      });
      const allocationFingerprint = JSON.stringify([payment.id, selectedInvoice.id, numericAmount]);
      const allocationKey = getIntentKey(allocationIntentKeyRef, allocationFingerprint);
      let recoveryError: string | null = null;
      try {
        await moneyRepository.allocatePayment(
          payment.id,
          selectedInvoice.id,
          numericAmount,
          allocationKey,
        );
      } catch {
        recoveryError = messages.allocationPending(payment.paymentNumber);
      }
      if (!recoveryError && canIssueReceipt) {
        try {
          await moneyRepository.issueReceipt(
            payment.id,
            getIntentKey(receiptIntentKeyRef, payment.id),
          );
        } catch {
          recoveryError = messages.receiptPending(payment.paymentNumber);
        }
      }
      if (recoveryError) {
        setError(recoveryError);
        return;
      }
      setNotice("saved");
      await load(true);
      setAmount("");
      setReference("");
      setReason("");
      recordIntentKeyRef.current = null;
      allocationIntentKeyRef.current = null;
      receiptIntentKeyRef.current = null;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : messages.fallbackError);
    } finally {
      setSaving(false);
    }
  }, [
    amount,
    canIssueReceipt,
    canRecord,
    load,
    messages,
    method,
    moneyRepository,
    reason,
    reference,
    selectedInvoice,
  ]);

  const refundCurrencyCode = refundPayment?.currencyCode;
  const refundInvoiceOptions = useMemo(
    () =>
      (invoices ?? [])
        .filter((invoice) => invoice.currencyCode === refundCurrencyCode)
        .map((invoice) => ({
          value: invoice.id,
          label: `${invoice.invoiceNumber} — ${invoice.currencyCode} ${invoice.effectiveTotalAmount}`,
        })),
    [invoices, refundCurrencyCode],
  );

  const beginRefund = useCallback(
    (payment: MoneyPayment, preferredInvoiceId?: string | null) => {
      setRefundPayment(payment);
      const matchingInvoice = invoices?.find(
        (invoice) =>
          (preferredInvoiceId && invoice.id === preferredInvoiceId) ||
          (invoice.reservationId === payment.reservationId &&
            invoice.currencyCode === payment.currencyCode),
      );
      setRefundInvoiceId(preferredInvoiceId ?? matchingInvoice?.id ?? "");
      setRefundAmount(String(payment.amount));
      setRefundReason("");
      setRefundReference("");
      setError(null);
      setNotice(null);
    },
    [invoices],
  );

  const submitRefund = useCallback(async () => {
    const numericAmount = Number(refundAmount);
    if (
      !canRefund ||
      !refundPayment ||
      !refundInvoiceId ||
      !refundReason.trim() ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0 ||
      numericAmount > refundPayment.amount
    ) {
      setError(messages.validation);
      return;
    }
    setRefunding(true);
    setError(null);
    setNotice(null);
    try {
      const externalReference = refundReference.trim() || null;
      const refundFingerprint = JSON.stringify([
        refundPayment.id,
        refundInvoiceId,
        numericAmount,
        refundReason.trim(),
        externalReference,
      ]);
      await moneyRepository.refundPayment(refundPayment.id, {
        invoiceId: refundInvoiceId,
        amount: numericAmount,
        idempotencyKey: getIntentKey(refundIntentKeyRef, refundFingerprint),
        reason: refundReason.trim(),
        externalReference,
      });
      setNotice("refunded");
      setRefundPayment(null);
      refundIntentKeyRef.current = null;
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : messages.fallbackError);
    } finally {
      setRefunding(false);
    }
  }, [
    canRefund,
    load,
    messages,
    moneyRepository,
    refundAmount,
    refundInvoiceId,
    refundPayment,
    refundReason,
    refundReference,
  ]);

  const allocatingCurrencyCode = allocatingPayment?.currencyCode;
  const allocationInvoiceOptions = useMemo(
    () =>
      (invoices ?? [])
        .filter(
          (invoice) =>
            invoice.currencyCode === allocatingCurrencyCode && invoice.outstandingAmount > 0,
        )
        .map((invoice) => ({
          value: invoice.id,
          label: `${invoice.invoiceNumber} — ${invoice.currencyCode} ${invoice.outstandingAmount}`,
        })),
    [invoices, allocatingCurrencyCode],
  );

  const beginAllocate = useCallback(
    (payment: MoneyPayment) => {
      setAllocatingPayment(payment);
      const matchingInvoice = invoices?.find(
        (invoice) =>
          invoice.reservationId === payment.reservationId &&
          invoice.currencyCode === payment.currencyCode &&
          invoice.outstandingAmount > 0,
      );
      const defaultInvoice =
        matchingInvoice ??
        invoices?.find(
          (invoice) =>
            invoice.currencyCode === payment.currencyCode && invoice.outstandingAmount > 0,
        );
      setAllocationInvoiceId(defaultInvoice?.id ?? "");
      const maxAllocatable = Math.min(
        payment.unallocatedAmount,
        defaultInvoice?.outstandingAmount ?? payment.unallocatedAmount,
      );
      setAllocationAmount(maxAllocatable > 0 ? String(maxAllocatable) : "");
      setError(null);
      setNotice(null);
    },
    [invoices],
  );

  const cancelAllocate = useCallback(() => {
    setAllocatingPayment(null);
    setAllocationInvoiceId("");
    setAllocationAmount("");
  }, []);

  const submitAllocation = useCallback(async () => {
    const numericAmount = Number(allocationAmount);
    if (
      !canRecord ||
      !allocatingPayment ||
      !allocationInvoiceId ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0 ||
      numericAmount > allocatingPayment.unallocatedAmount
    ) {
      setError(messages.validation);
      return;
    }
    const targetInvoice = invoices?.find((inv) => inv.id === allocationInvoiceId);
    if (!targetInvoice || numericAmount > targetInvoice.outstandingAmount) {
      setError(messages.validation);
      return;
    }

    setAllocating(true);
    setError(null);
    setNotice(null);
    try {
      const allocationFingerprint = JSON.stringify([
        allocatingPayment.id,
        allocationInvoiceId,
        numericAmount,
      ]);
      await moneyRepository.allocatePayment(
        allocatingPayment.id,
        allocationInvoiceId,
        numericAmount,
        getIntentKey(allocationIntentKeyRef, allocationFingerprint),
      );
      if (canIssueReceipt) {
        try {
          await moneyRepository.issueReceipt(
            allocatingPayment.id,
            getIntentKey(receiptIntentKeyRef, allocatingPayment.id),
          );
        } catch {
          setError(messages.receiptPending(allocatingPayment.paymentNumber));
          return;
        }
      }
      setNotice("allocated");
      setAllocatingPayment(null);
      allocationIntentKeyRef.current = null;
      receiptIntentKeyRef.current = null;
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : messages.fallbackError);
    } finally {
      setAllocating(false);
    }
  }, [
    allocationAmount,
    allocationInvoiceId,
    allocatingPayment,
    canIssueReceipt,
    canRecord,
    invoices,
    load,
    messages,
    moneyRepository,
  ]);

  const openTimeline = useCallback(
    async (paymentId: string) => {
      setTimelineLoading(true);
      setError(null);
      try {
        setTimeline(await moneyRepository.getPaymentTimeline(paymentId));
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : messages.fallbackError);
      } finally {
        setTimelineLoading(false);
      }
    },
    [messages.fallbackError, moneyRepository],
  );

  const filteredPayments = useMemo(() => {
    if (!payments) return null;
    let list = payments;
    if (initialReservationId) {
      list = list.filter((p) => p.reservationId === initialReservationId);
    }
    if (paymentDateFilter === "all") return list;
    const now = new Date();
    if (paymentDateFilter === "today") {
      const startOfDay = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
      ).getTime();
      return list.filter((p) => new Date(p.recordedAtUtc).getTime() >= startOfDay);
    }
    if (paymentDateFilter === "days7") {
      const startOf7Days = now.getTime() - 7 * 24 * 60 * 60 * 1000;
      return list.filter((p) => new Date(p.recordedAtUtc).getTime() >= startOf7Days);
    }
    return list;
  }, [payments, paymentDateFilter, initialReservationId]);

  useEffect(() => {
    if (autoTriggeredRef.current) return;
    if (!payments || payments.length === 0) return;
    if (initialAction === "refund" && initialPaymentId) {
      const targetPayment = payments.find((p) => p.id === initialPaymentId);
      if (targetPayment && targetPayment.status !== "Refunded") {
        autoTriggeredRef.current = true;
        beginRefund(targetPayment, initialInvoiceId);
      }
      return;
    }
    if (initialPaymentId && (!initialAction || initialAction === "allocate")) {
      const targetPayment = payments.find((p) => p.id === initialPaymentId);
      if (targetPayment && targetPayment.unallocatedAmount > 0) {
        autoTriggeredRef.current = true;
        beginAllocate(targetPayment);
      }
    }
  }, [initialAction, initialPaymentId, initialInvoiceId, payments, beginRefund, beginAllocate]);

  return {
    invoices,
    payments,
    filteredPayments,
    paymentDateFilter,
    setPaymentDateFilter,
    loading: invoices === null || payments === null,
    selectedInvoice,
    selectedInvoiceId,
    amount,
    method,
    reference,
    reason,
    error,
    notice,
    saving,
    refundPayment,
    refundInvoiceId,
    refundAmount,
    refundReason,
    refundReference,
    refunding,
    allocatingPayment,
    allocationInvoiceId,
    allocationAmount,
    allocating,
    allocationInvoiceOptions,
    timeline,
    timelineLoading,
    refundInvoiceOptions,
    invoiceOptions,
    load,
    selectInvoice,
    setAmount,
    setMethod,
    setReference,
    setReason,
    submit,
    beginRefund,
    setRefundInvoiceId,
    setRefundAmount,
    setRefundReason,
    setRefundReference,
    submitRefund,
    beginAllocate,
    cancelAllocate,
    setAllocationInvoiceId,
    setAllocationAmount,
    submitAllocation,
    openTimeline,
    closeTimeline: () => setTimeline(null),
  };
}
