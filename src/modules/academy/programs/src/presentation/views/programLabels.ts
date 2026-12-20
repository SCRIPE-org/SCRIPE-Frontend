import { useCallback } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import type {
  ProgramLevel,
  GenderCriteria,
  ProgramStatus,
} from "../../domain/entities/AcademyProgram";

export function getProgramImage(
  sportCode?: string,
  sportName?: string,
  programName?: string,
): string | null {
  const terms = [sportCode, sportName, programName].filter(Boolean).join(" ").toUpperCase();

  if (
    terms.includes("ELITE") ||
    terms.includes("TRAINING") ||
    (terms.includes("FOOT") && terms.includes("U12"))
  ) {
    return "/images/academy/backgrounds/sport-cards/football-training-card-reference.webp";
  }
  if (
    terms.includes("SWIM") ||
    terms.includes("AQUATIC") ||
    terms.includes("WATER") ||
    terms.includes("سباحة")
  ) {
    return "/images/academy/backgrounds/sport-cards/swimming-card-reference.webp";
  }
  if (
    terms.includes("PADEL") ||
    terms.includes("PADDLE") ||
    terms.includes("باديل") ||
    terms.includes("بادل")
  ) {
    return "/images/academy/backgrounds/sport-cards/padel-card-reference.webp";
  }
  if (
    terms.includes("BASKET") ||
    terms.includes("HOOPS") ||
    terms.includes("BBALL") ||
    terms.includes("سلة")
  ) {
    return "/images/academy/backgrounds/sport-cards/basketball-card-reference.webp";
  }
  if (
    terms.includes("GYM") ||
    terms.includes("TUMBLING") ||
    terms.includes("FITNESS") ||
    terms.includes("جمباز")
  ) {
    return "/images/academy/backgrounds/sport-cards/gymnastics-card-reference.webp";
  }
  if (
    terms.includes("FOOT") ||
    terms.includes("SOCC") ||
    terms.includes("FUTSAL") ||
    terms.includes("قدم")
  ) {
    return "/images/academy/backgrounds/sport-cards/football-card-reference.webp";
  }

  return null;
}

export function programStatusVariant(status: ProgramStatus): "default" | "secondary" | "outline" {
  switch (status) {
    case "Published":
      return "default";
    case "Draft":
      return "secondary";
    default:
      return "outline";
  }
}
export function useProgramLabels() {
  const { t, language } = useI18n();
  const lang = language === "ar" ? ("ar" as const) : ("en" as const);
  const levelLabel = useCallback(
    (value: ProgramLevel) => t(`academyPrograms.level${value}`, { defaultValue: value }),
    [t],
  );

  const genderLabel = useCallback(
    (value: GenderCriteria) => t(`academyPrograms.gender${value}`, { defaultValue: value }),
    [t],
  );

  const statusLabel = useCallback(
    (value: ProgramStatus) => {
      if (value === "Published") return t("academyPrograms.published");
      if (value === "Draft") return t("academyPrograms.draft");
      return t("academyPrograms.archived");
    },
    [t],
  );
  return { t, lang, levelLabel, genderLabel, statusLabel };
}
