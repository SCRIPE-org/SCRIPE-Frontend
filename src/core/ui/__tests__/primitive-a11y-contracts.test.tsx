import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@core/providers/i18n-provider";
import { TooltipProvider } from "../tooltip";
import { Pagination, PaginationContent, PaginationItem, PaginationLink } from "../pagination";
import { ErrorMessage } from "../error-message";
import { StatCard } from "../stat-card";

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    buttonStyle: "default",
    borderRadius: "medium",
    cardStyle: "default",
    hoverEffectType: "none",
    hoverEffectIntensity: "none",
  }),
}));

describe("Shared primitive accessibility and loading contracts", () => {
  it("localizes Pagination landmark label and renders native button when href is omitted", () => {
    const onClick = vi.fn();
    render(
      <I18nProvider initialLanguage="en">
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationLink isActive onClick={onClick}>
                1
              </PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationLink href="/items?page=2">2</PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationLink asChild>
                <span data-testid="slot-page">3</span>
              </PaginationLink>
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </I18nProvider>,
    );

    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument();
    const buttonPage = screen.getByRole("button", { name: "1" });
    expect(buttonPage).toHaveAttribute("type", "button");
    expect(buttonPage).toHaveAttribute("aria-current", "page");
    fireEvent.click(buttonPage);
    expect(onClick).toHaveBeenCalledTimes(1);

    expect(screen.getByRole("link", { name: "2" })).toHaveAttribute("href", "/items?page=2");
    expect(screen.getByTestId("slot-page")).toBeInTheDocument();
  });

  it("localizes Pagination landmark label in Arabic", () => {
    render(
      <I18nProvider initialLanguage="ar">
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationLink>1</PaginationLink>
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </I18nProvider>,
    );

    expect(screen.getByRole("navigation", { name: "التنقل بين الصفحات" })).toBeInTheDocument();
  });

  it("passes isRetrying into ErrorMessage retry button loading state", () => {
    const onRetry = vi.fn();
    render(
      <I18nProvider initialLanguage="en">
        <ErrorMessage message="Failed to load" onRetry={onRetry} isRetrying size="sm" />
      </I18nProvider>,
    );

    const retryBtn = screen.getByRole("button", { name: "Try Again" });
    expect(retryBtn).toHaveAttribute("aria-busy", "true");
    expect(retryBtn).toBeDisabled();
    fireEvent.click(retryBtn);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it("renders StatCard tooltip under the root TooltipProvider without needing a nested provider", () => {
    render(
      <TooltipProvider>
        <StatCard label="Revenue" value="10,000" tooltip="Net settled revenue" />
      </TooltipProvider>,
    );

    expect(screen.getByRole("button", { name: "Net settled revenue" })).toBeInTheDocument();
  });

  it("auto-provides TooltipProvider when Tooltip renders standalone outside an ancestor provider", () => {
    render(<StatCard label="Orders" value="42" tooltip="Completed orders" />);
    expect(screen.getByRole("button", { name: "Completed orders" })).toBeInTheDocument();
  });

  it("strips href and blocks clicks/Enter on disabled PaginationLink anchors and asChild links", () => {
    const onClick = vi.fn();
    render(
      <I18nProvider initialLanguage="en">
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationLink href="/items?page=1" disabled onClick={onClick}>
                Disabled Anchor
              </PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationLink asChild href="/items?page=2">
                {/* oxlint-disable-next-line jsx-a11y/anchor-is-valid */}
                <a>Slotted Page 2</a>
              </PaginationLink>
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </I18nProvider>,
    );

    const disabledLink = screen.getByRole("link", { name: "Disabled Anchor" });
    expect(disabledLink).not.toHaveAttribute("href");
    expect(disabledLink).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(disabledLink);
    fireEvent.keyDown(disabledLink, { key: "Enter" });
    expect(onClick).not.toHaveBeenCalled();

    const slottedLink = screen.getByRole("link", { name: "Slotted Page 2" });
    expect(slottedLink).toHaveAttribute("href", "/items?page=2");
  });
});
