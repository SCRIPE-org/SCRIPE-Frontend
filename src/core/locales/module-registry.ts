/**
 * Workspace registry loaded with the authenticated shell and full preview.
 * Public authentication uses the smaller auth-registry.ts instead.
 *
 * WHY: Lazy-loading module locales via useEffect causes a "flash of untranslated content"
 * because React renders the component BEFORE the async import() resolves.
 *
 * HOW: Each module's locale barrel (locales/index.ts) re-exports { en, ar }.
 * We import ALL of them synchronously and merge into two flat dictionaries.
 * The I18nProvider initializes its registry with these merged dictionaries,
 * so translations are available on the VERY FIRST render — zero flash.
 *
 * ADDING A NEW MODULE: Just add an import + spread line below.
 *
 * SCOPE: modules only. Keys shared across surfaces (nav, shell, primitives,
 * errors) belong directly in core/locales/{en,ar}.ts — not here.
 */

// ─── Auth ──────────────────────────────────────────────
import { en as authEn, ar as authAr } from "@modules/auth/core/locales";
import { en as signinEn, ar as signinAr } from "@modules/auth/signin/locales";
import { en as signupEn, ar as signupAr } from "@modules/auth/signup/locales";
import { en as accountSetupEn, ar as accountSetupAr } from "@modules/auth/account-setup/locales";

// ─── Monitoring ────────────────────────────────────────
import { en as analyticsEn, ar as analyticsAr } from "@modules/monitoring/analytics/locales";
import { en as auditEn, ar as auditAr } from "@modules/monitoring/audit/locales";
import { en as dashboardEn, ar as dashboardAr } from "@modules/monitoring/dashboard/locales";
import { en as securityEn, ar as securityAr } from "@modules/monitoring/security/locales";
import {
  en as platformHealthEn,
  ar as platformHealthAr,
} from "@modules/monitoring/platform-health/locales";

// ─── Identity ──────────────────────────────────────────
import { en as adminEn, ar as adminAr } from "@modules/identity/admin/locales";
import { en as idpEn, ar as idpAr } from "@modules/identity/identity-providers/locales";
import { en as oauthEn, ar as oauthAr } from "@modules/identity/oauth-apps/locales";
import { en as permissionsEn, ar as permissionsAr } from "@modules/identity/permissions/locales";
import { en as rolesEn, ar as rolesAr } from "@modules/identity/roles/locales";
import { en as tenantsEn, ar as tenantsAr } from "@modules/identity/tenants/locales";
import { en as userGroupsEn, ar as userGroupsAr } from "@modules/identity/user-groups/locales";
import {
  en as customerAccountsEn,
  ar as customerAccountsAr,
} from "@modules/identity/customer-accounts/locales";

// ─── Customization ─────────────────────────────────────
import {
  en as custSettingsEn,
  ar as custSettingsAr,
} from "@modules/customization/settings/locales";
import { en as custStudioEn, ar as custStudioAr } from "@modules/customization/studio/locales";
import {
  en as tenantSettingsEn,
  ar as tenantSettingsAr,
} from "@modules/customization/tenant-settings/locales";

// ─── Entitlements ──────────────────────────────────────
import { en as entitlementsEn, ar as entitlementsAr } from "@modules/entitlements/core/locales";
import {
  en as onboardingQuestionsEn,
  ar as onboardingQuestionsAr,
} from "@modules/entitlements/onboarding-questions/locales";
import {
  en as recommendationRulesEn,
  ar as recommendationRulesAr,
} from "@modules/entitlements/recommendation-rules/locales";
import { en as editionsEn, ar as editionsAr } from "@modules/entitlements/editions/locales";
import { en as featuresEn, ar as featuresAr } from "@modules/entitlements/features/locales";
import {
  en as subscriptionsEn,
  ar as subscriptionsAr,
} from "@modules/entitlements/subscriptions/locales";
import { en as billingEn, ar as billingAr } from "@modules/entitlements/billing/locales";
import {
  en as tenantPlansEn,
  ar as tenantPlansAr,
} from "@modules/entitlements/tenant-plans/locales";
import {
  en as userSubscriptionsEn,
  ar as userSubscriptionsAr,
} from "@modules/entitlements/user-subscriptions/locales";
import {
  en as stripeConnectEn,
  ar as stripeConnectAr,
} from "@modules/entitlements/stripe-connect/locales";
import {
  en as platformStripeEn,
  ar as platformStripeAr,
} from "@modules/entitlements/platform-stripe/locales";
import {
  en as revenueAnalyticsEn,
  ar as revenueAnalyticsAr,
} from "@modules/entitlements/analytics/locales";
import {
  en as signupContentEn,
  ar as signupContentAr,
} from "@modules/entitlements/signup-content/locales";
import {
  en as activateWorkspaceEn,
  ar as activateWorkspaceAr,
} from "@modules/entitlements/activate-workspace/locales";

// ─── Communication, Integrations & Media ─────────────────
import { en as communicationEn, ar as communicationAr } from "@modules/communication/core/locales";
import { en as webhooksEn, ar as webhooksAr } from "@modules/integrations/webhooks/locales";
import { en as apikeysEn, ar as apikeysAr } from "@modules/integrations/apikeys/locales";
import { en as mediaEn, ar as mediaAr } from "@modules/media/library/locales";

// ─── Ecosystem ─────────────────────────────────────────
import { en as recycleBinEn, ar as recycleBinAr } from "@modules/ecosystem/recycle-bin/locales";

// ─── Profile ───────────────────────────────────────────
import { en as profileEn, ar as profileAr } from "@modules/profile/core/locales";

// ─── Home ──────────────────────────────────────────────
import { en as homeEn, ar as homeAr } from "@modules/home/core/locales";

// ─── Deep Merge (shared utility) ───────────────────────
import { deepMerge } from "@core/utils/deep-merge";

// ─── Plugins (5 sub-modules, each owning their slice of the "plugins" key) ──
import { en as pluginsCatalogEn, ar as pluginsCatalogAr } from "@modules/plugins/catalog/locales";
import {
  en as pluginsInstalledEn,
  ar as pluginsInstalledAr,
} from "@modules/plugins/installed/locales";
import { en as pluginsLogsEn, ar as pluginsLogsAr } from "@modules/plugins/logs/locales";
import {
  en as pluginsSettingsEn,
  ar as pluginsSettingsAr,
} from "@modules/plugins/settings/locales";
import {
  en as pluginsDefinitionsEn,
  ar as pluginsDefinitionsAr,
} from "@modules/plugins/definitions/locales";

// ─── Compliance (7 sub-modules) ─────────────────────────────────────────────
import {
  en as compDashboardEn,
  ar as compDashboardAr,
} from "@modules/compliance/dashboard/locales";
import { en as compDsrEn, ar as compDsrAr } from "@modules/compliance/dsr/locales";
import { en as compConsentEn, ar as compConsentAr } from "@modules/compliance/consent/locales";
import {
  en as compRetentionEn,
  ar as compRetentionAr,
} from "@modules/compliance/retention/locales";
import {
  en as compInventoryEn,
  ar as compInventoryAr,
} from "@modules/compliance/inventory/locales";
import { en as compReportsEn, ar as compReportsAr } from "@modules/compliance/reports/locales";
import {
  en as compRegulationsEn,
  ar as compRegulationsAr,
} from "@modules/compliance/regulations/locales";

// ─── Hrms (7 sub-modules, each owning their slice of the "hrms" key) ───────
import {
  en as hrmsStaffMemberEn,
  ar as hrmsStaffMemberAr,
} from "@modules/hrms/staff-member/locales";
import {
  en as hrmsCertificationEn,
  ar as hrmsCertificationAr,
} from "@modules/hrms/certification/locales";
import {
  en as hrmsEmploymentRecordEn,
  ar as hrmsEmploymentRecordAr,
} from "@modules/hrms/employment-record/locales";
import {
  en as hrmsQualificationEn,
  ar as hrmsQualificationAr,
} from "@modules/hrms/qualification/locales";
import {
  en as hrmsStaffAssignmentEn,
  ar as hrmsStaffAssignmentAr,
} from "@modules/hrms/staff-assignment/locales";
import {
  en as hrmsStaffAvailabilityEn,
  ar as hrmsStaffAvailabilityAr,
} from "@modules/hrms/staff-availability/locales";
import {
  en as hrmsStaffCompetencyEn,
  ar as hrmsStaffCompetencyAr,
} from "@modules/hrms/staff-competency/locales";
import { en as hrmsOverviewEn, ar as hrmsOverviewAr } from "@modules/hrms/overview/locales";
import { en as hrmsPayrollEn, ar as hrmsPayrollAr } from "@modules/hrms/payroll/locales";
import { en as hrmsLeavesEn, ar as hrmsLeavesAr } from "@modules/hrms/leaves/locales";
import { en as hrmsJobsEn, ar as hrmsJobsAr } from "@modules/hrms/jobs/locales";
import { en as hrmsAttendanceEn, ar as hrmsAttendanceAr } from "@modules/hrms/attendance/locales";
import { en as hrmsSchedulesEn, ar as hrmsSchedulesAr } from "@modules/hrms/schedules/locales";
import {
  en as hrmsRecruitmentEn,
  ar as hrmsRecruitmentAr,
} from "@modules/hrms/recruitment/locales";
import { en as hrmsProjectsEn, ar as hrmsProjectsAr } from "@modules/hrms/projects/locales";
import { en as hrmsDailyWagesEn, ar as hrmsDailyWagesAr } from "@modules/hrms/daily-wages/locales";
import {
  en as hrmsProjectCostsEn,
  ar as hrmsProjectCostsAr,
} from "@modules/hrms/project-costs/locales";
import {
  en as hrmsEmployeeOpsEn,
  ar as hrmsEmployeeOpsAr,
} from "@modules/hrms/employee-operations/locales";
import {
  en as hrmsStatutoryEn,
  ar as hrmsStatutoryAr,
} from "@modules/hrms/statutory-compliance/locales";

// ─── Marketplace (6 sub-modules, each owning their slice of the "marketplace" key) ──
import {
  en as mktListingsEn,
  ar as mktListingsAr,
} from "@modules/marketplace/app-listings/locales";
import {
  en as mktCategoriesEn,
  ar as mktCategoriesAr,
} from "@modules/marketplace/categories/locales";
import {
  en as mktSubmissionsEn,
  ar as mktSubmissionsAr,
} from "@modules/marketplace/submissions/locales";
import {
  en as mktDevelopersEn,
  ar as mktDevelopersAr,
} from "@modules/marketplace/developers/locales";
import { en as mktReviewsEn, ar as mktReviewsAr } from "@modules/marketplace/reviews/locales";
import {
  en as mktFinancialsEn,
  ar as mktFinancialsAr,
} from "@modules/marketplace/financials/locales";

// ─── Custom Fields (6 sub-modules) ──────────────────────────
import {
  en as customFieldsEn,
  ar as customFieldsAr,
} from "@modules/custom-fields/custom-field/locales";
import { en as fieldGroupEn, ar as fieldGroupAr } from "@modules/custom-fields/field-group/locales";
import { en as optionSetEn, ar as optionSetAr } from "@modules/custom-fields/option-set/locales";
import {
  en as definitionExportEn,
  ar as definitionExportAr,
} from "@modules/custom-fields/definition-export/locales";
import {
  en as customFieldsSchemaEn,
  ar as customFieldsSchemaAr,
} from "@modules/custom-fields/schema/locales";
import {
  en as valueExportEn,
  ar as valueExportAr,
} from "@modules/custom-fields/value-export/locales";
import {
  en as keyManagementEn,
  ar as keyManagementAr,
} from "@modules/custom-fields/key-management/locales";

import {
  en as workManagementEn,
  ar as workManagementAr,
} from "@modules/work-management/work-item/locales";
import {
  en as analyticsEventsEn,
  ar as analyticsEventsAr,
} from "@modules/analytics/events/locales";
import { en as catalogPricingEn, ar as catalogPricingAr } from "@modules/catalog-pricing/locales";
import { en as financeEn, ar as financeAr } from "@modules/finance/locales";

// ─── Party Kernel (7 sub-modules) ───────────────────────────────────────────
import { en as partyEn, ar as partyAr } from "@modules/party-kernel/party/locales";
import { en as partyRoleEn, ar as partyRoleAr } from "@modules/party-kernel/party-role/locales";
import {
  en as partyPersonEn,
  ar as partyPersonAr,
} from "@modules/party-kernel/party-person/locales";
import {
  en as partyOrgEn,
  ar as partyOrgAr,
} from "@modules/party-kernel/party-organization/locales";
import {
  en as partyRelEn,
  ar as partyRelAr,
} from "@modules/party-kernel/party-relationship/locales";
import {
  en as contactPointEn,
  ar as contactPointAr,
} from "@modules/party-kernel/contact-point/locales";
import {
  en as mergeCandidateEn,
  ar as mergeCandidateAr,
} from "@modules/party-kernel/merge-candidate/locales";

// ─── Venue (9 sub-modules) ──────────────────────────────────────────────────
import { en as venueProfileEn, ar as venueProfileAr } from "@modules/venue/venue-profile/locales";
import { en as facilityEn, ar as facilityAr } from "@modules/venue/facility/locales";
import {
  en as schedulableResourceEn,
  ar as schedulableResourceAr,
} from "@modules/venue/schedulable-resource/locales";
import { en as venueResourceProfileEn } from "@modules/venue/facility-resource-profile/locales/resource-profile.en";
import { ar as venueResourceProfileAr } from "@modules/venue/facility-resource-profile/locales/resource-profile.ar";
import { en as availabilityEn } from "@modules/venue/availability/locales/availability.en";
import { ar as availabilityAr } from "@modules/venue/availability/locales/availability.ar";
import { en as bookingEn } from "@modules/venue/booking/locales/booking.en";
import { ar as bookingAr } from "@modules/venue/booking/locales/booking.ar";
import { en as booking360En } from "@modules/venue/booking-360/locales/booking-360.en";
import { ar as booking360Ar } from "@modules/venue/booking-360/locales/booking-360.ar";
import { en as calendarEn } from "@modules/venue/operations-calendar/locales/operations-calendar.en";
import { ar as calendarAr } from "@modules/venue/operations-calendar/locales/operations-calendar.ar";
import {
  en as venueOverviewEn,
  ar as venueOverviewAr,
} from "@modules/venue/venue-overview/locales";
import {
  en as attentionCenterEn,
  ar as attentionCenterAr,
} from "@modules/venue/attention-center/locales";
import {
  en as venueCommercialEn,
  ar as venueCommercialAr,
} from "@modules/venue/commercial/locales";
import { en as venueMoneyEn, ar as venueMoneyAr } from "@modules/venue/money/locales";
import { en as siteEn, ar as siteAr } from "@modules/venue/site/locales";
import { en as venueResourcesEn, ar as venueResourcesAr } from "@modules/venue/resources/locales";
import { en as venueCustomersEn, ar as venueCustomersAr } from "@modules/venue/customers/locales";
import { en as venueReportsEn, ar as venueReportsAr } from "@modules/venue/reports/locales";
import { en as venueSettingsEn, ar as venueSettingsAr } from "@modules/venue/settings/locales";
import { en as venueSharedEn, ar as venueSharedAr } from "@modules/venue/shared/locales";
import { en as guestPortalEn, ar as guestPortalAr } from "@modules/venue/guest-portal/locales";
import {
  en as orgDepartmentsEn,
  ar as orgDepartmentsAr,
} from "@modules/organization-core/departments/locales";
import { en as orgTeamsEn, ar as orgTeamsAr } from "@modules/organization-core/teams/locales";

// ─── Academy ────────────────────────────────────────────────────────────────
import {
  en as academyOverviewEn,
  ar as academyOverviewAr,
} from "@modules/academy/academy-overview/locales";
import {
  en as academyProgramsEn,
  ar as academyProgramsAr,
} from "@modules/academy/programs/locales";
import {
  en as academyAthletesEn,
  ar as academyAthletesAr,
} from "@modules/academy/athletes/locales";
import { en as academyTrialsEn, ar as academyTrialsAr } from "@modules/academy/trials/locales";
import {
  en as academyEnrollmentsEn,
  ar as academyEnrollmentsAr,
} from "@modules/academy/enrollments/locales";
import { en as academyGroupsEn, ar as academyGroupsAr } from "@modules/academy/groups/locales";
import {
  en as academyOfferingsEn,
  ar as academyOfferingsAr,
} from "@modules/academy/offerings/locales";
import {
  en as academyLocationsEn,
  ar as academyLocationsAr,
} from "@modules/academy/locations/locales";
import { en as academySeasonsEn, ar as academySeasonsAr } from "@modules/academy/seasons/locales";
import {
  en as academySessionsEn,
  ar as academySessionsAr,
} from "@modules/academy/sessions/locales";
import {
  en as academyAttendanceEn,
  ar as academyAttendanceAr,
} from "@modules/academy/attendance/locales";
import {
  feesReceivablesEn as academyFeesReceivablesEn,
  feesReceivablesAr as academyFeesReceivablesAr,
} from "@modules/academy/fees-receivables/locales";
import {
  reportsEn as academyReportsEn,
  reportsAr as academyReportsAr,
} from "@modules/academy/analytics-reports/locales";
import {
  en as academySportsSetupEn,
  ar as academySportsSetupAr,
} from "@modules/academy/setup/sports/locales";
// ─── CRM ───────────────────────────────────────────────
import { en as crmSharedEn, ar as crmSharedAr } from "@modules/crm/shared/locales";
import { en as crmOverviewEn, ar as crmOverviewAr } from "@modules/crm/overview/locales";
import { en as crmWorkflowsEn, ar as crmWorkflowsAr } from "@modules/crm/workflows/locales";
import { en as crmReportsEn, ar as crmReportsAr } from "@modules/crm/reports/locales";
import { en as crmSettingsEn, ar as crmSettingsAr } from "@modules/crm/settings/locales";
import { en as crmLeadsEn, ar as crmLeadsAr } from "@modules/crm/leads/locales";
import {
  en as crmOpportunitiesEn,
  ar as crmOpportunitiesAr,
} from "@modules/crm/opportunities/locales";
import { en as crmAccountsEn, ar as crmAccountsAr } from "@modules/crm/accounts/locales";
import { en as crmContactsEn, ar as crmContactsAr } from "@modules/crm/contacts/locales";
import { en as crmActivitiesEn, ar as crmActivitiesAr } from "@modules/crm/activities/locales";

// ─── Data Transfer (3 sub-modules) ─────────────────────────
import {
  en as dataTransferEntitiesEn,
  ar as dataTransferEntitiesAr,
} from "@modules/data-transfer/entities/locales";
import {
  en as dataTransferJobsEn,
  ar as dataTransferJobsAr,
} from "@modules/data-transfer/jobs/locales";
import {
  en as dataTransferPresetsEn,
  ar as dataTransferPresetsAr,
} from "@modules/data-transfer/presets/locales";

// ─── Merged Dictionaries ───────────────────────────────
export const allModulesEn: Record<string, unknown> = deepMerge(
  {},
  authEn,
  signinEn,
  signupEn,
  accountSetupEn,
  // Monitoring
  analyticsEn,
  auditEn,
  dashboardEn,
  securityEn,
  platformHealthEn,
  // Identity
  adminEn,
  idpEn,
  oauthEn,
  permissionsEn,
  rolesEn,
  tenantsEn,
  userGroupsEn,
  customerAccountsEn,
  // Customization
  custSettingsEn,
  custStudioEn,
  tenantSettingsEn,
  // Entitlements (all share "entitlements" top-level key — deepMerge required)
  entitlementsEn,
  onboardingQuestionsEn,
  recommendationRulesEn,
  editionsEn,
  featuresEn,
  subscriptionsEn,
  billingEn,
  tenantPlansEn,
  userSubscriptionsEn,
  stripeConnectEn,
  platformStripeEn,
  revenueAnalyticsEn,
  signupContentEn,
  activateWorkspaceEn,
  // Communication, Integrations & Media
  communicationEn,
  webhooksEn,
  apikeysEn,
  mediaEn,
  // Ecosystem
  recycleBinEn,
  // Profile
  profileEn,
  // Home
  homeEn,
  // Plugins (5 sub-modules, all merge into "plugins" key — deepMerge required)
  pluginsCatalogEn,
  pluginsInstalledEn,
  pluginsLogsEn,
  pluginsSettingsEn,
  pluginsDefinitionsEn,
  // Compliance (7 sub-modules, each owns their slice of the "compliance" key)
  compDashboardEn,
  compDsrEn,
  compConsentEn,
  compRetentionEn,
  compInventoryEn,
  compReportsEn,
  compRegulationsEn,
  // Hrms (7 sub-modules, each owns their slice of the "hrms" key)
  hrmsStaffMemberEn,
  hrmsCertificationEn,
  hrmsEmploymentRecordEn,
  hrmsQualificationEn,
  hrmsStaffAssignmentEn,
  hrmsStaffAvailabilityEn,
  hrmsStaffCompetencyEn,
  hrmsOverviewEn,
  hrmsPayrollEn,
  hrmsLeavesEn,
  hrmsJobsEn,
  hrmsAttendanceEn,
  hrmsSchedulesEn,
  hrmsRecruitmentEn,
  hrmsProjectsEn,
  hrmsDailyWagesEn,
  hrmsProjectCostsEn,
  hrmsEmployeeOpsEn,
  hrmsStatutoryEn,
  // Marketplace (6 sub-modules, all merge into "marketplace" key)
  mktListingsEn,
  mktCategoriesEn,
  mktSubmissionsEn,
  mktDevelopersEn,
  mktReviewsEn,
  mktFinancialsEn,
  // Custom Fields (7 sub-modules)
  customFieldsEn,
  fieldGroupEn,
  optionSetEn,
  definitionExportEn,
  customFieldsSchemaEn,
  valueExportEn,
  keyManagementEn,
  workManagementEn,
  analyticsEventsEn,
  // Party Kernel
  partyEn,
  partyRoleEn,
  partyPersonEn,
  partyOrgEn,
  partyRelEn,
  contactPointEn,
  mergeCandidateEn,
  // Venue (12 sub-modules)
  venueProfileEn,
  facilityEn,
  schedulableResourceEn,
  venueResourceProfileEn,
  availabilityEn,
  bookingEn,
  booking360En,
  calendarEn,
  venueOverviewEn,
  attentionCenterEn,
  venueCommercialEn,
  venueMoneyEn,
  siteEn,
  venueResourcesEn,
  venueCustomersEn,
  venueReportsEn,
  venueSettingsEn,
  venueSharedEn,
  guestPortalEn,
  orgDepartmentsEn,
  orgTeamsEn,
  catalogPricingEn,
  financeEn,
  // Academy
  academyOverviewEn,
  academyProgramsEn,
  academyAthletesEn,
  academyTrialsEn,
  academyEnrollmentsEn,
  academyGroupsEn,
  academyOfferingsEn,
  academyLocationsEn,
  academySeasonsEn,
  academySessionsEn,
  academyAttendanceEn,
  { academy: { feesReceivables: academyFeesReceivablesEn } },
  academyReportsEn,
  academySportsSetupEn,
  // CRM
  crmSharedEn,
  crmOverviewEn,
  crmWorkflowsEn,
  crmReportsEn,
  crmSettingsEn,
  crmLeadsEn,
  crmOpportunitiesEn,
  crmAccountsEn,
  crmContactsEn,
  crmActivitiesEn,
  // Data Transfer
  dataTransferEntitiesEn,
  dataTransferJobsEn,
  dataTransferPresetsEn,
);

export const allModulesAr: Record<string, unknown> = deepMerge(
  {},
  authAr,
  signinAr,
  signupAr,
  accountSetupAr,
  // Monitoring
  analyticsAr,
  auditAr,
  dashboardAr,
  securityAr,
  platformHealthAr,
  // Identity
  adminAr,
  idpAr,
  oauthAr,
  permissionsAr,
  rolesAr,
  tenantsAr,
  userGroupsAr,
  customerAccountsAr,
  // Customization
  custSettingsAr,
  custStudioAr,
  tenantSettingsAr,
  // Entitlements (all share "entitlements" top-level key — deepMerge required)
  entitlementsAr,
  onboardingQuestionsAr,
  recommendationRulesAr,
  editionsAr,
  featuresAr,
  subscriptionsAr,
  billingAr,
  tenantPlansAr,
  userSubscriptionsAr,
  stripeConnectAr,
  platformStripeAr,
  revenueAnalyticsAr,
  signupContentAr,
  activateWorkspaceAr,
  // Communication, Integrations & Media
  communicationAr,
  webhooksAr,
  apikeysAr,
  mediaAr,
  // Ecosystem
  recycleBinAr,
  // Profile
  profileAr,
  // Home
  homeAr,
  // Plugins (5 sub-modules, all merge into "plugins" key — deepMerge required)
  pluginsCatalogAr,
  pluginsInstalledAr,
  pluginsLogsAr,
  pluginsSettingsAr,
  pluginsDefinitionsAr,
  // Compliance (7 sub-modules, each owns their slice of the "compliance" key)
  compDashboardAr,
  compDsrAr,
  compConsentAr,
  compRetentionAr,
  compInventoryAr,
  compReportsAr,
  compRegulationsAr,
  // Hrms (7 sub-modules, each owns their slice of the "hrms" key)
  hrmsStaffMemberAr,
  hrmsCertificationAr,
  hrmsEmploymentRecordAr,
  hrmsQualificationAr,
  hrmsStaffAssignmentAr,
  hrmsStaffAvailabilityAr,
  hrmsStaffCompetencyAr,
  hrmsOverviewAr,
  hrmsPayrollAr,
  hrmsLeavesAr,
  hrmsJobsAr,
  hrmsAttendanceAr,
  hrmsSchedulesAr,
  hrmsRecruitmentAr,
  hrmsProjectsAr,
  hrmsDailyWagesAr,
  hrmsProjectCostsAr,
  hrmsEmployeeOpsAr,
  hrmsStatutoryAr,
  // Marketplace (6 sub-modules, all merge into "marketplace" key)
  mktListingsAr,
  mktCategoriesAr,
  mktSubmissionsAr,
  mktDevelopersAr,
  mktReviewsAr,
  mktFinancialsAr,
  // Custom Fields (7 sub-modules)
  customFieldsAr,
  fieldGroupAr,
  optionSetAr,
  definitionExportAr,
  customFieldsSchemaAr,
  valueExportAr,
  keyManagementAr,
  workManagementAr,
  analyticsEventsAr,
  // Party Kernel
  partyAr,
  partyRoleAr,
  partyPersonAr,
  partyOrgAr,
  partyRelAr,
  contactPointAr,
  mergeCandidateAr,
  // Venue (12 sub-modules)
  venueProfileAr,
  facilityAr,
  schedulableResourceAr,
  venueResourceProfileAr,
  availabilityAr,
  bookingAr,
  booking360Ar,
  calendarAr,
  venueOverviewAr,
  attentionCenterAr,
  venueCommercialAr,
  venueMoneyAr,
  siteAr,
  venueResourcesAr,
  venueCustomersAr,
  venueReportsAr,
  venueSettingsAr,
  venueSharedAr,
  guestPortalAr,
  orgDepartmentsAr,
  orgTeamsAr,
  catalogPricingAr,
  financeAr,
  // Academy
  academyOverviewAr,
  academyProgramsAr,
  academyAthletesAr,
  academyTrialsAr,
  academyEnrollmentsAr,
  academyGroupsAr,
  academyOfferingsAr,
  academyLocationsAr,
  academySeasonsAr,
  academySessionsAr,
  academyAttendanceAr,
  { academy: { feesReceivables: academyFeesReceivablesAr } },
  academyReportsAr,
  academySportsSetupAr,
  // CRM
  crmSharedAr,
  crmOverviewAr,
  crmWorkflowsAr,
  crmReportsAr,
  crmSettingsAr,
  crmLeadsAr,
  crmOpportunitiesAr,
  crmAccountsAr,
  crmContactsAr,
  crmActivitiesAr,
  // Data Transfer
  dataTransferEntitiesAr,
  dataTransferJobsAr,
  dataTransferPresetsAr,
);
