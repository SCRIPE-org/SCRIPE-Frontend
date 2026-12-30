import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { localizeContactRole } from "./localizeContactRole";
import { ContactStatsCards } from "../components/ContactStatsCards";
import { ar as contactAr } from "../../../locales/contact.ar";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: "ar" as const,
  }),
}));

function arTranslate(key: string): string {
  const parts = key.split(".");
  let cur: unknown = contactAr;
  for (const part of parts) {
    if (cur && typeof cur === "object" && part in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  return typeof cur === "string" ? cur : key;
}

describe("Contacts directory localization and KPI error consistency", () => {
  it("translates all six canonical contact roles into Arabic and leaves custom roles untouched", () => {
    expect(localizeContactRole("Customer", arTranslate)).toBe("عميل");
    expect(localizeContactRole("Booker", arTranslate)).toBe("حاجز");
    expect(localizeContactRole("Payer", arTranslate)).toBe("دافع");
    expect(localizeContactRole("Partner", arTranslate)).toBe("شريك");
    expect(localizeContactRole("Vendor", arTranslate)).toBe("مورد");
    expect(localizeContactRole("AcademyOrganization", arTranslate)).toBe("منظمة أكاديمية");
    expect(localizeContactRole("Head Coach", arTranslate)).toBe("Head Coach");
  });

  it("renders a placeholder dash instead of 0 when total contacts count fails while sub-counts succeed", () => {
    render(
      <ContactStatsCards
        stats={{ total: null, people: 313, organizations: 53 }}
        selectedType="all"
        onSelectType={vi.fn()}
      />,
    );

    expect(screen.getByText("—")).toBeTruthy();
    expect(screen.getByText("313")).toBeTruthy();
    expect(screen.getByText("53")).toBeTruthy();
    expect(screen.queryByText("0")).toBeNull();
  });
});
