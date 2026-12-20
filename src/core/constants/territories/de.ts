import type { GeoCountryTerritory } from "./types";

export const GERMANY_TERRITORY: GeoCountryTerritory = {
  code: "DE",
  name: "Germany",
  nameAr: "ألمانيا",
  divisionType: "state",
  divisionLabel: "Federal State (Bundesland)",
  divisionLabelAr: "الولاية الفيدرالية",
  cityLabel: "City",
  cityLabelAr: "المدينة",
  hasDistrict: false,
  postalCodeRequired: true,
  postalCodeRegex: /^\d{5}$/,
  postalCodePlaceholder: "e.g. 10115",
  postalCodePlaceholderAr: "مثال: 10115",
  postalCodeHelpText: "5-digit Postleitzahl (PLZ)",
  postalCodeHelpTextAr: "الرمز البريدي الألماني المكون من 5 أرقام",
  states: [
    { code: "BE", name: "Berlin", nameAr: "برلين", cities: ["Berlin"] },
    {
      code: "BY",
      name: "Bavaria",
      nameAr: "بافاريا",
      cities: ["Munich", "Nuremberg", "Augsburg", "Regensburg"],
    },
    {
      code: "BW",
      name: "Baden-Württemberg",
      nameAr: "بادن-فورتمبيرغ",
      cities: ["Stuttgart", "Karlsruhe", "Mannheim", "Freiburg", "Heidelberg"],
    },
    {
      code: "NW",
      name: "North Rhine-Westphalia",
      nameAr: "شمال الراين-وستفاليا",
      cities: ["Cologne", "Düsseldorf", "Dortmund", "Essen", "Bonn"],
    },
    {
      code: "HE",
      name: "Hesse",
      nameAr: "هيسن",
      cities: ["Frankfurt am Main", "Wiesbaden", "Kassel", "Darmstadt"],
    },
    { code: "HH", name: "Hamburg", nameAr: "هامبورغ", cities: ["Hamburg"] },
    { code: "SN", name: "Saxony", nameAr: "ساكسونيا", cities: ["Leipzig", "Dresden", "Chemnitz"] },
  ],
};
