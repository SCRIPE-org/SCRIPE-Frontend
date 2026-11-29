/**
 * JobGrade Entity
 */
export interface JobGradeData {
  id: string;
  code: string;
  label: string;
  level: number;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
  modifiedAt?: string | null;
}

export class JobGrade {
  constructor(public readonly data: JobGradeData) {}

  get id(): string {
    return this.data.id;
  }

  get code(): string {
    return this.data.code;
  }

  get label(): string {
    return this.data.label;
  }

  get level(): number {
    return this.data.level;
  }

  get description(): string {
    return this.data.description ?? "";
  }

  get isActive(): boolean {
    return this.data.isActive;
  }

  get createdAt(): string {
    return this.data.createdAt;
  }

  get modifiedAt(): string | undefined {
    return this.data.modifiedAt ?? undefined;
  }

  copyWith(updates: Partial<JobGradeData>): JobGrade {
    return new JobGrade({ ...this.data, ...updates });
  }
}
