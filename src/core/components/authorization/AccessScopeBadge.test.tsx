import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AccessScopeBadge } from "./AccessScopeBadge";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: "en",
  }),
}));

describe("AccessScopeBadge", () => {
  it("renders tenant-wide record scope and provenance details in the popover", () => {
    render(
      <AccessScopeBadge
        effectiveScope="tenant_all"
        provenanceLabel="Sales Director (tenant_all)"
        hasRestrictedPipelines={false}
      />,
    );

    const trigger = screen.getByTestId("access-scope-badge");
    expect(trigger).toHaveTextContent("role.recordScopeTenantAll");

    fireEvent.click(trigger);

    const popover = screen.getByTestId("access-scope-popover");
    expect(popover).toHaveTextContent("tenant_all");
    expect(popover).toHaveTextContent("Sales Director (tenant_all)");
    expect(popover).not.toHaveTextContent("crm.scope.restrictedPipelinesNotice");
  });

  it("displays the Section 2B restricted pipeline notice when restricted pipelines exist", () => {
    render(
      <AccessScopeBadge
        effectiveScope="managed_teams"
        provenanceLabel="Commercial Manager (managed_teams)"
        hasRestrictedPipelines
      />,
    );

    fireEvent.click(screen.getByTestId("access-scope-badge"));

    const popover = screen.getByTestId("access-scope-popover");
    expect(popover).toHaveTextContent("managed_teams");
    expect(popover).toHaveTextContent("crm.scope.restrictedPipelinesNotice");
  });

  it("defaults unknown or empty scopes safely to own", () => {
    render(<AccessScopeBadge effectiveScope="" />);

    expect(screen.getByTestId("access-scope-badge")).toHaveTextContent("role.recordScopeOwn");
  });
});
