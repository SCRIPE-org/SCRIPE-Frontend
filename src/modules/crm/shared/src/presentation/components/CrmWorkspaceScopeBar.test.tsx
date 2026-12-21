import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { CrmWorkspaceScopeBar } from "./CrmWorkspaceScopeBar";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: "en",
  }),
}));

vi.mock("./CrmEntitySearchSelect", () => ({
  CrmEntitySearchSelect: (props: {
    id?: string;
    placeholder?: string;
    "aria-label"?: string;
    "aria-labelledby"?: string;
  }) => (
    // Mirrors GenericSelect's <div role="combobox"> contract so accessible-name binding is verified.
    <div
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="combobox"
      aria-expanded="false"
      aria-controls={`${props.id ?? "select"}-listbox`}
      id={props.id}
      aria-label={props["aria-label"]}
      aria-labelledby={props["aria-labelledby"]}
      data-testid={props.id}
    >
      {props.placeholder}
    </div>
  ),
}));

describe("CrmWorkspaceScopeBar accessibility and mobile pill layout", () => {
  it("provides explicit accessible names for owner/team comboboxes and prevents pill wrapping", () => {
    render(
      <CrmWorkspaceScopeBar
        scopeSummary={{
          effectiveScope: "tenant_all",
          provenanceLabel: "Organization Default",
          hasRestrictedPipelines: false,
          canFilterByOwner: true,
          canFilterByTeam: true,
          canViewUnassigned: true,
        }}
        scopeFilter="all"
        onScopeFilterChange={vi.fn()}
        ownerUserId=""
        onOwnerUserIdChange={vi.fn()}
        ownerTeamId=""
        onOwnerTeamIdChange={vi.fn()}
      />,
    );

    const ownerSelect = screen.getByTestId("crm-scope-filter-owner");
    const teamSelect = screen.getByTestId("crm-scope-filter-team");
    expect(ownerSelect).toHaveAttribute("aria-label", "crm.scope.filterOwnerPlaceholder");
    expect(teamSelect).toHaveAttribute("aria-label", "crm.scope.filterTeamPlaceholder");

    const tabsContainer = screen.getByTestId("crm-scope-tabs");
    expect(tabsContainer.className).toContain("flex-nowrap");
    expect(tabsContainer.className).toContain("overflow-x-auto");
    expect(tabsContainer.className).not.toContain("flex-wrap");

    for (const tabKey of ["all", "mine", "team", "unassigned"]) {
      expect(screen.getByTestId(`crm-scope-tab-${tabKey}`).className).toContain("shrink-0");
      expect(screen.getByTestId(`crm-scope-tab-${tabKey}`).className).toContain(
        "whitespace-nowrap",
      );
    }
  });
});
