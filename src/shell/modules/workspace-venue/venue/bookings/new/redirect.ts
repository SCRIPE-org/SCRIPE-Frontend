import { redirect } from "@tanstack/react-router";



export function redirectPage({ location }: { location: { searchStr: string } }) {
  const values = new URLSearchParams(location.searchStr);
  const params = new URLSearchParams({ newBooking: "true" });
  for (const key of values.keys()) {
    const first = values.get(key);
    if (first && !params.has(key)) params.set(key, first);
  }
  throw redirect({ to: "/venue/calendar", search: Object.fromEntries(params), replace: true });
}
