"use client";

import React, { useMemo, useCallback } from "react";
import type { AppRouterInstance } from "@core/routing/navigation";
import { EmptyState } from "@core/ui/empty-state";
import {
  CheckCircle2,
  Link as LinkIcon,
  ArrowUpRight,
  XCircle,
  UserCheck,
  UserPlus,
  Pencil,
} from "lucide-react";
import {
  CRM_PERMISSIONS,
  STAGE_COLOR_PALETTE,
  resolveDefaultStageColor,
  useHiddenCustomFieldColumns,
} from "@modules/crm/shared";
import type { CrmWorkflowDefinition } from "@modules/crm/types";
import type {
  CrudConfig,
  CrudAction,
  CrudViewMode,
  DropEvaluationResult,
} from "@core/crud/components/generic-crud-view";
import { LeadsKanbanCardItem } from "../components/LeadsKanbanCardItem";
import { LeadsToolbarContent } from "../components/LeadsToolbarContent";
import { LeadDetailDrawerBody } from "../components/LeadDetailDrawerBody";
import {
  buildLeadsTableColumns,
  renderLeadsCardGridItemCard,
  renderLeadsSplitDetailCard,
} from "../components/LeadsTableColumns";
import { evaluateLeadStageTransition } from "../utils/leadTransitionHelpers";
import { buildLeadsKpiItems, buildLeadsStatusTabs } from "../utils/leadShowcaseHelpers";
import type { CrmLead, LeadStatus } from "../../domain/entities/LeadEntity";

/** Parameters for useLeadsCrudConfig hook. */
export interface UseLeadsCrudConfigParams {
  router: AppRouterInstance;
  t: (key: string, params?: Record<string, string | number>) => string;
  language: string;
  items: CrmLead[];
  totalCount: number;
  baseCurrency: string;
  autoConvertToBase: boolean;
  convertAmount: (amount: number, from: string, to: string) => number;
  showOriginalCurrencyBadge: boolean;
  activeLeadWorkflow: CrmWorkflowDefinition;
  leadWorkflows: CrmWorkflowDefinition[];
  activeLeadWorkflowId: string;
  setActiveWorkflow: (entityType: "deal" | "lead", id: string) => void;
  defaultDealViewMode: string;
  search?: string;
  handleSearchChange?: (search: string) => void;
  statusFilter: LeadStatus | undefined;
  handleStatusFilterChange: (status?: LeadStatus) => void;
  statuses: { key: LeadStatus | undefined; label: string }[];
  sumLeadsInBaseCurrency: (items: CrmLead[]) => string;
  handleLeadStageTransition: (
    lead: CrmLead,
    targetStageOrStatus: string,
    dropEval?: DropEvaluationResult,
  ) => Promise<boolean | void>;
  handleUpdateLeadStatus: (lead: CrmLead, targetStatus: string) => Promise<boolean>;
  openQualifyDialog: (lead: CrmLead) => void;
  openLinkContactDialog: (lead: CrmLead) => void;
  openConvertDialog: (lead: CrmLead) => void;
  openAssignOwnerDialog?: (lead: CrmLead) => void;
  canAssignOwner?: boolean;
  onClaimLead?: (lead: CrmLead) => Promise<boolean> | void;
  canTriageUnassigned?: boolean;
  setIsCreateOpen: (open: boolean) => void;
  onRefresh?: () => void;
}

/** Builds the GenericCrudView configuration and table columns for CRM Leads. */
export function useLeadsCrudConfig(params: UseLeadsCrudConfigParams) {
  const {
    router,
    t,
    language,
    items,
    totalCount,
    baseCurrency,
    autoConvertToBase,
    convertAmount,
    showOriginalCurrencyBadge,
    activeLeadWorkflow,
    leadWorkflows,
    activeLeadWorkflowId,
    setActiveWorkflow,
    defaultDealViewMode,
    statusFilter,
    handleStatusFilterChange,
    statuses,
    sumLeadsInBaseCurrency,
    handleLeadStageTransition,
    openQualifyDialog,
    openLinkContactDialog,
    openConvertDialog,
    openAssignOwnerDialog,
    canAssignOwner,
    onClaimLead,
    canTriageUnassigned,
    setIsCreateOpen,
    onRefresh,
  } = params;

  const isRtl = language === "ar";
  const navigateLead = useCallback(
    (id: string) => router.push(`/crm/leads/${encodeURIComponent(id)}`),
    [router],
  );
  const baseColumns = useMemo(
    () =>
      buildLeadsTableColumns({
        t,
        language,
        baseCurrency,
        autoConvertToBase,
        showOriginalCurrencyBadge,
        convertAmount,
        onNavigateLead: navigateLead,
      }),
    [
      t,
      language,
      baseCurrency,
      autoConvertToBase,
      showOriginalCurrencyBadge,
      convertAmount,
      navigateLead,
    ],
  );
  const customFieldColumns = useHiddenCustomFieldColumns("crm.lead", items);
  const columns = useMemo(
    () => [...baseColumns, ...customFieldColumns],
    [baseColumns, customFieldColumns],
  );

  const getStageDisplayLabel = useCallback(
    (stg: { stageKey: string; labelEn: string; labelAr?: string | null }) => {
      if (stg.stageKey === "lead.new") return t("crmLeads.status.new");
      if (stg.stageKey === "lead.working") return t("crmLeads.status.working");
      if (stg.stageKey === "lead.qualified") return t("crmLeads.status.qualified");
      if (stg.stageKey === "lead.converted") return t("crmLeads.status.converted");
      if (stg.stageKey === "lead.disqualified") return t("crmLeads.status.disqualified");
      return isRtl && stg.labelAr ? stg.labelAr : stg.labelEn;
    },
    [isRtl, t],
  );

  const kpiCards = useMemo(
    () =>
      buildLeadsKpiItems({
        items,
        totalCount,
        baseCurrency,
        autoConvertToBase,
        convertAmount,
        language,
        t,
      }),
    [items, totalCount, baseCurrency, autoConvertToBase, convertAmount, language, t],
  );
  const statusTabs = useMemo(
    () => buildLeadsStatusTabs({ items, totalCount, statuses }),
    [items, totalCount, statuses],
  );

  const crudConfig = useMemo<CrudConfig<CrmLead>>(() => {
    const matchedLeadWorkflow = leadWorkflows.find(
      (wf) => wf.id === activeLeadWorkflowId || wf.code === activeLeadWorkflowId,
    );
    const selectedLeadPipelineLabel = matchedLeadWorkflow
      ? isRtl
        ? matchedLeadWorkflow.nameAr || matchedLeadWorkflow.nameEn
        : matchedLeadWorkflow.nameEn || matchedLeadWorkflow.nameAr
      : "";
    const sortedStages = [...activeLeadWorkflow.stages].sort((a, b) => a.sortOrder - b.sortOrder);
    return {
      titleKey: "crmLeads.title",
      subtitleKey: "crmLeads.subtitle",
      resource: "crm.leads",
      tableId: "crm.leads",
      dataExchange: {
        entityKey: "crm.lead",
        enableMultiSheetMigration: true,
        hideToolbarActions: true,
      },
      hidePageHeader: true,
      hideActionButtons: true,
      stickyActions: true,
      integratedToolbar: true,
      enableColumnResizing: true,
      enableDensityToggle: true,
      kpiCards,
      kpiStyle: "compact",
      kpiCollapsible: true,
      defaultSummaryCollapsed: true,
      statusTabs,
      activeStatusTab: statusFilter ?? "all",
      onStatusTabChange: (key) =>
        handleStatusFilterChange(key === "all" ? undefined : (key as LeadStatus)),
      statusTabsVariant: "underline",
      searchConfig: { enabled: true, placeholder: t("crmLeads.actions.searchPlaceholder") },
      viewSwitchPosition: "toolbar",
      getRowHref: (lead) => `/crm/leads/${encodeURIComponent(lead.id)}`,
      recordExperience: {
        registryKey: "crm.leads",
        onNavigateFullPage: (lead) => {
          navigateLead(lead.id);
        },
      },
      detailDrawerTitle: (lead) => lead.title,
      detailDrawerSubtitle: (lead) =>
        [lead.companyName || lead.fullName, t("crmLeads.drawer.leadRef", { defaultValue: "Lead" })]
          .filter(Boolean)
          .join(" · "),
      renderDetailDrawer: (lead, helpers) => (
        <LeadDetailDrawerBody lead={lead} t={t} onNavigateFullPage={helpers.close} />
      ),
      toolbarContent: (
        <LeadsToolbarContent
          t={t}
          isRtl={isRtl}
          matchedLeadWorkflow={matchedLeadWorkflow}
          selectedLeadPipelineLabel={selectedLeadPipelineLabel}
          leadWorkflows={leadWorkflows}
          onSelectPipeline={(id) => setActiveWorkflow("lead", id)}
          statuses={statuses}
          statusFilter={statusFilter}
          onStatusFilterChange={handleStatusFilterChange}
          hideStatusFilter
        />
      ),
      permissions: {
        canView: CRM_PERMISSIONS.LEADS_READ,
        canCreate: CRM_PERMISSIONS.LEADS_CREATE,
        canUpdate: CRM_PERMISSIONS.LEADS_UPDATE,
        canDelete: false,
      },
      viewModes: ["Table", "Kanban", "CardGrid", "SplitPane"],
      defaultView: (defaultDealViewMode as CrudViewMode) || "Kanban",
      kanbanGroupField: "stageKey",
      workflowKanbanConfig: {
        enableKeyboardMove: true,
        onAddItemToStage: () => setIsCreateOpen(true),
        addItemLabel: t("crmLeads.kanban.addLead", { defaultValue: "Add lead" }),
        stages: sortedStages.map((stg) => {
          const colorToken = resolveDefaultStageColor(
            stg.stageKey,
            stg.category,
            stg.sortOrder,
            stg.color,
          );
          const colorMeta = STAGE_COLOR_PALETTE[colorToken];
          const customHex = stg.customColorHex || stg.properties?.customColorHex;
          return {
            stageKey: stg.stageKey,
            label: getStageDisplayLabel(stg),
            category: stg.category,
            colorClass: colorMeta.badgeClass,
            swatchClass: colorMeta.swatchClass,
            customColorHex: customHex,
            wipLimit: stg.properties?.wipLimit ? Number(stg.properties.wipLimit) : undefined,
            headerSummary: (stageItems: CrmLead[]) => (
              <span className="inline-flex items-center gap-1.5 font-medium text-nx-ink-2 tabular-nums text-xs">
                {customHex && (
                  <span
                    className="inline-block w-2 h-2 rounded-full border"
                    style={{ backgroundColor: customHex, borderColor: customHex }}
                  />
                )}
                {sumLeadsInBaseCurrency(stageItems)}
              </span>
            ),
          };
        }),
        stageField: (lead: CrmLead) =>
          lead.stageKey || (lead.status ? `lead.${lead.status.toLowerCase()}` : ""),
        evaluateDropTarget: (lead: CrmLead, targetStageKey: string) => {
          const fromKey = lead.stageKey || `lead.${lead.status.toLowerCase()}`;
          const evalResult = evaluateLeadStageTransition(
            lead,
            fromKey,
            targetStageKey,
            language === "ar",
          );
          const parallelCount = evalResult.matchedTransitions?.length ?? 1;
          return {
            state: evalResult.status,
            actionLabel: evalResult.actionLabel || evalResult.matchedTransition?.nameEn,
            transitionId: evalResult.matchedTransition?.id,
            transitions: evalResult.matchedTransitions,
            badgeText:
              evalResult.status === "blocked"
                ? evalResult.reason ||
                  t("crmLeads.kanban.blocked", { defaultValue: "Transition Blocked" })
                : parallelCount > 1
                  ? t("crmLeads.kanban.pathsAvailable", {
                      count: parallelCount,
                      defaultValue: `${parallelCount} Paths Available`,
                    })
                  : evalResult.status === "allowed_screen_required"
                    ? t("crmLeads.kanban.opensTransitionScreen", {
                        defaultValue: "Opens Transition Screen",
                      })
                    : t("crmLeads.kanban.instantMove", { defaultValue: "Instant Move" }),
            reason: evalResult.reason,
          };
        },
        onMoveItem: (lead: CrmLead, targetStageKey: string, evalResult?: DropEvaluationResult) => {
          void handleLeadStageTransition(lead, targetStageKey, evalResult);
        },
        renderCard: (lead: CrmLead) => (
          <LeadsKanbanCardItem
            lead={lead}
            activeLeadWorkflow={activeLeadWorkflow}
            baseCurrency={baseCurrency}
            autoConvertToBase={autoConvertToBase}
            showOriginalCurrencyBadge={showOriginalCurrencyBadge}
            convertAmount={convertAmount}
            onOpenLinkContact={openLinkContactDialog}
            onOpenConvert={openConvertDialog}
            onOpenAssignOwner={canAssignOwner ? openAssignOwnerDialog : undefined}
            onClaimLead={
              canTriageUnassigned && onClaimLead && !lead.ownerUserId
                ? (ld) => {
                    void onClaimLead(ld);
                  }
                : undefined
            }
            onUpdateLeadStatus={(ld, target) => {
              void handleLeadStageTransition(ld, target);
            }}
          />
        ),
      },
      renderCardGridItem: (lead: CrmLead, actions: React.ReactNode) =>
        renderLeadsCardGridItemCard(
          lead,
          actions,
          baseCurrency,
          autoConvertToBase,
          showOriginalCurrencyBadge,
          convertAmount,
          navigateLead,
          t,
        ),
      renderSplitDetail: (lead: CrmLead, actions: React.ReactNode) =>
        renderLeadsSplitDetailCard(lead, actions, t),
      columns,
      getActions: (): CrudAction<CrmLead>[] => [
        {
          label: t("crmLeads.actions.viewDetails"),
          icon: <ArrowUpRight className="size-3.5" />,
          onClick: (lead: CrmLead) => navigateLead(lead.id),
        },
        {
          label: t("crmLeads.actions.editLead", { defaultValue: "Edit lead" }),
          icon: <Pencil className="size-3.5" />,
          isEdit: true,
          onClick: (lead: CrmLead) => navigateLead(lead.id),
        },
        {
          label: t("crmLeads.actions.qualify"),
          icon: <CheckCircle2 className="size-3.5" />,
          onClick: (lead: CrmLead) => openQualifyDialog(lead),
          show: (lead: CrmLead) =>
            lead.status !== "Qualified" &&
            lead.status !== "Converted" &&
            lead.status !== "Disqualified",
        },
        {
          label: t("crmLeads.actions.disqualify", { defaultValue: "Disqualify" }),
          icon: <XCircle className="size-3.5" />,
          onClick: (lead: CrmLead) => {
            void handleLeadStageTransition(lead, "lead.disqualified");
          },
          show: (lead: CrmLead) => lead.status !== "Converted" && lead.status !== "Disqualified",
        },
        {
          label: t("crmLeads.actions.claimLead", { defaultValue: "Claim Lead" }),
          icon: <UserPlus className="size-3.5" />,
          onClick: (lead: CrmLead) => {
            void onClaimLead?.(lead);
          },
          show: (lead: CrmLead) =>
            Boolean(
              canTriageUnassigned &&
              onClaimLead &&
              !lead.ownerUserId &&
              lead.status !== "Converted" &&
              lead.status !== "Disqualified",
            ),
        },
        {
          label: t("crmLeads.actions.assignOwner"),
          icon: <UserCheck className="size-3.5" />,
          onClick: (lead: CrmLead) => openAssignOwnerDialog?.(lead),
          show: (lead: CrmLead) =>
            Boolean(
              canAssignOwner &&
              openAssignOwnerDialog &&
              lead.status !== "Converted" &&
              lead.status !== "Disqualified",
            ),
        },
        {
          label: t("crmLeads.actions.linkContact"),
          icon: <LinkIcon className="size-3.5" />,
          onClick: (lead: CrmLead) => openLinkContactDialog(lead),
          show: (lead: CrmLead) => lead.status !== "Converted" && lead.status !== "Disqualified",
        },
        {
          label: t("crmLeads.actions.convert"),
          icon: <ArrowUpRight className="size-3.5" />,
          onClick: (lead: CrmLead) => openConvertDialog(lead),
          show: (lead: CrmLead) =>
            (lead.status === "Qualified" || lead.status === "New" || lead.status === "Working") &&
            !lead.convertedOpportunityId,
        },
      ],
      customTableProps: {
        toolbarActiveFilterCount: statusFilter ? 1 : 0,
        onRefresh,
        emptyMessage: (
          <EmptyState
            title={t("crmLeads.table.emptyTitle")}
            description={t("crmLeads.table.emptyDescription")}
          />
        ),
      },
      onCreateClick: () => setIsCreateOpen(true),
    };
  }, [
    kpiCards,
    statusTabs,
    navigateLead,
    t,
    language,
    baseCurrency,
    autoConvertToBase,
    convertAmount,
    showOriginalCurrencyBadge,
    activeLeadWorkflow,
    leadWorkflows,
    activeLeadWorkflowId,
    setActiveWorkflow,
    defaultDealViewMode,
    statusFilter,
    handleStatusFilterChange,
    statuses,
    sumLeadsInBaseCurrency,
    handleLeadStageTransition,
    getStageDisplayLabel,
    openQualifyDialog,
    openLinkContactDialog,
    openConvertDialog,
    openAssignOwnerDialog,
    canAssignOwner,
    onClaimLead,
    canTriageUnassigned,
    setIsCreateOpen,
    onRefresh,
    columns,
    isRtl,
  ]);

  return { crudConfig, columns };
}
