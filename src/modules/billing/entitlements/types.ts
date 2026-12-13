/**
 * Shared Entitlements Intra-Module Contract Barrel (`FE-018`)
 *
 * Exposes read-only domain types and shared UI helpers consumed across
 * Entitlements sub-modules (`editions`, `features`, `tenant-plans`) without
 * sibling-to-sibling direct imports or circular dependencies.
 */
export {
  Feature,
  type FeatureData,
  type FeatureValueType,
  type FeatureModuleGroup,
} from "./features/src/domain/entities/Feature";
export {
  ComparisonColumnHeader,
  CategorySectionHeader,
  comparisonHighlightClasses,
} from "./editions/src/presentation/components/comparison";
