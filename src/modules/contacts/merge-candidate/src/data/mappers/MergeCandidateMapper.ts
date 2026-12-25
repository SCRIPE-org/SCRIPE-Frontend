/**
 * MergeCandidate Mapper
 *
 * Converts between MergeCandidateModel (DTO) and MergeCandidate (Entity).
 * Repository uses this to transform service responses.
 */
import { MergeCandidate, type MergeCandidateData } from "../../domain/entities/MergeCandidate";
import { MergeCandidateModel, type MergeCandidateJson } from "../models/MergeCandidateModel";

/**
 * Documentation for module export
 */
export class MergeCandidateMapper {
  /**
   * Convert MergeCandidateModel to MergeCandidate Entity
   */
  static toEntity(model: MergeCandidateModel): MergeCandidate {
    const data: MergeCandidateData = {
      id: model.id,
      primaryContactId: model.primaryContactId,
      duplicateContactId: model.duplicateContactId,
      status: model.status,
      reason: model.reason,
      createdAt: model.createdAt,
      modifiedAt: model.modifiedAt,
      matchScore: model.matchScore,
    };
    return new MergeCandidate(data);
  }

  /**
   * Convert MergeCandidate Entity to MergeCandidateModel
   */
  static toModel(entity: MergeCandidate): MergeCandidateModel {
    return new MergeCandidateModel(
      entity.id,
      entity.primaryContactId,
      entity.duplicateContactId,
      entity.status,
      entity.reason,
      entity.createdAt,
      entity.modifiedAt,
      entity.matchScore,
    );
  }

  /**
   * Convert MergeCandidateJson (raw API) to MergeCandidate Entity
   */
  static fromJsonToEntity(json: MergeCandidateJson): MergeCandidate {
    const model = MergeCandidateModel.fromJson(json);
    return MergeCandidateMapper.toEntity(model);
  }
}
