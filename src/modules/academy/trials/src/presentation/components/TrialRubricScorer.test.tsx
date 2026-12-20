import { fireEvent, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  AcademyTrial,
  RubricEvaluationSnapshot,
  TrialRubric,
} from "../../domain/entities/AcademyTrial";
import { TrialRubricScorer } from "./TrialRubricScorer";

vi.mock("@core/providers/i18n-provider", () => {
  const i18n = {
    language: "en" as const,
    direction: "ltr" as const,
    t: (key: string) => key,
  };
  return { useI18n: () => i18n };
});

const rubric: TrialRubric = {
  sportId: "11111111-1111-1111-1111-111111111111",
  sportCode: "FOOTBALL",
  criteria: [
    {
      key: "ball_control",
      labelEn: "Ball Control & Agility",
      labelAr: "التحكم بالكرة",
      weightPercent: 60,
    },
    {
      key: "tactical_awareness",
      labelEn: "Tactical Awareness",
      labelAr: "الوعي التكتيكي",
      weightPercent: 40,
    },
  ],
};

const snapshot: RubricEvaluationSnapshot = {
  schemaVersion: 1,
  sportId: "11111111-1111-1111-1111-111111111111",
  overallScore: 8.6,
  criteria: [
    {
      key: "ball_control",
      label: "Ball Control & Agility",
      labelEn: "Ball Control & Agility",
      labelAr: "التحكم بالكرة",
      weight: 60,
      score: 9.0,
      weightedScore: 5.4,
    },
    {
      key: "tactical_awareness",
      label: "Tactical Awareness",
      labelEn: "Tactical Awareness",
      labelAr: "الوعي التكتيكي",
      weight: 40,
      score: 8.0,
      weightedScore: 3.2,
    },
  ],
};

const evaluatedTrial: AcademyTrial = {
  id: "trial-evaluated-regression",
  athleteId: "ath-1",
  offeringId: "off-1",
  sportId: "11111111-1111-1111-1111-111111111111",
  sportCode: "FOOTBALL",
  scheduledDate: "2026-11-12",
  status: "Evaluated",
  overallScore: 8.6,
  technicalScore: 9,
  rubricBreakdownJson: JSON.stringify(snapshot),
  technicalRecommendation: "Advance to Squad",
  recommendedLevel: "Intermediate",
};

describe("TrialRubricScorer stability regression", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders evaluated trial with non-null rubricBreakdownJson without infinite loop and loads rubric once", () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const onLoadRubric = vi.fn().mockResolvedValue(rubric);
    const onSubmitEvaluation = vi.fn().mockResolvedValue(undefined);

    const { rerender } = render(
      <TrialRubricScorer
        trial={evaluatedTrial}
        rubric={rubric}
        loadingRubric={false}
        canEvaluate={true}
        onLoadRubric={onLoadRubric}
        onSubmitEvaluation={onSubmitEvaluation}
      />,
    );

    expect(screen.getByTestId("trial-overall-score").textContent).toBe("8.60");
    expect(screen.getByText("Ball Control & Agility")).toBeTruthy();
    expect(onLoadRubric).toHaveBeenCalledTimes(1);
    expect(onLoadRubric).toHaveBeenCalledWith("11111111-1111-1111-1111-111111111111", "FOOTBALL");

    // Re-rendering with equivalent JSON must not trigger extra rubric fetches or depth errors
    rerender(
      <TrialRubricScorer
        trial={{ ...evaluatedTrial }}
        rubric={rubric}
        loadingRubric={false}
        canEvaluate={true}
        onLoadRubric={onLoadRubric}
        onSubmitEvaluation={onSubmitEvaluation}
      />,
    );

    expect(onLoadRubric).toHaveBeenCalledTimes(1);
    const depthErrors = consoleErrorSpy.mock.calls.filter((call) =>
      String(call[0] ?? "").includes("Maximum update depth exceeded"),
    );
    expect(depthErrors).toHaveLength(0);
  });

  it("discards an unfinished evaluation when switching athletes", () => {
    const props = {
      rubric,
      loadingRubric: false,
      canEvaluate: true,
      onLoadRubric: vi.fn().mockResolvedValue(rubric),
      onSubmitEvaluation: vi.fn(),
    };
    const trial: AcademyTrial = {
      ...evaluatedTrial,
      status: "Scheduled",
      overallScore: null,
      rubricBreakdownJson: null,
    };
    const { rerender } = render(<TrialRubricScorer {...props} trial={trial} />);
    fireEvent.click(screen.getByText("academyTrials.scoreTrial"));
    expect(screen.getByRole("group", { name: "Ball Control & Agility" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("academyTrials.technicalNotes"), {
      target: { value: "private note" },
    });
    expect(screen.getByDisplayValue("private note")).toBeTruthy();
    rerender(
      <TrialRubricScorer {...props} trial={{ ...trial, id: "second", athleteId: "other" }} />,
    );
    expect(screen.queryByDisplayValue("private note")).toBeNull();
    fireEvent.click(screen.getByText("academyTrials.scoreTrial"));
    expect(screen.getByLabelText<HTMLTextAreaElement>("academyTrials.technicalNotes").value).toBe(
      "",
    );
    expect(props.onSubmitEvaluation).not.toHaveBeenCalled();
  });
});
