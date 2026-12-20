import type { GeoCountryTerritory } from "./types";

export const BAHRAIN_TERRITORY: GeoCountryTerritory = {
  code: "BH",
  name: "Bahrain",
  nameAr: "البحرين",
  divisionType: "governorate",
  divisionLabel: "Governorate",
  divisionLabelAr: "المحافظة",
  cityLabel: "City / Town",
  cityLabelAr: "المدينة / المنطقة",
  hasDistrict: false,
  postalCodeRequired: true,
  postalCodeRegex: /^\d{3,4}$/,
  postalCodePlaceholder: "e.g. 317",
  postalCodePlaceholderAr: "مثال: 317",
  states: [
    {
      code: "CAP",
      name: "Capital Governorate",
      nameAr: "محافظة العاصمة",
      cities: ["Manama", "Juffair", "Seef", "Zinj"],
    },
    {
      code: "MUH",
      name: "Muharraq",
      nameAr: "محافظة المحرق",
      cities: ["Muharraq", "Busaiteen", "Amwaj Islands", "Hidd"],
    },
    {
      code: "NOR",
      name: "Northern Governorate",
      nameAr: "المحافظة الشمالية",
      cities: ["Budaiya", "Saar", "Hamad Town"],
    },
    {
      code: "SOU",
      name: "Southern Governorate",
      nameAr: "المحافظة الجنوبية",
      cities: ["Riffa", "Isa Town", "Zallaq"],
    },
  ],
};
