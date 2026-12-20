import { useState, useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import { useCustomFieldsFormFields } from "@core/crud/customFieldsExtension";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
/**
 * Registered in the backend's IdentityEntityTypeCatalog -- must match
 * exactly. SaveAsThemeModal is create-only (saves the current draft
 * customization state AS a new named theme, never edits an existing one),
 * so this is always the create-form (definitions-only) shape -- no ownerId,
 * ever -- mirroring DSR_ENTITY_TYPE_KEY's identical reasoning in
 * useDsrViewModel.tsx.
 */
export const THEME_ENTITY_TYPE_KEY = "identity.theme";
type ThemeInput = {
  name: string;
  slug: string;
  description?: string;
  authorName?: string;
  category: string;
  accentColor: string;
  themeDataJson: string;
};
export function useStudioTheme() {
  const { t } = useI18n();
  const { error: toastError } = useEnhancedToast();
  const themeCustomFieldsQuery = useCustomFieldsFormFields(THEME_ENTITY_TYPE_KEY, undefined);

  const [themeCustomFieldValues, setThemeCustomFieldValues] = useState<Record<string, unknown>>({});

  const updateThemeCustomFieldValue = useCallback((name: string, value: unknown) => {
    setThemeCustomFieldValues((prev) => ({ ...prev, [name]: value }));
  }, []);

  // Keep the create form contract for existing consumers. The retired marketplace cannot create an owner or write custom fields.
  const { mutateAsync, isPending } = useMutation({
    mutationFn: async (_themeInput: ThemeInput): Promise<void> => {
      throw new Error("Theme marketplace creation is retired (UX-DEC-07-D / SCRIPE-825).");
    },
    onError: (err: Error) =>
      toastError({
        title: t("studio.saveTheme.failed"),
        description: err.message || t("common.error"),
      }),
  });
  const saveTheme = useCallback((input: ThemeInput) => mutateAsync(input), [mutateAsync]);
  return {
    saveTheme,
    isSavingTheme: isPending,
    themeCustomFieldsQuery,
    themeCustomFieldValues,
    setThemeCustomFieldValues,
    updateThemeCustomFieldValue,
  };
}
