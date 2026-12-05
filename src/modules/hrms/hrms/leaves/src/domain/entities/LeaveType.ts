export type LeaveCategory =
  | "Annual"
  | "Casual"
  | "Sick"
  | "Maternity"
  | "Unpaid"
  | "Study"
  | "Special";

export interface LeaveTypeData {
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

export class LeaveType {
  constructor(private readonly data: LeaveTypeData) {}

  get id(): string {
    return this.data.id;
  }
  get nameEn(): string {
    return this.data.nameEn;
  }
  get nameAr(): string {
    return this.data.nameAr;
  }
  get code(): string {
    return this.data.code;
  }
  get category(): LeaveCategory {
    return this.data.category;
  }
  get deductsFromAnnualBalance(): boolean {
    return this.data.deductsFromAnnualBalance;
  }
  get maxConsecutiveDays(): number {
    return this.data.maxConsecutiveDays;
  }
  get maxDaysPerYear(): number {
    return this.data.maxDaysPerYear;
  }
  get requiresAttachment(): boolean {
    return this.data.requiresAttachment;
  }
  get isPaid(): boolean {
    return this.data.isPaid;
  }
  get isActive(): boolean {
    return this.data.isActive;
  }
  get description(): string | null | undefined {
    return this.data.description;
  }
  get createdAt(): string | undefined {
    return this.data.createdAt;
  }

  get localizedName(): string {
    return this.data.nameEn || this.data.nameAr || this.data.code;
  }

  copyWith(updates: Partial<LeaveTypeData>): LeaveType {
    return new LeaveType({ ...this.data, ...updates });
  }
}
