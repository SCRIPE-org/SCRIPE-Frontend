export interface AcademySetupSportModel {
  id?: string;
  sportId: string;
  code: string;
  nameEn: string;
  nameAr: string;
  descriptionEn?: string | null;
  descriptionAr?: string | null;
  isEnabled: boolean;
  activeProgramsCount: number;
}

export interface SportDisciplineModel {
  id: string;
  sportId: string;
  code: string;
  nameEn: string;
  nameAr: string;
  descriptionEn?: string | null;
  descriptionAr?: string | null;
  isActive: boolean;
}
