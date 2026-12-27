/**
 * Inventory Data Models — Raw DTOs matching backend API response exactly.
 * NEVER used in presentation layer.
 */

export interface InventoryItemModel {
  id: string;
  moduleName: string;
  entityName: string;
  fieldName: string;
  dataCategory: string;
  legalBasis: string;
  isAnonymizedOnErasure?: boolean | null;
  isIncludedInExport?: boolean | null;
  isActive: boolean;
  isGlobal: boolean;
  notes?: string;
}

/**
 * Interface defining property specifications, keys types, and structural contract rules for create data inventory request.
 */
export interface CreateDataInventoryRequest {
  moduleName: string;
  entityName: string;
  fieldName: string;
  dataCategory: string;
  isErasable: boolean;
  isExportable: boolean;
  legalBasis: string;
}

/**
 * Exported type defining parameters and fields for update data inventory request configurations.
 */
export type UpdateDataInventoryRequest = Omit<
  CreateDataInventoryRequest,
  "isErasable" | "isExportable"
> & {
  isErasable?: boolean;
  isExportable?: boolean;
};
