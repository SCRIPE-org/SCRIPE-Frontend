"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { AuthLegalPageShell } from "../components/AuthLegalPageShell";
import { getLegalDocument } from "../legal/legalContent";

export default function SecurityPage() {
  const { language } = useI18n();
  return <AuthLegalPageShell doc={getLegalDocument("security", language)} />;
}
