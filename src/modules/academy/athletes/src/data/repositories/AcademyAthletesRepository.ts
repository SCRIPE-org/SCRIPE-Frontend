import type { IAcademyAthletesRepository } from "../../domain/interfaces/IAcademyAthletesRepository";
import type { IAcademyAthletesService } from "../../domain/interfaces/IAcademyAthletesService";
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
} from "../../domain/entities/AcademyAthlete";

/**
 * Repository for Academy athletes and digital QR pass management.
 */
export class AcademyAthletesRepository implements IAcademyAthletesRepository {
  constructor(private readonly service: IAcademyAthletesService) {}

  async getAthletes(
    branchId?: string,
    sportId?: string,
    search?: string,
    sortBy?: string,
    sortDirection?: "asc" | "desc",
  ): Promise<AcademyAthlete[]> {
    return await this.service.getAthletes(branchId, sportId, search, sortBy, sortDirection);
  }

  async getAthleteById(id: string): Promise<AcademyAthlete> {
    return await this.service.getAthleteById(id);
  }

  async getAthleteQr(athleteId: string): Promise<AthleteQr> {
    return await this.service.getAthleteQr(athleteId);
  }

  async rotateAthleteQr(athleteId: string, idempotencyKey?: string): Promise<AthleteQr> {
    return await this.service.rotateAthleteQr(athleteId, idempotencyKey);
  }

  async getAthleteCard(cardToken: string, signal?: AbortSignal): Promise<AthleteCard> {
    return await this.service.getAthleteCard(cardToken, signal);
  }

  async searchGuardians(query?: string, branchId?: string): Promise<GuardianSummary[]> {
    return await this.service.searchGuardians(query, branchId);
  }

  async registerChild(
    payload: RegisterChildAthletePayload,
    idempotencyKey?: string,
  ): Promise<AcademyAthlete> {
    return await this.service.registerChild(payload, idempotencyKey);
  }

  async registerAdult(
    payload: RegisterAdultAthletePayload,
    idempotencyKey?: string,
  ): Promise<AcademyAthlete> {
    return await this.service.registerAdult(payload, idempotencyKey);
  }

  async linkSibling(
    payload: LinkSiblingAthletePayload,
    idempotencyKey?: string,
  ): Promise<AcademyAthlete> {
    return await this.service.linkSibling(payload, idempotencyKey);
  }

  async addSportParticipation(
    athleteId: string,
    payload: AddSportParticipationPayload,
    idempotencyKey?: string,
  ): Promise<AthleteSportParticipation> {
    return await this.service.addSportParticipation(athleteId, payload, idempotencyKey);
  }

  async getSports(): Promise<AthleteSportTaxonomyItem[]> {
    return await this.service.getSports();
  }
}
