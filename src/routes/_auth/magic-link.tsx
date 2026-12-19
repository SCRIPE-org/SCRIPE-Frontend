import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/shell/auth/Loading";
import PageError from "@/shell/auth/Error";
import { Suspense } from "react";
import { MagicLinkCallbackView } from "@modules/auth/signin/src/presentation/views/MagicLinkCallbackView";

export const Route = createFileRoute("/_auth/magic-link")({
  component: MagicLinkPage,
  pendingComponent: Loading,
  errorComponent: PageError,
});

function MagicLinkPage() {
  return (
    <Suspense>
      <MagicLinkCallbackView />
    </Suspense>
  );
}
