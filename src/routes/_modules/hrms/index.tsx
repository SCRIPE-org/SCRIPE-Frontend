import { createFileRoute } from "@tanstack/react-router";
import Page from "@/shell/modules/workspace-hrms/hrms/HrmsPage";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";

export const Route = createFileRoute("/_modules/hrms/")({
  component: Page,
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
