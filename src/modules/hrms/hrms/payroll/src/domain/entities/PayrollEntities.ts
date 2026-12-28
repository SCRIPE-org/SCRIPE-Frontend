import type {
  PayrollPeriodModel,
  PayrollRunModel,
  PayrollEmployeeSummaryModel,
  PayrollEmployeeDetailModel,
  PayrollLineItemModel,
  PayrollPeriodStatus,
  PayrollRunStatus,
  PayrollLineType,
  CreatePayrollPeriodRequest,
  GenerateDraftPayrollRunRequest,
  RecalculateDraftPayrollRunRequest,
} from "../../data/models/PayrollModels";

export type {
  CreatePayrollPeriodRequest,
  GenerateDraftPayrollRunRequest,
  RecalculateDraftPayrollRunRequest,
};

export class PayrollPeriod {
  constructor(private readonly data: PayrollPeriodModel) {}

  get id(): string {
    return this.data.id;
  }
  get periodName(): string {
    return this.data.periodName;
  }
  get startDate(): string {
    return this.data.startDate;
  }
  get endDate(): string {
    return this.data.endDate;
  }
  get status(): PayrollPeriodStatus {
    return this.data.status;
  }
  get notes(): string | undefined {
    return this.data.notes;
  }
  get createdAt(): string | undefined {
    return this.data.createdAt;
  }

  get isOpen(): boolean {
    return this.data.status === "Open";
  }

  get dateRangeDisplay(): string {
    return `${this.startDate} - ${this.endDate}`;
  }

  toModel(): PayrollPeriodModel {
    return { ...this.data };
  }
}

export class PayrollLineItem {
  constructor(private readonly data: PayrollLineItemModel) {}

  get id(): string {
    return this.data.id;
  }
  get lineType(): PayrollLineType {
    return this.data.lineType;
  }
  get lineName(): string {
    return this.data.description || this.data.lineName || "";
  }
  get description(): string {
    return this.data.description || this.data.lineName || "";
  }
  get amount(): number {
    return this.data.amount;
  }
  get rateApplied(): number | undefined {
    return this.data.rateApplied;
  }
  get unitsApplied(): number | undefined {
    return this.data.unitsApplied;
  }
  get notes(): string | undefined {
    return this.data.calculationDetails || this.data.notes;
  }
  get calculationDetails(): string | undefined {
    return this.data.calculationDetails || this.data.notes;
  }

  get isDeductionCandidate(): boolean {
    return this.data.lineType === "DeductionCandidate";
  }

  get isStatutory(): boolean {
    return (
      this.data.lineType === "EmployeeSocialInsurance" ||
      this.data.lineType === "EmployerSocialInsurance" ||
      this.data.lineType === "IncomeTaxWithholding" ||
      this.data.lineType === "MartyrsFund"
    );
  }

  toModel(): PayrollLineItemModel {
    return { ...this.data };
  }
}

export class PayrollEmployeeSummary {
  constructor(private readonly data: PayrollEmployeeSummaryModel) {}

  get id(): string {
    return this.data.id;
  }
  get staffMemberId(): string {
    return this.data.staffMemberId;
  }
  get staffName(): string {
    return this.data.staffName;
  }
  get employeeCode(): string | undefined {
    return this.data.employeeCode;
  }
  get departmentName(): string | undefined {
    return this.data.departmentName;
  }
  get wageBasis(): string {
    return this.data.wageBasis;
  }
  get payableUnits(): number {
    return this.data.payableUnits;
  }
  get grossEarnings(): number {
    return this.data.grossEarnings;
  }
  get employeeStatutoryWithholdings(): number {
    return this.data.employeeStatutoryWithholdings ?? 0;
  }
  get employerStatutoryContributions(): number {
    return this.data.employerStatutoryContributions ?? 0;
  }
  get recordedDeductions(): number {
    return this.data.recordedDeductions ?? 0;
  }
  get netPayable(): number {
    return this.data.netPayable;
  }
  get requiresReview(): boolean {
    return this.data.requiresReview;
  }
  get reviewNotes(): string | undefined {
    return this.data.reviewNotes;
  }

  toModel(): PayrollEmployeeSummaryModel {
    return { ...this.data };
  }
}

export class PayrollEmployeeDetail {
  private readonly _lineItems: PayrollLineItem[];

  constructor(private readonly data: PayrollEmployeeDetailModel) {
    this._lineItems = (data.lineItems || []).map((li) => new PayrollLineItem(li));
  }

  get id(): string {
    return this.data.id;
  }
  get payrollRunId(): string {
    return this.data.payrollRunId;
  }
  get staffMemberId(): string {
    return this.data.staffMemberId;
  }
  get staffName(): string {
    return this.data.staffName;
  }
  get employeeCode(): string | undefined {
    return this.data.employeeCode;
  }
  get departmentName(): string | undefined {
    return this.data.departmentName;
  }
  get wageBasis(): string {
    return this.data.wageBasis;
  }
  get baseWageRate(): number {
    return this.data.baseWageRate;
  }
  get payableUnits(): number {
    return this.data.payableUnits;
  }
  get grossEarnings(): number {
    return this.data.grossEarnings;
  }
  get employeeStatutoryWithholdings(): number {
    return this.data.employeeStatutoryWithholdings ?? 0;
  }
  get employerStatutoryContributions(): number {
    return this.data.employerStatutoryContributions ?? 0;
  }
  get recordedDeductions(): number {
    return this.data.recordedDeductions ?? 0;
  }
  get netPayable(): number {
    return this.data.netPayable;
  }
  get requiresReview(): boolean {
    return this.data.requiresReview;
  }
  get reviewNotes(): string | undefined {
    return this.data.reviewNotes;
  }
  get calculatedAtUtc(): string {
    return this.data.calculatedAtUtc;
  }
  get lineItems(): PayrollLineItem[] {
    return this._lineItems;
  }

  get allowancesTotal(): number {
    return this._lineItems
      .filter((l) => l.lineType === "Allowance")
      .reduce((sum, l) => sum + l.amount, 0);
  }

  get bonusTotal(): number {
    return this._lineItems
      .filter((l) => l.lineType === "Bonus")
      .reduce((sum, l) => sum + l.amount, 0);
  }

  get overtimeTotal(): number {
    return this._lineItems
      .filter((l) => l.lineType === "Overtime")
      .reduce((sum, l) => sum + l.amount, 0);
  }

  get employeeSocialInsuranceTotal(): number {
    return this._lineItems
      .filter((l) => l.lineType === "EmployeeSocialInsurance")
      .reduce((sum, l) => sum + l.amount, 0);
  }

  get incomeTaxTotal(): number {
    return this._lineItems
      .filter((l) => l.lineType === "IncomeTaxWithholding")
      .reduce((sum, l) => sum + l.amount, 0);
  }

  get martyrsFundTotal(): number {
    return this._lineItems
      .filter((l) => l.lineType === "MartyrsFund")
      .reduce((sum, l) => sum + l.amount, 0);
  }

  get employerSocialInsuranceTotal(): number {
    return this._lineItems
      .filter((l) => l.lineType === "EmployerSocialInsurance")
      .reduce((sum, l) => sum + l.amount, 0);
  }

  toModel(): PayrollEmployeeDetailModel {
    return { ...this.data };
  }
}

export class PayrollRun {
  private readonly _employees: PayrollEmployeeSummary[];

  constructor(
    private readonly data: PayrollRunModel,
    employees: PayrollEmployeeSummaryModel[] = [],
  ) {
    this._employees = employees.map((e) => new PayrollEmployeeSummary(e));
  }

  get id(): string {
    return this.data.id;
  }
  get payrollPeriodId(): string {
    return this.data.payrollPeriodId;
  }
  get periodName(): string {
    return this.data.periodName;
  }
  get title(): string {
    return this.data.title;
  }
  get status(): PayrollRunStatus {
    return this.data.status;
  }
  get runNumber(): string {
    return this.data.runNumber;
  }
  get totalGrossEarnings(): number {
    return this.data.totalGrossEarnings;
  }
  get totalNetPay(): number {
    return this.data.totalNetPay;
  }
  get totalStaffCount(): number {
    return this.data.totalStaffCount;
  }
  get needsReviewCount(): number {
    return this.data.needsReviewCount;
  }
  get calculatedAtUtc(): string {
    return this.data.calculatedAtUtc;
  }
  get finalizedAtUtc(): string | undefined {
    return this.data.finalizedAtUtc;
  }
  get notes(): string | undefined {
    return this.data.notes;
  }
  get isRedacted(): boolean {
    return Boolean(this.data.isRedacted);
  }
  get currency(): string | undefined {
    return this.data.currency;
  }

  get finalizedBy(): string | undefined {
    return this.data.finalizedBy;
  }
  get paymentStatus(): string {
    return this.data.paymentStatus ?? "NotReported";
  }
  get paymentReference(): string | undefined {
    return this.data.paymentReference;
  }
  get paymentMethod(): string | undefined {
    return this.data.paymentMethod;
  }
  get paymentReportedAtUtc(): string | undefined {
    return this.data.paymentReportedAtUtc;
  }
  get isPaymentReported(): boolean {
    return (
      this.data.paymentStatus === "PaymentReported" || this.data.paymentStatus === "Reconciled"
    );
  }

  get isDraft(): boolean {
    return this.data.status !== "Finalized";
  }

  get isFinalized(): boolean {
    return this.data.status === "Finalized";
  }

  get hasReviewItems(): boolean {
    return (this.data.needsReviewCount ?? 0) > 0;
  }

  get employees(): PayrollEmployeeSummary[] {
    return this._employees;
  }

  toModel(): PayrollRunModel {
    return { ...this.data };
  }
}

export class EmployeePayslip {
  private readonly _lineItems: PayrollLineItem[];

  constructor(private readonly data: any) {
    this._lineItems = (data.lineItems || []).map((li: any) => new PayrollLineItem(li));
  }

  get employeeResultId(): string {
    return this.data.employeeResultId;
  }
  get payrollRunId(): string {
    return this.data.payrollRunId;
  }
  get runNumber(): string {
    return this.data.runNumber;
  }
  get periodName(): string {
    return this.data.periodName;
  }
  get startDate(): string {
    return this.data.startDate;
  }
  get endDate(): string {
    return this.data.endDate;
  }
  get staffMemberId(): string {
    return this.data.staffMemberId;
  }
  get employeeCode(): string {
    return this.data.employeeCode;
  }
  get employeeName(): string {
    return this.data.employeeName;
  }
  get jobTitle(): string | undefined {
    return this.data.jobTitle;
  }
  get departmentName(): string | undefined {
    return this.data.departmentName;
  }
  get wageBasis(): string {
    return this.data.wageBasis;
  }
  get baseRate(): number {
    return this.data.baseRate ?? 0;
  }
  get baseEarnings(): number {
    return this.data.baseEarnings ?? 0;
  }
  get recurringAllowances(): number {
    return this.data.recurringAllowances ?? 0;
  }
  get oneOffEarnings(): number {
    return this.data.oneOffEarnings ?? 0;
  }
  get approvedOvertimeEarnings(): number {
    return this.data.approvedOvertimeEarnings ?? 0;
  }
  get grossEarnings(): number {
    return this.data.grossEarnings ?? 0;
  }
  get employeeSocialInsurance(): number {
    return this.data.employeeSocialInsurance ?? 0;
  }
  get incomeTaxWithholding(): number {
    return this.data.incomeTaxWithholding ?? 0;
  }
  get martyrsFund(): number {
    return this.data.martyrsFund ?? 0;
  }
  get authorizedDeductions(): number {
    return this.data.authorizedDeductions ?? 0;
  }
  get totalEmployeeWithholdings(): number {
    return this.data.totalEmployeeWithholdings ?? 0;
  }
  get netPayable(): number {
    return this.data.netPayable ?? 0;
  }
  get employerSocialInsurance(): number {
    return this.data.employerSocialInsurance ?? 0;
  }
  get runStatus(): string {
    return this.data.runStatus;
  }
  get finalizedAtUtc(): string | undefined {
    return this.data.finalizedAtUtc;
  }
  get paymentStatus(): string {
    return this.data.paymentStatus ?? "NotReported";
  }
  get paymentReference(): string | undefined {
    return this.data.paymentReference;
  }
  get paymentMethod(): string | undefined {
    return this.data.paymentMethod;
  }
  get generatedAtUtc(): string {
    return this.data.generatedAtUtc;
  }
  get lineItems(): PayrollLineItem[] {
    return this._lineItems;
  }
}
