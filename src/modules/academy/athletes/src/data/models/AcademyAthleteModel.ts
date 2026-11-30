import type {
  AcademyAthlete,
  AthleteCard,
  AthleteQr,
  AthleteSportParticipation,
  AthleteSportTaxonomyItem,
  GuardianSummary,
} from "../../domain/entities/AcademyAthlete";

/**
 * Wire DTO models for Academy athletes, QR pass, and sports taxonomy.
 */
export type AcademyAthleteDto = AcademyAthlete;
export type AthleteCardDto = AthleteCard;
export type AthleteQrDto = AthleteQr;
export type AthleteSportParticipationDto = AthleteSportParticipation;
export type AthleteSportTaxonomyDto = AthleteSportTaxonomyItem;
export type GuardianSummaryDto = GuardianSummary;
