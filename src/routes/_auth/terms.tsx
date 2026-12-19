import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/(auth)/terms/TermsPage";
import { routeHead } from "@/app/route-head";
import { BRAND } from "@core/config/branding";
import Loading from "@/app/(auth)/loading";
import PageError from "@/app/(auth)/error";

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
