import { expect, it } from "vitest";
import { eligiblePlanPromotions } from "./planPromotions";
const now = new Date("2026-01-01T00:00:00Z");
const offer = {
  id: "1",
  name: "test",
  type: "Percentage",
  discountValue: 10,
  requiresCode: false,
  isActive: true,
  currentRedemptions: 1,
  firstTimeOnly: false,
};
it("accepts inclusive dates while excluding inactive, expired, future and exhausted offers", () => {
  const boundary = { ...offer, validFrom: now.toISOString(), validUntil: now.toISOString() };
  expect(
    eligiblePlanPromotions(
      [
        boundary,
        { ...offer, isActive: false },
        { ...offer, validUntil: "2025-12-31T23:59:59Z" },
        { ...offer, validFrom: "2026-01-01T00:00:01Z" },
        { ...offer, maxRedemptions: 1 },
      ],
      "Monthly",
      now,
    ),
  ).toEqual([boundary]);
});
it.each(["Monthly", "Yearly", "Lifetime", "Trial", "Free", "AddOn"] as const)(
  "filters %s offers and retains unrestricted offers",
  (cycle) => {
    const monthly = { ...offer, applicableCycle: "Monthly" };
    expect(eligiblePlanPromotions([monthly, offer], cycle, now)).toEqual(
      cycle === "Monthly" ? [monthly, offer] : [offer],
    );
  },
);
