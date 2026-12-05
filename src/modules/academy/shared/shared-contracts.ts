"use client";

import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useAppStore } from "@core/store/useAppStore";

export const SESSION_STATUSES = ["Scheduled", "InProgress", "Completed", "Cancelled"] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const SESSION_LOCATION_MODES = [
  "ExternalLocation",
  "PartnerReference",
  "InternalVenue",
] as const;
export type SessionLocationMode = (typeof SESSION_LOCATION_MODES)[number];
export type SessionAction = "cancel" | "start" | "complete";

export interface SessionCoach {
  staffMemberId: string;
  fullName: string;
  isSubstitute: boolean;
}

export interface TrainingSessionData {
  id: string;
  groupId: string;
  groupNameEn: string;
  groupNameAr: string;
  offeringId: string;
  offeringNameEn: string;
  offeringNameAr: string;
  branchId: string;
  startUtc: string;
  endUtc: string;
  timeZoneId: string;
  objectivesEn: string | null;
  objectivesAr: string | null;
  locationMode: SessionLocationMode;
  externalLocationId: string | null;
  locationNameEn: string | null;
  locationNameAr: string | null;
  partnerReservationReference: string | null;
  venueReservationId: string | null;
  status: SessionStatus;
  cancellationReason: string | null;
  coaches: SessionCoach[];
  version: string;
  createdAt: string;
  modifiedAt: string | null;
}

export type TrainingSessionDto = TrainingSessionData;

export interface TrainingSessionPageDto {
  items: TrainingSessionDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

/** Shared TrainingSession entity exposed across Academy submodules to preserve clean boundaries. */
export class TrainingSession {
  constructor(readonly data: Readonly<TrainingSessionData>) {}

  get id() {
    return this.data?.id ?? "";
  }
  get status() {
    return this.data?.status ?? ("Scheduled" as SessionStatus);
  }
  get version() {
    return this.data?.version ?? "";
  }

  get canReschedule() {
    return this.status === "Scheduled";
  }
  get canCancel() {
    return this.status === "Scheduled";
  }
  get canStart() {
    return this.status === "Scheduled";
  }
  get canComplete() {
    return this.status === "InProgress";
  }

  groupName(language: "ar" | "en") {
    return language === "ar"
      ? this.data.groupNameAr || this.data.groupNameEn
      : this.data.groupNameEn || this.data.groupNameAr;
  }

  offeringName(language: "ar" | "en") {
    return language === "ar"
      ? this.data.offeringNameAr || this.data.offeringNameEn
      : this.data.offeringNameEn || this.data.offeringNameAr;
  }

  locationName(language: "ar" | "en") {
    return language === "ar"
      ? this.data.locationNameAr || this.data.locationNameEn
      : this.data.locationNameEn || this.data.locationNameAr;
  }
}

export interface SessionListFilters {
  page: number;
  pageSize: number;
  fromUtc?: string;
  toUtc?: string;
  branchId?: string;
  groupId?: string;
  status?: SessionStatus;
  coachStaffMemberId?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}

export interface SessionPage {
  items: TrainingSession[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface SessionSchedule {
  groupId: string;
  startUtc: string;
  endUtc: string;
  timeZoneId: string;
  objectivesEn?: string | null;
  objectivesAr?: string | null;
  locationMode: SessionLocationMode;
  externalLocationId?: string | null;
  partnerReservationReference?: string | null;
  venueReservationId?: string | null;
  coachStaffMemberIds: string[];
  substituteCoachStaffMemberId?: string | null;
}

export interface SessionGroupContext {
  branchId: string;
  branchName: string;
  sportId: string;
  timeZoneId: string | null;
}

export class SessionRequestError extends Error {
  constructor(
    readonly kind: "forbidden" | "notFound" | "conflict" | "invalid" | "unavailable",
    readonly code?: string,
  ) {
    super(kind);
    this.name = "SessionRequestError";
  }
}

export interface ProgramOfferingSummary {
  id: string;
  programId: string;
  branchId: string;
  seasonId: string;
  nameEn: string;
  nameAr: string;
  startDate?: string | null;
  endDate?: string | null;
  maxCapacity: number;
  enrolledCount: number;
  status: string;
}

export interface AcademyEnrollmentSummary {
  id: string;
  athleteId: string;
  offeringId: string;
  status: string;
  billingStatus: string;
  athleteNameEn?: string | null;
  athleteNameAr?: string | null;
  athleteDateOfBirth?: string | null;
}

export interface AcademyProgramSummary {
  id: string;
  code: string;
  nameEn: string;
  nameAr: string;
  sportId: string;
  status: string;
}

export interface AcademySeasonSummary {
  id: string;
  code?: string;
  termCode?: string;
  nameEn: string;
  nameAr: string;
  startDate: string;
  endDate: string;
  isActive?: boolean;
}

export interface ExternalLocationSummary {
  id: string;
  branchId?: string | null;
  nameEn: string;
  nameAr: string;
  address?: string | null;
  city?: string | null;
  isActive: boolean;
}

export interface TrainingGroupSummary {
  id: string;
  offeringId: string;
  nameEn: string;
  nameAr: string;
}

export interface AcademyOperationalMetricsSummary {
  totalRegisteredAthletes: number;
  uniqueAthletesWithEnrollments: number;
  activeEnrollmentsCount: number;
  multiSportAthletesCount: number;
  groupCapacityUtilization: {
    totalGroups: number;
    totalCapacity: number;
    totalActiveMembers: number;
    averageFillRatePercent: number;
    groups: Array<{ groupId: string; fillRatePercent: number }>;
  };
  trialFunnel: {
    conversionRatePercent: number;
    waitlisted?: number;
  };
  sessionMetrics: {
    attendanceRatePercent: number | null;
    totalCompletedSessions: number;
    totalScheduledSessions: number;
  };
  financialReceivables: {
    totalOverdueCount: number;
    totalPendingCount: number;
    summariesByCurrency: Array<{ currencyCode: string; totalOutstanding: number }>;
  };
}

export interface GroupCoachSummary {
  id: string;
  staffMemberId: string;
  staffFullName?: string | null;
  fullName?: string | null;
  role: string;
}

/** Pick localized display name with deterministic fallback. */
export function preferredName(
  en?: string | null,
  ar?: string | null,
  language: "ar" | "en" = "en",
) {
  return language === "ar" ? ar || en || "" : en || ar || "";
}

/**
 * Shared Academy React Query scope tuple `(tenantId, userId)` anchored on `useCurrentTenantId()`.
 * Ensures strict tenant isolation across caches when superadmins switch tenant context.
 */
export function useAcademyScope() {
  const impersonatedTenantId = useCurrentTenantId();
  const tenantId = useAppStore((state) => state.user?.tenantId ?? null);
  const userId = useAppStore((state) => state.user?.id ?? null);
  return [impersonatedTenantId ?? tenantId, userId] as const;
}
