export interface WorkScheduleDayData {
  id?: string;
  dayOfWeek: number; // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  isWorkingDay: boolean;
  startTime?: string | null;
  endTime?: string | null;
  breakMinutes: number;
  expectedHours: number;
}

export interface WorkScheduleData {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  isActive: boolean;
  weeklyHours: number;
  graceLateMinutes: number;
  graceEarlyDepartureMinutes: number;
  days: WorkScheduleDayData[];
  createdAt?: string;
  modifiedAt?: string | null;
}

export class WorkSchedule {
  constructor(private readonly data: WorkScheduleData) {}

  get id(): string {
    return this.data.id;
  }

  get name(): string {
    return this.data.name;
  }

  get code(): string {
    return this.data.code;
  }

  get description(): string | null | undefined {
    return this.data.description;
  }

  get isActive(): boolean {
    return this.data.isActive;
  }

  get weeklyHours(): number {
    return this.data.weeklyHours;
  }

  get graceLateMinutes(): number {
    return this.data.graceLateMinutes;
  }

  get graceEarlyDepartureMinutes(): number {
    return this.data.graceEarlyDepartureMinutes;
  }

  get days(): WorkScheduleDayData[] {
    return this.data.days || [];
  }

  get workingDaysCount(): number {
    return this.days.filter((d) => d.isWorkingDay).length;
  }

  get createdAt(): string | undefined {
    return this.data.createdAt;
  }

  get modifiedAt(): string | null | undefined {
    return this.data.modifiedAt;
  }

  copyWith(updates: Partial<WorkScheduleData>): WorkSchedule {
    return new WorkSchedule({
      ...this.data,
      ...updates,
    });
  }
}
