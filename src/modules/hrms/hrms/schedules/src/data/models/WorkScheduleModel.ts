export interface WorkScheduleDayJson {
  id?: string;
  dayOfWeek: number;
  isWorkingDay: boolean;
  startTime?: string | null;
  endTime?: string | null;
  breakMinutes: number;
  expectedHours: number;
}

export interface WorkScheduleJson {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  isActive: boolean;
  weeklyHours: number;
  graceLateMinutes: number;
  graceEarlyDepartureMinutes: number;
  days?: WorkScheduleDayJson[];
  createdAt?: string;
  modifiedAt?: string | null;
}

export interface WorkScheduleListResponseJson {
  items: WorkScheduleJson[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export class WorkScheduleModel {
  constructor(public readonly raw: WorkScheduleJson) {}

  get id(): string {
    return this.raw.id;
  }

  get name(): string {
    return this.raw.name ?? "";
  }

  get code(): string {
    return this.raw.code ?? "";
  }

  get description(): string | null | undefined {
    return this.raw.description;
  }

  get isActive(): boolean {
    return !!this.raw.isActive;
  }

  get weeklyHours(): number {
    return Number(this.raw.weeklyHours ?? 0);
  }

  get graceLateMinutes(): number {
    return Number(this.raw.graceLateMinutes ?? 0);
  }

  get graceEarlyDepartureMinutes(): number {
    return Number(this.raw.graceEarlyDepartureMinutes ?? 0);
  }

  get days(): WorkScheduleDayJson[] {
    return this.raw.days ?? [];
  }

  get createdAt(): string | undefined {
    return this.raw.createdAt;
  }

  get modifiedAt(): string | null | undefined {
    return this.raw.modifiedAt;
  }

  static fromJson(json: WorkScheduleJson): WorkScheduleModel {
    return new WorkScheduleModel(json);
  }
}
