import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

const { mockNotFound } = vi.hoisted(() => ({
  mockNotFound: vi.fn(() => {
    const err = new Error("NEXT_NOT_FOUND");
    (err as Error & { digest?: string }).digest = "NEXT_HTTP_ERROR_FALLBACK;404";
    throw err;
  }),
}));

vi.mock("next/navigation", () => ({
  notFound: mockNotFound,
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/skeleton-poc",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next/dynamic", () => ({
  default: () => {
    return function DynamicMockComponent() {
      return <div data-testid="dynamic-bakeoff-view" />;
    };
  },
}));

import SkeletonPocLayout from "@/app/(dev-poc)/skeleton-poc/layout";
import SkeletonPocPage from "@/app/(dev-poc)/skeleton-poc/page";
import { BakeoffSkeleton, LoadingRegion } from "@modules/dev-poc/skeleton-bakeoff";

describe("Skeleton Bakeoff Prod-404 Gate & Adapter Primitives", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("blocks /skeleton-poc via notFound() in production for both layout and page", async () => {
    vi.stubEnv("NODE_ENV", "production");

    expect(() =>
      SkeletonPocLayout({
        children: <div>Should never render</div>,
      }),
    ).toThrow("NEXT_NOT_FOUND");
    await expect(SkeletonPocPage({})).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mockNotFound).toHaveBeenCalledTimes(2);
  });

  it("allows /skeleton-poc layout and page rendering outside production", async () => {
    vi.stubEnv("NODE_ENV", "test");

    const layoutNode = SkeletonPocLayout({
      children: <span data-testid="poc-allowed-child">Allowed</span>,
    });
    render(layoutNode as React.ReactElement);
    expect(screen.getByTestId("poc-allowed-child")).toBeInTheDocument();

    const pageElement = await SkeletonPocPage({
      searchParams: Promise.resolve({
        contender: "b",
        surface: "detail-sheet",
        state: "ready",
        density: "compact",
        motion: "reduce",
      }),
    });
    expect(pageElement).toBeTruthy();
    expect(mockNotFound).not.toHaveBeenCalled();
  });

  it("enforces contender DOM & persistent ARIA status ergonomics across Candidate A, B, and C", () => {
    const { container: containerA, rerender: rerenderA } = render(
      <LoadingRegion loading={true} label="Loading table" testId="region-a">
        <BakeoffSkeleton contender="a" shape="text" lines={3} />
        <BakeoffSkeleton contender="a">
          <button type="button">Action</button>
        </BakeoffSkeleton>
      </LoadingRegion>,
    );

    const regionA = screen.getByTestId("region-a");
    expect(regionA).not.toHaveAttribute("role");
    expect(regionA).toHaveAttribute("aria-busy", "true");
    const statusA = screen.getByRole("status");
    expect(statusA.tagName).toBe("OUTPUT");
    expect(statusA).toHaveTextContent("Loading table");
    expect(containerA.querySelectorAll("br").length).toBe(0);
    expect(containerA.querySelectorAll("[aria-live]").length).toBe(0);
    expect(containerA.querySelectorAll('[data-poc-skeleton="a-slot"][inert]').length).toBe(1);

    // Keeps persistent <output> status node mounted when loading ends while clearing aria-busy
    rerenderA(
      <LoadingRegion loading={false} label="Loading table" testId="region-a">
        <span>Loaded table</span>
      </LoadingRegion>,
    );
    expect(regionA).not.toHaveAttribute("aria-busy");
    expect(screen.getByRole("status").tagName).toBe("OUTPUT");
    expect(screen.getByRole("status")).toHaveTextContent("");

    const { container: containerB } = render(
      <BakeoffSkeleton contender="b" shape="text" lines={3} />,
    );
    expect(containerB.querySelectorAll('[data-inline-skeleton="true"]').length).toBe(3);

    const { container: containerC } = render(
      <BakeoffSkeleton contender="c" shape="text" lines={3} reducedMotion={true} />,
    );
    const rootC = containerC.querySelector('[data-poc-skeleton="c-root"]');
    expect(rootC).toHaveAttribute("aria-live", "polite");
    // Captures upstream react-loading-skeleton bug: aria-busy drops to "false" when animation is disabled
    expect(rootC).toHaveAttribute("aria-busy", "false");
    expect(containerC.querySelectorAll("br").length).toBe(3);
  });
});
