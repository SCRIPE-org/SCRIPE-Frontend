import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import "@testing-library/jest-dom/vitest";
import { Button } from "../button";

describe("Theme Button rest, hover, pressed, and disabled state contracts (SCRIPE-1130)", () => {
  it("wires default CTA fill, hover, pressed, and #101010 ink tokens", () => {
    render(<Button variant="default">New Booking</Button>);
    const btn = screen.getByRole("button", { name: "New Booking" });

    expect(btn.className).toContain("bg-nx-accent-fill");
    expect(btn.className).toContain("hover:bg-nx-accent-fill-hover");
    expect(btn.className).toContain("active:bg-nx-accent-fill-active");
    expect(btn.className).toContain("text-nx-on-fill");
  });

  it("wires active:bg-nx-active pressed state across outline, ghost, and secondary variants", () => {
    render(
      <div>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="secondary">Secondary</Button>
      </div>,
    );

    for (const label of ["Outline", "Ghost", "Secondary"]) {
      const btn = screen.getByRole("button", { name: label });
      expect(btn.className).toContain("active:bg-nx-active");
    }
  });

  it("keeps disabled native buttons and disabled asChild links inert", () => {
    render(
      <div>
        <Button variant="default" disabled>
          Disabled CTA
        </Button>
        <Button variant="outline" asChild disabled>
          <a href="/venue">Disabled Link</a>
        </Button>
      </div>,
    );

    const disabledBtn = screen.getByRole("button", { name: "Disabled CTA" });
    expect(disabledBtn).toBeDisabled();
    expect(disabledBtn.className).toContain("disabled:pointer-events-none");

    const disabledLink = screen.getByRole("link", { name: "Disabled Link" });
    expect(disabledLink).toHaveAttribute("aria-disabled", "true");
    expect(disabledLink.className).toContain("aria-disabled:pointer-events-none");
  });
});
