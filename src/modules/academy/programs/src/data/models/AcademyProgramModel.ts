import type {
  GenderCriteria,
  ProgramLevel,
  ProgramStatus,
} from "../../domain/entities/AcademyProgram";

/** Wire DTO returned by the Academy Programs API. */
export interface AcademyProgramModel {
  id: string;
  sportId: string;
  disciplineId?: string | null;
  code: string;
  nameEn: string;
  nameAr: string;
  descriptionEn?: string | null;
  descriptionAr?: string | null;
  minAge: number;
  maxAge: number;
  level: ProgramLevel;
  genderCriteria: GenderCriteria;
  status: ProgramStatus;
  version: number;
  groupsCount?: number;
}

/** Wire request DTO for creating a new Academy Sport Program. */
export interface CreateProgramRequestModel {
  sportId: string;
  disciplineId?: string | null;
  code: string;
  nameEn: string;
  nameAr: string;
  descriptionEn?: string | null;
  descriptionAr?: string | null;
  minAge: number;
  maxAge: number;
  level: ProgramLevel;
  genderCriteria: GenderCriteria;
}

/** Wire DTO for Sports Core taxonomy item returned to Academy Programs. */
export interface SportTaxonomyItemModel {
  id: string;
  code: string;
  nameEn: string;
  nameAr: string;
  descriptionEn?: string | null;
  descriptionAr?: string | null;
  isActive: boolean;
}
