import { createFileRoute } from "@tanstack/react-router";
import Page from "@/shell/auth/privacy/PrivacyPage";
import { routeHead } from "@/shell/route-head";
import { BRAND } from "@core/config/branding";
import Loading from "@/shell/auth/Loading";
import PageError from "@/shell/auth/Error";

export const Route = createFileRoute("/_auth/privacy")({
  component: Page,
  head: () =>
    routeHead({
      title: `Privacy Policy — ${BRAND.name}`,
      description: `Read the Privacy Policy for ${BRAND.name} platform.`,
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
});
