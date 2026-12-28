import { createFileRoute } from "@tanstack/react-router";
import Page from "@/shell/modules/HomePage";
import Loading from "@/shell/modules/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";

export const Route = createFileRoute("/_modules/(shared)/")({
  component: Page,
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
