export type LeaveBalanceMovementType =
  | "OpeningBalance"
  | "StatutoryAccrual"
  | "ManualAdjustment"
  | "LeaveDebit"
  | "LeaveReversal"
  | "Carryover"
  | "Settlement";

export interface LeaveBalanceMovementData {
  id: string;
  leaveBalanceId: string;
  staffMemberId: string;
  movementType: LeaveBalanceMovementType;
  amountDays: number;
  balanceAfter: number;
  reason: string;
  referenceId?: string | null;
  idempotencyKey?: string | null;
  createdAt: string;
}

export class LeaveBalanceMovement {
  constructor(private readonly data: LeaveBalanceMovementData) {}

  get id(): string {
    return this.data.id;
  }
  get leaveBalanceId(): string {
    return this.data.leaveBalanceId;
  }
  get staffMemberId(): string {
    return this.data.staffMemberId;
  }
  get movementType(): LeaveBalanceMovementType {
    return this.data.movementType;
  }
  get amountDays(): number {
    return this.data.amountDays;
  }
  get balanceAfter(): number {
    return this.data.balanceAfter;
  }
  get reason(): string {
    return this.data.reason;
  }
  get referenceId(): string | null | undefined {
    return this.data.referenceId;
  }
  get idempotencyKey(): string | null | undefined {
    return this.data.idempotencyKey;
  }
  get createdAt(): string {
    return this.data.createdAt;
  }

  copyWith(updates: Partial<LeaveBalanceMovementData>): LeaveBalanceMovement {
    return new LeaveBalanceMovement({ ...this.data, ...updates });
  }
}
