import { useMemo, useState } from "react";
import { CheckCircle2, Download, Plus, Receipt, Send, ShieldAlert, XCircle } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useDetailSheetUrlState } from "@core/hooks/use-detail-sheet-url-state";
import { useNavigationFeatureEnabled } from "@core/navigation/presentation/hooks/useNavigationFeatureEnabled";
import { GenericCrudView, type CrudAction, type CrudConfig } from "@core/crud";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { AcademyWorkspaceGate } from "@modules/academy/shared";
import type { AcademyEnrollment } from "../../domain/entities/AcademyEnrollment";
import { useAcademyEnrollmentsViewModel } from "../viewmodels/useAcademyEnrollmentsViewModel";
import { useAcademyScope } from "@modules/academy/shared";
import { useEnrollmentRoster, ALL_STATUS } from "./useEnrollmentRoster";
import { useEnrollmentActions } from "./useEnrollmentActions";
import { EnrollmentCreateDialog } from "./EnrollmentCreateDialog";
import { EnrollmentDetail } from "./EnrollmentDetail";
const ALL_BILLING = "all";
export function AcademyEnrollmentsView() {
  useModuleLocales(() => import("../../../locales"), "academyEnrollments");

  const scope = useAcademyScope();
  return <EnrollmentWorkspace key={JSON.stringify(scope)} />;
}
function EnrollmentWorkspace() {
  const { t, direction } = useI18n();
  const vm = useAcademyEnrollmentsViewModel();
  const {
    enrollments,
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
    exportCsv,
    canView,
    canCreate,
    canUpdate,
  } = vm;
  const { selectedId, open: openDetail, close: closeDetail } = useDetailSheetUrlState();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const financeEnabled = useNavigationFeatureEnabled({
    workspaceKey: "finance",
    featureFlag: "Finance.Enabled",
    routePrefixes: ["/finance"],
    fallbackWhenUnloadedAndUnauthenticated: true,
  });

  const { columns, kpiCards, statusTabs, filteredEnrollments } = useEnrollmentRoster(
    enrollments,
    searchQuery,
  );
  const { actions, dialogs } = useEnrollmentActions(vm, financeEnabled);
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
          show: actions.canHandoff,
          onClick: async (item) => actions.handoff(item),
        },
        {
          label: t("academyEnrollments.actionConfirmExternal"),
          icon: <Receipt className="h-4 w-4" aria-hidden="true" />,
          show: actions.canConfirm,
          onClick: async (item) => actions.external(item),
        },
        {
          label: t("academyEnrollments.actionActivate"),
          icon: <CheckCircle2 className="h-4 w-4" aria-hidden="true" />,
          show: actions.canActivate,
          onClick: async (item) => actions.activate(item),
        },
        {
          label: t("academyEnrollments.actionWithdraw"),
          icon: <XCircle className="h-4 w-4" aria-hidden="true" />,
          variant: "destructive",
          show: actions.canWithdraw,
          onClick: async (item) => actions.withdraw(item),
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
      renderSplitDetail: (item) => <EnrollmentDetail item={item} actions={actions} />,
    }),
    [
      billingFilter,
      actions,
      canCreate,
      canUpdate,
      canView,
      closeDetail,
      columns,
      exportCsv,
      filteredEnrollments,
      kpiCards,
      openDetail,
      selectedId,
      setBillingFilter,
      setStatusFilter,
      statusFilter,
      statusTabs,
      t,
    ],
  );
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
        {canCreate && (
          <EnrollmentCreateDialog
            vm={vm}
            financeEnabled={financeEnabled}
            showCreateModal={showCreateModal}
            setShowCreateModal={setShowCreateModal}
          />
        )}
        {dialogs}{" "}
      </div>
    </AcademyWorkspaceGate>
  );
}
