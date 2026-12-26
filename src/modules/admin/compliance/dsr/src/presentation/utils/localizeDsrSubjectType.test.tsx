import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DsrDetailInfo } from "../components/DsrDetailInfo";
import { localizeDsrSubjectType } from "./localizeDsrSubjectType";
import { DataSubjectRequest } from "../../domain/entities/DataSubjectRequest";
import { en as dsrEn } from "../../../locales/dsr.en";
import { ar as dsrAr } from "../../../locales/dsr.ar";

function lookup(bundle: Record<string, unknown>, key: string): string {
  const parts = key.split(".");
  let cur: unknown = bundle;
  for (const part of parts) {
    if (cur && typeof cur === "object" && part in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  return typeof cur === "string" ? cur : key;
}

describe("DSR SubjectType localization and RTL email isolation", () => {
  it("localizes User and CustomerAccount in EN and AR without raw PascalCase leaks", () => {
    const tEn = (k: string) => lookup(dsrEn, k);
    const tAr = (k: string) => lookup(dsrAr, k);

    expect(localizeDsrSubjectType("User", tEn)).toBe("User");
    expect(localizeDsrSubjectType("CustomerAccount", tEn)).toBe("Customer Account");
    expect(localizeDsrSubjectType("User", tAr)).toBe("مستخدم");
    expect(localizeDsrSubjectType("CustomerAccount", tAr)).toBe("حساب عميل");
  });

  it("renders subjectEmail inside <bdi dir='ltr'> with localized subjectType label", () => {
    const dsr = new DataSubjectRequest({
      id: "dsr-1",
      subjectEmail: "customer@example.com",
      subjectType: "CustomerAccount",
      requestType: "Export",
      status: "Pending",
      regulationCode: "GDPR",
      deadline: "2027-01-25T00:00:00Z",
      daysRemaining: 30,
      slaPercent: 0,
      createdAt: "2026-12-26T00:00:00Z",
      submittedAt: "2026-12-26T00:00:00Z",
      statusHistory: [],
      moduleExecutions: [],
    });

    const tAr = (k: string) => lookup(dsrAr, k);
    const { container } = render(<DsrDetailInfo dsr={dsr} t={tAr} />);

    const bdi = container.querySelector('bdi[dir="ltr"]');
    expect(bdi?.textContent).toBe("customer@example.com");
    expect(screen.getByText(/حساب عميل/)).toBeTruthy();
    expect(screen.queryByText(/CustomerAccount/)).toBeNull();
  });
});
