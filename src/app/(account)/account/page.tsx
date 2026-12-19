import { redirect } from "@tanstack/react-router";

export function redirectPage() {
  throw redirect({ to: "/account/dossier", replace: true });
}
