import { JobGrade, type JobGradeData } from "../../domain/entities/JobGrade";
import { JobGradeModel, type JobGradeJson } from "../models/JobGradeModel";

export class JobGradeMapper {
  static toEntity(model: JobGradeModel): JobGrade {
    const data: JobGradeData = {
      id: model.id,
      code: model.code,
      label: model.label,
      level: model.level,
      description: model.description,
      isActive: model.isActive,
      createdAt: model.createdAt,
      modifiedAt: model.modifiedAt,
    };
    return new JobGrade(data);
  }

  static toModel(entity: JobGrade): JobGradeModel {
    return new JobGradeModel(
      entity.id,
      entity.code,
      entity.label,
      entity.level,
      entity.description,
      entity.isActive,
      entity.createdAt,
      entity.modifiedAt,
    );
  }

  static fromJsonToEntity(json: JobGradeJson): JobGrade {
    const model = JobGradeModel.fromJson(json);
    return JobGradeMapper.toEntity(model);
  }
}
