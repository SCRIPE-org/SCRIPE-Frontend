import type { IAcademyServiceLocator } from "@modules/academy/di";
import type {
  AcademySeasonsRelatedRepos,
  SeasonSessionSummary,
} from "./useAcademySeasonsViewModel";

async function readSessions(
  repository: IAcademyServiceLocator["sessionsRepository"],
  current: () => boolean,
) {
  const pageSize = 100;
  const sessions: SeasonSessionSummary[] = [];
  let pages = 1;
  for (let page = 1; page <= pages; page++) {
    if (!current()) break;
    const result = await repository.list({ page, pageSize });
    if (!current()) break;
    const rows = result?.items ?? [];
    if (page === 1) pages = Math.ceil((result?.totalCount ?? rows.length) / pageSize);
    for (const s of rows)
      sessions.push({
        id: s.id,
        offeringId: s.data?.offeringId ?? null,
        groupId: s.data?.groupId ?? null,
        locationNameEn: s.data?.locationNameEn ?? null,
        locationNameAr: s.data?.locationNameAr ?? null,
        externalLocationId: s.data?.externalLocationId ?? null,
        venueReservationId: s.data?.venueReservationId ?? null,
      });
  }
  return sessions;
}

export async function fetchSeasonData(
  locator: IAcademyServiceLocator,
  overrides: Partial<AcademySeasonsRelatedRepos> | undefined,
  current: () => boolean,
) {
  const [programs, offerings, groups, enrollments, sessions] = await Promise.all([
    overrides?.fetchPrograms
      ? overrides.fetchPrograms()
      : locator.programsRepository.fetchPrograms(),
    overrides?.fetchOfferings
      ? overrides.fetchOfferings()
      : locator.offeringsRepository.fetchOfferings(),
    overrides?.fetchGroups ? overrides.fetchGroups() : locator.groupsRepository.getGroups(),
    overrides?.fetchEnrollments
      ? overrides.fetchEnrollments()
      : locator.enrollmentsRepository.getEnrollments(),
    overrides?.fetchAllSessions
      ? overrides.fetchAllSessions()
      : readSessions(locator.sessionsRepository, current),
  ]);
  return {
    programs: programs ?? [],
    offerings: offerings ?? [],
    groups: groups ?? [],
    enrollments: enrollments ?? [],
    sessions: sessions ?? [],
  };
}
