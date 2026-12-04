import type { LeaveCategory, LeaveTypeData } from "../../domain/entities/LeaveType";

export interface LeaveTypeJson {
  id: string;
  nameEn: string;
  nameAr: string;
  code: string;
  category: LeaveCategory;
  deductsFromAnnualBalance: boolean;
  maxConsecutiveDays: number;
  maxDaysPerYear: number;
  requiresAttachment: boolean;
  isPaid: boolean;
  isActive: boolean;
  description?: string | null;
  createdAt?: string;
}

export class LeaveTypeModel {
  constructor(public readonly data: LeaveTypeData) {}

  static fromJson(json: LeaveTypeJson): LeaveTypeModel {
    return new LeaveTypeModel({
      id: json.id,
      nameEn: json.nameEn ?? "",
      nameAr: json.nameAr ?? "",
      code: json.code ?? "",
      category: json.category,
      deductsFromAnnualBalance: json.deductsFromAnnualBalance ?? false,
      maxConsecutiveDays: json.maxConsecutiveDays ?? 0,
      maxDaysPerYear: json.maxDaysPerYear ?? 0,
      requiresAttachment: json.requiresAttachment ?? false,
      isPaid: json.isPaid ?? true,
      isActive: json.isActive ?? true,
      description: json.description,
      createdAt: json.createdAt,
    });
  }

  toJson(): LeaveTypeJson {
    return { ...this.data };
  }
}
