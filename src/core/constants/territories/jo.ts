import type { GeoCountryTerritory } from "./types";

export const JORDAN_TERRITORY: GeoCountryTerritory = {
  code: "JO",
  name: "Jordan",
  nameAr: "الأردن",
  divisionType: "governorate",
  divisionLabel: "Governorate",
  divisionLabelAr: "المحافظة",
  cityLabel: "City",
  cityLabelAr: "المدينة",
  hasDistrict: false,
  postalCodeRequired: true,
  postalCodeRegex: /^\d{5}$/,
  postalCodePlaceholder: "e.g. 11118",
  postalCodePlaceholderAr: "مثال: 11118",
  states: [
    {
      code: "AMM",
      name: "Amman",
      nameAr: "عمان",
      cities: ["Amman", "Sweifieh", "Abdoun", "Jabal Amman", "Shmeisani", "Tla' Al-Ali"],
    },
    { code: "ZAR", name: "Zarqa", nameAr: "الزرقاء", cities: ["Zarqa", "Russeifa"] },
    { code: "IRB", name: "Irbid", nameAr: "إربد", cities: ["Irbid", "Ar Ramtha"] },
    { code: "AQA", name: "Aqaba", nameAr: "العقبة", cities: ["Aqaba"] },
  ],
};
