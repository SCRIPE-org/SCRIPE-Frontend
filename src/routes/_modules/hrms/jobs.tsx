import { createFileRoute } from "@tanstack/react-router";
import { redirectPage } from "@/app/(modules)/(workspace-hrms)/hrms/jobs/redirect";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";

export const Route = createFileRoute("/_modules/hrms/jobs")({
  beforeLoad: redirectPage,
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
