"use client";

import { useCallback, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getFinanceContainer } from "../../../di";
import type {
  FinanceInvoiceLineType,
  FinanceContactLookupOption,
  FinanceScopeLevel,
} from "../../domain/entities/Finance";
import { financeKeys } from "../utils/financeKeys";

/** Editable draft line item for `FinanceIssueInvoiceDialog`. */
export interface DraftInvoiceLine {
  localId: string;
  description: string;
  lineType: FinanceInvoiceLineType;
  quantity: string;
  unitAmount: string;
  discountAmount: string;
  taxAmount: string;
  branchId: string;
  siteId: string;
  departmentId: string;
}

function createEmptyDraftLine(): DraftInvoiceLine {
  return {
    localId: crypto.randomUUID(),
    description: "",
    lineType: "Charge",
    quantity: "1",
    unitAmount: "",
    discountAmount: "0",
    taxAmount: "0",
    branchId: "",
    siteId: "",
    departmentId: "",
  };
}

/**
 * Manages Finance customer invoice issuance dialog state, Contacts search,
 * scope selection (`Tenant`/`Branch`/`Site`/`Department`/`Consolidated`), and idempotent creation.
 */
export function useFinanceIssueInvoice({
  tenantScope,
  canSearchContacts,
  fallbackError,
  validationMessage,
  onIssued,
}: {
  tenantScope: string | null;
  canSearchContacts: boolean;
  fallbackError: string;
  validationMessage: string;
  onIssued: (invoiceId: string) => void;
}) {
  const { financeRepository, scopeLookupRepository } = getFinanceContainer();
  const queryClient = useQueryClient();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [contactSearch, setContactSearch] = useState("");
  const [selectedContact, setSelectedContact] = useState<FinanceContactLookupOption | null>(null);
  const [manualContactId, setManualContactId] = useState("");
  const [currencyCode, setCurrencyCode] = useState("USD");
  const [dueAtUtc, setDueAtUtc] = useState("");
  const [scopeLevel, setScopeLevel] = useState<FinanceScopeLevel>("Tenant");
  const [branchId, setBranchId] = useState("");
  const [siteId, setSiteId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [lines, setLines] = useState<DraftInvoiceLine[]>(() => [createEmptyDraftLine()]);
  const [formError, setFormError] = useState<string | null>(null);
  const intentKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);

  const contactsQuery = useQuery({
    queryKey: financeKeys.contacts(tenantScope ?? "none", contactSearch.trim()),
    queryFn: () => scopeLookupRepository.searchContacts(contactSearch),
    enabled: Boolean(tenantScope) && canSearchContacts && dialogOpen,
  });

  const issueMutation = useMutation({
    mutationFn: (input: Parameters<typeof financeRepository.issueInvoice>[0]) =>
      financeRepository.issueInvoice(input),
    onSuccess: async (res) => {
      if (tenantScope) {
        await queryClient.invalidateQueries({ queryKey: financeKeys.all(tenantScope) });
      }
      onIssued(res.id);
    },
  });

  const { mutateAsync: mutateIssue } = issueMutation;

  const addLine = useCallback(() => {
    setLines((prev) => [...prev, createEmptyDraftLine()]);
  }, []);

  const removeLine = useCallback((localId: string) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((item) => item.localId !== localId) : prev));
  }, []);

  const updateLine = useCallback((localId: string, patch: Partial<DraftInvoiceLine>) => {
    setLines((prev) =>
      prev.map((item) => (item.localId === localId ? { ...item, ...patch } : item)),
    );
  }, []);

  const submitIssueInvoice = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    const contactId = (selectedContact?.id ?? manualContactId).trim();
    const normalizedCurrency = currencyCode.trim().toUpperCase();
    const parsedLines = lines.map((line) => ({
      description: line.description.trim(),
      lineType: line.lineType,
      quantity: Number(line.quantity),
      unitAmount: Number(line.unitAmount),
      discountAmount: Number(line.discountAmount || "0"),
      taxAmount: Number(line.taxAmount || "0"),
      branchId: line.branchId || null,
      siteId: line.siteId || null,
      departmentId: line.departmentId || null,
    }));

    const hasInvalidLine = parsedLines.some(
      (line) =>
        !line.description ||
        !Number.isFinite(line.quantity) ||
        line.quantity <= 0 ||
        !Number.isFinite(line.unitAmount) ||
        line.unitAmount < 0 ||
        !Number.isFinite(line.discountAmount) ||
        line.discountAmount < 0 ||
        !Number.isFinite(line.taxAmount) ||
        line.taxAmount < 0,
    );

    if (
      !contactId ||
      !/^[A-Z]{3}$/.test(normalizedCurrency) ||
      parsedLines.length === 0 ||
      hasInvalidLine
    ) {
      setFormError(validationMessage);
      return { ok: false, error: validationMessage };
    }

    const dueIso = dueAtUtc.trim()
      ? new Date(`${dueAtUtc.replace(/Z$/, "")}Z`).toISOString()
      : null;
    const isConsolidated = scopeLevel === "Consolidated";
    const resolvedBranchId = isConsolidated ? null : branchId || null;
    const resolvedSiteId = isConsolidated ? null : siteId || null;
    const resolvedDeptId = isConsolidated ? null : departmentId || null;

    const fingerprint = JSON.stringify([
      contactId,
      normalizedCurrency,
      dueIso,
      scopeLevel,
      resolvedBranchId,
      resolvedSiteId,
      resolvedDeptId,
      parsedLines,
    ]);
    if (intentKeyRef.current?.fingerprint !== fingerprint) {
      intentKeyRef.current = { fingerprint, key: crypto.randomUUID() };
    }

    setFormError(null);
    try {
      await mutateIssue({
        customerContactId: contactId,
        payerContactId: contactId,
        currencyCode: normalizedCurrency,
        dueAtUtc: dueIso,
        scopeLevel,
        branchId: resolvedBranchId,
        siteId: resolvedSiteId,
        departmentId: resolvedDeptId,
        lines: parsedLines,
        idempotencyKey: intentKeyRef.current.key,
      });
      intentKeyRef.current = null;
      setDialogOpen(false);
      setLines([createEmptyDraftLine()]);
      setFormError(null);
      return { ok: true };
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : fallbackError;
      setFormError(message);
      return { ok: false, error: message };
    }
  }, [
    branchId,
    currencyCode,
    departmentId,
    dueAtUtc,
    fallbackError,
    lines,
    manualContactId,
    mutateIssue,
    scopeLevel,
    selectedContact,
    siteId,
    validationMessage,
  ]);

  return {
    issueDialogOpen: dialogOpen,
    setIssueDialogOpen: setDialogOpen,
    contacts: contactsQuery.data ?? [],
    contactsLoading: contactsQuery.isFetching,
    contactSearch,
    setContactSearch,
    selectedContact,
    setSelectedContact,
    manualContactId,
    setManualContactId,
    currencyCode,
    setCurrencyCode,
    dueAtUtc,
    setDueAtUtc,
    scopeLevel,
    setScopeLevel,
    branchId,
    setBranchId: (next: string) => {
      setBranchId(next);
      setDepartmentId("");
    },
    siteId,
    setSiteId,
    departmentId,
    setDepartmentId,
    lines,
    addLine,
    removeLine,
    updateLine,
    formError,
    isIssuing: issueMutation.isPending,
    submitIssueInvoice,
  };
}
