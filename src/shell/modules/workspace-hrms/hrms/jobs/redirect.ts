import { redirect } from "@tanstack/react-router";

export function redirectPage() {
  throw redirect({ to: "/hrms/job-positions", replace: true });
}
