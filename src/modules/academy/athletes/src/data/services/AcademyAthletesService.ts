import type { IApiService } from "@core/interfaces/api.interface";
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
import { ACADEMY_ATHLETES_ENDPOINTS } from "./academy-athletes.endpoints";

function nextIdempotencyKey(explicit?: string): string {
  return explicit?.trim() || crypto.randomUUID();
}

/**
 * HTTP service for Academy athletes, public QR pass lookup, and QR rotation.
 */
export class AcademyAthletesService implements IAcademyAthletesService {
  constructor(private readonly api: IApiService) {}

  async getAthletes(
    branchId?: string,
    sportId?: string,
    search?: string,
    sortBy?: string,
    sortDirection?: "asc" | "desc",
  ): Promise<AcademyAthlete[]> {
    const url = ACADEMY_ATHLETES_ENDPOINTS.LIST(branchId, sportId, search, sortBy, sortDirection);
    return await this.api.get<AcademyAthlete[]>(url);
  }

  async getAthleteById(id: string): Promise<AcademyAthlete> {
    const url = ACADEMY_ATHLETES_ENDPOINTS.GET_BY_ID(id);
    return await this.api.get<AcademyAthlete>(url);
  }

  async getAthleteQr(id: string): Promise<AthleteQr> {
    const url = ACADEMY_ATHLETES_ENDPOINTS.GET_QR(id);
    return await this.api.get<AthleteQr>(url);
  }

  async rotateAthleteQr(id: string, idempotencyKey?: string): Promise<AthleteQr> {
    const url = ACADEMY_ATHLETES_ENDPOINTS.ROTATE_QR(id);
    return await this.api.post<AthleteQr>(url, {}, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }

  async getAthleteCard(cardToken: string, signal?: AbortSignal): Promise<AthleteCard> {
    const url = ACADEMY_ATHLETES_ENDPOINTS.GET_CARD(cardToken);
    return await this.api.getPublic<AthleteCard>(url, undefined, signal);
  }

  async searchGuardians(query?: string, branchId?: string): Promise<GuardianSummary[]> {
    const url = ACADEMY_ATHLETES_ENDPOINTS.GUARDIANS(query, branchId);
    return await this.api.get<GuardianSummary[]>(url);
  }

  async registerChild(
    payload: RegisterChildAthletePayload,
    idempotencyKey?: string,
  ): Promise<AcademyAthlete> {
    const url = ACADEMY_ATHLETES_ENDPOINTS.REGISTER_CHILD();
    return await this.api.post<AcademyAthlete>(url, payload, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }

  async registerAdult(
    payload: RegisterAdultAthletePayload,
    idempotencyKey?: string,
  ): Promise<AcademyAthlete> {
    const url = ACADEMY_ATHLETES_ENDPOINTS.REGISTER_ADULT();
    return await this.api.post<AcademyAthlete>(url, payload, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }

  async linkSibling(
    payload: LinkSiblingAthletePayload,
    idempotencyKey?: string,
  ): Promise<AcademyAthlete> {
    const url = ACADEMY_ATHLETES_ENDPOINTS.LINK_SIBLING();
    return await this.api.post<AcademyAthlete>(url, payload, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }

  async addSportParticipation(
    athleteId: string,
    payload: AddSportParticipationPayload,
    idempotencyKey?: string,
  ): Promise<AthleteSportParticipation> {
    const url = ACADEMY_ATHLETES_ENDPOINTS.ADD_PARTICIPATION(athleteId);
    return await this.api.post<AthleteSportParticipation>(url, payload, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }

  async getSports(): Promise<AthleteSportTaxonomyItem[]> {
    const url = ACADEMY_ATHLETES_ENDPOINTS.SPORTS();
    return await this.api.get<AthleteSportTaxonomyItem[]>(url);
  }
}
