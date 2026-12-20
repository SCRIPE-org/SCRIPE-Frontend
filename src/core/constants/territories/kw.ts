import type { GeoCountryTerritory } from "./types";

export const KUWAIT_TERRITORY: GeoCountryTerritory = {
  code: "KW",
  name: "Kuwait",
  nameAr: "الكويت",
  divisionType: "governorate",
  divisionLabel: "Governorate",
  divisionLabelAr: "المحافظة",
  cityLabel: "City / Area",
  cityLabelAr: "المدينة / المنطقة",
  hasDistrict: false,
  postalCodeRequired: true,
  postalCodeRegex: /^\d{5}$/,
  postalCodePlaceholder: "e.g. 13001",
  postalCodePlaceholderAr: "مثال: 13001",
  states: [
    {
      code: "ASI",
      name: "Al Asimah (Capital)",
      nameAr: "العاصمة",
      cities: ["Kuwait City", "Sharq", "Dasman", "Mirgab", "Salhiya", "Yarmouk"],
    },
    {
      code: "HAW",
      name: "Hawalli",
      nameAr: "حولي",
      cities: ["Hawalli", "Salmiya", "Jabriya", "Rumaithiya", "Bayan"],
    },
    {
      code: "FAR",
      name: "Farwaniya",
      nameAr: "الفروانية",
      cities: ["Farwaniya", "Khaitan", "Andalous", "Rabiya"],
    },
    {
      code: "AHM",
      name: "Al Ahmadi",
      nameAr: "الأحمدي",
      cities: ["Ahmadi", "Fahaheel", "Mangaf", "Sabah Al Ahmad"],
    },
    { code: "JAH", name: "Al Jahra", nameAr: "الجهراء", cities: ["Jahra", "Sulaibiya", "Oyoun"] },
    {
      code: "MUB",
      name: "Mubarak Al-Kabeer",
      nameAr: "مبارك الكبير",
      cities: ["Mubarak Al-Kabeer", "Qurain", "Sabah Al-Salem"],
    },
  ],
};
