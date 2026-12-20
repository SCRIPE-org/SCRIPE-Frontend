import type { useDetailSheetUrlState } from "@core/hooks/use-detail-sheet-url-state";
import type { useAcademyProgramsViewModel } from "../viewmodels/useAcademyProgramsViewModel";

export type ProgramViewModel = ReturnType<typeof useAcademyProgramsViewModel>;
export type ProgramDetails = ReturnType<typeof useDetailSheetUrlState>;
