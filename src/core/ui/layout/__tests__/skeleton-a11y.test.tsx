import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ModulesLoadingSkeleton } from "../modules-loading-skeleton";
import { PermissionTableSkeleton } from "@modules/identity/permissions/src/presentation/components/PermissionTableSkeleton";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

describe("Loading skeleton accessibility contracts", () => {
  it("renders a single live status region in ModulesLoadingSkeleton across detail and default variants", () => {
    const { rerender } = render(<ModulesLoadingSkeleton variant="detail" />);
    expect(screen.getAllByRole("status")).toHaveLength(1);

    rerender(<ModulesLoadingSkeleton variant="default" />);
    expect(screen.getAllByRole("status")).toHaveLength(1);

    rerender(<ModulesLoadingSkeleton variant="table" />);
    expect(screen.getAllByRole("status")).toHaveLength(1);
  });

  it("renders non-interactive decorative rows with zero focusable controls in PermissionTableSkeleton", () => {
    render(<PermissionTableSkeleton groupCount={3} rowsPerGroup={2} />);
    const statusRegion = screen.getByRole("status");
    expect(statusRegion.querySelectorAll("button, a, [tabindex='0']")).toHaveLength(0);
  });
});
