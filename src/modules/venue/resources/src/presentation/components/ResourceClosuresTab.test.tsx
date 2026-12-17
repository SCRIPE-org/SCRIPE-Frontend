import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ResourceClosuresTab } from "./ResourceClosuresTab";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (_key: string, opts?: { defaultValue?: string }) => opts?.defaultValue ?? _key,
    language: "en",
  }),
}));

function makeVm(overrides: Record<string, unknown> = {}) {
  return {
    saving: false,
    maintenanceBlocks: [],
    blackoutBlocks: [],
    tabLoading: { pricing: false, closures: false, advanced: false },
    tabErrors: { pricing: null, closures: null, advanced: null },
    retryTab: vi.fn().mockResolvedValue(undefined),
    addClosure: vi.fn().mockResolvedValue(true),
    deleteClosure: vi.fn().mockResolvedValue(true),
    ...overrides,
  } as never;
}

describe("ResourceClosuresTab async UI states", () => {
  it("renders skeleton loading region without flashing empty state while closures are loading", () => {
    render(<ResourceClosuresTab vm={makeVm({ tabLoading: { closures: true } })} />);

    expect(screen.getByTestId("closures-tab-loading")).toBeDefined();
    expect(screen.queryByText(/No closures scheduled/i)).toBeNull();
  });

  it("renders destructive alert with Retry action on closures load failure without poisoning empty state", () => {
    const retryTab = vi.fn().mockResolvedValue(undefined);
    render(
      <ResourceClosuresTab
        vm={makeVm({
          tabErrors: { closures: "Network timeout" },
          retryTab,
        })}
      />,
    );

    expect(screen.getByTestId("closures-tab-error")).toBeDefined();
    expect(screen.queryByText(/No closures scheduled/i)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Try Again" }));
    expect(retryTab).toHaveBeenCalledTimes(1);
    expect(retryTab).toHaveBeenCalledWith("closures");
  });

  it("renders confirmed empty state only once closures load finishes cleanly with zero rows", () => {
    render(<ResourceClosuresTab vm={makeVm()} />);

    expect(screen.queryByTestId("closures-tab-loading")).toBeNull();
    expect(screen.queryByTestId("closures-tab-error")).toBeNull();
    expect(screen.getByText(/No closures scheduled/i)).toBeDefined();
  });
});
