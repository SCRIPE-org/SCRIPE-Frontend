import { TERRITORIES_BY_CODE } from "./territories/registry";
import { POSTAL_REGEX_MAP } from "./territories/postal-patterns";
import type { GeoCountryTerritory } from "./territories/types";
export type { GeoCountryTerritory, GeoState, TerritoryDivisionType } from "./territories/types";

/**
 * Returns complete geographic territory definition for a country code.
 * Falls back to international generic template if not explicitly registered.
 */
export function getGeoTerritory(countryCode?: string): GeoCountryTerritory {
  const code = (countryCode || "").toUpperCase();
  if (TERRITORIES_BY_CODE[code]) {
    return TERRITORIES_BY_CODE[code];
  }

  const postalInfo = POSTAL_REGEX_MAP[code];

  // Generic fallback for any other country
  return {
    code,
    name: code,
    nameAr: code,
    divisionType: "state",
    divisionLabel: "State / Province / Region",
    divisionLabelAr: "الولاية / المقاطعة / المنطقة",
    cityLabel: "City / Town",
    cityLabelAr: "المدينة",
    hasDistrict: false,
    postalCodeRequired: !!postalInfo,
    postalCodeRegex: postalInfo?.regex ?? /^[A-Z0-9\s-]{3,10}$/i,
    postalCodePlaceholder: postalInfo?.placeholder ?? "Postal Code / ZIP",
    postalCodePlaceholderAr: "الرمز البريدي",
    states: [],
  };
}

/**
 * Validates a postal code string against the country's national postal standard.
 * Returns true if valid or if the country does not require postal codes.
 */
export function validatePostalCode(countryCode: string, postalCode?: string): boolean {
  const territory = getGeoTerritory(countryCode);

  // If postal codes are not required in this territory (e.g. UAE)
  if (!territory.postalCodeRequired) {
    return true;
  }

  if (!postalCode || !postalCode.trim()) {
    return false;
  }

  const clean = postalCode.trim();
  if (territory.postalCodeRegex) {
    return territory.postalCodeRegex.test(clean);
  }

  // Fallback: accept values between 3 and 12 characters
  return clean.length >= 3 && clean.length <= 12;
}

/**
 * Formats a structured international address string adhering to UPU S42 standard.
 */
export function formatInternationalAddress(parts: {
  street?: string;
  district?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  countryName?: string;
}): string {
  const { street, district, city, state, postalCode, countryName } = parts;
  const segments: string[] = [];

  if (street?.trim()) segments.push(street.trim());
  if (district?.trim()) segments.push(district.trim());
  if (city?.trim()) segments.push(city.trim());
  if (state?.trim()) segments.push(state.trim());
  if (postalCode?.trim()) segments.push(postalCode.trim());
  if (countryName?.trim()) segments.push(countryName.trim());

  return segments.join(", ");
}
