import { createFileRoute } from "@tanstack/react-router";
import { redirectPage } from "@/app/(account)/account/redirect";
import Loading from "@/app/(account)/account/loading";

export const Route = createFileRoute("/_account/account/")({
  beforeLoad: redirectPage,
  pendingComponent: Loading,
});
