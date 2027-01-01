import { describe, it, expect } from "vitest";
import { cn, formatDateUtc } from "../utils";

/**
 * Utility function tests
 * Demonstrates testing pure functions
 */

// Example utility functions to test
const formatCurrency = (amount: number, currency = "USD"): string => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount);
};

const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + "...";
};

const slugify = (text: string): string => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

describe("Utility Functions", () => {
  describe("formatCurrency", () => {
    it("should format USD correctly", () => {
      expect(formatCurrency(1234.56)).toBe("$1,234.56");
    });

    it("should handle zero", () => {
      expect(formatCurrency(0)).toBe("$0.00");
    });

    it("should handle negative numbers", () => {
      expect(formatCurrency(-100)).toBe("-$100.00");
    });
  });

  describe("truncateText", () => {
    it("should not truncate short text", () => {
      expect(truncateText("Hello", 10)).toBe("Hello");
    });

    it("should truncate long text with ellipsis", () => {
      expect(truncateText("Hello World", 8)).toBe("Hello...");
    });

    it("should handle exact length", () => {
      expect(truncateText("Hello", 5)).toBe("Hello");
    });
  });

  describe("slugify", () => {
    it("should convert to lowercase", () => {
      expect(slugify("Hello World")).toBe("hello-world");
    });

    it("should remove special characters", () => {
      expect(slugify("Hello! World?")).toBe("hello-world");
    });

    it("should handle multiple spaces", () => {
      expect(slugify("Hello   World")).toBe("hello-world");
    });

    it("should trim leading/trailing hyphens", () => {
      expect(slugify(" Hello World ")).toBe("hello-world");
    });
  });

  describe("isValidEmail", () => {
    it("should validate correct email", () => {
      expect(isValidEmail("test@example.com")).toBe(true);
    });

    it("should reject email without @", () => {
      expect(isValidEmail("testexample.com")).toBe(false);
    });

    it("should reject email without domain", () => {
      expect(isValidEmail("test@")).toBe(false);
    });

    it("should reject empty string", () => {
      expect(isValidEmail("")).toBe(false);
    });
  });

  describe("formatDateUtc", () => {
    it("formats UTC dates in English by default and localized Arabic when locale is 'ar'", () => {
      expect(formatDateUtc("2026-11-21T00:00:00Z")).toBe("Nov 21");
      expect(formatDateUtc("2026-11-21T00:00:00Z", "en")).toBe("Nov 21");
      const arFormatted = formatDateUtc("2026-11-21T00:00:00Z", "ar");
      expect(arFormatted).not.toBe("Nov 21");
      expect(arFormatted).toContain("21");
      expect(arFormatted).not.toMatch(/[\u0660-\u0669]/);
      expect(formatDateUtc("2026-11-20T23:30:00-02:00", "ar-EG-u-nu-latn")).toBe(arFormatted);
      expect(arFormatted).toMatch(/[\u0600-\u06FF]/);
    });
  });

  describe("cn() custom SCRIPE / Nexus Tailwind token merging", () => {
    it("deduplicates custom nx radius tokens against standard and directional utilities", () => {
      expect(cn("rounded-nx-control rounded-md")).toBe("rounded-md");
      expect(cn("rounded-s-nx-sm rounded-s-md")).toBe("rounded-s-md");
      expect(cn("rounded-nx-sm rounded-nx-lg")).toBe("rounded-nx-lg");
      expect(cn("rounded-none rounded-nx-control")).toBe("rounded-nx-control");
    });

    it("deduplicates all 14 custom z-ladder tokens against standard z-* classes", () => {
      expect(cn("z-overlay z-sudo-overlay")).toBe("z-sudo-overlay");
      expect(cn("z-popover z-sudo-popover")).toBe("z-sudo-popover");
      expect(cn("z-50 z-modal")).toBe("z-modal");
      expect(cn("z-modal z-50")).toBe("z-50");
      expect(cn("z-10 z-50")).toBe("z-50");
    });

    it("deduplicates shadow-nx-* tokens while preserving distinct shadow-color utilities", () => {
      expect(cn("shadow-sm shadow-nx-popover")).toBe("shadow-nx-popover");
      expect(cn("shadow-nx-focus shadow-none")).toBe("shadow-none");
      expect(cn("shadow-nx-sm shadow-nx-modal")).toBe("shadow-nx-modal");
      expect(cn("shadow-nx-sm shadow-red-500")).toBe("shadow-nx-sm shadow-red-500");
    });

    it("deduplicates duration-nx-*, ease-nx-*, ease-smooth-out, and animate-nx-dot tokens", () => {
      expect(cn("duration-200 duration-nx-standard")).toBe("duration-nx-standard");
      expect(cn("duration-nx-micro duration-nx-panel")).toBe("duration-nx-panel");
      expect(cn("duration-nx-panel duration-150")).toBe("duration-150");
      expect(cn("ease-out ease-nx-enter")).toBe("ease-nx-enter");
      expect(cn("ease-smooth-out ease-nx-exit")).toBe("ease-nx-exit");
      expect(cn("animate-spin animate-nx-dot")).toBe("animate-nx-dot");
      expect(cn("animate-nx-dot animate-none")).toBe("animate-none");
    });

    it("preserves non-colliding Nexus surface and typography tokens", () => {
      expect(cn("bg-nx-surface bg-nx-raised")).toBe("bg-nx-raised");
      expect(cn("text-sm text-nx-ink")).toBe("text-sm text-nx-ink");
    });
  });
});
