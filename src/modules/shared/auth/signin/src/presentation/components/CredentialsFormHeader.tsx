"use client";

interface CredentialsFormHeaderProps {
  t: (key: string) => string;
}

/**
 * Editorial serif heading for the Auth Campus credentials step.
 * Language and theme controls live once in `AuthCampusPanelHeader`.
 */
export function CredentialsFormHeader({ t }: CredentialsFormHeaderProps) {
  return (
    <div className="mb-1">
      <h1>{t("signinCampus.welcomeBack")}</h1>
      <p className="sub">{t("signinCampus.welcomeSub")}</p>
    </div>
  );
}
