import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { WorkspaceI18nProvider } from "@core/providers/workspace-i18n-provider";
import { VaultLayout } from "@modules/auth/signin/src/presentation/components/layouts/VaultLayout";
import { CredentialsFormHeader } from "@modules/auth/signin/src/presentation/components/CredentialsFormHeader";
import { KanbanBoardStatusBar } from "@core/crud/kanban/GenericWorkflowKanbanToolbar";
import { CrmWorkspaceScopeBar } from "@modules/crm/shared/src/presentation/components/CrmWorkspaceScopeBar";

vi.mock("@core/ui/layout/common/language-switcher", () => ({
  LanguageSwitcher: () => <button type="button">Lang</button>,
}));

vi.mock("@core/ui/layout/common/theme-switcher", () => ({
  ThemeSwitcher: () => <button type="button">Theme</button>,
}));

describe("SCRIPE-1121 accessibility residuals", () => {
  it("renders a single breakpoint-agnostic <h1> inside VaultLayout <main> while keeping hero and mobile wordmark as <p>", () => {
    const { container } = render(
      <WorkspaceI18nProvider initialLanguage="en">
        <VaultLayout
          branding={
            { loginHeadline: "Sign in to workspace", loginSubtitle: "Secure access" } as never
          }
          slotConfig={{ slots: {} } as never}
          companyName="SCRIPE Club"
          logoSrc="/brand/app-logo-1024.png"
          logoAlt="SCRIPE logo"
          direction="ltr"
          loginStep="credentials"
          formContent={<CredentialsFormHeader t={(key) => key} />}
          topActions={null}
          footer={null}
          footerSlot={null}
          t={(key) => key}
        />
      </WorkspaceI18nProvider>,
    );

    const h1s = container.querySelectorAll("h1");
    expect(h1s).toHaveLength(1);
    expect(container.querySelector("main h1")).toBe(h1s[0]);
    expect(h1s[0]).toHaveTextContent("signinCampus.welcomeBack");
    expect(container.querySelectorAll(".login-left h1")).toHaveLength(0);
    expect(container.querySelectorAll(".tenant-head h1")).toHaveLength(0);
    const heroParagraphText = Array.from(container.querySelectorAll(".login-left p"))
      .map((el) => el.textContent?.trim() ?? "")
      .join(" ");
    expect(heroParagraphText).toMatch(/sign in to workspace/i);
    expect(container.querySelector(".tenant-head .tname")).toHaveTextContent("SCRIPE Club");
  });

  it("uses crud.kanban.stageCount for Arabic dual and zero grammar in KanbanBoardStatusBar", () => {
    const { rerender } = render(
      <WorkspaceI18nProvider initialLanguage="ar">
        <KanbanBoardStatusBar itemCount={3} stageCount={2} rightLabel="CRM" />
      </WorkspaceI18nProvider>,
    );

    expect(screen.getByTestId("kanban-status-bar").textContent).toContain("مرحلتان");
    expect(screen.getByTestId("kanban-status-bar").textContent).not.toContain("2 مرحلتين");

    rerender(
      <WorkspaceI18nProvider initialLanguage="ar">
        <KanbanBoardStatusBar itemCount={0} stageCount={0} rightLabel="CRM" />
      </WorkspaceI18nProvider>,
    );

    expect(screen.getByTestId("kanban-status-bar").textContent).not.toContain("0 مراحل");
  });

  it("exposes aria-pressed and non-clipped focus-visible:ring-inset on CrmWorkspaceScopeBar tabs", () => {
    render(
      <WorkspaceI18nProvider initialLanguage="en">
        <CrmWorkspaceScopeBar
          scopeSummary={{
            effectiveScope: "Team",
            provenanceLabel: "Team",
            hasRestrictedPipelines: false,
            canFilterByOwner: true,
            canFilterByTeam: true,
            canViewUnassigned: false,
          }}
          scopeFilter="mine"
          onScopeFilterChange={vi.fn()}
        />
      </WorkspaceI18nProvider>,
    );

    const allBtn = screen.getByTestId("crm-scope-tab-all");
    const mineBtn = screen.getByTestId("crm-scope-tab-mine");
    expect(allBtn).toHaveAttribute("aria-pressed", "false");
    expect(mineBtn).toHaveAttribute("aria-pressed", "true");
    expect(mineBtn.className).toContain("focus-visible:ring-inset");
    expect(screen.getByTestId("crm-scope-tabs").className).toContain("p-1");
  });
});
