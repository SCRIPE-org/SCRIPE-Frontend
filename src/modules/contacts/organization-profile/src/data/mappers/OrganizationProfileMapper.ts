/**
 * OrganizationProfile Mapper
 *
 * Converts between OrganizationProfileModel (DTO) and OrganizationProfile (Entity).
 * Repository uses this to transform service responses.
 */
import {
  OrganizationProfile,
  type OrganizationProfileData,
} from "../../domain/entities/OrganizationProfile";
import {
  OrganizationProfileModel,
  type OrganizationProfileJson,
} from "../models/OrganizationProfileModel";

/**
 * Documentation for module export
 */
export class OrganizationProfileMapper {
  /**
   * Convert OrganizationProfileModel to OrganizationProfile Entity
   */
  static toEntity(model: OrganizationProfileModel): OrganizationProfile {
    const data: OrganizationProfileData = {
      id: model.id,
      contactId: model.contactId,
      legalName: model.legalName,
      taxId: model.taxId,
      createdAt: model.createdAt,
      modifiedAt: model.modifiedAt,
    };
    return new OrganizationProfile(data);
  }

  /**
   * Convert OrganizationProfile Entity to OrganizationProfileModel
   */
  static toModel(entity: OrganizationProfile): OrganizationProfileModel {
    return new OrganizationProfileModel(
      entity.id,
      entity.contactId,
      entity.legalName,
      entity.taxId,
      entity.createdAt,
      entity.modifiedAt,
    );
  }

  /**
   * Convert OrganizationProfileJson (raw API) to OrganizationProfile Entity
   */
  static fromJsonToEntity(json: OrganizationProfileJson): OrganizationProfile {
    const model = OrganizationProfileModel.fromJson(json);
    return OrganizationProfileMapper.toEntity(model);
  }
}
