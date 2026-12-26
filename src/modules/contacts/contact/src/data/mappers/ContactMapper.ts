/**
 * Contact Mapper
 *
 * Converts between ContactModel (DTO) and Contact (Entity).
 * Repository uses this to transform service responses.
 */
import { Contact, type ContactData } from "../../domain/entities/Contact";
import { ContactModel, type ContactJson } from "../models/ContactModel";

/**
 * Documentation for module export
 */
export class ContactMapper {
  /**
   * Convert ContactModel to Contact Entity
   */
  static toEntity(model: ContactModel): Contact {
    const data: ContactData = {
      id: model.id,
      type: model.type,
      displayName: model.displayName,
      createdAt: model.createdAt,
      modifiedAt: model.modifiedAt,
      fullName: model.fullName ?? null,
      legalName: model.legalName ?? null,
      primaryPhone: model.primaryPhone ?? null,
      primaryEmail: model.primaryEmail ?? null,
      roles: model.roles ?? undefined,
    };
    return new Contact(data);
  }

  /**
   * Convert Contact Entity to ContactModel
   */
  static toModel(entity: Contact): ContactModel {
    return new ContactModel(
      entity.id,
      entity.type,
      entity.displayName,
      entity.createdAt,
      entity.modifiedAt,
      entity.fullName,
      entity.legalName,
      entity.primaryPhone,
      entity.primaryEmail,
      entity.roles,
    );
  }

  /**
   * Convert ContactJson (raw API) to Contact Entity
   */
  static fromJsonToEntity(json: ContactJson): Contact {
    const model = ContactModel.fromJson(json);
    return ContactMapper.toEntity(model);
  }

  /**
   * Convert ContactLookupResponseJson (API lookup DTO) to ContactLookup domain entity
   */
  static toContactLookup(
    dto: import("../models/ContactModel").ContactLookupResponseJson,
  ): import("../../domain/entities/Contact").ContactLookup {
    return {
      id: dto.id,
      type:
        dto.type === "Person" || dto.type?.toLowerCase() === "person" ? "Person" : "Organization",
      displayName: dto.displayName ?? "",
      fullName: dto.fullName ?? null,
      legalName: dto.legalName ?? null,
    };
  }
}
