import type { GeoCountryTerritory } from "./types";

export const OMAN_TERRITORY: GeoCountryTerritory = {
  code: "OM",
  name: "Oman",
  nameAr: "سلطنة عمان",
  divisionType: "governorate",
  divisionLabel: "Governorate",
  divisionLabelAr: "المحافظة",
  cityLabel: "Wilayat / City",
  cityLabelAr: "الولاية / المدينة",
  hasDistrict: false,
  postalCodeRequired: true,
  postalCodeRegex: /^\d{3}$/,
  postalCodePlaceholder: "e.g. 100",
  postalCodePlaceholderAr: "مثال: 100",
  states: [
    {
      code: "MUS",
      name: "Muscat",
      nameAr: "مسقط",
      cities: ["Muscat", "Seeb", "Bawshar", "Muttrah", "Al Amerat"],
    },
    { code: "DHO", name: "Dhofar", nameAr: "ظفار", cities: ["Salalah", "Taqah", "Mirbat"] },
    {
      code: "BAT_N",
      name: "Al Batinah North",
      nameAr: "شمال الباطنة",
      cities: ["Sohar", "Shinas", "Saham"],
    },
    {
      code: "DAK",
      name: "Al Dakhiliyah",
      nameAr: "الداخلية",
      cities: ["Nizwa", "Bahla", "Samail"],
    },
  ],
};
