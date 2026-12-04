import type { PublicHolidayData } from "../../domain/entities/PublicHoliday";

export interface PublicHolidayJson {
  id: string;
  nameEn: string;
  nameAr: string;
  date: string;
  year: number;
  branchId?: string | null;
  isActive: boolean;
  createdAt?: string;
}

export class PublicHolidayModel {
  constructor(public readonly data: PublicHolidayData) {}

  static fromJson(json: PublicHolidayJson): PublicHolidayModel {
    return new PublicHolidayModel({
      id: json.id,
      nameEn: json.nameEn ?? "",
      nameAr: json.nameAr ?? "",
      date: json.date ?? "",
      year: json.year ?? 0,
      branchId: json.branchId,
      isActive: json.isActive ?? true,
      createdAt: json.createdAt,
    });
  }

  toJson(): PublicHolidayJson {
    return { ...this.data };
  }
}
