/**
 * ContactRole Mapper
 *
 * Converts between ContactRoleModel (DTO) and ContactRole (Entity).
 * Repository uses this to transform service responses.
 */
import { ContactRole, type ContactRoleData } from "../../domain/entities/ContactRole";
import { ContactRoleModel, type ContactRoleJson } from "../models/ContactRoleModel";

/**
 * Documentation for module export
 */
export class ContactRoleMapper {
  /**
   * Convert ContactRoleModel to ContactRole Entity
   */
  static toEntity(model: ContactRoleModel): ContactRole {
    const data: ContactRoleData = {
      id: model.id,
      contactId: model.contactId,
      roleType: model.roleType,
      createdAt: model.createdAt,
      modifiedAt: model.modifiedAt,
    };
    return new ContactRole(data);
  }

  /**
   * Convert ContactRole Entity to ContactRoleModel
   */
  static toModel(entity: ContactRole): ContactRoleModel {
    return new ContactRoleModel(
      entity.id,
      entity.contactId,
      entity.roleType,
      entity.createdAt,
      entity.modifiedAt,
    );
  }

  /**
   * Convert ContactRoleJson (raw API) to ContactRole Entity
   */
  static fromJsonToEntity(json: ContactRoleJson): ContactRole {
    const model = ContactRoleModel.fromJson(json);
    return ContactRoleMapper.toEntity(model);
  }
}
