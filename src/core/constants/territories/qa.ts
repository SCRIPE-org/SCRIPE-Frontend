import type { GeoCountryTerritory } from "./types";

export const QATAR_TERRITORY: GeoCountryTerritory = {
  code: "QA",
  name: "Qatar",
  nameAr: "قطر",
  divisionType: "governorate",
  divisionLabel: "Municipality",
  divisionLabelAr: "البلدية",
  cityLabel: "City / Area",
  cityLabelAr: "المدينة / المنطقة",
  hasDistrict: false,
  postalCodeRequired: false,
  postalCodeRegex: null,
  postalCodePlaceholder: "Optional",
  postalCodePlaceholderAr: "اختياري",
  states: [
    {
      code: "DOH",
      name: "Doha",
      nameAr: "الدوحة",
      cities: ["Doha", "The Pearl", "West Bay", "Lusail"],
    },
    {
      code: "RAY",
      name: "Al Rayyan",
      nameAr: "الريان",
      cities: ["Al Rayyan", "Education City", "Al Gharrafa"],
    },
    { code: "WAK", name: "Al Wakrah", nameAr: "الوكرة", cities: ["Al Wakrah", "Al Wukair"] },
    { code: "KHO", name: "Al Khor", nameAr: "الخور", cities: ["Al Khor", "Al Thakhira"] },
  ],
};
