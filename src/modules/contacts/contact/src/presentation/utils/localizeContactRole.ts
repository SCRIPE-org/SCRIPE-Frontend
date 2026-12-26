type TranslateFn = (key: string) => string;

/**
 * Localizes canonical contact role tokens using literal i18n keys so static locale
 * parity checks track every key. Preserves custom role labels unchanged.
 */
export function localizeContactRole(role: string, t: TranslateFn): string {
  switch (role) {
    case "Customer":
      return t("party.dialog.canonicalRoles.Customer");
    case "Booker":
      return t("party.dialog.canonicalRoles.Booker");
    case "Payer":
      return t("party.dialog.canonicalRoles.Payer");
    case "Partner":
      return t("party.dialog.canonicalRoles.Partner");
    case "Vendor":
      return t("party.dialog.canonicalRoles.Vendor");
    case "AcademyOrganization":
      return t("party.dialog.canonicalRoles.AcademyOrganization");
    default:
      return role;
  }
}
