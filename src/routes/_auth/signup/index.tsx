import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(auth)/loading";
import PageError from "@/app/(auth)/error";
import { Suspense } from "react";
import { SignupWizard, resolveCurrencyFromCountry } from "@modules/auth/signup";

export const Route = createFileRoute("/_auth/signup/")({
  component: SignupPage,
  head: () =>
    routeHead({
      title: "Create a Workspace — Scripe",
      description:
        "Sign up for Scripe and create your team workspace in under 2 minutes. Start free, or try any paid plan with a free trial.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
});

function SignupPage() {
  const country = document.documentElement.dataset.country || null;
  const initialCurrency = resolveCurrencyFromCountry(country);

  return (
    <Suspense fallback={<Loading />}>
      <SignupWizard initialCountry={country} initialCurrency={initialCurrency} />
    </Suspense>
  );
}
