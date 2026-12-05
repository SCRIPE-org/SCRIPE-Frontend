export interface ShiftTemplateData {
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

export class ShiftTemplate {
  constructor(private readonly data: ShiftTemplateData) {}

  get id(): string {
    return this.data.id;
  }

  get name(): string {
    return this.data.name;
  }

  get code(): string {
    return this.data.code;
  }

  get startTime(): string {
    return this.data.startTime;
  }

  get endTime(): string {
    return this.data.endTime;
  }

  get isOvernight(): boolean {
    return this.data.isOvernight;
  }

  get breakMinutes(): number {
    return this.data.breakMinutes;
  }

  get durationHours(): number {
    return this.data.durationHours;
  }

  get graceLateMinutes(): number {
    return this.data.graceLateMinutes;
  }

  get graceEarlyDepartureMinutes(): number {
    return this.data.graceEarlyDepartureMinutes;
  }

  get isActive(): boolean {
    return this.data.isActive;
  }

  get colorHex(): string | null | undefined {
    return this.data.colorHex;
  }

  get formattedTimeSpan(): string {
    return `${this.startTime.slice(0, 5)} - ${this.endTime.slice(0, 5)}${this.isOvernight ? " (+1)" : ""}`;
  }

  get createdAt(): string | undefined {
    return this.data.createdAt;
  }

  get modifiedAt(): string | null | undefined {
    return this.data.modifiedAt;
  }

  copyWith(updates: Partial<ShiftTemplateData>): ShiftTemplate {
    return new ShiftTemplate({
      ...this.data,
      ...updates,
    });
  }
}
