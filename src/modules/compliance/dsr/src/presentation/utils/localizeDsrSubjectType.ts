import type { SubjectType } from "../../domain/entities/DataSubjectRequest";

type TranslateFn = (key: string) => string;

/**
 * Localizes DSR subject type values using literal i18n keys so static locale
 * parity scanners track every key and raw PascalCase enum tokens never leak to UI.
 */
export function localizeDsrSubjectType(subjectType: SubjectType | string, t: TranslateFn): string {
  switch (subjectType) {
    case "User":
      return t("compliance.subjectTypes.user");
    case "CustomerAccount":
      return t("compliance.subjectTypes.customerAccount");
    default:
      return subjectType;
  }
}
