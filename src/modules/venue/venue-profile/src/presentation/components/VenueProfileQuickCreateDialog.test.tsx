import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { en as venueProfileEn } from "../../../locales/venue-profile.en";
import { VenueProfileQuickCreateDialog } from "./VenueProfileQuickCreateDialog";

const repository = vi.hoisted(() => ({
  getAll: vi.fn().mockResolvedValue({ items: [], totalCount: 0 }),
  create: vi.fn(),
}));

function translate(key: string): string {
  if (key.startsWith("common.")) return key.split(".").at(-1) ?? key;
  const parts = key.split(".");
  let current: unknown = venueProfileEn;
  for (const part of parts) {
    if (!current || typeof current !== "object" || !(part in current)) return key;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === "string" ? current : key;
}

vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => ({ t: translate }) }));
vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: vi.fn(), error: vi.fn() }),
}));
vi.mock("@core/hooks/use-permission", () => ({ usePermission: () => false }));
vi.mock("@core/ui/dialog", () => ({
  Dialog: ({ children }: { children: ReactNode }) => <>{children}</>,
  DialogContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogDescription: ({ children }: { children: ReactNode }) => <p>{children}</p>,
  DialogFooter: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: ReactNode }) => <h2>{children}</h2>,
}));
vi.mock("@core/crud/components/generic-select", () => ({
  GenericSelect: (props: Record<string, unknown>) => (
    <div role="combobox" aria-label={String(props["aria-label"])} />
  ),
}));
vi.mock("@modules/venue/shared/src/presentation/viewmodels/useVenueServiceLocator", () => ({
  useVenueServiceLocatorStatic: {
    siteRepository: repository,
    venueProfileRepository: repository,
  },
}));
vi.mock("@modules/venue/types", () => ({
  SiteQuickCreateDialog: () => null,
}));

describe("VenueProfileQuickCreateDialog", () => {
  afterEach(() => {
    cleanup();
    repository.create.mockReset();
  });

  it("keeps submit available and renders field-level feedback for an empty form", () => {
    render(<VenueProfileQuickCreateDialog open onOpenChange={vi.fn()} />);

    const save = screen.getByRole("button", { name: "save" });
    expect(save).not.toBeDisabled();
    fireEvent.submit(save.closest("form")!);

    expect(screen.getByText("Select the site where this venue operates.")).toBeTruthy();
    expect(screen.getByText("Enter a venue code.")).toBeTruthy();
    expect(screen.getByText("Enter a venue name.")).toBeTruthy();
    expect(repository.create).not.toHaveBeenCalled();
  });
});
