import type { AcademySeasonsViewModelState } from "../viewmodels/useAcademySeasonsViewModel";
export function seasonMetricsFor(
  selectedSeason: { id: string } | null,
  state: Pick<AcademySeasonsViewModelState, "offerings" | "groups" | "enrollments" | "sessions">,
  programCount: number,
) {
  if (!selectedSeason) {
    return {
      seasonOfferings: [],
      seasonGroups: [],
      seasonActiveEnrollments: [],
      programsRate: 0,
      programsWithSeasonOffering: 0,
      totalPrograms: 0,
      groupsRate: 0,
      groupsWithCoaches: 0,
      totalSeasonGroups: 0,
      sessionsRate: 0,
      sessionsWithLocation: 0,
      totalSeasonSessions: 0,
      capacityRate: 0,
      totalSeasonEnrolled: 0,
      totalSeasonCapacity: 0,
    };
  }

  const seasonOfferings = state.offerings.filter((o) => o.seasonId === selectedSeason.id);
  const seasonOfferingIds = new Set(seasonOfferings.map((o) => o.id));
  const seasonGroups = state.groups.filter((g) => seasonOfferingIds.has(g.offeringId));
  const seasonGroupIds = new Set(seasonGroups.map((g) => g.id));
  const seasonActiveEnrollments = state.enrollments.filter(
    (e) => e.status === "Active" && seasonOfferingIds.has(e.offeringId),
  );
  const seasonSessions = state.sessions.filter(
    (s) =>
      (s.offeringId && seasonOfferingIds.has(s.offeringId)) ||
      (s.groupId && seasonGroupIds.has(s.groupId)),
  );

  const programsWithSeasonOffering = new Set(seasonOfferings.map((o) => o.programId)).size;
  const totalPrograms = programCount;
  const programsRate =
    totalPrograms > 0 ? Math.round((programsWithSeasonOffering / totalPrograms) * 100) : 0;

  const groupsWithCoaches = seasonGroups.filter(
    (g) => (g.coaches && g.coaches.length > 0) || g.headCoachId || g.coachId,
  ).length;
  const totalSeasonGroups = seasonGroups.length;
  const groupsRate =
    totalSeasonGroups > 0 ? Math.round((groupsWithCoaches / totalSeasonGroups) * 100) : 0;

  const sessionsWithLocation = seasonSessions.filter(
    (s) => s.locationNameEn || s.locationNameAr || s.externalLocationId || s.venueReservationId,
  ).length;
  const totalSeasonSessions = seasonSessions.length;
  const sessionsRate =
    totalSeasonSessions > 0 ? Math.round((sessionsWithLocation / totalSeasonSessions) * 100) : 0;

  const totalSeasonCapacity = seasonGroups.reduce((acc, g) => acc + (g.maxCapacity || 0), 0);
  const totalSeasonEnrolled = seasonActiveEnrollments.length;
  const capacityRate =
    totalSeasonCapacity > 0
      ? Math.min(100, Math.round((totalSeasonEnrolled / totalSeasonCapacity) * 100))
      : 0;

  return {
    seasonOfferings,
    seasonGroups,
    seasonActiveEnrollments,
    programsRate,
    programsWithSeasonOffering,
    totalPrograms,
    groupsRate,
    groupsWithCoaches,
    totalSeasonGroups,
    sessionsRate,
    sessionsWithLocation,
    totalSeasonSessions,
    capacityRate,
    totalSeasonEnrolled,
    totalSeasonCapacity,
  };
}
