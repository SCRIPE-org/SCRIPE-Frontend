import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "@core/providers/i18n-provider";
import { ar, en } from "../../../locales";
import { ApiKeyMapper } from "../../data/mappers/ApiKeyMapper";
import { ApiKeyScopesCell } from "../components/ApiKeyScopesCell";

describe("API key scope overflow", () => {
  it.each(["ar", "en"] as const)(
    "distinguishes unknown and empty scopes and counts grants once in %s",
    (language) => {
      const copy = { ar, en }[language].apikeys;
      const cell = (fields: { scopes?: string | null }) => {
        const key = ApiKeyMapper.toEntity({
          id: "id",
          name: "Key",
          prefix: "prefix",
          createdAt: "2026-01-01T00:00:00Z",
          isActive: true,
          revokedAt: null,
          expiresAt: null,
          ...fields,
        });
        return (
          <I18nProvider isolatedPreview initialLanguage={language} locales={[{ ar, en }]}>
            <ApiKeyScopesCell scopes={key.scopesList} />
          </I18nProvider>
        );
      };
      const view = render(cell({}));
      expect(view.container.textContent).toBe(copy.status.unknown);
      view.rerender(cell({ scopes: null }));
      expect(view.container.textContent).toBe(copy.status.unknown);
      view.rerender(cell({ scopes: "" }));
      expect(view.container.textContent).toBe(copy.scopesPanel.empty);
      view.rerender(cell({ scopes: " Read ,read,WRITE,write" }));
      expect(view.getByText("Read")).toBeTruthy();
      expect(view.getByText("WRITE")).toBeTruthy();
      expect(view.queryByRole("button")).toBeNull();
    },
  );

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
      view.rerender(renderCell(3));
      expect(view.getByText("scope.0")).toBeTruthy();
      expect(view.getByText("scope.1")).toBeTruthy();
      expect(view.getByRole("button").textContent).toContain(copy.more.replace("{{value}}", "1"));
      for (const total of [4, 5, 14]) {
        const extra = total - 2;
        view.rerender(renderCell(total));
        const button = view.getByRole("button");
        expect(copy.more).toContain("{{value}}");
        expect(button.textContent).toContain(copy.more.replace("{{value}}", String(extra)));
        expect(button.textContent).toContain(copy.allScopes);
      }
    },
  );
});
