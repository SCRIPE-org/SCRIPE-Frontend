/**
 * Shared Venue Intra-Module Contract Barrel (`FE-018`)
 *
 * Exposes domain entities, repository contracts, pure calendar layout helpers,
 * attention viewmodels, and directory views shared across Venue sub-modules.
 */
export type {
  AvailabilityCalendar,
  AvailabilitySearchResult,
  AvailabilityWindow,
  ResourceBlock,
  ResourceBlockKind,
  WeekDay,
} from "./availability/src/domain/entities/Availability";
export type { Booking360Status } from "./booking-360/src/domain/entities/Booking360";
export {
  isConfiguredRentalPrice,
  normalizeIsoCurrencyCode,
} from "./commercial/src/domain/entities/CommercialPricing";
export type {
  ConfiguredResourceRentalPriceConfiguration,
  PriceQuote,
  ResourceRentalPriceConfiguration,
  TaxCategory,
} from "./commercial/src/domain/entities/CommercialPricing";
export { Facility } from "./facility/src/domain/entities/Facility";
export type { IFacilityRepository } from "./facility/src/domain/interfaces/IFacilityRepository";
export type { FacilityResourceProfile } from "./facility-resource-profile/src/domain/entities/FacilityResourceProfile";
export type { IFacilityResourceProfileRepository } from "./facility-resource-profile/src/domain/interfaces/IFacilityResourceProfileRepository";
export type {
  MoneyInvoice,
  MoneyPayment,
  MoneyResourcePerformance,
  MoneySummaryItem,
  MoneySummaryResponse,
} from "./money/src/domain/entities/Money";
export type {
  CalendarResource,
  OperationsCalendarBlock,
  OperationsCalendarDay,
} from "./operations-calendar/src/domain/entities/OperationsCalendar";
export type { IOperationsCalendarRepository } from "./operations-calendar/src/domain/interfaces/IOperationsCalendarRepository";
export {
  blockPosition,
  buildTimeSlots,
  localPrefillForInstant,
  placeBlocksOnTracks,
} from "./operations-calendar/src/presentation/viewmodels/useCalendarLayout";
export type {
  PublicationChecklistReport,
  ResourceAllocationMode,
  SchedulableResource,
} from "./schedulable-resource/src/domain/entities/SchedulableResource";
export type { ISchedulableResourceRepository } from "./schedulable-resource/src/domain/interfaces/ISchedulableResourceRepository";
export type { Site } from "./site/src/domain/entities/Site";
export { SiteQuickCreateDialog } from "./site/src/presentation/components/SiteQuickCreateDialog";
export type { VenueProfile } from "./venue-profile/src/domain/entities/VenueProfile";
export type { VenueAttentionSignal } from "./attention-center/src/domain/entities/VenueAttention";
export { useVenueAttentionViewModel } from "./attention-center/src/presentation/viewmodels/useVenueAttentionViewModel";
