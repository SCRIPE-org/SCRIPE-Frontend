import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "@core/providers/i18n-provider";
import { ar, en } from "../../../locales";
import { ApiKeyScopesCell } from "../components/ApiKeyScopesCell";

describe("API key scope overflow", () => {
  it.each(["ar", "en"] as const)(
    "localizes overflow counts and keeps the accessible label in %s",
    (language) => {
      const copy = { ar, en }[language].apikeys;
      const renderCell = (count: number) => (
        <I18nProvider isolatedPreview initialLanguage={language} locales={[{ ar, en }]}>
          <ApiKeyScopesCell scopes={Array.from({ length: count }, (_, i) => `scope.${i}`)} />
        </I18nProvider>
      );
      const view = render(renderCell(2));
      expect(view.queryByRole("button")).toBeNull();
      for (const extra of [2, 3, 12]) {
        view.rerender(renderCell(extra + 1));
        const button = view.getByRole("button");
        expect(copy.more).toContain("{{value}}");
        expect(button.textContent).toContain(copy.more.replace("{{value}}", String(extra)));
        expect(button.textContent).toContain(copy.allScopes);
      }
    },
  );
});
