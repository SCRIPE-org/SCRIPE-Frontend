export type TerritoryDivisionType =
  | "governorate" // Egypt
  | "province" // Saudi Arabia, Canada, Italy
  | "emirate" // UAE
  | "state" // USA, Germany, Australia, India
  | "county" // UK, Ireland
  | "region"; // General fallback

export interface GeoState {
  code: string;
  name: string;
  nameAr: string;
  cities: string[];
}

export interface GeoCountryTerritory {
  code: string; // ISO 3166-1 alpha-2
  name: string;
  nameAr: string;
  divisionType: TerritoryDivisionType;
  divisionLabel: string;
  divisionLabelAr: string;
  cityLabel: string;
  cityLabelAr: string;
  hasDistrict: boolean;
  districtLabel?: string;
  districtLabelAr?: string;
  postalCodeRequired: boolean;
  postalCodeRegex: RegExp | null;
  postalCodePlaceholder: string;
  postalCodePlaceholderAr: string;
  postalCodeHelpText?: string;
  postalCodeHelpTextAr?: string;
  states: GeoState[];
}
