import React, { useMemo } from "react";
import { afterEach, describe, it, expect } from "vitest";
import { cleanup, render, renderHook, screen, act } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { I18nProvider, useI18n } from "../i18n-provider";
import { WorkspaceI18nProvider } from "../workspace-i18n-provider";
import { allModulesEn, allModulesAr } from "@core/locales/module-registry";
import { en as teamsEn, ar as teamsAr } from "@modules/organization-core/teams/locales";

const RUNTIME_TEAMS_TITLE_KEY = ["runtimeTeamsTest", "title"].join(".");

function ReactiveMemoConsumer({
  onReady,
}: {
  onReady: (register: ReturnType<typeof useI18n>["registerBothLanguages"]) => void;
}) {
  const { t, registerBothLanguages } = useI18n();
  onReady(registerBothLanguages);

  const columnsLabel = useMemo(() => t(RUNTIME_TEAMS_TITLE_KEY), [t]);
  return <span data-testid="reactive-label">{columnsLabel}</span>;
}

describe("I18nProvider dictVersion reactivity & module-registry organization/teams parity", () => {
  afterEach(() => {
    cleanup();
  });

  it("includes operational dictionaries on the first workspace render", () => {
    const { result } = renderHook(() => useI18n(), {
      wrapper: ({ children }) => (
        <WorkspaceI18nProvider initialLanguage="ar" isolatedPreview>
          {children}
        </WorkspaceI18nProvider>
      ),
    });
    expect(result.current.t("workspaceHub.hero.title")).toBe("مساحات العمل");
    act(() => result.current.setLanguage("en"));
    expect(result.current.t("crm.tabs.overview")).toBe("Overview");
  });

  it("registers @modules/organization-core/teams EN & AR dictionaries with complete key parity", () => {
    const enTeams = (allModulesEn as unknown as Record<string, Record<string, unknown>>).teams;
    const arTeams = (allModulesAr as unknown as Record<string, Record<string, unknown>>).teams;

    expect(enTeams).toBeDefined();
    expect(arTeams).toBeDefined();
    expect(Object.keys(arTeams).sort()).toEqual(Object.keys(enTeams).sort());
    expect(Object.keys(enTeams).sort()).toEqual(
      Object.keys((teamsEn as unknown as Record<string, Record<string, unknown>>).teams).sort(),
    );
    expect(Object.keys(arTeams).sort()).toEqual(
      Object.keys((teamsAr as unknown as Record<string, Record<string, unknown>>).teams).sort(),
    );
  });

  it("updates t reference so useMemo(..., [t]) consumers re-evaluate after registerBothLanguages", () => {
    let registerFn!: ReturnType<typeof useI18n>["registerBothLanguages"];

    render(
      <I18nProvider initialLanguage="en">
        <ReactiveMemoConsumer onReady={(fn) => (registerFn = fn)} />
      </I18nProvider>,
    );

    expect(screen.getByTestId("reactive-label")).toHaveTextContent(RUNTIME_TEAMS_TITLE_KEY);

    act(() => {
      registerFn(
        { runtimeTeamsTest: { title: "Operational Teams" } },
        { runtimeTeamsTest: { title: "الفرق التشغيلية" } },
      );
    });

    expect(screen.getByTestId("reactive-label")).toHaveTextContent("Operational Teams");
  });
});
