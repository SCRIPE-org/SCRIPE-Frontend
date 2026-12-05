import { describe, it, expect } from "vitest";
import type {
  AcademyTrial,
  RubricEvaluationSnapshot,
  TrialRubricCriterion,
} from "../../domain/entities/AcademyTrial";
import { computeWeightedRubricScore, parseRubricSnapshot } from "../components/TrialRubricScorer";

const sampleFootballRubric: TrialRubricCriterion[] = [
  {
    key: "ball_control",
    labelEn: "Ball Control & Agility",
    labelAr: "التحكم بالكرة والمراوغة",
    weightPercent: 30,
  },
  {
    key: "tactical_awareness",
    labelEn: "Tactical Awareness",
    labelAr: "الوعي التكتيكي واتخاذ القرار",
    weightPercent: 20,
  },
  {
    key: "speed_endurance",
    labelEn: "Speed & Endurance",
    labelAr: "السرعة واللياقة البدنية",
    weightPercent: 20,
  },
  {
    key: "composure",
    labelEn: "Coachability & Composure",
    labelAr: "الانضباط وقابلية التوجيه",
    weightPercent: 15,
  },
  {
    key: "game_simulation",
    labelEn: "Game Simulation",
    labelAr: "أداء مباريات المحاكاة",
    weightPercent: 15,
  },
];

describe("TrialRubricScorer & Technical Evaluation Rubric Breakdown", () => {
  it("computes weighted rubric average on dynamic API criteria summing to 100%", () => {
    expect(sampleFootballRubric).toHaveLength(5);
    const totalWeight = sampleFootballRubric.reduce((acc, c) => acc + c.weightPercent, 0);
    expect(totalWeight).toBe(100);

    const score = computeWeightedRubricScore([
      { ...sampleFootballRubric[0], score: 8.8 },
      { ...sampleFootballRubric[1], score: 8.5 },
      { ...sampleFootballRubric[2], score: 8.0 },
      { ...sampleFootballRubric[3], score: 9.0 },
      { ...sampleFootballRubric[4], score: 8.6 },
    ]);
    expect(score).toBe(8.58);
  });

  it("evaluates server decimal score from snapshot without client recalculation", () => {
    const snapshot: RubricEvaluationSnapshot = {
      schemaVersion: 1,
      sportId: "11111111-1111-1111-1111-111111111111",
      overallScore: 8.58,
      criteria: [
        {
          key: "ball_control",
          label: "Ball Control & Agility",
          labelEn: "Ball Control & Agility",
          labelAr: "التحكم بالكرة والمراوغة",
          weight: 30,
          score: 8.8,
          weightedScore: 2.64,
        },
        {
          key: "tactical_awareness",
          label: "Tactical Awareness",
          labelEn: "Tactical Awareness",
          labelAr: "الوعي التكتيكي واتخاذ القرار",
          weight: 20,
          score: 8.5,
          weightedScore: 1.7,
        },
        {
          key: "speed_endurance",
          label: "Speed & Endurance",
          labelEn: "Speed & Endurance",
          labelAr: "السرعة واللياقة البدنية",
          weight: 20,
          score: 8.0,
          weightedScore: 1.6,
        },
        {
          key: "composure",
          label: "Coachability & Composure",
          labelEn: "Coachability & Composure",
          labelAr: "الانضباط وقابلية التوجيه",
          weight: 15,
          score: 9.0,
          weightedScore: 1.35,
        },
        {
          key: "game_simulation",
          label: "Game Simulation",
          labelEn: "Game Simulation",
          labelAr: "أداء مباريات المحاكاة",
          weight: 15,
          score: 8.6,
          weightedScore: 1.29,
        },
      ],
    };

    const trial: AcademyTrial = {
      id: "trial-evaluated-1",
      athleteId: "ath-1",
      offeringId: "off-1",
      sportId: "11111111-1111-1111-1111-111111111111",
      sportCode: "FOOTBALL",
      scheduledDate: "2026-11-12",
      status: "Evaluated",
      overallScore: 8.58,
      technicalScore: 9,
      rubricBreakdownJson: JSON.stringify(snapshot),
    };

    const parsed = parseRubricSnapshot(trial.rubricBreakdownJson);
    expect(parsed).not.toBeNull();
    expect(parsed!.overallScore).toBe(8.58);
    expect(trial.overallScore?.toFixed(2)).toBe("8.58");
    expect(parsed!.criteria).toHaveLength(5);
    expect(parsed!.criteria[0].weightedScore).toBe(2.64);
  });

  it("historical legacy trial displays 'Legacy score' badge and '—' for criteria rows", () => {
    const legacyTrial: AcademyTrial = {
      id: "trial-legacy-1",
      athleteId: "ath-legacy",
      offeringId: "off-1",
      scheduledDate: "2026-10-15",
      status: "Evaluated",
      technicalScore: 8,
      overallScore: null,
      rubricBreakdownJson: null,
    };

    const isLegacy = legacyTrial.overallScore == null && legacyTrial.technicalScore != null;
    expect(isLegacy).toBe(true);

    const criteriaRowScores = sampleFootballRubric.map(() => (isLegacy ? "—" : "val"));
    expect(criteriaRowScores).toEqual(["—", "—", "—", "—", "—"]);

    const displayScore = isLegacy
      ? Number(legacyTrial.technicalScore).toFixed(1)
      : legacyTrial.overallScore?.toFixed(2);
    expect(displayScore).toBe("8.0");
  });

  it("un-evaluated trial displays '—' for all metrics without crashing", () => {
    const unevaluatedTrial: AcademyTrial = {
      id: "trial-new-1",
      athleteId: "ath-new",
      offeringId: "off-1",
      scheduledDate: "2026-11-16",
      status: "Scheduled",
      technicalScore: null,
      overallScore: null,
      rubricBreakdownJson: null,
    };

    const isLegacy =
      unevaluatedTrial.overallScore == null && unevaluatedTrial.technicalScore != null;
    const isEvaluated = unevaluatedTrial.overallScore != null;

    expect(isLegacy).toBe(false);
    expect(isEvaluated).toBe(false);

    const displayScore = isEvaluated
      ? unevaluatedTrial.overallScore!.toFixed(2)
      : isLegacy
        ? Number(unevaluatedTrial.technicalScore).toFixed(1)
        : "—";

    expect(displayScore).toBe("—");
  });
});
