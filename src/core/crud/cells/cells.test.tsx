import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { Calendar, Check } from "lucide-react";
import {
  CellIdentity,
  CellStatusDot,
  CellAvatar,
  CellNumeric,
  CellProgress,
  UsageMeterCell,
  CellDate,
} from "./index";

describe("Composable Cell Kit (@core/crud/cells)", () => {
  describe("CellIdentity", () => {
    it("renders primary, secondary, leading, and trailing ReactNode slots", () => {
      render(
        <CellIdentity
          primary={<span>Multi-Sport Venue Partnership</span>}
          secondary={<span>Al Ahly Sporting Club</span>}
          leading={<span data-testid="lead-icon">L</span>}
          trailing={<Check data-testid="trail-icon" className="size-3.5" />}
        />,
      );

      expect(screen.getByText("Multi-Sport Venue Partnership")).toBeInTheDocument();
      expect(screen.getByText("Al Ahly Sporting Club")).toBeInTheDocument();
      expect(screen.getByTestId("lead-icon")).toBeInTheDocument();
      expect(screen.getByTestId("trail-icon")).toBeInTheDocument();
    });

    it("renders a Next Link when href is provided and a Button when onClick is provided", () => {
      const onClick = vi.fn();
      const { rerender } = render(
        <CellIdentity primary="Zamalek Program" href="/crm/opportunities/1" />,
      );
      const link = screen.getByRole("link", { name: "Zamalek Program" });
      expect(link).toHaveAttribute("href", "/crm/opportunities/1");

      rerender(<CellIdentity primary="City Club Facility" onClick={onClick} />);
      const btn = screen.getByRole("button", { name: "City Club Facility" });
      fireEvent.click(btn);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("fail-closed sanitizes unsafe href schemes and protocol-relative bypasses", () => {
      const jsScheme = ["java", "script:alert(1)"].join("");
      const unsafeUrls = [
        jsScheme,
        "data:text/html,<script>alert(1)</script>",
        "vbscript:msgbox(1)",
        "//evil.example",
        "/\\evil.example",
      ];

      for (const badHref of unsafeUrls) {
        const onClick = vi.fn();
        const { unmount } = render(
          <div>
            <CellIdentity primary="Blocked Span" href={badHref} />
            <CellIdentity primary="Fallback Button" href={badHref} onClick={onClick} />
          </div>,
        );

        expect(screen.queryByRole("link")).not.toBeInTheDocument();
        expect(screen.getByText("Blocked Span").tagName).toBe("SPAN");

        const btn = screen.getByRole("button", { name: "Fallback Button" });
        fireEvent.click(btn);
        expect(onClick).toHaveBeenCalledTimes(1);
        unmount();
      }
    });
  });

  describe("CellStatusDot", () => {
    it("renders pill and inline variants across all semantic tones without nx-alpha classes", () => {
      const tones = ["neutral", "accent", "success", "warning", "danger", "info"] as const;
      const { container } = render(
        <div>
          {tones.map((tone) => (
            <CellStatusDot key={tone} tone={tone} label={`Status ${tone}`} />
          ))}
          <CellStatusDot tone="success" variant="inline" label="Inline Active" dotColor="#16a34a" />
          <CellStatusDot tone={"toString" as never} label="Proto Fallback" />
        </div>,
      );

      for (const tone of tones) {
        const badge = screen.getByText(`Status ${tone}`).closest("[data-tone]");
        expect(badge).toHaveAttribute("data-tone", tone);
        expect(badge).toHaveAttribute("data-variant", "pill");
      }

      expect(screen.getByText("Proto Fallback").closest("[data-tone]")).toHaveAttribute(
        "data-tone",
        "neutral",
      );

      const inline = screen.getByText("Inline Active").closest("[data-variant]");
      expect(inline).toHaveAttribute("data-variant", "inline");
      const customDot = inline?.querySelector('span[aria-hidden="true"]') as HTMLElement;
      expect(customDot.style.backgroundColor).toBe("rgb(22, 163, 74)");
      expect(container.innerHTML).not.toMatch(/nx-[a-z0-9-]+\/\d+/);
    });
  });

  describe("CellAvatar", () => {
    it("derives initials automatically, honors overrides, and supports ReactNode name", () => {
      const { rerender } = render(<CellAvatar name="Nour Hassan" subtitle="Account Owner" />);
      expect(screen.getByText("NH")).toBeInTheDocument();
      expect(screen.getByText("Nour Hassan")).toBeInTheDocument();
      expect(screen.getByText("Account Owner")).toBeInTheDocument();

      rerender(<CellAvatar name={<span>Custom Owner Node</span>} initials="co" size="md" />);
      expect(screen.getByText("CO")).toBeInTheDocument();
      expect(screen.getByText("Custom Owner Node")).toBeInTheDocument();
    });

    it("permits safe HTTP/relative/raster image src and blocks SVG data or script URLs", () => {
      const originalImage = globalThis.Image;
      const attemptedSources: string[] = [];

      class RecordingImage {
        private _src = "";
        get src() {
          return this._src;
        }
        set src(value: string) {
          this._src = value;
          attemptedSources.push(value);
        }
        addEventListener() {}
        removeEventListener() {}
      }

      globalThis.Image = RecordingImage as unknown as typeof Image;
      try {
        const jsScheme = ["java", "script:alert(1)"].join("");
        const unsafeAvatarUrls = [
          "data:image/svg+xml,<svg onload=alert(1)>",
          "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
          jsScheme,
          "data:text/html,<script>alert(1)</script>",
          "//evil.example/avatar.png",
          "/\\evil.example/avatar.png",
        ];

        for (const badSrc of unsafeAvatarUrls) {
          const { unmount } = render(<CellAvatar name="Nour Hassan" src={badSrc} />);
          expect(screen.getByText("NH")).toBeInTheDocument();
          expect(screen.queryByRole("img")).not.toBeInTheDocument();
          unmount();
        }

        expect(attemptedSources).toHaveLength(0);

        const safeUrls = [
          "/avatars/coach.png",
          "https://cdn.scripe.app/avatars/coach.png",
          "data:image/png;base64,iVBORw0KGgo=",
        ];

        for (const safeSrc of safeUrls) {
          const { unmount } = render(<CellAvatar name="Nour Hassan" src={safeSrc} />);
          unmount();
        }

        expect(attemptedSources).toEqual(safeUrls);
      } finally {
        globalThis.Image = originalImage;
      }
    });
  });

  describe("CellNumeric", () => {
    it("formats number, currency, percent (0-100 scale), compact, fallback, and Latin digits in Arabic locale", () => {
      const { rerender } = render(
        <CellNumeric
          value={1200000}
          format="currency"
          currency="SAR"
          locale="en-US"
          maximumFractionDigits={0}
          emphasize
        />,
      );
      expect(screen.getByText(/1,200,000/)).toBeInTheDocument();
      expect(screen.getByText(/SAR/)).toBeInTheDocument();

      rerender(<CellNumeric value={60} format="percent" locale="en-US" />);
      expect(screen.getByText("60%")).toBeInTheDocument();

      rerender(
        <CellNumeric
          value={1840000}
          format="compact"
          currency="SAR"
          locale="en-US"
          maximumFractionDigits={2}
        />,
      );
      expect(screen.getByText(/1\.84M/)).toBeInTheDocument();

      // Default no-provider fallback uses language "ar" -> resolveIntlLocale("ar") = "ar-EG-u-nu-latn" (Latin numerals)
      rerender(
        <CellNumeric value={1250} format="currency" currency="SAR" maximumFractionDigits={0} />,
      );
      expect(screen.getByText(/1,250/)).toBeInTheDocument();

      rerender(
        <CellNumeric
          value={42}
          locale="ar-EG-u-nu-latn"
          suffix="/ mo"
          align="start"
          tone="positive"
        />,
      );
      expect(screen.getByText("42")).toBeInTheDocument();
      expect(screen.getByText("/ mo")).toBeInTheDocument();

      rerender(<CellNumeric value={null} fallback="N/A" />);
      expect(screen.getByText("N/A")).toBeInTheDocument();

      rerender(<CellNumeric value={Number.NaN} />);
      expect(screen.getByText("—")).toBeInTheDocument();
    });
  });

  describe("CellProgress", () => {
    it("clamps values 0..max, renders percentage readout, and falls back when nullish", () => {
      const { rerender } = render(<CellProgress value={60} />);
      expect(screen.getByText("60%")).toBeInTheDocument();
      expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "60");

      rerender(<CellProgress value={3} max={5} variant="success" />);
      expect(screen.getByText("60%")).toBeInTheDocument();
      expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuemax", "5");

      rerender(<CellProgress value={140} />);
      expect(screen.getByText("100%")).toBeInTheDocument();

      rerender(<CellProgress value={-15} showLabel={false} />);
      expect(screen.queryByText("0%")).not.toBeInTheDocument();

      rerender(<CellProgress value={null} fallback="Pending" />);
      expect(screen.getByText("Pending")).toBeInTheDocument();

      rerender(
        <UsageMeterCell
          value={72}
          max={100}
          primaryMetric="284.5K"
          secondaryMetric="72%"
          variant="warning"
        />,
      );
      expect(screen.getByText("284.5K")).toBeInTheDocument();
      expect(screen.getByText("72%")).toBeInTheDocument();
      expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "72");
    });
  });

  describe("CellIdentity icon tile and CellStatusDot RTL descender clearance", () => {
    it("renders EntityIconTile when icon/iconTone are passed without leading and applies leading-normal", () => {
      const { container } = render(
        <div>
          <CellIdentity
            primary="Mobile App Key"
            secondary="iOS and Android clients"
            icon={Calendar}
            iconTone="sky"
          />
          <CellStatusDot tone="danger" label="منتهي" />
        </div>,
      );

      expect(container.querySelector("[data-tone='sky']")).toBeInTheDocument();
      const labelEl = screen.getByText("منتهي");
      expect(labelEl.className).toContain("leading-normal");
      expect(labelEl.className).toContain("py-0.5");
    });
  });

  describe("CellDate", () => {
    it("formats ISO dates with timezone, epoch numbers, custom icons, and invalid fallbacks", () => {
      const { rerender } = render(
        <CellDate
          value="2026-12-31T12:00:00Z"
          format="medium"
          locale="en-US"
          timeZone="Asia/Riyadh"
          leadingIcon={<Calendar data-testid="date-icon" className="size-3.5" />}
        />,
      );
      const timeEl = screen.getByText(/Dec 31, 2026/);
      expect(timeEl.closest("time")).toHaveAttribute("dateTime", "2026-12-31T12:00:00.000Z");
      expect(screen.getByTestId("date-icon")).toBeInTheDocument();

      rerender(
        <CellDate
          value="2026-12-31T12:00:00Z"
          format="medium"
          locale="ar-EG-u-nu-latn"
          timeZone="Asia/Riyadh"
        />,
      );
      expect(screen.getByText(/2026/)).toBeInTheDocument();

      rerender(
        <CellDate
          value={new Date("2027-01-15T00:00:00Z")}
          format="short"
          locale="en-US"
          timeZone="UTC"
        />,
      );
      expect(screen.getByText(/1\/15\/27|1\/15\/2027/)).toBeInTheDocument();

      rerender(
        <CellDate
          value={Date.now() - 3 * 24 * 60 * 60 * 1000}
          format="relative"
          locale="en-US"
          muted
        />,
      );
      expect(screen.getByText(/3 days ago/i)).toBeInTheDocument();

      rerender(<CellDate value="not-a-date" fallback="Unscheduled" />);
      expect(screen.getByText("Unscheduled")).toBeInTheDocument();
    });
  });
});
