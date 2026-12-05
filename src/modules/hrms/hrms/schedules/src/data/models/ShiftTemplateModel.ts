export interface ShiftTemplateJson {
  id: string;
  name: string;
  code: string;
  startTime: string;
  endTime: string;
  isOvernight: boolean;
  breakMinutes: number;
  durationHours: number;
  graceLateMinutes: number;
  graceEarlyDepartureMinutes: number;
  isActive: boolean;
  colorHex?: string | null;
  createdAt?: string;
  modifiedAt?: string | null;
}

export interface ShiftTemplateListResponseJson {
  items: ShiftTemplateJson[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export class ShiftTemplateModel {
  constructor(public readonly raw: ShiftTemplateJson) {}

  get id(): string {
    return this.raw.id;
  }

  get name(): string {
    return this.raw.name ?? "";
  }

  get code(): string {
    return this.raw.code ?? "";
  }

  get startTime(): string {
    return this.raw.startTime ?? "";
  }

  get endTime(): string {
    return this.raw.endTime ?? "";
  }

  get isOvernight(): boolean {
    return !!this.raw.isOvernight;
  }

  get breakMinutes(): number {
    return Number(this.raw.breakMinutes ?? 0);
  }

  get durationHours(): number {
    return Number(this.raw.durationHours ?? 0);
  }

  get graceLateMinutes(): number {
    return Number(this.raw.graceLateMinutes ?? 0);
  }

  get graceEarlyDepartureMinutes(): number {
    return Number(this.raw.graceEarlyDepartureMinutes ?? 0);
  }

  get isActive(): boolean {
    return !!this.raw.isActive;
  }

  get colorHex(): string | null | undefined {
    return this.raw.colorHex;
  }

  get createdAt(): string | undefined {
    return this.raw.createdAt;
  }

  get modifiedAt(): string | null | undefined {
    return this.raw.modifiedAt;
  }

  static fromJson(json: ShiftTemplateJson): ShiftTemplateModel {
    return new ShiftTemplateModel(json);
  }
}
