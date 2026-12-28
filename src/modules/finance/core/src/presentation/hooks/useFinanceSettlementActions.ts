"use client";

import { useCallback, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getFinanceContainer } from "../../../di";
import type {
  FinanceInvoiceListItem,
  FinanceLineAttributionInput,
  FinancePayment,
} from "../../domain/entities/Finance";
import { financeKeys } from "../utils/financeKeys";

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
 * Encapsulates idempotent payment allocation (`lineAllocations`) and refund (`lineRefunds`)
 * mutations for `useFinancePaymentsViewModel`.
 */
export function useFinanceSettlementActions({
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
}: {
  tenantScope: string | null;
  canAllocate: boolean;
  canIssueReceipt: boolean;
  canRefund: boolean;
  invoices: FinanceInvoiceListItem[];
  fallbackError: string;
  validation: string;
  receiptPending: (paymentNumber: string) => string;
  setError: (val: string | null) => void;
  setNotice: (val: "saved" | "allocated" | "refunded" | null) => void;
}) {
  const { financeRepository } = getFinanceContainer();
  const queryClient = useQueryClient();

  const allocKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const receiptKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const refundKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);

  const invalidateMutation = useMutation({
    mutationFn: async () => {
      if (tenantScope) {
        await queryClient.invalidateQueries({ queryKey: financeKeys.all(tenantScope) });
      }
    },
  });
  const { mutateAsync: runInvalidate } = invalidateMutation;

  const executeAllocation = useCallback(
    async ({
      payment,
      invoiceId,
      numericAmount,
      lineAllocations,
      onDone,
    }: {
      payment: FinancePayment;
      invoiceId: string;
      numericAmount: number;
      lineAllocations?: FinanceLineAttributionInput[];
      onDone: () => void;
    }) => {
      const targetInvoice = invoices.find((inv) => inv.id === invoiceId);
      if (
        !canAllocate ||
        !invoiceId ||
        !Number.isFinite(numericAmount) ||
        numericAmount <= 0 ||
        numericAmount > payment.unallocatedAmount ||
        (targetInvoice && numericAmount > targetInvoice.outstandingAmount)
      ) {
        setError(validation);
        return false;
      }

      setError(null);
      setNotice(null);
      try {
        const fp = JSON.stringify([payment.id, invoiceId, numericAmount, lineAllocations ?? []]);
        await financeRepository.allocatePayment(payment.id, {
          invoiceId,
          amount: numericAmount,
          lineAllocations,
          idempotencyKey: getIntentKey(allocKeyRef, fp),
        });
        if (canIssueReceipt) {
          try {
            await financeRepository.issueReceipt(
              payment.id,
              getIntentKey(receiptKeyRef, payment.id),
            );
          } catch {
            setError(receiptPending(payment.paymentNumber));
            return false;
          }
        }
        setNotice("allocated");
        allocKeyRef.current = null;
        receiptKeyRef.current = null;
        onDone();
        await runInvalidate();
        return true;
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : fallbackError);
        return false;
      }
    },
    [
      canAllocate,
      canIssueReceipt,
      fallbackError,
      financeRepository,
      invoices,
      receiptPending,
      runInvalidate,
      setError,
      setNotice,
      validation,
    ],
  );

  const executeRefund = useCallback(
    async ({
      payment,
      invoiceId,
      numericAmount,
      refundReason,
      refundReference,
      lineRefunds,
      onDone,
    }: {
      payment: FinancePayment;
      invoiceId: string;
      numericAmount: number;
      refundReason: string;
      refundReference: string;
      lineRefunds?: FinanceLineAttributionInput[];
      onDone: () => void;
    }) => {
      if (
        !canRefund ||
        !invoiceId ||
        !refundReason.trim() ||
        !Number.isFinite(numericAmount) ||
        numericAmount <= 0 ||
        numericAmount > payment.amount
      ) {
        setError(validation);
        return false;
      }

      setError(null);
      setNotice(null);
      try {
        const extRef = refundReference.trim() || null;
        const fp = JSON.stringify([
          payment.id,
          invoiceId,
          numericAmount,
          refundReason.trim(),
          extRef,
          lineRefunds ?? [],
        ]);
        await financeRepository.refundPayment(payment.id, {
          invoiceId,
          amount: numericAmount,
          reason: refundReason.trim(),
          externalReference: extRef,
          lineRefunds,
          idempotencyKey: getIntentKey(refundKeyRef, fp),
        });
        setNotice("refunded");
        refundKeyRef.current = null;
        onDone();
        await runInvalidate();
        return true;
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : fallbackError);
        return false;
      }
    },
    [canRefund, fallbackError, financeRepository, runInvalidate, setError, setNotice, validation],
  );

  return { executeAllocation, executeRefund };
}
