export interface PublicHolidayData {
  id: string;
  nameEn: string;
  nameAr: string;
  date: string;
  year: number;
  branchId?: string | null;
  isActive: boolean;
  createdAt?: string;
}

export class PublicHoliday {
  constructor(private readonly data: PublicHolidayData) {}

  get id(): string {
    return this.data.id;
  }
  get nameEn(): string {
    return this.data.nameEn;
  }
  get nameAr(): string {
    return this.data.nameAr;
  }
  get date(): string {
    return this.data.date;
  }
  get year(): number {
    return this.data.year;
  }
  get branchId(): string | null | undefined {
    return this.data.branchId;
  }
  get isActive(): boolean {
    return this.data.isActive;
  }
  get createdAt(): string | undefined {
    return this.data.createdAt;
  }

  get localizedName(): string {
    return this.data.nameEn || this.data.nameAr;
  }

  get isNational(): boolean {
    return !this.data.branchId;
  }

  copyWith(updates: Partial<PublicHolidayData>): PublicHoliday {
    return new PublicHoliday({ ...this.data, ...updates });
  }
}
