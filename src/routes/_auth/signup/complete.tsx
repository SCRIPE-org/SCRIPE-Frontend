import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/auth/Loading";
import PageError from "@/shell/auth/Error";
import { Suspense } from "react";
// Stripe success/cancel callbacks land here (/signup/complete?session_id=...).
// The finalize screen owns all post-payment polling, JWT hydration, and
// dashboard redirect — this route is a clean Stripe-facing URL alias.
import { SignupFinalizeScreen } from "@modules/auth/signup/src/presentation/views/SignupFinalizeScreen";

export const Route = createFileRoute("/_auth/signup/complete")({
  component: SignupCompletePage,
  head: () =>
    routeHead({
      title: "Setting up your workspace — Scripe",
      description: "Confirming your payment and preparing your workspace.",
      robots: { index: false, follow: false },
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
});

function SignupCompletePage() {
  return (
    <Suspense>
      <SignupFinalizeScreen />
    </Suspense>
  );
}
