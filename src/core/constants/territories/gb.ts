import type { GeoCountryTerritory } from "./types";

export const UK_TERRITORY: GeoCountryTerritory = {
  code: "GB",
  name: "United Kingdom",
  nameAr: "المملكة المتحدة",
  divisionType: "county",
  divisionLabel: "Country / County",
  divisionLabelAr: "المقاطعة / الإقليم",
  cityLabel: "Town / City",
  cityLabelAr: "المدينة",
  hasDistrict: false,
  postalCodeRequired: true,
  // UK Postcode Regex (UPU S42 conforming)
  postalCodeRegex: /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i,
  postalCodePlaceholder: "e.g. SW1A 1AA or EC1A 1BB",
  postalCodePlaceholderAr: "مثال: SW1A 1AA",
  postalCodeHelpText: "UK standard alphanumeric postcode",
  postalCodeHelpTextAr: "الرمز البريدي البريطاني",
  states: [
    {
      code: "ENG",
      name: "England",
      nameAr: "إنجلترا",
      cities: [
        "London",
        "Manchester",
        "Birmingham",
        "Leeds",
        "Liverpool",
        "Bristol",
        "Sheffield",
        "Newcastle",
      ],
    },
    {
      code: "SCT",
      name: "Scotland",
      nameAr: "اسكتلندا",
      cities: ["Edinburgh", "Glasgow", "Aberdeen", "Dundee"],
    },
    { code: "WLS", name: "Wales", nameAr: "ويلز", cities: ["Cardiff", "Swansea", "Newport"] },
    {
      code: "NIR",
      name: "Northern Ireland",
      nameAr: "أيرلندا الشمالية",
      cities: ["Belfast", "Derry", "Lisburn"],
    },
  ],
};
