/**
 * PersonProfile Mapper
 *
 * Converts between PersonProfileModel (DTO) and PersonProfile (Entity).
 * Repository uses this to transform service responses.
 */
import { PersonProfile, type PersonProfileData } from "../../domain/entities/PersonProfile";
import { PersonProfileModel, type PersonProfileJson } from "../models/PersonProfileModel";

/**
 * Documentation for module export
 */
export class PersonProfileMapper {
  /**
   * Convert PersonProfileModel to PersonProfile Entity
   */
  static toEntity(model: PersonProfileModel): PersonProfile {
    const data: PersonProfileData = {
      id: model.id,
      contactId: model.contactId,
      firstName: model.firstName,
      lastName: model.lastName,
      fullName: model.fullName,
      givenName: model.givenName,
      middleNames: model.middleNames,
      familyName: model.familyName,
      dateOfBirth: model.dateOfBirth,
      isMinor: model.isMinor,
      createdAt: model.createdAt,
      modifiedAt: model.modifiedAt,
    };
    return new PersonProfile(data);
  }

  /**
   * Convert PersonProfile Entity to PersonProfileModel
   */
  static toModel(entity: PersonProfile): PersonProfileModel {
    return new PersonProfileModel(
      entity.id,
      entity.contactId,
      entity.firstName,
      entity.lastName,
      entity.isMinor,
      entity.createdAt,
      entity.modifiedAt,
      entity.fullName,
      entity.dateOfBirth,
      entity.givenName,
      entity.middleNames,
      entity.familyName,
    );
  }

  /**
   * Convert PersonProfileJson (raw API) to PersonProfile Entity
   */
  static fromJsonToEntity(json: PersonProfileJson): PersonProfile {
    const model = PersonProfileModel.fromJson(json);
    return PersonProfileMapper.toEntity(model);
  }
}
