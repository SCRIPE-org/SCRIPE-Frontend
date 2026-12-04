import { ShiftTemplate } from "../../domain/entities/ShiftTemplate";
import type { ShiftTemplateModel } from "../models/ShiftTemplateModel";

export class ShiftTemplateMapper {
  static toEntity(model: ShiftTemplateModel): ShiftTemplate {
    return new ShiftTemplate({
      id: model.id,
      name: model.name,
      code: model.code,
      startTime: model.startTime,
      endTime: model.endTime,
      isOvernight: model.isOvernight,
      breakMinutes: model.breakMinutes,
      durationHours: model.durationHours,
      graceLateMinutes: model.graceLateMinutes,
      graceEarlyDepartureMinutes: model.graceEarlyDepartureMinutes,
      isActive: model.isActive,
      colorHex: model.colorHex,
      createdAt: model.createdAt,
      modifiedAt: model.modifiedAt,
    });
  }
}
