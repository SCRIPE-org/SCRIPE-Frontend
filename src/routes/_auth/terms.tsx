import { createFileRoute } from "@tanstack/react-router";
import Page from "@/shell/auth/terms/TermsPage";
import { routeHead } from "@/shell/route-head";
import { BRAND } from "@core/config/branding";
import Loading from "@/shell/auth/Loading";
import PageError from "@/shell/auth/Error";

export const Route = createFileRoute("/_auth/terms")({
  component: Page,
  head: () =>
    routeHead({
      title: `Terms of Service — ${BRAND.name}`,
      description: `Read the Terms of Service for ${BRAND.name} platform.`,
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
});
