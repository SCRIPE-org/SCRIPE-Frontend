type TranslateFn = (key: string) => string;

/**
 * Localizes canonical contact role tokens using literal i18n keys so static locale
 * parity checks track every key. Preserves custom role labels unchanged.
 */
export function localizeContactRole(role: string, t: TranslateFn): string {
  switch (role) {
    case "Customer":
      return t("contact.dialog.canonicalRoles.Customer");
    case "Booker":
      return t("contact.dialog.canonicalRoles.Booker");
    case "Payer":
      return t("contact.dialog.canonicalRoles.Payer");
    case "Partner":
      return t("contact.dialog.canonicalRoles.Partner");
    case "Vendor":
      return t("contact.dialog.canonicalRoles.Vendor");
    case "AcademyOrganization":
      return t("contact.dialog.canonicalRoles.AcademyOrganization");
    default:
      return role;
  }
}
