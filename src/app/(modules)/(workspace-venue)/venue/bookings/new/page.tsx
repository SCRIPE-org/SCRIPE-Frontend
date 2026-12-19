import type { Metadata } from "@core/routing/metadata";
import { redirect } from "@tanstack/react-router";

export const metadata: Metadata = {
  title: "New Venue Booking",
  description: "Create, hold, and confirm an operator-assisted venue booking.",
};

export function redirectPage({ location }: { location: { searchStr: string } }) {
  const values = new URLSearchParams(location.searchStr);
  const params = new URLSearchParams({ newBooking: "true" });
  for (const key of values.keys()) {
    const first = values.get(key);
    if (first && !params.has(key)) params.set(key, first);
  }
  throw redirect({ to: "/venue/calendar", search: Object.fromEntries(params), replace: true });
}
