import { createFileRoute } from "@tanstack/react-router";
import { redirectPage } from "@/app/(modules)/(workspace-analytics)/dashboard/redirect";
import Loading from "@/app/(modules)/(workspace-analytics)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";

export const Route = createFileRoute("/_modules/dashboard")({
  beforeLoad: redirectPage,
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
