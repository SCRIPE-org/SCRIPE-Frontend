/**
 * English localization dictionary for shared CRM shell, navigation, entity search,
 * pipeline selector, smart guide, and common action primitives.
 */
export const en = {
  crm: {
    navigation: "CRM Navigation",
    tabs: {
      overview: "Overview",
      leads: "Leads",
      deals: "Deals & Opportunities",
      accounts: "Accounts",
      contacts: "Contacts",
      activities: "Activities",
      pipelines: "Pipelines",
      reports: "Reports",
      settings: "Settings",
    },
    actions: {
      createDeal: "New Deal",
      createLead: "New Lead",
      searchPlaceholder: "Search deals & accounts...",
      clearSearch: "Clear search",
      filter: "Filter",
      refresh: "Refresh",
      viewPipeline: "View Full Pipeline",
      verifyContact: "Link Account / Contact",
      cancel: "Cancel",
      dismiss: "Dismiss",
      newShort: "New",
      filters: "Filters",
    },
    pipeline: {
      stages: {
        discovery: "Discovery",
        qualification: "Qualification",
        solution_fit: "Solution Fit",
        proposal: "Proposal",
        negotiation: "Negotiation",
        won: "Closed Won",
        lost: "Closed Lost",
      },
      allPipelinesOption: "All Commercial Pipelines",
      selectPipelinePlaceholder: "Select pipeline...",
      filterPipelineLabel: "Filter by pipeline",
    },
    toolbar: {
      workspacePreferences: "Workspace preferences",
      currencyLabel: "Currency:",
      currencyTooltip: "CRM Base Reporting Currency (Live Exchange Rate Conversion)",
      quickSettingsPlaceholder: "Quick Settings",
      smartGuideBtn: "Smart Guide",
      interactiveTourBtn: "Interactive Tour",
      tipOverview:
        "Smart Tip: Switch pipelines at the top right or click any stage in the velocity strip to filter deals.",
      tipPipelines:
        "Smart Tip: Click any stage node for 18-Token + Custom Hex colors, or open the 4-Category Rule Catalog & Live Simulator.",
      tipDeals:
        "Smart Tip: Configure Kanban Swimlanes, WIP Limits & Card Density via Board Settings, or open Deal 360.",
      tipSettings:
        "Smart Tip: Decoupled CRM Pipeline Roles (pipe_role:*) govern stage approvals & monetary thresholds independently from Identity RBAC roles.",
      quickJump: {
        pipelineRoles: "Pipeline & Workflow Roles",
        slaEscalation: "Stage SLA & Escalation",
        fieldLocking: "Field-Locking & Playbooks",
        customFields: "Custom Fields & Schemas",
        dictionaries: "Commercial Dictionaries",
        currencyFx: "Multi-Currency & FX Table",
        quotesApprovals: "Quote Rules & Approvals",
        numberingHandoffs: "Numbering & Sports OS",
      },
    },
    smartGuide: {
      coachBadge: "SCRIPE CRM v4 INTERACTIVE COACH",
      journeysCountBadge: "3 Guided Journeys",
      modalTitle: "CRM Smart Guide & Interactive User Journeys",
      modalSubtitle:
        "Master the 4-layer role architecture, 2D Workflow Studio v4, SAP-style stage field locks, and Deal 360 execution.",
      closeBtn: "Close Guide",
      j1Badge: "Governance & Queues",
      j1Title: "1. Decoupled Pipeline Roles vs. Identity RBAC",
      j1Summary:
        "All commercial reps share Identity role 'CRM Sales Rep', while functional approval authority inside pipelines is governed by decoupled CRM Pipeline Roles (pipe_role:deal_desk, pipe_role:commercial_director, pipe_role:finance_gatekeeper) with monetary limits and backup delegation.",
      j1Step1:
        "Layer 1 — Platform Identity RBAC: Controls module access & crm.workflow_roles.manage.",
      j1Step2:
        "Layer 2 — CRM Pipeline Roles (pipe_role:*): Functional approval queues with members, monetary caps & backup role.",
      j1Step3:
        "Layer 3 — Record-Relative Principals (ABAC): Record Owner, Creator, Line Manager & Four-Eyes.",
      j1Step4:
        "Layer 4 — Buying Committee Roles: Customer stakeholders (Decision Maker, CFO, Legal).",
      j1Cta: "Open Pipeline Roles Settings",
      j2Badge: "2D Studio v4",
      j2Title: "2. 2D Workflow Studio, Harmonic Colors & Live Simulator",
      j2Summary:
        "Design Deal & Lead pipelines visually with 18 Nexus color tokens + Custom Hex (#RRGGBB) auto-harmonized via CSS color-mix(), SAP-style Stage Field-Locking, Stage Playbook Auto-Tasks, and the Live Simulation Sandbox.",
      j2Step1:
        "Click any Stage Node to pick from 18 semantic swatches or any Custom Hex (#RRGGBB).",
      j2Step2:
        "Configure Stage Playbook mandatory tasks and SAP-style Read-Only Field Locks per stage.",
      j2Step3:
        "Open the 4-Category Rule Catalog to configure Multi-Tier Approval Matrices (Any/All Quorum).",
      j2Step4:
        "Click 'Simulate Workflow' on the 2D Canvas toolbar to test Allowed (Emerald) vs Blocked (Rose) transitions live.",
      j2Cta: "Launch 2D Workflow Studio",
      j3Badge: "Deal 360 & Sports OS",
      j3Title: "3. Deal 360 Buying Committee, Quotes & Audit Ledger",
      j3Summary:
        "Manage customer Buying Committee stakeholders, build multi-item commercial quotes with automatic >15% discount approval gates, complete Stage Playbook checklists, and trigger native Venue & Academy B2B provisioning.",
      j3Step1:
        "Assign customer contacts to Buying Committee roles or add new stakeholder roles inline.",
      j3Step2: "Verify Stage Dwell-Time SLA status and check off Stage Playbook tasks.",
      j3Step3: "Inspect the Bidirectional Stage Transition & Approval Audit Ledger.",
      j3Step4:
        "Place Venue Block-Booking Holds or provision Academy B2B Scholarship Cohorts in 1 click.",
      j3Cta: "Explore Opportunities Kanban",
    },
    errors: {
      loadFailed: "Failed to load CRM data",
      retry: "Retry",
      accessDenied: "You do not have permission to access this CRM workspace.",
    },
    entitySearch: {
      placeholderCanonicalContact: "Search account or contact...",
      placeholderAccount: "Search commercial account...",
      placeholderContact: "Search contact stakeholder...",
      placeholderAssignee: "Search commercial owner or team...",
      searchPlaceholder: "Type name, company, email or role...",
      emptyText: "No records found",
      noResultsText: "No matching records found",
      quickCreateBtn: "Quick Create",
      quickCreateTitleAccount: "Quick Create Account",
      quickCreateTitleContact: "Quick Create Contact",
      quickCreateTitleCanonicalContact: "Quick Create Customer Record",
      quickCreateSubtitle: "Create and immediately link this record without leaving your workflow.",
      recordTypeLabel: "Record Type",
      recordTypeContact: "Contact (Person)",
      recordTypeAccount: "Account (Organization)",
      nameEnLabel: "Name (English)",
      nameEnPlaceholder: "e.g. Al-Hilal Sports Club / Sara Mansour",
      nameEnRequired: "Name (English) is required",
      nameArLabel: "Name (Arabic)",
      nameArPlaceholder: "Optional Arabic display name...",
      emailLabel: "Email",
      emailPlaceholder: "name@organization.com",
      phoneLabel: "Phone",
      phonePlaceholder: "+966 5x xxx xxxx",
      jobTitleLabel: "Job Title",
      jobTitlePlaceholder: "e.g. Commercial Director",
      createAndSelectBtn: "Create & Select",
      creatingBtn: "Creating...",
      createFailed: "Failed to create record",
      kindOrganization: "Organization",
      kindPerson: "Person",
    },
    scope: {
      restrictedPipelinesNotice:
        "One or more restricted pipelines require explicit pipeline access even for organization-wide readers.",
      filterAllAccessible: "All Accessible",
      filterMine: "Owned by Me",
      filterMyTeam: "My Team",
      filterUnassigned: "Unassigned",
      filterOwnerPlaceholder: "Filter by owner...",
      filterTeamPlaceholder: "Filter by team...",
      clearScopeFilters: "Clear filters",
      reassignVisibilityLossWarning:
        "Reassigning this record to another owner may remove it from your visible workspace under your current record access scope.",
      visibilityDefaultsTitle: "Organization-Wide Record Visibility Defaults",
      visibilityDefaultsSubtitle:
        "Baseline intra-tenant visibility applied per entity when a role permission does not define an explicit Record Scope.",
      leadVisibilityLabel: "Leads Default Visibility",
      opportunityVisibilityLabel: "Opportunities Default Visibility",
      accountVisibilityLabel: "Accounts Default Visibility",
      contactVisibilityLabel: "Contacts Default Visibility",
      activityVisibilityLabel: "Activities Default Visibility",
    },
  },
  crmShared: {
    title: "CRM Shared Foundations",
  },
};
