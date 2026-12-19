import { createFileRoute } from "@tanstack/react-router";
import Page from "@/shell/auth/sileo-playground/SileoPlaygroundPage";
import Loading from "@/shell/auth/Loading";
import PageError from "@/shell/auth/Error";

export const Route = createFileRoute("/_auth/sileo-playground/")({
  component: Page,
  pendingComponent: Loading,
  errorComponent: PageError,
});
