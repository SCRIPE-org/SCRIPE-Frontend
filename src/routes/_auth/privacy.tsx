import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/(auth)/privacy/PrivacyPage";
import { routeHead } from "@/app/route-head";
import { BRAND } from "@core/config/branding";
import Loading from "@/app/(auth)/loading";
import PageError from "@/app/(auth)/error";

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
