/**
 * English translations for data transfer jobs sub-module.
 */
export const en = {
  adminDataTransferJobs: {
    title: "Transfer Jobs & Executions",
    subtitle:
      "Real-time monitoring, progress telemetry, and artifact management for all background import, export, and migration pipelines.",
    searchPlaceholder: "Search by job ID, entity, or file name...",
    empty: {
      title: "No transfer jobs found",
      description: "No data transfer jobs match the selected filter criteria.",
      unfilteredTitle: "No transfer jobs yet",
      unfilteredDescription:
        "Launch Import Studio or export data from an entity to queue your first background transfer job.",
    },
    error: {
      title: "Unable to load transfer jobs",
      description: "An unexpected error occurred while fetching background job telemetry.",
    },
    kpis: {
      totalJobs: "Total Jobs",
      activeJobs: "Active / Running",
      completedJobs: "Completed",
      failedJobs: "Failed / Cancelled",
    },
    columns: {
      jobId: "Job ID",
      kind: "Type",
      entityKey: "Target Entity",
      status: "Execution Status",
      progress: "Progress",
      rowsSummary: "Processed / Total",
      metrics: "Committed / Rejected",
      createdAt: "Submitted",
      actions: "Actions",
    },
    kinds: {
      Import: "Import",
      Export: "Export",
      Migration: "Migration",
      MultiSheetMigration: "Multi-Sheet Migration",
    },
    statuses: {
      Queued: "Queued",
      Pending: "Pending",
      Running: "Executing",
      Completed: "Completed",
      CompletedWithErrors: "Completed with Errors",
      Failed: "Failed",
      Cancelled: "Cancelled",
      Expired: "Expired",
    },
    actions: {
      cancel: "Cancel Job",
      cancelPrompt: "Cancel this job execution?",
      downloadRejected: "Download Rejections",
      downloadExport: "Download Export",
      launchStudio: "Launch Studio",
      refresh: "Refresh Telemetry",
      jobIdCopied: "Job ID copied to clipboard.",
    },
    modes: {
      Insert: "Insert",
      Update: "Update",
      Upsert: "Upsert",
      AppendOnly: "Append Only",
      UpdateOnly: "Update Only",
    },
    onboardingModes: {
      None: "None",
      SkipExisting: "Skip Existing",
      StagedPendingInvite: "Staged Pending Invite",
      ThrottledActivationEmails: "Throttled Activation Emails",
      OneTimeAutoPassword: "One-Time Auto Password",
    },
    tenantRequired: {
      title: "Tenant Context Required",
      description:
        "Data transfer background jobs and executions are scoped to a tenant. Please switch to an active tenant context to view and execute jobs.",
      switchHint:
        "Use the Tenant Workspace switcher in the top header bar or click Select Tenant Workspace to enter a tenant context in place.",
      goToTenants: "Select Tenant Workspace",
      retry: "Check Context Again",
    },
    cancelDialog: {
      title: "Cancel Transfer Job",
      description:
        "Are you sure you want to request cancellation for job {jobId}? In-flight batches will be safely halted and committed records preserved.",
      confirm: "Yes, Cancel Job",
      cancelling: "Cancelling job...",
      success: "Cancellation requested successfully.",
      error: "Failed to cancel job.",
    },
    download: {
      starting: "Preparing download...",
      success: "Artifact downloaded successfully.",
      failed: "Failed to download artifact workbook.",
    },
    filters: {
      allStatuses: "All Statuses",
      allKinds: "All Types",
    },
    detail: {
      fileName: "Source File",
      importMode: "Import Mode",
      onboardingMode: "Onboarding Mode",
      fileFormat: "File Format",
      startedAt: "Started",
      completedAt: "Completed",
      expiresAt: "Artifact Expires",
      errorSummary: "Failure Summary",
      validRows: "Valid Rows",
      createdUpdatedRows: "Created / Updated",
    },
    studioPicker: {
      title: "Select Target Entity for Import Studio",
      description:
        "Choose which tenant-enabled entity you want to import into. Only entities allowed by your active edition and import permissions are listed.",
      entityLabel: "Target Entity",
      entityPlaceholder: "Choose an importable entity...",
      confirm: "Open Import Studio",
      loadingCatalog: "Loading tenant entity catalog...",
      emptyTitle: "No Importable Entities Available",
      emptyDescription:
        "No entities currently permit spreadsheet import for your active tenant edition or permission role.",
      noImportableActionTooltip: "No importable entities are available for this tenant or role.",
      multiSheetTag: "Multi-sheet",
    },
  },
};
