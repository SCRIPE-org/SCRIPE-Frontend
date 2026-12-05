import type {
  AcademyAthlete,
  AthleteCard,
  AthleteQr,
  GuardianSummary,
  RegisterChildAthletePayload,
  RegisterAdultAthletePayload,
  LinkSiblingAthletePayload,
  AddSportParticipationPayload,
  AthleteSportParticipation,
  AthleteSportTaxonomyItem,
} from "../entities/AcademyAthlete";

/**
 * Service contract for Academy athletes, guardian search, QR passes, and public verification cards.
 */
export interface IAcademyAthletesService {
  getAthletes(
    branchId?: string,
    sportId?: string,
    search?: string,
    sortBy?: string,
    sortDirection?: "asc" | "desc",
  ): Promise<AcademyAthlete[]>;
  getAthleteById(id: string): Promise<AcademyAthlete>;
  getAthleteQr(athleteId: string): Promise<AthleteQr>;
  rotateAthleteQr(athleteId: string, idempotencyKey?: string): Promise<AthleteQr>;
  getAthleteCard(cardToken: string, signal?: AbortSignal): Promise<AthleteCard>;
  searchGuardians(query?: string, branchId?: string): Promise<GuardianSummary[]>;
  registerChild(
    payload: RegisterChildAthletePayload,
    idempotencyKey?: string,
  ): Promise<AcademyAthlete>;
  registerAdult(
    payload: RegisterAdultAthletePayload,
    idempotencyKey?: string,
  ): Promise<AcademyAthlete>;
  linkSibling(payload: LinkSiblingAthletePayload, idempotencyKey?: string): Promise<AcademyAthlete>;
  addSportParticipation(
    athleteId: string,
    payload: AddSportParticipationPayload,
    idempotencyKey?: string,
  ): Promise<AthleteSportParticipation>;
  getSports(): Promise<AthleteSportTaxonomyItem[]>;
}
