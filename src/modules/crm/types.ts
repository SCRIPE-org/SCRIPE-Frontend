/**
 * Shared CRM Intra-Module Contract Barrel (`FE-018`)
 *
 * Exposes domain types, workflow catalogs/stores/dialogs, and activity timeline
 * widgets shared across CRM sub-modules without sibling-to-sibling direct imports.
 */
export type { CrmAccount } from "./accounts/src/domain/models/crm-account.types";
export { ActivityTimeline } from "./activities/src/presentation/components/ActivityTimeline";
export { ActivityTimelineSkeleton } from "./activities/src/presentation/components/ActivityTimelineSkeleton";
export {
  DEFAULT_BUYING_COMMITTEE_ROLES,
  DEFAULT_CRM_SCOPED_ROLES,
} from "./workflows/src/domain/constants/crmWorkflowGovernanceCatalog";
export { INITIAL_CRM_WORKFLOWS } from "./workflows/src/domain/constants/crmWorkflowInitialCatalog";
export {
  resolveValidApprovedRoles,
  buildCrmWorkflowActorContext,
} from "./workflows/src/presentation/utils/crmWorkflowActorContext";
export { CrmWorkflowTransitionDialog } from "./workflows/src/presentation/components/transition/CrmWorkflowTransitionDialog";
export type {
  TransitionRecordContext,
  CrmWorkflowTransitionSubmitPayload,
} from "./workflows/src/presentation/components/transition/crmTransitionTypes";
export type {
  CrmWorkflowDefinition,
  EvaluatedWorkflowTransition,
} from "./workflows/src/domain/constants/crmWorkflowRuleCatalogAndEval";
export { useCrmWorkflowGovernanceQuery } from "./workflows/src/presentation/viewmodels/useCrmWorkflowGovernanceQuery";
export { useCrmWorkflowsStore } from "./workflows/src/presentation/stores/useCrmWorkflowsStore";
