/**
 * ContactRelationship Mapper
 *
 * Converts between ContactRelationshipModel (DTO) and ContactRelationship (Entity).
 * Repository uses this to transform service responses.
 */
import {
  ContactRelationship,
  type ContactRelationshipData,
} from "../../domain/entities/ContactRelationship";
import {
  ContactRelationshipModel,
  type ContactRelationshipJson,
} from "../models/ContactRelationshipModel";

/**
 * Documentation for module export
 */
export class ContactRelationshipMapper {
  /**
   * Convert ContactRelationshipModel to ContactRelationship Entity
   */
  static toEntity(model: ContactRelationshipModel): ContactRelationship {
    const data: ContactRelationshipData = {
      id: model.id,
      sourceContactId: model.sourceContactId,
      targetContactId: model.targetContactId,
      relationshipType: model.relationshipType,
      createdAt: model.createdAt,
      modifiedAt: model.modifiedAt,
    };
    return new ContactRelationship(data);
  }

  /**
   * Convert ContactRelationship Entity to ContactRelationshipModel
   */
  static toModel(entity: ContactRelationship): ContactRelationshipModel {
    return new ContactRelationshipModel(
      entity.id,
      entity.sourceContactId,
      entity.targetContactId,
      entity.relationshipType,
      entity.createdAt,
      entity.modifiedAt,
    );
  }

  /**
   * Convert ContactRelationshipJson (raw API) to ContactRelationship Entity
   */
  static fromJsonToEntity(json: ContactRelationshipJson): ContactRelationship {
    const model = ContactRelationshipModel.fromJson(json);
    return ContactRelationshipMapper.toEntity(model);
  }
}
