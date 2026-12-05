/**
 * JobDefinition Entity
 */
export interface JobDefinitionData {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
  modifiedAt?: string | null;
}

export class JobDefinition {
  constructor(public readonly data: JobDefinitionData) {}

  get id(): string {
    return this.data.id;
  }

  get code(): string {
    return this.data.code;
  }

  get title(): string {
    return this.data.title;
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

  copyWith(updates: Partial<JobDefinitionData>): JobDefinition {
    return new JobDefinition({ ...this.data, ...updates });
  }
}
