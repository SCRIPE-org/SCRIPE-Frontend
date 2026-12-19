import { allModulesAr, allModulesEn } from "@core/locales/module-registry";
import { I18nProvider, type I18nProviderProps } from "./i18n-provider";

export const workspaceLocales = [{ en: allModulesEn, ar: allModulesAr }];

/** Imported by the lazy workspace shell so feature dictionaries stay off the login path. */
export function WorkspaceI18nProvider(props: I18nProviderProps) {
  return <I18nProvider {...props} locales={workspaceLocales} />;
}
