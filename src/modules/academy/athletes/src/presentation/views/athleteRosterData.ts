import type { AcademyAthlete } from "../../domain/entities/AcademyAthlete";

type Clearance = Pick<AcademyAthlete, "medicalClearanceSigned" | "medicalNotes">;
const cleared = (athlete: Clearance) => athlete.medicalClearanceSigned && !athlete.medicalNotes;
const alert = (athlete: Clearance) => Boolean(athlete.medicalNotes);
const pending = (athlete: Clearance) => !athlete.medicalClearanceSigned;

export function filterAthletes<T extends Clearance>(athletes: T[], status: string) {
  switch (status) {
    case "cleared":
      return athletes.filter(cleared);
    case "alert":
      return athletes.filter(alert);
    case "pending":
      return athletes.filter(pending);
    default:
      return athletes;
  }
}

export function countAthletes(athletes: readonly Clearance[]) {
  const counts = { total: athletes.length, cleared: 0, alerts: 0, pending: 0 };
  // An athlete with notes who hasn't signed also counts as pending.
  for (const athlete of athletes) {
    if (pending(athlete)) counts.pending++;
    if (alert(athlete)) counts.alerts++;
    else if (cleared(athlete)) counts.cleared++;
  }
  return counts;
}

export function uniqueParticipations<T extends { sportId: string }>(athlete: {
  participations?: readonly T[] | null;
}) {
  return Array.from(new Map((athlete.participations ?? []).map((p) => [p.sportId, p])).values());
}
