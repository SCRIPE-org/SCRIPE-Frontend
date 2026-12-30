"use client";

import { useCallback, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getFinanceContainer } from "../../../di";
import type {
  FinanceInvoiceListItem,
  FinanceContactLookupOption,
  FinancePaymentMethod,
  FinanceScopeLevel,
} from "../../domain/entities/Finance";
import { financeKeys } from "../utils/financeKeys";
import { buildRecordPaymentDraft } from "../utils/financePaymentPayload";
import { useFinanceSettlementActions } from "./useFinanceSettlementActions";

function getIntentKey(
  keyRef: { current: { fingerprint: string; key: string } | null },
  fingerprint: string,
): string {
  if (keyRef.current?.fingerprint !== fingerprint) {
    keyRef.current = { fingerprint, key: crypto.randomUUID() };
  }
  return keyRef.current.key;
}

/** Input options for {@link useFinancePaymentOperations}. */
export interface UseFinancePaymentOperationsOptions {
  tenantScope: string | null;
  canCreatePayment: boolean;
  canAllocate: boolean;
  canIssueReceipt: boolean;
  canRefund: boolean;
  invoices: FinanceInvoiceListItem[];
  messages: {
    fallbackError: string;
    validation: string;
    allocationPending: (paymentNumber: string) => string;
    receiptPending: (paymentNumber: string) => string;
  };
}

/**
 * Handles idempotent manual/external payment recording and composes `useFinanceSettlementActions`
 * for line/header allocations and refunds in `useFinancePaymentsViewModel`.
 */
export function useFinancePaymentOperations({
  tenantScope,
  canCreatePayment,
  canAllocate,
  canIssueReceipt,
  canRefund,
  invoices,
  messages,
}: UseFinancePaymentOperationsOptions) {
  const { financeRepository } = getFinanceContainer();
  const queryClient = useQueryClient();
  const { fallbackError, validation, allocationPending, receiptPending } = messages;

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<"saved" | "allocated" | "refunded" | null>(null);

  const [selectedInvoiceId, setSelectedInvoiceId] = useState("");
  const [standaloneMode, setStandaloneMode] = useState(false);
  const [contactSearch, setContactSearch] = useState("");
  const [selectedContact, setSelectedContact] = useState<FinanceContactLookupOption | null>(null);
  const [manualContactId, setManualContactId] = useState("");
  const [currencyCode, setCurrencyCode] = useState("USD");
  const [scopeLevel, setScopeLevel] = useState<FinanceScopeLevel>("Tenant");
  const [recordBranchId, setRecordBranchId] = useState("");
  const [recordSiteId, setRecordSiteId] = useState("");
  const [recordDepartmentId, setRecordDepartmentId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<FinancePaymentMethod>("Cash");
  const [reference, setReference] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const recordKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const autoAllocKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const receiptKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);

  const invalidateFinance = useMutation({
    mutationFn: async () => {
      if (tenantScope) {
        await queryClient.invalidateQueries({ queryKey: financeKeys.all(tenantScope) });
      }
    },
  });
  const { mutateAsync: runInvalidate } = invalidateFinance;

  const settlementActions = useFinanceSettlementActions({
    tenantScope,
    canAllocate,
    canIssueReceipt,
    canRefund,
    invoices,
    fallbackError,
    validation,
    receiptPending,
    setError,
    setNotice,
  });

  const selectedInvoice = invoices.find((inv) => inv.id === selectedInvoiceId) ?? null;

  const selectInvoice = useCallback(
    (invoiceId: string) => {
      setSelectedInvoiceId(invoiceId);
      const found = invoices.find((item) => item.id === invoiceId);
      if (found) {
        setAmount(String(found.outstandingAmount));
        setCurrencyCode(found.currencyCode || "USD");
      } else {
        setAmount("");
      }
    },
    [invoices],
  );

  const submitRecordPayment = useCallback(async () => {
    const numericAmount = Number(amount);
    const effectiveStandalone = standaloneMode || !canAllocate;
    const normalizedCurrency = (
      effectiveStandalone ? currencyCode : (selectedInvoice?.currencyCode ?? currencyCode)
    )
      .trim()
      .toUpperCase();
    const standaloneContactId = (selectedContact?.id ?? manualContactId).trim();

    if (
      !canCreatePayment ||
      !reason.trim() ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0 ||
      !/^[A-Z]{3}$/.test(normalizedCurrency) ||
      (!effectiveStandalone &&
        (!selectedInvoice || numericAmount > selectedInvoice.outstandingAmount)) ||
      (effectiveStandalone && !standaloneContactId)
    ) {
      setError(validation);
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const { payload, fingerprint } = await buildRecordPaymentDraft({
        effectiveStandalone,
        selectedInvoice,
        standaloneContactId,
        normalizedCurrency,
        method,
        numericAmount,
        externalReference: reference.trim() || null,
        reason: reason.trim(),
        scopeLevel,
        recordBranchId,
        recordSiteId,
        recordDepartmentId,
        fetchInvoiceDetail: (id) => financeRepository.getInvoiceById(id),
      });

      const payment = await financeRepository.recordPayment({
        ...payload,
        idempotencyKey: getIntentKey(recordKeyRef, fingerprint),
      });

      if (!effectiveStandalone && selectedInvoice && canAllocate) {
        try {
          await financeRepository.allocatePayment(payment.id, {
            invoiceId: selectedInvoice.id,
            amount: numericAmount,
            idempotencyKey: getIntentKey(
              autoAllocKeyRef,
              JSON.stringify([payment.id, selectedInvoice.id, numericAmount]),
            ),
          });
        } catch {
          setError(allocationPending(payment.paymentNumber));
          return;
        }
        if (canIssueReceipt) {
          try {
            await financeRepository.issueReceipt(
              payment.id,
              getIntentKey(receiptKeyRef, payment.id),
            );
          } catch {
            setError(receiptPending(payment.paymentNumber));
            return;
          }
        }
      }

      setNotice("saved");
      setAmount("");
      setReference("");
      setReason("");
      recordKeyRef.current = null;
      autoAllocKeyRef.current = null;
      receiptKeyRef.current = null;
      await runInvalidate();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : fallbackError);
    } finally {
      setSaving(false);
    }
  }, [
    allocationPending,
    amount,
    canAllocate,
    canCreatePayment,
    canIssueReceipt,
    currencyCode,
    fallbackError,
    financeRepository,
    manualContactId,
    method,
    reason,
    receiptPending,
    recordBranchId,
    recordDepartmentId,
    recordSiteId,
    reference,
    runInvalidate,
    scopeLevel,
    selectedInvoice,
    selectedContact,
    standaloneMode,
    validation,
  ]);

  return {
    error,
    setError,
    notice,
    setNotice,
    selectedInvoiceId,
    selectedInvoice,
    selectInvoice,
    standaloneMode,
    setStandaloneMode,
    contactSearch,
    setContactSearch,
    selectedContact,
    setSelectedContact,
    manualContactId,
    setManualContactId,
    currencyCode,
    setCurrencyCode,
    scopeLevel,
    setScopeLevel,
    recordBranchId,
    setRecordBranchId: (next: string) => {
      setRecordBranchId(next);
      setRecordDepartmentId("");
    },
    recordSiteId,
    setRecordSiteId,
    recordDepartmentId,
    setRecordDepartmentId,
    amount,
    setAmount,
    method,
    setMethod,
    reference,
    setReference,
    reason,
    setReason,
    saving,
    submitRecordPayment,
    ...settlementActions,
  };
}
