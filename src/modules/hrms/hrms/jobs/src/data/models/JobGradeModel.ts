/**
 * JobGrade Model (DTO)
 */
export interface JobGradeJson {
  id: string;
  code: string;
  label: string;
  level: number;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
  modifiedAt?: string | null;
}

export interface JobGradeListResponseJson {
  items: JobGradeJson[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export class JobGradeModel {
  constructor(
    public readonly id: string,
    public readonly code: string,
    public readonly label: string,
    public readonly level: number,
    public readonly description: string | null,
    public readonly isActive: boolean,
    public readonly createdAt: string,
    public readonly modifiedAt?: string | null,
  ) {}

  static fromJson(json: JobGradeJson): JobGradeModel {
    return new JobGradeModel(
      json.id,
      json.code,
      json.label,
      json.level,
      json.description ?? null,
      json.isActive,
      json.createdAt,
      json.modifiedAt ?? null,
    );
  }

  toJson(): JobGradeJson {
    return {
      id: this.id,
      code: this.code,
      label: this.label,
      level: this.level,
      description: this.description,
      isActive: this.isActive,
      createdAt: this.createdAt,
      modifiedAt: this.modifiedAt,
    };
  }
}
