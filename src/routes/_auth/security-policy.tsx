import { createFileRoute } from "@tanstack/react-router";
import Page from "@/shell/auth/security/SecurityPage";
import { routeHead } from "@/shell/route-head";
import { BRAND } from "@core/config/branding";
import Loading from "@/shell/auth/Loading";
import PageError from "@/shell/auth/Error";

export const Route = createFileRoute("/_auth/security-policy")({
  component: Page,
  head: () =>
    routeHead({
      title: `Security Policy — ${BRAND.name}`,
      description: `Security architecture and data protection practices for ${BRAND.name}.`,
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
});
