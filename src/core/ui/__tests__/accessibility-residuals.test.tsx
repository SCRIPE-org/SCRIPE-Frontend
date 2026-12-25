import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { WorkspaceI18nProvider } from "@core/providers/workspace-i18n-provider";
import { VaultLayout } from "@modules/auth/signin/src/presentation/components/layouts/VaultLayout";
import { KanbanBoardStatusBar } from "@core/crud/kanban/GenericWorkflowKanbanToolbar";
import { CrmWorkspaceScopeBar } from "@modules/crm/shared/src/presentation/components/CrmWorkspaceScopeBar";

describe("SCRIPE-1121 accessibility residuals", () => {
  it("renders exactly one <h1> in VaultLayout so mobile logo wordmark does not duplicate the hero heading", () => {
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
          formContent={<form aria-label="Sign in form" />}
          topActions={null}
          footer={null}
          footerSlot={null}
          t={(key) => key}
        />
      </WorkspaceI18nProvider>,
    );

    const h1s = container.querySelectorAll("h1");
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent("Sign in to workspace");
    expect(container.querySelector(".lg\\:hidden p.login-heading")).toHaveTextContent(
      "SCRIPE Club",
    );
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
