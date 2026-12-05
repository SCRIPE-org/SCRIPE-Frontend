/**
 * JobDefinition Model (DTO)
 */
export interface JobDefinitionJson {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
  modifiedAt?: string | null;
}

export interface JobDefinitionListResponseJson {
  items: JobDefinitionJson[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export class JobDefinitionModel {
  constructor(
    public readonly id: string,
    public readonly code: string,
    public readonly title: string,
    public readonly description: string | null,
    public readonly isActive: boolean,
    public readonly createdAt: string,
    public readonly modifiedAt?: string | null,
  ) {}

  static fromJson(json: JobDefinitionJson): JobDefinitionModel {
    return new JobDefinitionModel(
      json.id,
      json.code,
      json.title,
      json.description ?? null,
      json.isActive,
      json.createdAt,
      json.modifiedAt ?? null,
    );
  }

  toJson(): JobDefinitionJson {
    return {
      id: this.id,
      code: this.code,
      title: this.title,
      description: this.description,
      isActive: this.isActive,
      createdAt: this.createdAt,
      modifiedAt: this.modifiedAt,
    };
  }
}
