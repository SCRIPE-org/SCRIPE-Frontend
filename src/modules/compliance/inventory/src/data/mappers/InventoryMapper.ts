/**
 * Inventory Mapper — Model ↔ Entity conversion.
 * Repositories MUST use this mapper. Never construct entities directly.
 */
import { InventoryItem } from "../../domain/entities/InventoryItem";
import type {
  InventoryItemData,
  CreateDataInventoryRequest,
  UpdateDataInventoryRequest,
} from "../../domain/entities/InventoryItem";
import type {
  InventoryItemModel,
  CreateDataInventoryRequest as CreateBody,
  UpdateDataInventoryRequest as UpdateBody,
} from "../models/InventoryModels";
import { z } from "zod";
import { safeParseApiResponse, uuidField, optionalString } from "@core/common/zod-utils";

// ─── Zod Schemas ─────────────────────────────────────────────────────────────

const InventoryItemModelSchema = z.object({
  id: uuidField(),
  moduleName: optionalString(),
  entityName: optionalString(),
  fieldName: optionalString(),
  dataCategory: optionalString(),
  legalBasis: optionalString(),
  isAnonymizedOnErasure: z.boolean().nullish(),
  isIncludedInExport: z.boolean().nullish(),
  isActive: z.boolean().optional().default(false),
  isGlobal: z.boolean().optional().default(false),
  notes: z.string().optional().nullable(),
});

/**
 * Bidirectional data mapper orchestrating conversion between database DTO formats and frontend domain entities, enforcing null-safe defaults.
 */
export class InventoryMapper {
  private static writeFields({
    moduleName,
    entityName,
    fieldName,
    dataCategory,
    legalBasis,
  }: UpdateDataInventoryRequest) {
    return { moduleName, entityName, fieldName, dataCategory, legalBasis };
  }

  static toCreate(data: CreateDataInventoryRequest): CreateBody {
    return {
      ...InventoryMapper.writeFields(data),
      isErasable: data.isAnonymizedOnErasure ?? false,
      isExportable: data.isIncludedInExport ?? false,
    };
  }

  static toUpdate(data: UpdateDataInventoryRequest): UpdateBody {
    // Missing or masked values must not become explicit false writes.
    return {
      ...InventoryMapper.writeFields(data),
      ...(typeof data.isAnonymizedOnErasure === "boolean" && {
        isErasable: data.isAnonymizedOnErasure,
      }),
      ...(typeof data.isIncludedInExport === "boolean" && {
        isExportable: data.isIncludedInExport,
      }),
    };
  }

  static toEntity(model: InventoryItemModel): InventoryItem {
    const validated = safeParseApiResponse(InventoryItemModelSchema, model, "InventoryItem");

    const data: InventoryItemData = {
      id: validated.id,
      moduleName: validated.moduleName ?? "",
      entityName: validated.entityName ?? "",
      fieldName: validated.fieldName ?? "",
      dataCategory: validated.dataCategory ?? "",
      legalBasis: validated.legalBasis ?? "",
      isAnonymizedOnErasure: validated.isAnonymizedOnErasure ?? undefined,
      isIncludedInExport: validated.isIncludedInExport ?? undefined,
      isActive: validated.isActive ?? false,
      isGlobal: validated.isGlobal ?? false,
      notes: validated.notes ?? "",
    };
    return new InventoryItem(data);
  }
}
