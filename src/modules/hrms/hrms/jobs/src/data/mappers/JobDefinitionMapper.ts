import { JobDefinition, type JobDefinitionData } from "../../domain/entities/JobDefinition";
import { JobDefinitionModel, type JobDefinitionJson } from "../models/JobDefinitionModel";

export class JobDefinitionMapper {
  static toEntity(model: JobDefinitionModel): JobDefinition {
    const data: JobDefinitionData = {
      id: model.id,
      code: model.code,
      title: model.title,
      description: model.description,
      isActive: model.isActive,
      createdAt: model.createdAt,
      modifiedAt: model.modifiedAt,
    };
    return new JobDefinition(data);
  }

  static toModel(entity: JobDefinition): JobDefinitionModel {
    return new JobDefinitionModel(
      entity.id,
      entity.code,
      entity.title,
      entity.description,
      entity.isActive,
      entity.createdAt,
      entity.modifiedAt,
    );
  }

  static fromJsonToEntity(json: JobDefinitionJson): JobDefinition {
    const model = JobDefinitionModel.fromJson(json);
    return JobDefinitionMapper.toEntity(model);
  }
}
