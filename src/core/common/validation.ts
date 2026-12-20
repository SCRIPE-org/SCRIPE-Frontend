// Public catalog. Import the engine or a specific rule set directly on startup paths.
import { LOGIN_FORM } from "./validation/login";
import { generalSets } from "./validation/general-sets";
import { financeSets } from "./validation/finance-sets";
import { operationsSets } from "./validation/operations-sets";
import { integrationSets } from "./validation/integration-sets";
export * from "./validation/engine";
export * from "./validation/patterns";
export * from "./validation/identity";
export * from "./validation/numbers";
export * from "./validation/formats";
export * from "./validation/files-and-dates";
export * from "./validation/business-identifiers";
export * from "./validation/technical-identifiers";
export * from "./validation/business-rules";
export * from "./validation/collections";
export {
  validateEgyptPhone,
  validateEgyptNationalId,
  validatePositiveMonetaryAmount,
  isEgyptianNationality,
  getValidationErrorText,
  type ValidationCheckResult,
} from "./egypt-validation";
export const VALIDATION_SETS = {
  LOGIN_FORM,
  ...generalSets,
  ...financeSets,
  ...operationsSets,
  ...integrationSets,
};
