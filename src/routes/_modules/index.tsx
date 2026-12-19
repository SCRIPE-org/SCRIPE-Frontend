import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/(modules)/HomePage";
import Loading from "@/app/(modules)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";

export const Route = createFileRoute("/_modules/")({
  component: Page,
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
