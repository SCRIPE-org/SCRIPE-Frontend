"use client";

import type {
  OnboardingQuestion,
  OnboardingAnswerOption,
} from "../../../domain/entities/OnboardingEntities";
import { OptionGrid } from "./OptionGrid";

interface QuestionPanelProps {
  question: OnboardingQuestion;
  /** Visible + ranked options (from the viewmodel). */
  options: OnboardingAnswerOption[];
  selectedValues: string[];
  isSingleSelect: boolean;
  isMaxReached: boolean;
  topPriority: string | null;
  /** Localized "top priority" marker label. */
  topLabel: string;
  onToggle: (value: string) => void;
}

/**
 * Auth Campus question prompt and glass option cards for Discovery.
 */
export function QuestionPanel({
  question,
  options,
  selectedValues,
  isSingleSelect,
  isMaxReached,
  topPriority,
  topLabel,
  onToggle,
}: QuestionPanelProps) {
  return (
    <div className="flex flex-col">
      <h1 className="headline">{question.label}</h1>
      {question.hint && <p className="dsub">{question.hint}</p>}

      <OptionGrid
        options={options}
        selectedValues={selectedValues}
        isSingleSelect={isSingleSelect}
        isMaxReached={isMaxReached}
        topPriority={topPriority}
        topLabel={topLabel}
        onToggle={onToggle}
      />
    </div>
  );
}

export default QuestionPanel;
