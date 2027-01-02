import type {
  PayrollPeriodModel,
  PayrollRunModel,
  PayrollRunDetailModel,
  PayrollEmployeeDetailModel,
  PayrollEmployeeSummaryModel,
  EmployeePayslipModel,
} from "../models/PayrollModels";
import {
  PayrollPeriod,
  PayrollRun,
  PayrollEmployeeDetail,
  EmployeePayslip,
} from "../../domain/entities/PayrollEntities";

export class PayrollMapper {
  static toPeriodEntity(model: PayrollPeriodModel): PayrollPeriod {
    return new PayrollPeriod({
      id: model.id,
      periodName: model.name ?? model.periodName ?? "",
      startDate: model.startDate ?? "",
      endDate: model.endDate ?? "",
      status: model.status ?? "Open",
      notes: model.notes,
      createdAt: model.createdAt,
    });
  }

  static toRunEntity(model: PayrollRunModel | PayrollRunDetailModel): PayrollRun {
    const m = model as any;
    const rawEmployees =
      "employees" in model && Array.isArray(model.employees) ? model.employees : [];
    const employees: PayrollEmployeeSummaryModel[] = rawEmployees.map((e: any) => ({
      id: e.id,
      staffMemberId: e.staffMemberId,
      staffName: e.staffName ?? e.employeeName ?? "",
      employeeCode: e.employeeCode,
      departmentName: e.departmentName,
      wageBasis: e.wageBasis ?? "Monthly",
      payableUnits: e.payableUnits ?? 0,
      grossEarnings: e.grossEarnings ?? 0,
      employeeStatutoryWithholdings: e.employeeStatutoryWithholdings ?? 0,
      employerStatutoryContributions: e.employerStatutoryContributions ?? 0,
      recordedDeductions: e.recordedDeductions ?? 0,
      netPayable: e.netPayable ?? 0,
      requiresReview: !!e.requiresReview,
      reviewNotes: e.reviewNotes ?? e.reviewReason,
    }));

    return new PayrollRun(
      {
        id: m.id,
        payrollPeriodId: m.payrollPeriodId,
        periodName: m.periodName ?? "",
        title: m.title ?? "",
        status: m.status ?? "Draft",
        runNumber: m.runNumber ?? "",
        totalGrossEarnings: m.totalGrossEarnings ?? 0,
        totalNetPay: m.totalNetPayable ?? m.totalNetPay ?? 0,
        totalStaffCount: m.totalStaffCount ?? m.totalEmployeesCount ?? 0,
        needsReviewCount: m.needsReviewCount ?? 0,
        calculatedAtUtc: m.calculatedAtUtc ?? new Date().toISOString(),
        finalizedAtUtc: m.finalizedAtUtc,
        finalizedBy: m.finalizedBy,
        paymentStatus: m.paymentStatus ?? "NotReported",
        paymentReference: m.paymentReference,
        paymentMethod: m.paymentMethod,
        paymentReportedAtUtc: m.paymentReportedAtUtc,
        notes: m.notes,
        isRedacted: Boolean(m.isRedacted),
        currency: m.currency,
      },
      employees,
    );
  }

  static toEmployeeDetailEntity(model: any): PayrollEmployeeDetail {
    return new PayrollEmployeeDetail({
      id: model.id,
      payrollRunId: model.payrollRunId,
      staffMemberId: model.staffMemberId,
      staffName: model.staffName ?? model.employeeName ?? "",
      employeeCode: model.employeeCode,
      departmentName: model.departmentName,
      wageBasis: model.wageBasis ?? "Monthly",
      baseWageRate: model.baseWageRate ?? model.baseRate ?? 0,
      payableUnits: model.payableUnits ?? 0,
      grossEarnings: model.grossEarnings ?? 0,
      employeeStatutoryWithholdings: model.employeeStatutoryWithholdings ?? 0,
      employerStatutoryContributions: model.employerStatutoryContributions ?? 0,
      recordedDeductions: model.recordedDeductions ?? 0,
      netPayable: model.netPayable ?? 0,
      requiresReview: !!model.requiresReview,
      reviewNotes: model.reviewNotes ?? model.reviewReason,
      calculatedAtUtc: model.calculatedAtUtc ?? new Date().toISOString(),
      lineItems: (model.lineItems || []).map((li: any) => ({
        id: li.id,
        lineType: li.lineType ?? "BaseWage",
        lineName: li.description ?? li.lineName ?? "",
        description: li.description ?? li.lineName ?? "",
        amount: li.amount ?? 0,
        rateApplied: li.rateApplied,
        unitsApplied: li.unitsApplied,
        notes: li.calculationDetails ?? li.notes,
        calculationDetails: li.calculationDetails ?? li.notes,
        isPendingReview: li.isPendingReview,
      })),
    });
  }

  static toPayslipEntity(model: any): EmployeePayslip {
    return new EmployeePayslip({
      employeeResultId: model.employeeResultId ?? model.id,
      payrollRunId: model.payrollRunId,
      runNumber: model.runNumber ?? "",
      periodName: model.name ?? model.periodName ?? "",
      startDate: model.startDate ?? "",
      endDate: model.endDate ?? "",
      staffMemberId: model.staffMemberId,
      employeeCode: model.employeeCode ?? "",
      employeeName: model.employeeName ?? model.staffName ?? "",
      jobTitle: model.jobTitle,
      departmentName: model.departmentName,
      wageBasis: model.wageBasis ?? "Monthly",
      baseRate: model.baseRate ?? 0,
      baseEarnings: model.baseEarnings ?? 0,
      recurringAllowances: model.recurringAllowances ?? 0,
      oneOffEarnings: model.oneOffEarnings ?? 0,
      approvedOvertimeEarnings: model.approvedOvertimeEarnings ?? 0,
      grossEarnings: model.grossEarnings ?? 0,
      employeeSocialInsurance: model.employeeSocialInsurance ?? 0,
      incomeTaxWithholding: model.incomeTaxWithholding ?? 0,
      martyrsFund: model.martyrsFund ?? 0,
      authorizedDeductions: model.authorizedDeductions ?? 0,
      totalEmployeeWithholdings: model.totalEmployeeWithholdings ?? 0,
      netPayable: model.netPayable ?? 0,
      employerSocialInsurance: model.employerSocialInsurance ?? 0,
      runStatus: model.runStatus ?? "Draft",
      finalizedAtUtc: model.finalizedAtUtc,
      paymentStatus: model.paymentStatus ?? "NotReported",
      paymentReference: model.paymentReference,
      paymentMethod: model.paymentMethod,
      generatedAtUtc: model.generatedAtUtc ?? new Date().toISOString(),
      lineItems: (model.lineItems || []).map((li: any) => ({
        id: li.id,
        lineType: li.lineType ?? "BaseWage",
        lineName: li.description ?? li.lineName ?? "",
        description: li.description ?? li.lineName ?? "",
        amount: li.amount ?? 0,
        rateApplied: li.rateApplied,
        unitsApplied: li.unitsApplied,
        notes: li.calculationDetails ?? li.notes,
        calculationDetails: li.calculationDetails ?? li.notes,
        isPendingReview: li.isPendingReview,
      })),
    });
  }
}
