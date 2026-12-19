import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/(modules)/(workspace-hrms)/hrms/HrmsPage";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";

export const Route = createFileRoute("/_modules/hrms/")({
  component: Page,
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
