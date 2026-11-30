import type {
  AcademyOperationalMetrics,
  BranchEnrollmentMetric,
  GroupDetailMetric,
  ProgramEnrollmentMetric,
  SeasonEnrollmentMetric,
  SportEnrollmentMetric,
} from "../../domain/entities/AcademyAnalytics";
import type {
  AcademyOperationalMetricsModel,
  BranchEnrollmentMetricModel,
  GroupDetailMetricModel,
  ProgramEnrollmentMetricModel,
  SeasonEnrollmentMetricModel,
  SportEnrollmentMetricModel,
} from "../models/AcademyAnalyticsModel";

export class AcademyAnalyticsMapper {
  static toEntity(model: AcademyOperationalMetricsModel): AcademyOperationalMetrics {
    const summaries =
      model.financialReceivables?.summariesByCurrency ??
      model.financialReceivables?.currencySummaries ??
      [];
    const totalOverdueCount =
      model.financialReceivables?.totalOverdueCount ??
      summaries.reduce((acc, s) => acc + (s.overdueCount ?? 0), 0);
    const totalPendingCount =
      model.financialReceivables?.totalPendingCount ??
      summaries.reduce((acc, s) => acc + (s.invoicedCount ?? 0) + (s.unbilledCount ?? 0), 0);

    return {
      totalRegisteredAthletes: model.totalRegisteredAthletes ?? 0,
      uniqueAthletesWithEnrollments: model.uniqueAthletesWithEnrollments ?? 0,
      totalEnrollmentsCount: model.totalEnrollmentsCount ?? 0,
      activeEnrollmentsCount: model.activeEnrollmentsCount ?? 0,
      totalUniqueAthletes: model.totalUniqueAthletes ?? 0,
      multiSportAthletesCount: model.multiSportAthletesCount ?? 0,
      enrollmentsByStatus: model.enrollmentsByStatus ?? {},
      enrollmentsBySport: (model.enrollmentsBySport ?? []).map(
        AcademyAnalyticsMapper.toSportMetric
      ),
      enrollmentsByProgram: (model.enrollmentsByProgram ?? []).map(
        AcademyAnalyticsMapper.toProgramMetric
      ),
      enrollmentsByBranch: (model.enrollmentsByBranch ?? []).map(
        AcademyAnalyticsMapper.toBranchMetric
      ),
      enrollmentsBySeason: (model.enrollmentsBySeason ?? []).map(
        AcademyAnalyticsMapper.toSeasonMetric
      ),
      groupCapacityUtilization: {
        totalGroups: model.groupCapacityUtilization?.totalGroups ?? 0,
        totalCapacity: model.groupCapacityUtilization?.totalCapacity ?? 0,
        totalActiveMembers: model.groupCapacityUtilization?.totalActiveMembers ?? 0,
        averageFillRatePercent: model.groupCapacityUtilization?.averageFillRatePercent ?? 0,
        groups: (model.groupCapacityUtilization?.groups ?? []).map(
          AcademyAnalyticsMapper.toGroupDetailMetric
        ),
      },
      trialFunnel: {
        totalTrials: model.trialFunnel?.totalTrials ?? 0,
        requestedCount: model.trialFunnel?.requestedCount ?? 0,
        scheduledCount: model.trialFunnel?.scheduledCount ?? 0,
        completedCount: model.trialFunnel?.completedCount ?? 0,
        acceptedCount: model.trialFunnel?.acceptedCount ?? 0,
        rejectedCount: model.trialFunnel?.rejectedCount ?? 0,
        waitlisted: model.trialFunnel?.waitlisted ?? 0,
        conversionRatePercent: model.trialFunnel?.conversionRatePercent ?? 0,
      },
      financialReceivables: {
        currencySummaries: summaries,
        summariesByCurrency: summaries,
        totalOverdueCount,
        totalPendingCount,
        asOfUtc: model.financialReceivables?.asOfUtc ?? new Date().toISOString(),
      },
      sessionMetrics: {
        attendanceRatePercent: model.sessionMetrics?.attendanceRatePercent ?? null,
        coachSessionWorkloadHours: model.sessionMetrics?.coachSessionWorkloadHours ?? null,
        sessionUtilizationRatePercent:
          model.sessionMetrics?.sessionUtilizationRatePercent ?? null,
        totalScheduledSessions: model.sessionMetrics?.totalScheduledSessions ?? 0,
        totalCompletedSessions: model.sessionMetrics?.totalCompletedSessions ?? 0,
        status: model.sessionMetrics?.status ?? "Computed",
        reason: model.sessionMetrics?.reason ?? "",
        expectedMetrics: model.sessionMetrics?.expectedMetrics ?? [],
      },
      metadata: {
        asOfUtc: model.metadata?.asOfUtc ?? new Date().toISOString(),
        timeBoundaryStartUtc: model.metadata?.timeBoundaryStartUtc,
        timeBoundaryEndUtc: model.metadata?.timeBoundaryEndUtc,
        tenantId: model.metadata?.tenantId ?? "",
        scopedBranchIds: model.metadata?.scopedBranchIds ?? [],
        denominatorRules: model.metadata?.denominatorRules ?? {},
      },
    };
  }

  private static toSportMetric(m: SportEnrollmentMetricModel): SportEnrollmentMetric {
    return {
      sportId: m.sportId,
      sportNameEn: m.sportNameEn ?? "",
      sportNameAr: m.sportNameAr ?? "",
      enrollmentCount: m.enrollmentCount ?? 0,
      uniqueAthletesCount: m.uniqueAthletesCount ?? 0,
    };
  }

  private static toProgramMetric(m: ProgramEnrollmentMetricModel): ProgramEnrollmentMetric {
    return {
      programId: m.programId,
      programNameEn: m.programNameEn ?? "",
      programNameAr: m.programNameAr ?? "",
      enrollmentCount: m.enrollmentCount ?? 0,
    };
  }

  private static toBranchMetric(m: BranchEnrollmentMetricModel): BranchEnrollmentMetric {
    return {
      branchId: m.branchId,
      enrollmentCount: m.enrollmentCount ?? 0,
      uniqueAthletesCount: m.uniqueAthletesCount ?? 0,
    };
  }

  private static toSeasonMetric(m: SeasonEnrollmentMetricModel): SeasonEnrollmentMetric {
    return {
      seasonId: m.seasonId,
      seasonNameEn: m.seasonNameEn ?? "",
      seasonNameAr: m.seasonNameAr ?? "",
      enrollmentCount: m.enrollmentCount ?? 0,
    };
  }

  private static toGroupDetailMetric(m: GroupDetailMetricModel): GroupDetailMetric {
    return {
      groupId: m.groupId,
      groupNameEn: m.groupNameEn ?? "",
      groupNameAr: m.groupNameAr ?? "",
      offeringId: m.offeringId,
      offeringNameEn: m.offeringNameEn ?? "",
      offeringNameAr: m.offeringNameAr ?? m.offeringNameEn ?? "",
      branchId: m.branchId,
      minCapacity: m.minCapacity ?? 0,
      maxCapacity: m.maxCapacity ?? 0,
      activeMembers: m.activeMembers ?? 0,
      fillRatePercent: m.fillRatePercent ?? 0,
      status: m.status ?? "Active",
    };
  }
}
