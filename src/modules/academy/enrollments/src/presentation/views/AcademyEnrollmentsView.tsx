"use client";

import React, { useCallback, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  PauseCircle,
  Plus,
  Receipt,
  Send,
  ShieldAlert,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useConfirmedAction } from "@core/hooks/use-confirmed-action";
import { useDetailSheetUrlState } from "@core/hooks/use-detail-sheet-url-state";
import { useNavigationFeatureEnabled } from "@core/navigation/presentation/hooks/useNavigationFeatureEnabled";
import {
  CellDate,
  CellIdentity,
  CellNumeric,
  CellStatusDot,
  GenericCrudView,
  GenericSelect,
  type CellStatusDotTone,
  type CrudAction,
  type CrudColumn,
  type CrudConfig,
  type CrudStatusTabItem,
  type GenericSelectOption,
  type StatGridItem,
} from "@core/crud";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Textarea } from "@core/ui/textarea";
import { computeExactAge } from "@core/utils/date";
import { AcademyWorkspaceGate, preferredName } from "@modules/academy/shared";
import type {
  AcademyEnrollment,
  EnrollmentSettlementMode,
  EnrollmentStatus,
} from "../../domain/entities/AcademyEnrollment";
import { AcademyEnrollmentExternalSettlementDialog } from "../components/AcademyEnrollmentExternalSettlementDialog";
import { AcademyEnrollmentSettlementFields } from "../components/AcademyEnrollmentSettlementFields";
import {
  canConfirmEnrollmentExternalSettlement,
  canShowEnrollmentFinanceHandoff,
  isEnrollmentSettledForActivation,
  resolveEnrollmentBillingDisplay,
  resolveEnrollmentSettlementLabelKey,
} from "../components/academy-enrollment-settlement.utils";
import { useAcademyEnrollmentsViewModel } from "../viewmodels/useAcademyEnrollmentsViewModel";

const ALL_STATUS = "all";
const ALL_BILLING = "all";

const enrollmentStatusTones: Record<EnrollmentStatus, CellStatusDotTone> = {
  Active: "success",
  Draft: "neutral",
  Review: "info",
  PendingFinance: "warning",
  Paused: "neutral",
  Transferred: "info",
  Completed: "success",
  Cancelled: "danger",
  Withdrawn: "danger",
};

function getStatusLabelKey(status: EnrollmentStatus): string {
  switch (status) {
    case "Active":
      return "academyEnrollments.statusActive";
    case "Draft":
      return "academyEnrollments.statusDraft";
    case "Review":
      return "academyEnrollments.statusReview";
    case "PendingFinance":
      return "academyEnrollments.statusPendingFinance";
    case "Paused":
      return "academyEnrollments.statusPaused";
    case "Transferred":
      return "academyEnrollments.statusTransferred";
    case "Completed":
      return "academyEnrollments.statusCompleted";
    case "Withdrawn":
      return "academyEnrollments.statusWithdrawn";
    case "Cancelled":
      return "academyEnrollments.statusCancelled";
    default:
      return "academyEnrollments.statusDraft";
  }
}

export function AcademyEnrollmentsView() {
  const { t, language, direction } = useI18n();
  useModuleLocales(() => import("../../../locales"), "academyEnrollments");
  const vm = useAcademyEnrollmentsViewModel();
  const {
    enrollments,
    athletesList,
    offeringsList,
    loading: vmLoading,
    error: vmError,
    statusFilter,
    setStatusFilter,
    billingFilter,
    setBillingFilter,
    branchFilter,
    sortBy: vmSortBy,
    sortDirection: vmSortDirection,
    handleSortChange: vmHandleSortChange,
    fetchEnrollments,
    activateEnrollment,
    exportCsv,
    canView,
    canCreate,
    canUpdate,
    canCancel,
    canCommercialOverride,
  } = vm;
  const { selectedId, open: openDetail, close: closeDetail } = useDetailSheetUrlState();
  const confirmAction = useConfirmedAction();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [athleteId, setAthleteId] = useState("");
  const [offeringId, setOfferingId] = useState("");
  const [priceAmount, setPriceAmount] = useState("0");
  const [priceCurrency, setPriceCurrency] = useState("SAR");
  const [notes, setNotes] = useState("");
  const [ageOverrideJustification, setAgeOverrideJustification] = useState("");
  const [settlementMode, setSettlementMode] = useState<EnrollmentSettlementMode>("NativeFinance");
  const [externalSettlementReference, setExternalSettlementReference] = useState("");

  const [handoffTarget, setHandoffTarget] = useState<AcademyEnrollment | null>(null);
  const [handoffNotes, setHandoffNotes] = useState("");

  const [externalTarget, setExternalTarget] = useState<AcademyEnrollment | null>(null);
  const [externalRefInput, setExternalRefInput] = useState("");
  const [externalNotesInput, setExternalNotesInput] = useState("");

  const financeEnabled = useNavigationFeatureEnabled({
    workspaceKey: "finance",
    featureFlag: "Finance.Enabled",
    routePrefixes: ["/finance"],
    fallbackWhenUnloadedAndUnauthenticated: true,
  });

  const effectiveSettlementMode: EnrollmentSettlementMode = (() => {
    if (!financeEnabled && settlementMode === "NativeFinance") {
      return Number(priceAmount) > 0 ? "ExternalSettlement" : "FreeNonCommercial";
    }
    if (financeEnabled && settlementMode === "ExternalSettlement") {
      return "NativeFinance";
    }
    return settlementMode;
  })();

  const [overrideTarget, setOverrideTarget] = useState<AcademyEnrollment | null>(null);
  const [commercialReason, setCommercialReason] = useState("");
  const [commercialJustification, setCommercialJustification] = useState("");

  const [withdrawTarget, setWithdrawTarget] = useState<AcademyEnrollment | null>(null);
  const [withdrawReason, setWithdrawReason] = useState("");

  const locale = language === "ar" ? "ar-EG-u-nu-latn" : "en-US";

  const filteredEnrollments = useMemo(() => {
    if (!searchQuery.trim()) return enrollments;
    const q = searchQuery.toLowerCase();
    return enrollments.filter((item) => {
      const haystack = [
        item.athleteNameEn,
        item.athleteNameAr,
        item.offeringNameEn,
        item.offeringNameAr,
        item.financeInvoiceReference,
        item.id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [enrollments, searchQuery]);

  const kpiCards: StatGridItem[] = useMemo(() => {
    const activeDistinct = new Set(
      enrollments.filter((e) => e.status === "Active").map((e) => e.athleteId),
    ).size;
    const distinctTotal = new Set(enrollments.map((e) => e.athleteId)).size;
    const pendingReview = enrollments.filter(
      (e) => e.status === "Draft" || e.status === "Review",
    ).length;
    const pendingPayment = enrollments.filter(
      (e) => e.status === "PendingFinance" || e.billingStatus === "Overdue",
    ).length;
    const pausedTransferred = enrollments.filter(
      (e) => e.status === "Paused" || e.status === "Transferred",
    ).length;
    const withdrawnCompleted = enrollments.filter(
      (e) => e.status === "Withdrawn" || e.status === "Completed",
    ).length;

    return [
      {
        label: t("academyEnrollments.kpiActiveAthletes"),
        value: activeDistinct,
        icon: UserCheck,
        featured: true,
      },
      { label: t("academyEnrollments.kpiTotalDistinct"), value: distinctTotal, icon: Users },
      { label: t("academyEnrollments.kpiPendingReview"), value: pendingReview, icon: Clock },
      { label: t("academyEnrollments.kpiPendingPayment"), value: pendingPayment, icon: CreditCard },
      {
        label: t("academyEnrollments.kpiPausedTransferred"),
        value: pausedTransferred,
        icon: PauseCircle,
      },
      {
        label: t("academyEnrollments.kpiWithdrawnCompleted"),
        value: withdrawnCompleted,
        icon: CheckCircle2,
      },
    ];
  }, [enrollments, t]);

  const statusTabs: CrudStatusTabItem[] = useMemo(() => {
    const count = (st: EnrollmentStatus) => enrollments.filter((e) => e.status === st).length;
    return [
      { key: ALL_STATUS, label: t("academyEnrollments.allStatuses"), count: enrollments.length },
      {
        key: "Active",
        label: t("academyEnrollments.statusActive"),
        count: count("Active"),
        tone: "success",
      },
      {
        key: "PendingFinance",
        label: t("academyEnrollments.statusPendingFinance"),
        count: count("PendingFinance"),
        tone: "warning",
      },
      {
        key: "Review",
        label: t("academyEnrollments.statusReview"),
        count: count("Review"),
        tone: "info",
      },
      { key: "Paused", label: t("academyEnrollments.statusPaused"), count: count("Paused") },
      {
        key: "Withdrawn",
        label: t("academyEnrollments.statusWithdrawn"),
        count: count("Withdrawn"),
        tone: "danger",
      },
    ];
  }, [enrollments, t]);

  const athleteOptions: GenericSelectOption[] = useMemo(
    () =>
      athletesList.map((a) => {
        const en = `${a.firstNameEn} ${a.lastNameEn}`.trim();
        const ar = `${a.firstNameAr ?? ""} ${a.lastNameAr ?? ""}`.trim();
        return {
          value: a.id,
          label: preferredName(en, ar, language) || a.id,
          description: a.primarySportCode ?? undefined,
        };
      }),
    [athletesList, language],
  );

  const offeringOptions: GenericSelectOption[] = useMemo(
    () =>
      offeringsList.map((o) => ({
        value: o.id,
        label: preferredName(o.nameEn, o.nameAr, language) || o.id,
        description:
          o.priceAmount != null ? `${o.priceAmount} ${o.priceCurrency ?? "SAR"}` : undefined,
      })),
    [language, offeringsList],
  );

  const selectedAthlete = useMemo(
    () => athletesList.find((a) => a.id === athleteId) ?? null,
    [athleteId, athletesList],
  );
  const selectedOffering = useMemo(
    () => offeringsList.find((o) => o.id === offeringId) ?? null,
    [offeringId, offeringsList],
  );

  const selectedAthleteDob = selectedAthlete?.dateOfBirth;
  const ageAssessment = useMemo(() => {
    if (!selectedAthleteDob || !selectedOffering) return { underAge: false, overAge: false };
    const age = computeExactAge(selectedAthleteDob);
    if (age === null) return { underAge: false, overAge: false };
    const minAge = selectedOffering.minAge ?? null;
    const maxAge = selectedOffering.maxAge ?? null;
    return {
      underAge: minAge !== null && age < minAge,
      overAge: maxAge !== null && age > maxAge,
    };
  }, [selectedAthleteDob, selectedOffering]);

  const columns: CrudColumn<AcademyEnrollment>[] = useMemo(
    () => [
      {
        key: "athleteNameEn",
        label: t("academyEnrollments.colAthlete"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_, item) => (
          <CellIdentity
            primary={
              <bdi>
                {preferredName(item.athleteNameEn, item.athleteNameAr, language) ||
                  t("academyEnrollments.unnamedAthlete")}
              </bdi>
            }
            secondary={
              item.financeInvoiceReference ||
              item.externalSettlementReference ||
              t(resolveEnrollmentBillingDisplay(item).labelKey)
            }
            trailing={
              item.isAgeOverride ? (
                <Badge variant="warning">{t("academyEnrollments.ageOverrideBadge")}</Badge>
              ) : undefined
            }
          />
        ),
      },
      {
        key: "offeringNameEn",
        label: t("academyEnrollments.colOffering"),
        sortable: true,
        priority: "secondary",
        render: (_, item) => (
          <span className="text-xs font-medium text-nx-ink truncate block max-w-[200px]">
            <bdi>
              {preferredName(item.offeringNameEn, item.offeringNameAr, language) ||
                t("academyEnrollments.unnamedOffering")}
            </bdi>
          </span>
        ),
      },
      {
        key: "enrollmentDate",
        label: t("academyEnrollments.colDate"),
        sortable: true,
        priority: "detail",
        hideWhenSplit: true,
        hideOnMobile: true,
        render: (_, item) => (
          <CellDate value={item.enrollmentDate} format="medium" locale={locale} muted />
        ),
      },
      {
        key: "priceAmount",
        label: t("academyEnrollments.colAmount"),
        sortable: true,
        priority: "secondary",
        numeric: true,
        align: "end",
        hideWhenSplit: true,
        render: (_, item) => (
          <CellNumeric
            value={item.priceAmount}
            format="currency"
            currency={item.priceCurrency || undefined}
            minimumFractionDigits={2}
            maximumFractionDigits={2}
            locale={locale}
          />
        ),
      },
      {
        key: "status",
        label: t("academyEnrollments.colStatus"),
        sortable: true,
        priority: "core",
        render: (_, item) => (
          <CellStatusDot
            label={t(getStatusLabelKey(item.status))}
            tone={enrollmentStatusTones[item.status] ?? "neutral"}
          />
        ),
      },
      {
        key: "billingStatus",
        label: t("academyEnrollments.colBilling"),
        sortable: true,
        priority: "core",
        render: (_, item) => {
          const display = resolveEnrollmentBillingDisplay(item);
          return <CellStatusDot label={t(display.labelKey)} tone={display.tone} />;
        },
      },
    ],
    [language, locale, t],
  );

  const crudViewModel = useMemo(
    () => ({
      items: filteredEnrollments,
      loading: vmLoading,
      error: vmError,
      selectedItems,
      setSelectedItems,
      sortBy: vmSortBy,
      sortDirection: vmSortDirection,
      handleSortChange: vmHandleSortChange,
      refreshItems: async () => {
        await fetchEnrollments(undefined, undefined, statusFilter, billingFilter, branchFilter);
      },
      isCreateModalOpen: false,
      setIsCreateModalOpen: () => setShowCreateModal(true),
      isEditModalOpen: false,
      closeEditModal: () => undefined,
    }),
    [
      billingFilter,
      branchFilter,
      fetchEnrollments,
      filteredEnrollments,
      selectedItems,
      statusFilter,
      vmError,
      vmHandleSortChange,
      vmLoading,
      vmSortBy,
      vmSortDirection,
    ],
  );

  const triggerActivate = useCallback(
    (item: AcademyEnrollment) => {
      const isSettled = isEnrollmentSettledForActivation(item);
      if (!isSettled) {
        setOverrideTarget(item);
        setCommercialReason("");
        setCommercialJustification("");
        return;
      }
      confirmAction.requestConfirmation(
        async () => {
          await activateEnrollment(item.id);
        },
        {
          title: t("academyEnrollments.actionActivate"),
          description: preferredName(item.athleteNameEn, item.athleteNameAr, language) || item.id,
          confirmButtonText: t("academyEnrollments.confirm"),
        },
      );
    },
    [activateEnrollment, confirmAction, language, t],
  );

  const crudConfig: CrudConfig<AcademyEnrollment> = useMemo(
    () => ({
      tableId: "academy.enrollments",
      defaultSummaryCollapsed: true,
      titleKey: "academyEnrollments.title",
      subtitleKey: "academyEnrollments.subtitle",
      resource: "academy.enrollments",
      layoutPreset: "operational-split",
      integratedToolbar: true,
      kpiStyle: "compact",
      kpiCollapsible: true,
      enableDensityToggle: true,
      statusTabsVariant: "underline",
      kpiCards,
      statusTabs,
      activeStatusTab: statusFilter || ALL_STATUS,
      onStatusTabChange: (key) => setStatusFilter(key === ALL_STATUS ? "" : key),
      selectedRowId: selectedId,
      onRowSelect: (row) => {
        if (row) openDetail(row.id);
        else closeDetail();
      },
      hideAddButton: true,
      columns,
      permissions: {
        canView,
        canCreate,
        canUpdate,
        canDelete: false,
      },
      searchConfig: { enabled: true },
      getActions: (): CrudAction<AcademyEnrollment>[] => [
        {
          label: t("academyEnrollments.actionHandoff"),
          icon: <Send className="h-4 w-4" aria-hidden="true" />,
          show: (item) => canShowEnrollmentFinanceHandoff(item, canUpdate, financeEnabled),
          onClick: async (item) => {
            setHandoffTarget(item);
            setHandoffNotes("");
          },
        },
        {
          label: t("academyEnrollments.actionConfirmExternal"),
          icon: <Receipt className="h-4 w-4" aria-hidden="true" />,
          show: (item) => canConfirmEnrollmentExternalSettlement(item, canUpdate),
          onClick: async (item) => {
            setExternalTarget(item);
            setExternalRefInput(item.externalSettlementReference ?? "");
            setExternalNotesInput("");
          },
        },
        {
          label: t("academyEnrollments.actionActivate"),
          icon: <CheckCircle2 className="h-4 w-4" aria-hidden="true" />,
          show: (item) =>
            canUpdate &&
            (item.status === "PendingFinance" || item.status === "Review") &&
            (isEnrollmentSettledForActivation(item) || canCommercialOverride),
          onClick: async (item) => triggerActivate(item),
        },
        {
          label: t("academyEnrollments.actionWithdraw"),
          icon: <XCircle className="h-4 w-4" aria-hidden="true" />,
          variant: "destructive",
          show: (item) =>
            canCancel &&
            item.status !== "Withdrawn" &&
            item.status !== "Cancelled" &&
            item.status !== "Completed",
          onClick: async (item) => {
            setWithdrawTarget(item);
            setWithdrawReason("");
          },
        },
      ],
      toolbarContent: (
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={billingFilter || ALL_BILLING}
            onValueChange={(val) => setBillingFilter(val === ALL_BILLING ? "" : val)}
          >
            <SelectTrigger className="w-40" aria-label={t("academyEnrollments.colBilling")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_BILLING}>{t("academyEnrollments.allBilling")}</SelectItem>
              <SelectItem value="Unbilled">{t("academyEnrollments.billingUnbilled")}</SelectItem>
              <SelectItem value="Invoiced">{t("academyEnrollments.billingInvoiced")}</SelectItem>
              <SelectItem value="Paid">{t("academyEnrollments.billingPaid")}</SelectItem>
              <SelectItem value="Overdue">{t("academyEnrollments.billingOverdue")}</SelectItem>
              <SelectItem value="Waived">{t("academyEnrollments.billingWaived")}</SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => exportCsv(filteredEnrollments)}
            className="gap-1.5"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("academyEnrollments.exportCsv")}</span>
          </Button>

          {canCreate && (
            <Button
              type="button"
              size="sm"
              onClick={() => setShowCreateModal(true)}
              className="gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("academyEnrollments.createEnrollment")}</span>
            </Button>
          )}
        </div>
      ),
      renderSplitDetail: (item) => {
        const athleteName =
          preferredName(item.athleteNameEn, item.athleteNameAr, language) ||
          t("academyEnrollments.unnamedAthlete");
        const offeringName =
          preferredName(item.offeringNameEn, item.offeringNameAr, language) ||
          t("academyEnrollments.unnamedOffering");
        const billingDisplay = resolveEnrollmentBillingDisplay(item);
        const isSettled = isEnrollmentSettledForActivation(item);
        return (
          <div className="space-y-4">
            <div className="space-y-1.5 border-b border-nx-line pb-3">
              <h3 className="text-base font-bold text-nx-ink truncate">
                <bdi>{athleteName}</bdi>
              </h3>
              <p className="text-xs text-nx-ink-2 truncate">
                <bdi>{offeringName}</bdi>
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <CellStatusDot
                  label={t(getStatusLabelKey(item.status))}
                  tone={enrollmentStatusTones[item.status] ?? "neutral"}
                />
                <CellStatusDot
                  label={t(billingDisplay.labelKey)}
                  tone={billingDisplay.tone}
                />
                {item.isAgeOverride && (
                  <Badge variant="warning">{t("academyEnrollments.ageOverrideBadge")}</Badge>
                )}
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg border border-nx-line bg-nx-raised p-2.5">
                <dt className="text-nx-ink-3">{t("academyEnrollments.colDate")}</dt>
                <dd className="font-medium text-nx-ink mt-0.5">{item.enrollmentDate}</dd>
              </div>
              <div className="rounded-lg border border-nx-line bg-nx-raised p-2.5">
                <dt className="text-nx-ink-3">{t("academyEnrollments.colAmount")}</dt>
                <dd className="font-mono font-semibold text-nx-ink mt-0.5">
                  {item.priceAmount.toLocaleString(locale, { minimumFractionDigits: 2 })}{" "}
                  {item.priceCurrency}
                </dd>
              </div>
              <div className="col-span-2 rounded-lg border border-nx-line bg-nx-raised p-2.5">
                <dt className="text-nx-ink-3">{t("academyEnrollments.settlementModeLabel")}</dt>
                <dd className="font-medium text-nx-ink mt-0.5">
                  {t(resolveEnrollmentSettlementLabelKey(item.settlementMode))}
                </dd>
              </div>
              <div className="col-span-2 rounded-lg border border-nx-line bg-nx-raised p-2.5">
                <dt className="text-nx-ink-3">
                  {item.settlementMode === "ExternalSettlement"
                    ? t("academyEnrollments.externalRefLabel")
                    : t("academyEnrollments.colInvoice")}
                </dt>
                <dd className="font-mono text-nx-ink mt-0.5">
                  {item.financeInvoiceReference || item.externalSettlementReference || "—"}
                </dd>
              </div>
              {item.notes && (
                <div className="col-span-2 rounded-lg border border-nx-line bg-nx-raised p-2.5">
                  <dt className="text-nx-ink-3">{t("academyEnrollments.fieldNotes")}</dt>
                  <dd className="text-nx-ink mt-0.5" dir="auto">
                    {item.notes}
                  </dd>
                </div>
              )}
            </dl>

            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-nx-line">
              {canShowEnrollmentFinanceHandoff(item, canUpdate, financeEnabled) && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setHandoffTarget(item);
                    setHandoffNotes("");
                  }}
                  className="gap-1.5"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("academyEnrollments.actionHandoff")}</span>
                </Button>
              )}

              {canConfirmEnrollmentExternalSettlement(item, canUpdate) && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setExternalTarget(item);
                    setExternalRefInput(item.externalSettlementReference ?? "");
                    setExternalNotesInput("");
                  }}
                  className="gap-1.5"
                >
                  <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("academyEnrollments.actionConfirmExternal")}</span>
                </Button>
              )}

              {canUpdate &&
                (item.status === "PendingFinance" || item.status === "Review") &&
                (isSettled || canCommercialOverride) && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => triggerActivate(item)}
                    className="gap-1.5"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {t(
                        isSettled
                          ? "academyEnrollments.actionActivate"
                          : "academyEnrollments.actionCommercialOverride",
                      )}
                    </span>
                  </Button>
                )}

              {canCancel &&
                item.status !== "Withdrawn" &&
                item.status !== "Cancelled" &&
                item.status !== "Completed" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      setWithdrawTarget(item);
                      setWithdrawReason("");
                    }}
                    className="gap-1.5"
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t("academyEnrollments.actionWithdraw")}</span>
                  </Button>
                )}

              <Button asChild size="sm" variant="outline">
                <a
                  href={`/academy/fees-receivables?selected=${encodeURIComponent(item.id)}`}
                  className="gap-1.5"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("academyEnrollments.tabPayments")}</span>
                </a>
              </Button>
            </div>
          </div>
        );
      },
    }),
    [
      billingFilter,
      canCancel,
      canCommercialOverride,
      canCreate,
      canUpdate,
      canView,
      closeDetail,
      columns,
      exportCsv,
      filteredEnrollments,
      financeEnabled,
      kpiCards,
      language,
      locale,
      openDetail,
      selectedId,
      setBillingFilter,
      setStatusFilter,
      statusFilter,
      statusTabs,
      t,
      triggerActivate,
    ],
  );

  const handleCreateSubmit = async () => {
    if (!athleteId || !offeringId) return;
    if (ageAssessment.overAge) return;
    if (ageAssessment.underAge && (!vm.canOverrideAge || !ageOverrideJustification.trim())) return;

    await vm.createEnrollment({
      athleteId,
      offeringId,
      priceAmount: effectiveSettlementMode === "FreeNonCommercial" ? 0 : Number(priceAmount) || 0,
      priceCurrency: priceCurrency.trim() || "SAR",
      notes: notes.trim() || null,
      ageOverrideJustification: ageAssessment.underAge ? ageOverrideJustification.trim() : null,
      settlementMode: effectiveSettlementMode,
      externalSettlementReference:
        effectiveSettlementMode === "ExternalSettlement"
          ? externalSettlementReference.trim() || null
          : null,
    });
    setShowCreateModal(false);
    setAthleteId("");
    setOfferingId("");
    setPriceAmount("0");
    setNotes("");
    setAgeOverrideJustification("");
    setExternalSettlementReference("");
  };

  if (!vm.canView) {
    return (
      <AcademyWorkspaceGate>
        <div dir={direction} className="p-6">
          <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <AlertTitle>{t("academyEnrollments.unauthorizedTitle")}</AlertTitle>
            <AlertDescription>{t("academyEnrollments.unauthorizedDesc")}</AlertDescription>
          </Alert>
        </div>
      </AcademyWorkspaceGate>
    );
  }

  return (
    <AcademyWorkspaceGate>
      <div dir={direction} className="p-4 md:p-6">
        <GenericCrudView<AcademyEnrollment>
          config={crudConfig}
          viewModel={crudViewModel}
          search={{
            value: searchQuery,
            onChange: setSearchQuery,
            placeholder: t("academyEnrollments.searchPlaceholder"),
          }}
        />

        {/* Create Enrollment Dialog */}
        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogContent dir={direction} className="max-w-lg bg-nx-surface border-nx-line">
            <DialogHeader>
              <DialogTitle>{t("academyEnrollments.createEnrollment")}</DialogTitle>
              <DialogDescription>{t("academyEnrollments.subtitle")}</DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>{t("academyEnrollments.fieldAthlete")}</Label>
                <GenericSelect
                  options={athleteOptions}
                  value={athleteId}
                  onChange={setAthleteId}
                  placeholder={t("academyEnrollments.selectAthlete")}
                  disabled={vm.loadingSelectors}
                />
              </div>

              <div className="space-y-1.5">
                <Label>{t("academyEnrollments.fieldOffering")}</Label>
                <GenericSelect
                  options={offeringOptions}
                  value={offeringId}
                  onChange={(nextId: string) => {
                    setOfferingId(nextId);
                    const off = vm.offeringsList.find((o) => o.id === nextId);
                    if (off?.priceAmount != null) setPriceAmount(String(off.priceAmount));
                    if (off?.priceCurrency) setPriceCurrency(off.priceCurrency);
                  }}
                  placeholder={t("academyEnrollments.selectOffering")}
                  disabled={vm.loadingSelectors}
                />
              </div>

              {ageAssessment.overAge && (
                <Alert variant="destructive">
                  <AlertDescription>{t("academyEnrollments.overAgeBlocked")}</AlertDescription>
                </Alert>
              )}

              {ageAssessment.underAge && (
                <div className="space-y-1.5">
                  <Alert>
                    <AlertDescription>
                      {t("academyEnrollments.ageOverrideRequired")}
                    </AlertDescription>
                  </Alert>
                  <Label htmlFor="enrollment-age-override">
                    {t("academyEnrollments.ageOverrideLabel")}
                  </Label>
                  <Input
                    id="enrollment-age-override"
                    value={ageOverrideJustification}
                    onChange={(e) => setAgeOverrideJustification(e.target.value)}
                    disabled={!vm.canOverrideAge}
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="enrollment-price">{t("academyEnrollments.fieldPrice")}</Label>
                  <Input
                    id="enrollment-price"
                    type="number"
                    min="0"
                    step="0.01"
                    disabled={effectiveSettlementMode === "FreeNonCommercial"}
                    value={effectiveSettlementMode === "FreeNonCommercial" ? "0" : priceAmount}
                    onChange={(e) => setPriceAmount(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="enrollment-currency">
                    {t("academyEnrollments.fieldCurrency")}
                  </Label>
                  <Input
                    id="enrollment-currency"
                    value={priceCurrency}
                    onChange={(e) => setPriceCurrency(e.target.value)}
                    maxLength={3}
                  />
                </div>
              </div>

              <AcademyEnrollmentSettlementFields
                financeEnabled={financeEnabled}
                settlementMode={effectiveSettlementMode}
                externalSettlementReference={externalSettlementReference}
                onSettlementModeChange={(mode) => {
                  setSettlementMode(mode);
                  if (mode === "FreeNonCommercial") setPriceAmount("0");
                }}
                onExternalReferenceChange={setExternalSettlementReference}
                t={t}
              />

              <div className="space-y-1.5">
                <Label htmlFor="enrollment-notes">{t("academyEnrollments.fieldNotes")}</Label>
                <Textarea
                  id="enrollment-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                {t("academyEnrollments.cancel")}
              </Button>
              <Button
                type="button"
                loading={vm.loading}
                disabled={
                  !athleteId ||
                  !offeringId ||
                  ageAssessment.overAge ||
                  (ageAssessment.underAge &&
                    (!vm.canOverrideAge || !ageOverrideJustification.trim()))
                }
                onClick={() => void handleCreateSubmit()}
              >
                {t("academyEnrollments.save")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Finance Handoff Dialog */}
        <Dialog
          open={Boolean(handoffTarget)}
          onOpenChange={(open) => {
            if (!open) setHandoffTarget(null);
          }}
        >
          <DialogContent dir={direction} className="max-w-md bg-nx-surface border-nx-line">
            <DialogHeader>
              <DialogTitle>{t("academyEnrollments.financeHandoffTitle")}</DialogTitle>
              <DialogDescription>
                {handoffTarget
                  ? preferredName(
                      handoffTarget.athleteNameEn,
                      handoffTarget.athleteNameAr,
                      language,
                    )
                  : ""}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="handoff-notes">{t("academyEnrollments.financeHandoffNotes")}</Label>
              <Textarea
                id="handoff-notes"
                value={handoffNotes}
                onChange={(e) => setHandoffNotes(e.target.value)}
                rows={3}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setHandoffTarget(null)}>
                {t("academyEnrollments.cancel")}
              </Button>
              <Button
                type="button"
                loading={vm.loading}
                onClick={async () => {
                  if (!handoffTarget) return;
                  await vm.handoffToFinance(handoffTarget.id, {
                    notes: handoffNotes.trim() || null,
                  });
                  setHandoffTarget(null);
                }}
              >
                {t("academyEnrollments.submitHandoff")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Commercial Override Activate Dialog */}
        <Dialog
          open={Boolean(overrideTarget)}
          onOpenChange={(open) => {
            if (!open) setOverrideTarget(null);
          }}
        >
          <DialogContent dir={direction} className="max-w-md bg-nx-surface border-nx-line">
            <DialogHeader>
              <DialogTitle>{t("academyEnrollments.commercialOverrideTitle")}</DialogTitle>
              <DialogDescription>
                {t("academyEnrollments.commercialOverrideDesc")}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="commercial-reason">
                  {t("academyEnrollments.commercialReasonLabel")}
                </Label>
                <Input
                  id="commercial-reason"
                  value={commercialReason}
                  onChange={(e) => setCommercialReason(e.target.value)}
                  placeholder={t("academyEnrollments.commercialReasonPlaceholder")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="commercial-justification">
                  {t("academyEnrollments.commercialJustificationLabel")}
                </Label>
                <Textarea
                  id="commercial-justification"
                  value={commercialJustification}
                  onChange={(e) => setCommercialJustification(e.target.value)}
                  placeholder={t("academyEnrollments.commercialJustificationPlaceholder")}
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOverrideTarget(null)}>
                {t("academyEnrollments.cancel")}
              </Button>
              <Button
                type="button"
                loading={vm.loading}
                disabled={!commercialReason.trim() || !commercialJustification.trim()}
                onClick={() => {
                  if (!overrideTarget) return;
                  const targetId = overrideTarget.id;
                  const payload = {
                    commercialExceptionReason: commercialReason.trim(),
                    commercialExceptionJustification: commercialJustification.trim(),
                  };
                  confirmAction.requestConfirmation(
                    async () => {
                      await vm.activateEnrollment(targetId, payload);
                      setOverrideTarget(null);
                    },
                    {
                      title: t("academyEnrollments.commercialOverrideTitle"),
                      description: t("academyEnrollments.commercialOverrideDesc"),
                      variant: "warning",
                      confirmButtonText: t("academyEnrollments.confirm"),
                    },
                  );
                }}
              >
                {t("academyEnrollments.confirm")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* External Settlement Confirmation Dialog */}
        <AcademyEnrollmentExternalSettlementDialog
          target={externalTarget}
          reference={externalRefInput}
          notes={externalNotesInput}
          loading={vm.loading}
          language={language}
          direction={direction}
          onReferenceChange={setExternalRefInput}
          onNotesChange={setExternalNotesInput}
          onClose={() => setExternalTarget(null)}
          onSubmit={async () => {
            if (!externalTarget || !externalRefInput.trim()) return;
            await vm.confirmExternalSettlement(externalTarget.id, {
              externalSettlementReference: externalRefInput.trim(),
              notes: externalNotesInput.trim() || null,
            });
            setExternalTarget(null);
          }}
          t={t}
        />

        {/* Withdraw Dialog */}
        <Dialog
          open={Boolean(withdrawTarget)}
          onOpenChange={(open) => {
            if (!open) setWithdrawTarget(null);
          }}
        >
          <DialogContent dir={direction} className="max-w-md bg-nx-surface border-nx-line">
            <DialogHeader>
              <DialogTitle>{t("academyEnrollments.withdrawConfirmTitle")}</DialogTitle>
              <DialogDescription>{t("academyEnrollments.withdrawConfirmDesc")}</DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="withdraw-reason">{t("academyEnrollments.withdrawReasonLabel")}</Label>
              <Textarea
                id="withdraw-reason"
                value={withdrawReason}
                onChange={(e) => setWithdrawReason(e.target.value)}
                placeholder={t("academyEnrollments.withdrawReasonPlaceholder")}
                rows={3}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setWithdrawTarget(null)}>
                {t("academyEnrollments.cancel")}
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={vm.loading}
                onClick={() => {
                  if (!withdrawTarget) return;
                  const targetId = withdrawTarget.id;
                  const reasonText = withdrawReason.trim() || null;
                  confirmAction.requestConfirmation(
                    async () => {
                      await vm.withdrawEnrollment(targetId, { reason: reasonText });
                      setWithdrawTarget(null);
                    },
                    {
                      title: t("academyEnrollments.withdrawConfirmTitle"),
                      description: t("academyEnrollments.withdrawConfirmDesc"),
                      variant: "destructive",
                      confirmButtonText: t("academyEnrollments.confirm"),
                    },
                  );
                }}
              >
                {t("academyEnrollments.actionWithdraw")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <ConfirmationDialog
          open={confirmAction.isOpen}
          onOpenChange={(open) => {
            if (!open) confirmAction.cancel();
          }}
          title={confirmAction.options.title ?? ""}
          description={confirmAction.options.description ?? ""}
          confirmText={confirmAction.options.confirmButtonText ?? t("academyEnrollments.confirm")}
          variant={confirmAction.options.variant ?? "default"}
          isLoading={confirmAction.isPending}
          preventAutoClose
          onConfirm={confirmAction.execute}
          onCancel={confirmAction.cancel}
        />
      </div>
    </AcademyWorkspaceGate>
  );
}
