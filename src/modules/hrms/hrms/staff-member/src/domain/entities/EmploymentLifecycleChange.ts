/**
 * EmploymentLifecycleChange Entity
 *
 * Represents an immutable audit and lifecycle history event for an employee.
 */

export interface EmploymentLifecycleChangeData {
  id: string;
  staffMemberId: string;
  changeType: string;
  effectiveDate: string;
  reason?: string | null;
  notes?: string | null;
  previousSummary?: string | null;
  newSummary?: string | null;
  previousHomeBranchId?: string | null;
  newHomeBranchId?: string | null;
  previousPrimaryDepartmentId?: string | null;
  newPrimaryDepartmentId?: string | null;
  previousJobDefinitionId?: string | null;
  newJobDefinitionId?: string | null;
  previousJobGradeId?: string | null;
  newJobGradeId?: string | null;
  previousDirectManagerId?: string | null;
  newDirectManagerId?: string | null;
  previousEndDate?: string | null;
  newEndDate?: string | null;
  metadata?: Record<string, string | null> | null;
  createdAt: string;
  createdBy?: string | null;
}

export class EmploymentLifecycleChange {
  constructor(public readonly data: EmploymentLifecycleChangeData) {}

  get metadata(): Record<string, string | null> | null | undefined {
    return this.data.metadata;
  }

  get id(): string {
    return this.data.id;
  }

  get staffMemberId(): string {
    return this.data.staffMemberId;
  }

  get changeType(): string {
    return this.data.changeType;
  }

  get effectiveDate(): string {
    return this.data.effectiveDate;
  }

  get reason(): string {
    return this.data.reason ?? "";
  }

  get notes(): string {
    return this.data.notes ?? "";
  }

  get previousSummary(): string {
    return this.data.previousSummary ?? "";
  }

  get newSummary(): string {
    return this.data.newSummary ?? "";
  }

  get createdAt(): string {
    return this.data.createdAt;
  }
}
