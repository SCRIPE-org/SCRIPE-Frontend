import type { useAcademySeasonsViewModel } from "../viewmodels/useAcademySeasonsViewModel";
import type { AcademySeason } from "../../domain/entities/AcademySeason";
import type { seasonMetricsFor } from "./seasonMetrics";
export type SeasonModel = ReturnType<typeof useAcademySeasonsViewModel>;
export type SeasonDetails = {
  target: AcademySeason;
  seasonMetrics: ReturnType<typeof seasonMetricsFor>;
  handleTabChange: (tab: "overview" | "offerings" | "groups" | "enrollment" | "settings") => void;
  vm: SeasonModel;
};
