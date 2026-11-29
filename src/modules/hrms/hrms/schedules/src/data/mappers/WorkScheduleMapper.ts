import { WorkSchedule } from "../../domain/entities/WorkSchedule";
import type { WorkScheduleModel } from "../models/WorkScheduleModel";

export class WorkScheduleMapper {
  static toEntity(model: WorkScheduleModel): WorkSchedule {
    return new WorkSchedule({
      id: model.id,
      name: model.name,
      code: model.code,
      description: model.description,
      isActive: model.isActive,
      weeklyHours: model.weeklyHours,
      graceLateMinutes: model.graceLateMinutes,
      graceEarlyDepartureMinutes: model.graceEarlyDepartureMinutes,
      days: (model.days || []).map((d) => ({
        id: d.id,
        dayOfWeek: d.dayOfWeek,
        isWorkingDay: d.isWorkingDay,
        startTime: d.startTime,
        endTime: d.endTime,
        breakMinutes: Number(d.breakMinutes ?? 0),
        expectedHours: Number(d.expectedHours ?? 0),
      })),
      createdAt: model.createdAt,
      modifiedAt: model.modifiedAt,
    });
  }
}
