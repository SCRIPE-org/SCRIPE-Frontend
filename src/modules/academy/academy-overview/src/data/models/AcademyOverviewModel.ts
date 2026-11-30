export interface AcademyOverviewModel {
  isEnabled: boolean;
  tenantId: string | null;
  maxAthletes: number;
  maxPrograms: number;
  maxTrainingGroups: number;
  activeProgramsCount: number;
  activeOfferingsCount: number;
  activeEnrollmentsCount: number;
  pendingTrialsCount: number;
  configuredFeatures: string[];
  statusMessage: string;
  activeEnrolledAthletesCount?: number | null;
}
