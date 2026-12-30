import { createFileRoute } from "@tanstack/react-router";
import { redirectPage } from "@/shell/modules/workspace-hrms/hrms/jobs/redirect";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";

export const Route = createFileRoute("/_modules/(hrms)/hrms/jobs")({
  beforeLoad: redirectPage,
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
