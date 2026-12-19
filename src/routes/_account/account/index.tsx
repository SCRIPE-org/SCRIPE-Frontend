import { createFileRoute } from "@tanstack/react-router";
import { redirectPage } from "@/shell/account/account/redirect";
import Loading from "@/shell/account/account/Loading";

export const Route = createFileRoute("/_account/account/")({
  beforeLoad: redirectPage,
  pendingComponent: Loading,
});
