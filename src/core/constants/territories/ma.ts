import type { GeoCountryTerritory } from "./types";

export const MOROCCO_TERRITORY: GeoCountryTerritory = {
  code: "MA",
  name: "Morocco",
  nameAr: "المغرب",
  divisionType: "region",
  divisionLabel: "Region",
  divisionLabelAr: "الجهة",
  cityLabel: "City",
  cityLabelAr: "المدينة",
  hasDistrict: false,
  postalCodeRequired: true,
  postalCodeRegex: /^\d{5}$/,
  postalCodePlaceholder: "e.g. 20000",
  postalCodePlaceholderAr: "مثال: 20000",
  states: [
    {
      code: "CAS",
      name: "Casablanca-Settat",
      nameAr: "الدار البيضاء - سطات",
      cities: ["Casablanca", "Mohammedia", "El Jadida", "Settat"],
    },
    {
      code: "RAB",
      name: "Rabat-Salé-Kénitra",
      nameAr: "الرباط - سلا - القنيطرة",
      cities: ["Rabat", "Salé", "Kénitra", "Temara"],
    },
    {
      code: "MAR",
      name: "Marrakech-Safi",
      nameAr: "مراكش - آسفي",
      cities: ["Marrakech", "Safi", "Essaouira"],
    },
    {
      code: "TAN",
      name: "Tanger-Tétouan-Al Hoceïma",
      nameAr: "طنجة - تطوان - الحسيمة",
      cities: ["Tangier", "Tétouan", "Al Hoceïma"],
    },
    { code: "FES", name: "Fès-Meknès", nameAr: "فاس - مكناس", cities: ["Fes", "Meknes", "Taza"] },
  ],
};
