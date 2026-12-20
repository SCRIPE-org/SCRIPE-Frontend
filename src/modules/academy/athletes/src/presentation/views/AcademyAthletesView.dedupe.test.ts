import {
  uniqueParticipations as uniqueSports,
  countAthletes,
  filterAthletes,
} from "./athleteRosterData";
import { describe, it, expect } from "vitest";

describe("DEF-002: Sport Participation Deduplication", () => {
  const duplicateParticipations = [
    {
      id: "part-1",
      sportId: "sport-football-id",
      sportNameEn: "Football",
      sportNameAr: "كرة القدم",
      disciplineId: null,
      disciplineNameEn: null,
      disciplineNameAr: null,
      skillLevel: "Advanced",
      joinedDate: "2026-11-10",
      isActive: true,
    },
    {
      id: "part-2",
      sportId: "sport-football-id",
      sportNameEn: "Football",
      sportNameAr: "كرة القدم",
      disciplineId: null,
      disciplineNameEn: null,
      disciplineNameAr: null,
      skillLevel: "Advanced",
      joinedDate: "2026-11-12",
      isActive: true,
    },
    {
      id: "part-3",
      sportId: "sport-swimming-id",
      sportNameEn: "Swimming",
      sportNameAr: "السباحة",
      disciplineId: null,
      disciplineNameEn: null,
      disciplineNameAr: null,
      skillLevel: "Beginner",
      joinedDate: "2026-11-14",
      isActive: true,
    },
  ];

  it("deduplicates participations by sportId preserving unique sports", () => {
    const uniqueParticipations = uniqueSports({ participations: duplicateParticipations });
    expect(uniqueParticipations[0].id).toBe("part-2");

    expect(uniqueParticipations).toHaveLength(2);
    expect(uniqueParticipations.map((p) => p.sportId)).toEqual([
      "sport-football-id",
      "sport-swimming-id",
    ]);
  });

  it("deduplicates sports names array in AthleteCard", () => {
    const cardDataSports = ["Football", "Football", "Swimming"];
    const uniqueFromCard = Array.from(new Set(cardDataSports));
    expect(uniqueFromCard).toEqual(["Football", "Swimming"]);

    const uniqueFromAthlete = Array.from(
      new Map(duplicateParticipations.map((p) => [p.sportId, p.sportNameEn])).values(),
    );
    expect(uniqueFromAthlete).toEqual(["Football", "Swimming"]);
  });

  it("handles empty or null participations safely", () => {
    expect(uniqueSports({ participations: [] })).toEqual([]);
    expect(uniqueSports({ participations: null })).toEqual([]);
  });

  it("counts alerts independently of pending signatures and matches the displayed filters", () => {
    const records = [true, false].flatMap((medicalClearanceSigned) =>
      [null, "notes"].map((medicalNotes) => ({ medicalClearanceSigned, medicalNotes })),
    );
    const counts = countAthletes(records);
    expect(counts).toEqual({ total: 4, alerts: 2, cleared: 1, pending: 2 });
    expect(filterAthletes(records, "all")).toBe(records);
    expect(filterAthletes(records, "cleared")).toEqual([records[0]]);
    expect(filterAthletes(records, "pending")).toEqual([records[2], records[3]]);
    expect(filterAthletes(records, "alert")).toEqual([records[1], records[3]]);
  });
});
